import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { resetToken } from "@/lib/auth";
import { sendPasswordResetEmail } from "@/lib/email";

export async function POST(req: Request) {
  const { email } = await req.json();

  if (typeof email !== "string") {
    return NextResponse.json({ error: "Enter your email or phone number." }, { status: 400 });
  }

  const value = email.trim();
  if (!value) {
    return NextResponse.json({ error: "Enter your email or phone number." }, { status: 400 });
  }

  const members = await prisma.member.findMany({
    where: {
      OR: [
        { email: value.toLowerCase() },
        { phone: value },
      ],
      status: { in: ["ACTIVE", "SUSPENDED"] },
    },
    select: { id: true, name: true, email: true },
  });

  if (!members.length) {
    return NextResponse.json(
      { error: "No registered account was found for that email or phone number." },
      { status: 404 },
    );
  }

  if (members.length > 1) {
    return NextResponse.json(
      { error: "Multiple accounts use this email. Use the phone number for the account you want to recover." },
      { status: 409 },
    );
  }

  const member = members[0];
  if (!member.email) return NextResponse.json({ error: "No email address is linked to this account. Please contact the treasurer to update your contact details." }, { status: 400 });
  const token = await resetToken();

  await prisma.member.update({
    where: { id: member.id },
    data: {
      resetToken: token,
      resetTokenExpiry: new Date(Date.now() + 60 * 60 * 1000),
    },
  });

  const url = `${new URL(req.url).origin}/reset-password?token=${encodeURIComponent(token)}`;
  const sent = member.email
    ? await sendPasswordResetEmail({ to: member.email, name: member.name, resetUrl: url })
    : { sent: false as const };

  if (!sent.sent && process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Email delivery is not configured. Set RESEND_API_KEY and EMAIL_FROM to enable password reset emails." }, { status: 503 });
  }
  return NextResponse.json({
    ok: true,
    message: sent.sent ? "Password reset instructions have been sent to your email." : "Email delivery is not configured in this development environment. Use the secure reset link below.",
    developmentResetUrl: process.env.NODE_ENV !== "production" ? url : undefined,
  });
}
