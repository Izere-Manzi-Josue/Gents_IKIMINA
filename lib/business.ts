import { prisma } from "@/lib/prisma";
import { monthsBetween, monthKey } from "@/lib/format";

export async function expectedMonths(
  member: { dateJoined: Date },
  group: { dueDay: number },
) {
  const start = new Date(member.dateJoined);
  const today = new Date();

  const end =
    today.getDate() >= group.dueDay
      ? new Date(today.getFullYear(), today.getMonth(), 1)
      : new Date(today.getFullYear(), today.getMonth() - 1, 1);

  return monthsBetween(new Date(start.getFullYear(), start.getMonth(), 1), end);
}

export async function calculateMemberStanding(memberId: string) {
  const member = await prisma.member.findUniqueOrThrow({
    where: { id: memberId },
    include: { group: true },
  });

  const months = await expectedMonths(member, member.group);

  const approved = await prisma.contribution.findMany({
    where: {
      memberId,
      status: "APPROVED",
    },
    select: {
      month: true,
      amount: true,
      penaltyIncluded: true,
    },
  });

  const covered = new Set(approved.map((x) => x.month));

  const missing = months.filter((month) => !covered.has(month));

  const penalties = await prisma.penalty.findMany({
    where: {
      memberId,
    },
  });

  const approvedContribution = approved.reduce(
    (sum, contribution) => sum + contribution.amount,
    0,
  );

  const pending = await prisma.contribution.aggregate({
    where: {
      memberId,
      status: "PENDING",
    },
    _sum: {
      amount: true,
    },
  });

  return {
    member,
    months,
    covered: [...covered],
    missing,

    totalShares: approved.length,

    totalContributed: approvedContribution,

    pendingContribution: pending._sum.amount ?? 0,

    penaltiesGenerated: penalties.reduce(
      (sum, penalty) => sum + penalty.amount,
      0,
    ),

    penaltiesPaid: penalties
      .filter((penalty) => penalty.status === "PAID")
      .reduce((sum, penalty) => sum + penalty.amount, 0),

    penaltiesUnpaid: penalties
      .filter((penalty) => penalty.status === "UNPAID")
      .reduce((sum, penalty) => sum + penalty.amount, 0),

    penalties,
  };
}

/**
 * Generate penalties for active members who have not
 * covered an expected contribution month.
 *
 * Duplicate penalties are safely ignored because
 * Penalty has a unique constraint on:
 *
 *   memberId + month
 */
export async function generatePenalties(groupId: string) {
  const group = await prisma.group.findUniqueOrThrow({
    where: {
      id: groupId,
    },
    include: {
      members: true,
    },
  });

  const now = new Date();

  // Do not generate penalties before the monthly due day.
  if (now.getDate() < group.dueDay) {
    return 0;
  }

  let count = 0;

  const activeMembers = group.members.filter(
    (member) => member.status === "ACTIVE",
  );

  for (const member of activeMembers) {
    const months = await expectedMonths(member, group);

    const approved = await prisma.contribution.findMany({
      where: {
        memberId: member.id,
        status: "APPROVED",
      },
      select: {
        month: true,
      },
    });

    const covered = new Set(approved.map((contribution) => contribution.month));

    for (const month of months) {
      // A new member is not penalized for the month in which they joined.
      const joinedMonth = monthKey(member.dateJoined);
      if (month === joinedMonth) continue;

      // The member has already covered this month.
      if (covered.has(month)) {
        continue;
      }

      /*
       * Instead of:
       *
       * findUnique()
       * then create()
       *
       * use createMany + skipDuplicates.
       *
       * This prevents a race condition when two dashboard
       * requests try to generate the same penalty at the
       * same time.
       */
      const result = await prisma.penalty.createMany({
        data: [
          {
            groupId,
            memberId: member.id,
            month,
            amount: group.penaltyAmount,
          },
        ],
        skipDuplicates: true,
      });

      count += result.count;
    }
  }

  return count;
}

export async function groupBalance(groupId: string) {
  const contributions = await prisma.contribution.aggregate({
    where: {
      groupId,
      status: "APPROVED",
    },
    _sum: {
      amount: true,
      penaltyIncluded: true,
    },
  });

  const withdrawals = await prisma.withdrawal.aggregate({
    where: {
      groupId,
    },
    _sum: {
      amount: true,
    },
  });

  const approvedContributions =
    (contributions._sum.amount ?? 0) +
    (contributions._sum.penaltyIncluded ?? 0);

  return approvedContributions - (withdrawals._sum.amount ?? 0);
}
