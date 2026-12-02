import { NextResponse } from "next/server";
import { getSessionMember } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import { notifyMemberChannels } from "@/lib/messaging";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await getSessionMember();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const reason = String(body.reason ?? "REVIEW_REQUIRED");
  const message = String(body.message ?? "Please review your contribution details.").trim();

  const rows = await prisma.contribution.findMany({
    where: { submissionId: id, groupId: admin.groupId },
    select: { groupId: true, memberId: true, amount: true },
  });

  if (!rows.length) {
    return NextResponse.json({ error: "Submission not found." }, { status: 404 });
  }

  const memberIds = [...new Set(rows.map((row) => row.memberId))];

  const members = await prisma.member.findMany({ where: { id: { in: memberIds }, groupId: admin.groupId }, select: { id: true, name: true, email: true, phone: true } });
  await prisma.notification.createMany({ data: members.map((member) => ({ groupId: admin.groupId, memberId: member.id, title: "Contribution needs attention", message })) });
  await Promise.allSettled(members.map((member) => notifyMemberChannels({
    member,
    subject: "IKIMINA contribution needs attention",
    message: `IKIMINA: ${message}`,
    html: `<div style="font-family:Arial,sans-serif;color:#29251f"><h2>IKIMINA contribution needs attention</h2><p>${message}</p></div>`,
  })));

  await audit({
    groupId: admin.groupId,
    memberId: admin.id,
    action: "FLAG",
    entity: "ContributionSubmission",
    entityId: id,
    newValue: { reason, message },
  });

  return NextResponse.json({ ok: true });
}
