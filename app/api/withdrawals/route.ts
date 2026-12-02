import { NextResponse } from "next/server";
import { getSessionMember } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
export async function GET() {
  const admin = await getSessionMember();
  if (!admin || admin.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return NextResponse.json(await prisma.withdrawal.findMany({ where: { groupId: admin.groupId }, orderBy: { date: "desc" } }));
}
export async function POST(req: Request) {
  const admin = await getSessionMember();
  if (!admin || admin.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const amount = Number(body.amount);
  const beneficiary = String(body.beneficiary ?? "").trim();
  const description = String(body.description ?? "").trim();
  const category = String(body.category ?? "OTHER");
  const date = new Date(body.date || new Date());
  const documentUrl = typeof body.documentUrl === "string" ? body.documentUrl.trim() : "";
  if (!Number.isSafeInteger(amount) || amount <= 0 || !beneficiary || beneficiary.length > 150 || !description || description.length > 1000) return NextResponse.json({ error: "Enter a valid amount, beneficiary and description." }, { status: 400 });
  if (Number.isNaN(date.getTime())) return NextResponse.json({ error: "Enter a valid withdrawal date." }, { status: 400 });
  if (!["INVESTMENT", "OPERATIONAL_EXPENSE", "EMERGENCY_FUND", "MEMBER_REFUND", "OTHER"].includes(category)) return NextResponse.json({ error: "Invalid withdrawal category." }, { status: 400 });
  if (documentUrl) {
    const proofId = documentUrl.match(/^\/api\/proofs\/([a-zA-Z0-9_-]+)(?:\?|$)/)?.[1];
    if (!proofId || !await (prisma as any).proofAsset.findFirst({ where: { id: proofId, groupId: admin.groupId, expiresAt: { gt: new Date() } }, select: { id: true } })) return NextResponse.json({ error: "Supporting document is invalid or expired." }, { status: 400 });
  }
  const withdrawal = await prisma.withdrawal.create({ data: { groupId: admin.groupId, amount, date, beneficiary, description, category: category as "INVESTMENT" | "OPERATIONAL_EXPENSE" | "EMERGENCY_FUND" | "MEMBER_REFUND" | "OTHER", supportingDocUrl: documentUrl || null, createdById: admin.id } });
  await audit({ groupId: admin.groupId, memberId: admin.id, action: "CREATE", entity: "Withdrawal", entityId: withdrawal.id, newValue: withdrawal });
  return NextResponse.json(withdrawal, { status: 201 });
}
