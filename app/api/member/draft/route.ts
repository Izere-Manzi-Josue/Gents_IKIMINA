import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionMember } from "@/lib/session";

export async function GET() {
  const member = await getSessionMember();
  if (!member || member.role !== "MEMBER") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await (prisma as any).contributionDraft.deleteMany({ where: { expiresAt: { lte: new Date() } } });
  const draft = await (prisma as any).contributionDraft.findUnique({ where: { memberId: member.id } });
  if (!draft || draft.expiresAt <= new Date()) return NextResponse.json({ draft: null });
  return NextResponse.json({ draft: draft.data, expiresAt: draft.expiresAt });
}

export async function POST(req: Request) {
  const member = await getSessionMember();
  if (!member || member.role !== "MEMBER") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const data = await req.json().catch(() => null);
  if (!data || typeof data !== "object" || !Array.isArray(data.months) || data.months.length > 24 || data.months.some((x: unknown) => typeof x !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(x))) return NextResponse.json({ error: "Draft data is invalid." }, { status: 400 });
  const allowed = { months: data.months, includePenalty: Boolean(data.includePenalty), paymentDate: String(data.paymentDate ?? ""), method: String(data.method ?? "MOBILE_MONEY"), reference: String(data.reference ?? "").slice(0, 120), note: String(data.note ?? "").slice(0, 1000), proofUrl: String(data.proofUrl ?? "") };
  const expiresAt = new Date(Date.now() + 6 * 60 * 60 * 1000);
  await (prisma as any).contributionDraft.upsert({ where: { memberId: member.id }, create: { memberId: member.id, groupId: member.groupId, data: allowed, expiresAt }, update: { groupId: member.groupId, data: allowed, expiresAt } });
  return NextResponse.json({ ok: true, expiresAt });
}

export async function DELETE() {
  const member = await getSessionMember();
  if (!member || member.role !== "MEMBER") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await (prisma as any).contributionDraft.deleteMany({ where: { memberId: member.id } });
  return NextResponse.json({ ok: true });
}
