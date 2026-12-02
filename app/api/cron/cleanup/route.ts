import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
export async function GET(req: Request) {
  const auth = req.headers.get("authorization");
  if (process.env.CRON_SECRET && auth !== `Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const now = new Date();
  const [proofs, drafts] = await Promise.all([(prisma as any).proofAsset.deleteMany({ where: { expiresAt: { lte: now } } }), (prisma as any).contributionDraft.deleteMany({ where: { expiresAt: { lte: now } } })]);
  return NextResponse.json({ ok: true, expiredProofsDeleted: proofs.count, expiredDraftsDeleted: drafts.count });
}
