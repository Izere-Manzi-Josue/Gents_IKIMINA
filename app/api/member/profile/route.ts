import { NextResponse } from "next/server";
import { getSessionMember } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import { hashPassword, verifyPassword } from "@/lib/auth";

export async function PATCH(req: Request) {
  const member = await getSessionMember();
  if (!member) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (member.role !== "MEMBER") return NextResponse.json({ error: "Member account only." }, { status: 403 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const phone = String(body.phone ?? "").trim();
  const currentPassword = String(body.currentPassword ?? "");
  const newPassword = String(body.newPassword ?? "");
  if (!name || name.length > 100) return NextResponse.json({ error: "Enter a valid name (1–100 characters)." }, { status: 400 });
  if (!/^\+?[0-9\s()-]{7,20}$/.test(phone)) return NextResponse.json({ error: "Enter a valid phone number." }, { status: 400 });
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  if (newPassword && newPassword.length < 8) return NextResponse.json({ error: "New password must contain at least 8 characters." }, { status: 400 });
  if (newPassword && !(await verifyPassword(currentPassword, member.passwordHash))) return NextResponse.json({ error: "Your current password is incorrect." }, { status: 400 });
  try {
    const duplicate = await prisma.member.findFirst({ where: { id: { not: member.id }, OR: [{ phone }, ...(email ? [{ email }] : [])] }, select: { id: true } });
    if (duplicate) return NextResponse.json({ error: "That email or phone number is already used by another account." }, { status: 409 });
    const updated = await prisma.member.update({ where: { id: member.id }, data: { name, email: email || null, phone, ...(newPassword ? { passwordHash: await hashPassword(newPassword) } : {}) }, select: { id: true, name: true, email: true, phone: true } });
    await audit({ groupId: member.groupId, memberId: member.id, action: "UPDATE", entity: "MemberProfile", entityId: member.id, newValue: updated });
    return NextResponse.json({ ok: true, member: updated });
  } catch (error) {
    console.error("Profile update failed", error);
    return NextResponse.json({ error: "Could not update account details." }, { status: 500 });
  }
}
