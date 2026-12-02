import { NextResponse } from "next/server";
import { getSessionMember } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { resetToken } from "@/lib/auth";
import { sendMemberInvite } from "@/lib/email";
import { inviteWhatsAppMessage, sendWhatsAppMessage } from "@/lib/messaging";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await getSessionMember();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const member = await prisma.member.findFirst({
    where: { id, groupId: admin.groupId, role: "MEMBER" },
  });

  if (!member) {
    return NextResponse.json({ error: "Member not found." }, { status: 404 });
  }

  const token = await resetToken();
  const setupUrl = `${new URL(req.url).origin}/create-password?token=${encodeURIComponent(token)}`;

  await prisma.member.update({
    where: { id: member.id },
    data: {
      resetToken: token,
      resetTokenExpiry: new Date(Date.now() + 48 * 60 * 60 * 1000),
    },
  });

  const [result, whatsapp] = await Promise.all([
    member.email
      ? sendMemberInvite({ to: member.email, name: member.name, memberNumber: member.memberNumber, setupUrl })
      : Promise.resolve({ sent: false as const, reason: "NO_EMAIL" as const }),
    sendWhatsAppMessage({ to: member.phone, message: inviteWhatsAppMessage({ name: member.name, memberNumber: member.memberNumber, setupUrl }) }),
  ]);

  return NextResponse.json({
    ok: true,
    inviteSent: result.sent,
    whatsappSent: whatsapp.sent,
    setupUrl,
    email: member.email,
    deliveryMessage: result.sent || whatsapp.sent ? "Invitation delivery attempted." : "No email or WhatsApp provider is configured; share the secure link below.",
  });
}
