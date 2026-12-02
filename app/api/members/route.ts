import { NextResponse } from "next/server";
import { getSessionMember } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import { resetToken } from "@/lib/auth";
import { sendMemberInvite } from "@/lib/email";
import { inviteWhatsAppMessage, sendWhatsAppMessage } from "@/lib/messaging";

export async function GET() {
  const admin = await getSessionMember();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (admin.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  return NextResponse.json(
    await prisma.member.findMany({
      where: { groupId: admin.groupId, role: "MEMBER" },
      orderBy: { memberNumber: "asc" },
    }),
  );
}

export async function POST(req: Request) {
  const admin = await getSessionMember();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const name = String(body.name ?? "").trim();
  const phone = String(body.phone ?? "").trim();
  const email = body.email ? String(body.email).trim().toLowerCase() : null;

  if (!name || !phone) {
    return NextResponse.json({ error: "Full name and phone are required." }, { status: 400 });
  }

  if (email && !/^\S+@\S+\.\S+$/.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const existingPhone = await prisma.member.findUnique({ where: { phone } });
  if (existingPhone) {
    return NextResponse.json({ error: "A member with this phone number already exists." }, { status: 409 });
  }

  const max = await prisma.member.aggregate({
    where: { groupId: admin.groupId },
    _max: { memberNumber: true },
  });

  const memberNumber = (max._max.memberNumber ?? 0) + 1;
  const token = await resetToken();
  const setupUrl = `${new URL(req.url).origin}/create-password?token=${encodeURIComponent(token)}`;

  const member = await prisma.member.create({
    data: {
      groupId: admin.groupId,
      memberNumber,
      name,
      email,
      phone,
      passwordHash: null,
      resetToken: token,
      resetTokenExpiry: new Date(Date.now() + 48 * 60 * 60 * 1000),
    },
  });

  const [invite, whatsapp] = await Promise.all([
    email
      ? sendMemberInvite({ to: email, name, memberNumber, setupUrl })
      : Promise.resolve({ sent: false as const, reason: "NO_EMAIL" as const }),
    sendWhatsAppMessage({ to: phone, message: inviteWhatsAppMessage({ name, memberNumber, setupUrl }) }),
  ]);

  await audit({
    groupId: admin.groupId,
    memberId: admin.id,
    action: "CREATE",
    entity: "Member",
    entityId: member.id,
    newValue: { id: member.id, name, email, phone, memberNumber },
  });

  return NextResponse.json(
    {
      id: member.id,
      memberNumber: member.memberNumber,
      name: member.name,
      email: member.email,
      inviteSent: invite.sent,
      inviteReason: "reason" in invite ? invite.reason : null,
      whatsappSent: whatsapp.sent,
      setupUrl,
    },
    { status: 201 },
  );
}
