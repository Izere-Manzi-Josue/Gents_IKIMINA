import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getSessionMember } from "@/lib/session";
import { audit } from "@/lib/audit";
import { generatePenalties } from "@/lib/business";

export async function GET() {
  const m = await getSessionMember();
  if (!m) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const where = m.role === "ADMIN" ? { groupId: m.groupId } : { memberId: m.id };
  return NextResponse.json(
    await prisma.contribution.findMany({
      where,
      include: { member: { select: { id: true, name: true, memberNumber: true, group: { select: { currency: true } } } } },
      orderBy: { submittedAt: "desc" },
    }),
  );
}

export async function POST(req: Request) {
  const m = await getSessionMember();
  if (!m || m.role !== "MEMBER") return NextResponse.json({ error: "Members only" }, { status: 403 });

  await generatePenalties(m.groupId);
  const body = await req.json();
  const rawMonths: unknown[] = Array.isArray(body.months) ? body.months : [];
  const months = [...new Set(rawMonths.map(String).map((month) => month.trim()))];
  const amount = Number(body.amount);
  const penalty = Number(body.penaltyIncluded || 0);
  const proofUrl = typeof body.proofUrl === "string" ? body.proofUrl.trim() : "";
  if (proofUrl) {
    const proofId = proofUrl.match(/^\/api\/proofs\/([a-zA-Z0-9_-]+)(?:\?|$)/)?.[1];
    if (!proofId) return NextResponse.json({ error: "Payment proof must be uploaded through the secure upload form." }, { status: 400 });
    const proof = await (prisma as any).proofAsset.findFirst({ where: { id: proofId, groupId: m.groupId, memberId: m.id, expiresAt: { gt: new Date() } }, select: { id: true } });
    if (!proof) return NextResponse.json({ error: "Payment proof is missing, expired, or does not belong to your account." }, { status: 400 });
  }

  if (!months.length) return NextResponse.json({ error: "Select at least one month." }, { status: 400 });
  if (months.length !== rawMonths.length || months.some((month) => !/^\d{4}-(0[1-9]|1[0-2])$/.test(month))) {
    return NextResponse.json({ error: "Months must be unique and use YYYY-MM format." }, { status: 400 });
  }

  if (!Number.isInteger(amount) || amount !== m.group.monthlyShare * months.length) {
    return NextResponse.json({ error: "Contribution amount does not match selected months." }, { status: 400 });
  }
  if (!Number.isInteger(penalty) || penalty < 0) return NextResponse.json({ error: "Invalid penalty amount." }, { status: 400 });
  if (!["MOBILE_MONEY", "BANK", "CASH"].includes(String(body.method || "MOBILE_MONEY"))) {
    return NextResponse.json({ error: "Invalid payment method." }, { status: 400 });
  }

  const duePenalties = await prisma.penalty.findMany({
    where: { memberId: m.id, month: { in: months }, status: "UNPAID" },
    select: { month: true, amount: true },
  });

  // Enforce the same due-date rule on the server as the member dashboard.
  // A month is chargeable only after its due day has arrived, and the joining
  // month itself is exempt. Future months never incur a penalty.
  const dateParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Kigali", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const currentYear = Number(dateParts.find((part) => part.type === "year")?.value);
  const currentMonth = Number(dateParts.find((part) => part.type === "month")?.value);
  const currentDay = Number(dateParts.find((part) => part.type === "day")?.value);
  const currentKey = `${currentYear}-${String(currentMonth).padStart(2, "0")}`;
  const applicableMonths = months.filter((month) =>
    month < currentKey || (month === currentKey && currentDay >= m.group.dueDay)
  );

  // Ensure every overdue selected month has a penalty ledger row before
  // validating and recording the payment.
  if (applicableMonths.length) {
    await prisma.penalty.createMany({
      data: applicableMonths.map((month) => ({
        groupId: m.groupId, memberId: m.id, month,
        amount: m.group.penaltyAmount || Math.round(m.group.monthlyShare * m.group.penaltyPercent / 100) || 2000,
      })),
      skipDuplicates: true,
    });
  }

  const applicableSet = new Set(applicableMonths);
  const penaltyByMonth = new Map(duePenalties.map((row) => [row.month, row.amount]));
  const refreshedPenalties = await prisma.penalty.findMany({
    where: { memberId: m.id, month: { in: applicableMonths }, status: "UNPAID" },
    select: { month: true, amount: true },
  });
  for (const row of refreshedPenalties) penaltyByMonth.set(row.month, row.amount);
  const configuredPenalty = m.group.penaltyAmount || Math.round(m.group.monthlyShare * m.group.penaltyPercent / 100) || 2000;
  const expectedPenalty = applicableMonths.reduce(
    (sum, month) => sum + (penaltyByMonth.get(month) ?? configuredPenalty), 0,
  );

  if (penalty !== 0 && penalty !== expectedPenalty) {
    return NextResponse.json({ error: `Penalty must equal the configured penalty for overdue selected months (${expectedPenalty}).` }, { status: 400 });
  }

  const paymentDate = new Date(body.paymentDate || new Date());
  if (Number.isNaN(paymentDate.getTime())) return NextResponse.json({ error: "Invalid payment date." }, { status: 400 });

  const existing = await prisma.contribution.findMany({
    where: { memberId: m.id, month: { in: months }, status: { in: ["PENDING", "APPROVED"] } },
    select: { month: true, status: true },
  });
  if (existing.length) return NextResponse.json({ error: `A contribution already exists for ${existing.map((x) => x.month).join(", ")}.` }, { status: 409 });

  const submissionId = crypto.randomUUID();
  const items = await prisma.$transaction(
    months.map((month) =>
      prisma.contribution.create({
        data: {
          groupId: m.groupId,
          memberId: m.id,
          submissionId,
          month,
          amount: m.group.monthlyShare,
          penaltyIncluded: penalty > 0 && applicableSet.has(month)
            ? (penaltyByMonth.get(month) ?? configuredPenalty)
            : 0,
          method: String(body.method || "MOBILE_MONEY") as "MOBILE_MONEY" | "BANK" | "CASH",
          reference: body.reference ? String(body.reference).trim() : undefined,
          note: body.note ? String(body.note).trim() : undefined,
          proofUrl,
          paymentDate,
        },
      }),
    ),
  );

  await audit({ groupId: m.groupId, memberId: m.id, action: "CREATE", entity: "ContributionSubmission", entityId: submissionId, newValue: { months, amount, penalty } });
  return NextResponse.json({ submissionId, items }, { status: 201 });
}
