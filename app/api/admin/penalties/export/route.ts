import { NextResponse } from "next/server";
import { getSessionMember } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const admin = await getSessionMember();
  if (!admin || admin.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const rows = await prisma.penalty.findMany({
    where: { groupId: admin.groupId },
    include: { member: true },
    orderBy: { generatedAt: "desc" },
  });

  const csv = [
    "Member,Member Number,Month,Reason,Amount,Status,Generated",
    ...rows.map((row) => [
      row.member.name,
      row.member.memberNumber,
      row.month,
      row.status === "PAID" ? "Late contribution" : "Missed contribution",
      row.amount,
      row.status,
      row.generatedAt.toISOString(),
    ].map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")),
  ].join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": "attachment; filename=penalties.csv",
    },
  });
}
