import { NextResponse } from "next/server";
import { getSessionMember } from "@/lib/session";
import { calculateMemberStanding, generatePenalties } from "@/lib/business";
import { monthLabel } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const member = await getSessionMember();

  if (!member) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await generatePenalties(member.groupId);

  const standing = await calculateMemberStanding(member.id);
  const rows = await prisma.contribution.findMany({
    where: {
      memberId: member.id,
      status: { in: ["PENDING", "APPROVED"] },
    },
    select: { month: true, status: true },
  });

  const paid = new Set(
    rows.filter((row) => row.status === "APPROVED").map((row) => row.month),
  );
  const pending = new Set(
    rows.filter((row) => row.status === "PENDING").map((row) => row.month),
  );

  const penalties = Object.fromEntries(
    standing.penalties
      .filter((penalty) => penalty.status === "UNPAID")
      .map((penalty) => [penalty.month, penalty.amount]),
  );

  return NextResponse.json({
    group: {
      monthlyShare: member.group.monthlyShare,
      penaltyAmount: member.group.penaltyAmount,
      penaltyPercent: member.group.penaltyPercent,
      dueDay: member.group.dueDay,
      currency: member.group.currency,
    },
    missing: standing.missing,
    availableMonths: rows
      .map((row) => row.month)
      .sort()
      .map((key) => ({
        key,
        label: monthLabel(key),
        paid: paid.has(key),
        pending: pending.has(key),
      })),
    joinMonth: `${member.dateJoined.getFullYear()}-${String(member.dateJoined.getMonth() + 1).padStart(2, "0")}`,
    penalties,
  });
}
