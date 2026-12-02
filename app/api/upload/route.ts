import { NextResponse } from "next/server";
import { getSessionMember } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
const allowed = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);
export async function POST(req: Request) {
  const member = await getSessionMember();
  if (!member) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "File is required." }, { status: 400 });
  if (!allowed.has(file.type)) return NextResponse.json({ error: "Only JPG, PNG, WebP and PDF files are accepted." }, { status: 400 });
  if (file.size < 1 || file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "File must be smaller than 5 MB." }, { status: 400 });
  await (prisma as any).proofAsset.deleteMany({ where: { expiresAt: { lte: new Date() } } });
  const bytes = Buffer.from(await file.arrayBuffer());
  const isValidSignature = file.type === "image/jpeg" ? bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))
    : file.type === "image/png" ? bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    : file.type === "image/webp" ? bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP"
    : bytes.subarray(0, 5).toString("ascii") === "%PDF-";
  if (!isValidSignature) return NextResponse.json({ error: "The uploaded file content does not match its file type." }, { status: 400 });
  const expiresAt = new Date(); expiresAt.setMonth(expiresAt.getMonth() + 6);
  const asset = await (prisma as any).proofAsset.create({ data: { groupId: member.groupId, memberId: member.id, fileName: file.name.slice(0, 180), mimeType: file.type, data: bytes, expiresAt }, select: { id: true, mimeType: true, expiresAt: true } });
  return NextResponse.json({ url: `/api/proofs/${asset.id}${asset.mimeType.startsWith("image/") ? "?type=image" : ""}`, mimeType: asset.mimeType, expiresAt: asset.expiresAt }, { status: 201 });
}
