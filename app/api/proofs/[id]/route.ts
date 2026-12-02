import { NextResponse } from "next/server";
import { getSessionMember } from "@/lib/session";
import { prisma } from "@/lib/prisma";
export const runtime = "nodejs";
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const member = await getSessionMember();
  if (!member) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const asset = await (prisma as any).proofAsset.findFirst({ where: { id, groupId: member.groupId, ...(member.role === "ADMIN" ? {} : { memberId: member.id }), expiresAt: { gt: new Date() } }, select: { data: true, mimeType: true, fileName: true } });
  if (!asset) return NextResponse.json({ error: "Proof not found or expired." }, { status: 404 });
  return new Response(new Uint8Array(asset.data), { headers: { "Content-Type": asset.mimeType, "Content-Disposition": `inline; filename="${asset.fileName.replace(/[\r\n"\\]/g, "_")}"`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}
