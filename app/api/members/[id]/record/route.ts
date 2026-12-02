import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getSessionMember } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import { monthKey } from "@/lib/format";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionMember();
  if (!admin || admin.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const member = await prisma.member.findFirst({ where: { id, groupId: admin.groupId, role: "MEMBER" }, include: { group: true } });
  if (!member) return NextResponse.json({ error: "Member not found." }, { status: 404 });

  const body = await req.json();
  const rawMonths: unknown[] = Array.isArray(body.months) ? body.months : [];
  const months = [...new Set(rawMonths.map(String).map((item) => item.trim()).filter(Boolean))];
  const amount = Number(body.amount);
  const penaltyIncluded = Number(body.penaltyIncluded || 0);
  const paymentDate = new Date(body.paymentDate || new Date());

  if (!months.length) return NextResponse.json({ error: "Select at least one month." }, { status: 400 });
  if (months.length !== rawMonths.filter(Boolean).length || months.some((month) => !/^\d{4}-(0[1-9]|1[0-2])$/.test(month))) {
    return NextResponse.json({ error: "Months must be unique and use YYYY-MM format." }, { status: 400 });
  }
  if (!Number.isInteger(amount) || amount < 0) return NextResponse.json({ error: "Invalid total amount." }, { status: 400 });
  if (!Number.isInteger(penaltyIncluded) || penaltyIncluded < 0) return NextResponse.json({ error: "Invalid penalty amount." }, { status: 400 });
  if (Number.isNaN(paymentDate.getTime())) return NextResponse.json({ error: "Invalid payment date." }, { status: 400 });

  const existing = await prisma.contribution.findMany({ where: { memberId: member.id, month: { in: months }, status: { in: ["PENDING", "APPROVED"] } }, select: { month: true } });
  if (existing.length) return NextResponse.json({ error: `A contribution already exists for ${existing.map((item) => item.month).join(", ")}.` }, { status: 409 });

  // For Record on behalf, an explicitly selected penalty applies to any past or
  // present unpaid month. Future months are always penalty-free.
  const dateParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Kigali", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const currentYear = Number(dateParts.find((part) => part.type === "year")?.value);
  const currentMonth = Number(dateParts.find((part) => part.type === "month")?.value);
  const currentDay = Number(dateParts.find((part) => part.type === "day")?.value);
  const currentKey = `${currentYear}-${String(currentMonth).padStart(2, "0")}`;
  const joinedMonth = monthKey(member.dateJoined);
  const applicableMonths = months.filter((month) =>
    month !== joinedMonth && month <= currentKey
  );
  const configuredPenalty = member.group.penaltyAmount || Math.round(member.group.monthlyShare * member.group.penaltyPercent / 100) || 2000;

  // Ensure a ledger entry exists for every selected overdue month, including
  // older months that were not previously visited by the dashboard.
  if (applicableMonths.length) {
    await prisma.penalty.createMany({
      data: applicableMonths.map((month) => ({
        groupId: admin.groupId,
        memberId: member.id,
        month,
        amount: configuredPenalty,
      })),
      skipDuplicates: true,
    });
  }

  const unpaidPenalties = await prisma.penalty.findMany({
    where: { memberId: member.id, month: { in: applicableMonths }, status: "UNPAID" },
    select: { month: true, amount: true },
  });
  const penaltyByMonth = new Map(unpaidPenalties.map((item) => [item.month, item.amount]));
  const expectedPenalty = unpaidPenalties.reduce((sum, item) => sum + item.amount, 0);
  if (penaltyIncluded !== 0 && penaltyIncluded !== expectedPenalty) {
    return NextResponse.json({ error: `Penalty must be 0 or ${expectedPenalty.toLocaleString()} ${member.group.currency} for the selected overdue months.` }, { status: 400 });
  }
  const baseContribution = member.group.monthlyShare * months.length;
  if (amount !== baseContribution + penaltyIncluded) {
    return NextResponse.json({ error: `Total must equal contribution (${baseContribution.toLocaleString()}) plus selected penalty (${penaltyIncluded.toLocaleString()}).` }, { status: 400 });
  }
  const applicableSet = new Set(applicableMonths);

  const submissionId = crypto.randomUUID();
  const now = new Date();
  const items = await prisma.$transaction(months.map((month) => prisma.contribution.create({
    data: {
      groupId: admin.groupId,
      memberId: member.id,
      submissionId,
      month,
      amount: member.group.monthlyShare,
      penaltyIncluded: penaltyIncluded > 0 && applicableSet.has(month) ? (penaltyByMonth.get(month) ?? configuredPenalty) : 0,
      method: "CASH",
      note: body.note ? String(body.note).trim() : "Recorded by treasurer on behalf of member.",
      proofUrl: body.proofUrl ? String(body.proofUrl) : undefined,
      paymentDate,
      status: "APPROVED",
      submittedAt: now,
      reviewedAt: now,
      reviewedById: admin.id,
    },
  })));

  if (penaltyIncluded > 0) {
    await prisma.penalty.updateMany({ where: { memberId: member.id, month: { in: applicableMonths }, status: "UNPAID" }, data: { status: "PAID", paidAt: now } });
  }

  await prisma.notification.create({ data: { groupId: admin.groupId, memberId: member.id, title: "Payment recorded by treasurer", message: `A payment of ${amount.toLocaleString()} ${member.group.currency} was recorded on your behalf.` } });
  await audit({ groupId: admin.groupId, memberId: admin.id, action: "RECORD_ON_BEHALF", entity: "ContributionSubmission", entityId: submissionId, newValue: { memberId: member.id, months, amount, penaltyIncluded } });

  return NextResponse.json({ ok: true, submissionId, items }, { status: 201 });
}
