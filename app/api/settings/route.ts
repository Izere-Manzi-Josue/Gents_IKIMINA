import { NextResponse } from "next/server";
import { getSessionMember } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import { hashPassword } from "@/lib/auth";

export async function GET() {
  const admin = await getSessionMember();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (admin.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const currentAdmin = await prisma.member.findUnique({
    where: { id: admin.id },
    select: { email: true },
  });
  return NextResponse.json({ group: admin.group, adminEmail: currentAdmin?.email ?? "" });
}

export async function PATCH(req: Request) {
  const admin = await getSessionMember();
  if (!admin || admin.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const b = await req.json();
  const monthlyShare = Number(b.monthlyShare);
  const penaltyPercent = Number(b.penaltyPercent);
  const dueDay = Number(b.dueDay);
  const penaltyAmount = Math.round(monthlyShare * (penaltyPercent / 100));
  const adminEmail = String(b.adminEmail ?? "").trim().toLowerCase();
  const adminPassword = String(b.adminPassword ?? "");

  if (!String(b.name ?? "").trim()) return NextResponse.json({ error: "Group name is required." }, { status: 400 });
  if (!Number.isInteger(monthlyShare) || monthlyShare <= 0) return NextResponse.json({ error: "Monthly share must be greater than 0." }, { status: 400 });
  if (!Number.isFinite(penaltyPercent) || penaltyPercent < 0 || penaltyPercent > 100) return NextResponse.json({ error: "Penalty rate must be between 0% and 100%." }, { status: 400 });
  if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 28) return NextResponse.json({ error: "Due day must be between 1 and 28." }, { status: 400 });
  if (adminEmail && !/^\S+@\S+\.\S+$/.test(adminEmail)) return NextResponse.json({ error: "Enter a valid admin email." }, { status: 400 });
  if (adminPassword && adminPassword.length < 8) return NextResponse.json({ error: "Admin password must be at least 8 characters." }, { status: 400 });

  const old = admin.group;
  const group = await prisma.group.update({
    where: { id: admin.groupId },
    data: {
      name: String(b.name).trim(),
      monthlyShare,
      penaltyAmount,
      penaltyPercent,
      dueDay,
      currency: String(b.currency || "RWF"),
      timezone: String(b.timezone || "Africa/Kigali"),
    },
  });

  await prisma.member.update({
    where: { id: admin.id },
    data: {
      ...(adminEmail ? { email: adminEmail } : {}),
      ...(adminPassword ? { passwordHash: await hashPassword(adminPassword) } : {}),
    },
  });

  await audit({
    groupId: admin.groupId,
    memberId: admin.id,
    action: "UPDATE",
    entity: "Group",
    entityId: group.id,
    previousValue: old,
    newValue: group,
  });

  return NextResponse.json({ ...group, adminEmail: adminEmail || admin.email });
}
