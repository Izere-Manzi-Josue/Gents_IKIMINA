import { NextResponse } from "next/server";
import { getSessionMember } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const member = await getSessionMember();
  if (!member || member.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [notifications, unread] = await Promise.all([
    prisma.notification.findMany({
      where: { groupId: member.groupId },
      orderBy: { createdAt: "desc" },
      take: 12,
    }),
    prisma.notification.count({
      where: { groupId: member.groupId, readAt: null },
    }),
  ]);

  return NextResponse.json({ notifications, unread });
}

export async function PATCH() {
  const member = await getSessionMember();
  if (!member || member.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.notification.updateMany({
    where: { groupId: member.groupId, readAt: null },
    data: { readAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}
