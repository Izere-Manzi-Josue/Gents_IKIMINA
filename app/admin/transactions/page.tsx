import { getSessionMember } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import TransactionsClient from "@/components/admin/TransactionsClient";


export default async function Transactions() {
  const admin = await getSessionMember();

  if (!admin) return null;

  const [contributions, withdrawals] = await Promise.all([
    prisma.contribution.findMany({
      where: {
        groupId: admin.groupId,
      },
      include: {
        member: true,
      },
      orderBy: {
        submittedAt: "desc",
      },
      take: 200,
    }),

    prisma.withdrawal.findMany({
      where: {
        groupId: admin.groupId,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 200,
    }),
  ]);

  const transactions = [
    ...contributions.map((r) => ({
      id: r.id,
      submissionId: r.submissionId,
      date: r.paymentDate,
      member: r.member.name,
      memberNumber: r.member.memberNumber,
      type: "CONTRIBUTION" as const,
      amount: r.amount + r.penaltyIncluded,
      detail: r.month,
      status: r.status,
      proofUrl: r.proofUrl,
      method: r.method,
      reference: r.reference,
      paymentDate: r.paymentDate,
      note: r.note,
    })),

    ...withdrawals.map((r) => ({
      id: r.id,
      date: r.createdAt,
      member: "Group withdrawal",
      memberNumber: null,
      type: "WITHDRAWAL" as const,
      amount: r.amount,
      detail: r.description || r.category.replaceAll("_", " "),
      status: "APPROVED",
      proofUrl: r.supportingDocUrl,
      beneficiary: r.beneficiary,
      category: r.category,
      description: r.description,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <TransactionsClient
      transactions={transactions}
      currency={admin.group.currency}
    />
  );
}
