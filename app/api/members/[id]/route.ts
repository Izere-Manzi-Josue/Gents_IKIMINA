import { NextResponse } from "next/server";
import { getSessionMember } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await getSessionMember();

  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const old = await prisma.member.findFirst({
    where: { id, groupId: admin.groupId, role: "MEMBER" },
  });

  if (!old) {
    return NextResponse.json({ error: "Member not found." }, { status: 404 });
  }

  const body = await req.json();
  const has = (key: string) => Object.prototype.hasOwnProperty.call(body, key);

  const name = has("name") ? String(body.name ?? "").trim() : old.name;
  const emailValue = has("email") ? String(body.email ?? "").trim().toLowerCase() : (old.email ?? "");
  const phone = has("phone") ? String(body.phone ?? "").trim() : old.phone;
  const status = has("status") ? String(body.status ?? "").trim().toUpperCase() : old.status;

  if (has("name") && !name) {
    return NextResponse.json({ error: "Name is required." }, { status: 400 });
  }

  if (has("phone") && !phone) {
    return NextResponse.json({ error: "Phone is required." }, { status: 400 });
  }

  if (has("email") && emailValue && !/^\S+@\S+\.\S+$/.test(emailValue)) {
    return NextResponse.json(
      { error: "Enter a valid email address." },
      { status: 400 },
    );
  }

  if (has("status") && !["ACTIVE", "SUSPENDED", "INACTIVE"].includes(status)) {
    return NextResponse.json({ error: "Invalid account status." }, { status: 400 });
  }

  if (has("phone")) {
    const duplicatePhone = await prisma.member.findFirst({
      where: { phone, NOT: { id } },
      select: { id: true },
    });

    if (duplicatePhone) {
      return NextResponse.json(
        { error: "Another member already uses this phone number." },
        { status: 409 },
      );
    }
  }

  const member = await prisma.member.update({
    where: { id },
    data: {
      name,
      email: emailValue || null,
      phone,
      status: status as "ACTIVE" | "SUSPENDED" | "INACTIVE",
    },
  });

  await audit({
    groupId: admin.groupId,
    memberId: admin.id,
    action: "UPDATE",
    entity: "Member",
    entityId: id,
    previousValue: {
      name: old.name,
      email: old.email,
      phone: old.phone,
      status: old.status,
    },
    newValue: {
      name: member.name,
      email: member.email,
      phone: member.phone,
      status: member.status,
    },
  });

  return NextResponse.json(member);
}
