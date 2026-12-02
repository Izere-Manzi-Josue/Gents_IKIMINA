import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession, verifyPassword } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();

    if (typeof email !== "string" || typeof password !== "string") {
      return NextResponse.json(
        { error: "Email/phone and password are required." },
        { status: 400 },
      );
    }

    const value = email.trim();
    const q = value.toLowerCase();

    const candidates = await prisma.member.findMany({
      where: {
        OR: [{ email: q }, { phone: value }],
        status: "ACTIVE",
      },
      orderBy: { role: "asc" },
    });

    let member = null;

    for (const candidate of candidates) {
      if (await verifyPassword(password, candidate.passwordHash)) {
        member = candidate;
        break;
      }
    }

    if (!member) {
      return NextResponse.json(
        { error: "The email/phone or password is incorrect." },
        { status: 401 },
      );
    }

    await createSession(member.id);

    return NextResponse.json({
      role: member.role,
      redirectTo: member.role === "ADMIN" ? "/admin" : "/member/dashboard",
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Unable to sign in." },
      { status: 500 },
    );
  }
}
