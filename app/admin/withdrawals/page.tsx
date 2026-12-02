import { getSessionMember } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import WithdrawalsClient from "./WithdrawalsClient";


export default async function WithdrawalsPage() {
  const admin = await getSessionMember();

  if (!admin) {
    return null;
  }

  const rows = await prisma.withdrawal.findMany({
    where: {
      groupId: admin.groupId,
    },
    orderBy: {
      date: "desc",
    },
  });

  const contributions = await prisma.contribution.aggregate({
    where: {
      groupId: admin.groupId,
      status: "APPROVED",
    },
    _sum: {
      amount: true,
    },
  });

  const withdrawalTotal = await prisma.withdrawal.aggregate({
    where: {
      groupId: admin.groupId,
    },
    _sum: {
      amount: true,
    },
  });

  const totalContributions = contributions._sum.amount ?? 0;
  const totalWithdrawals = withdrawalTotal._sum.amount ?? 0;

  const currentFund = Math.max(totalContributions - totalWithdrawals, 0);

  /*

* Convert Prisma Date objects into strings before passing
* them to the Client Component.
  */
  const initialRows = rows.map((row) => ({
    id: row.id,
    date: row.date.toISOString(),
    beneficiary: row.beneficiary,
    category: row.category,
    amount: row.amount,
    description: row.description,
  }));

  return (
    <WithdrawalsClient
      initialRows={initialRows}
      currentFund={currentFund}
      currency={admin.group.currency}
    />
  );
}
