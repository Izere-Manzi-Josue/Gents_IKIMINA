import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionMember } from "@/lib/session";
import { audit } from "@/lib/audit";
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionMember();
  if (!admin || admin.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const type = new URL(req.url).searchParams.get("type");
  if (type === "CONTRIBUTION") {
    const row = await prisma.contribution.findFirst({ where: { id, groupId: admin.groupId } });
    if (!row) return NextResponse.json({ error: "Transaction not found." }, { status: 404 });
    const rows = await prisma.contribution.findMany({ where: { submissionId: row.submissionId, groupId: admin.groupId } });
    await prisma.$transaction(async (tx) => {
      for (const item of rows) if (item.penaltyIncluded > 0) await tx.penalty.updateMany({ where: { memberId: item.memberId, month: item.month, status: "PAID" }, data: { status: "UNPAID", paidAt: null } });
      await tx.contribution.deleteMany({ where: { submissionId: row.submissionId, groupId: admin.groupId } });
      const proofId = row.proofUrl?.match(/^\/api\/proofs\/([a-zA-Z0-9_-]+)/)?.[1];
      if (proofId) await (tx as any).proofAsset.deleteMany({ where: { id: proofId, groupId: admin.groupId } });
    });
    await audit({ groupId: admin.groupId, memberId: admin.id, action: "DELETE", entity: "ContributionSubmission", entityId: row.submissionId, previousValue: rows });
  } else if (type === "WITHDRAWAL") {
    const row = await prisma.withdrawal.findFirst({ where: { id, groupId: admin.groupId } });
    if (!row) return NextResponse.json({ error: "Transaction not found." }, { status: 404 });
    await prisma.withdrawal.delete({ where: { id } });
    const proofId = row.supportingDocUrl?.match(/^\/api\/proofs\/([a-zA-Z0-9_-]+)/)?.[1];
    if (proofId) await (prisma as any).proofAsset.deleteMany({ where: { id: proofId, groupId: admin.groupId } });
    await audit({ groupId: admin.groupId, memberId: admin.id, action: "DELETE", entity: "Withdrawal", entityId: id, previousValue: row });
  } else return NextResponse.json({ error: "Invalid transaction type." }, { status: 400 });
  return NextResponse.json({ ok: true });
}
