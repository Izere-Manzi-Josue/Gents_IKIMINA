import { notFound, redirect } from "next/navigation";
import { getSessionMember } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import ApprovalReview from "@/components/ApprovalReview";

export default async function Review({ params, searchParams }: { params: Promise<{ id: string }>; searchParams?: Promise<{ action?: string }> }) {
  const admin = await getSessionMember();
  if (!admin) redirect("/login");
  if (admin.role !== "ADMIN") redirect("/");
  const { id } = await params;
  const action = (await searchParams)?.action === "reject" ? "reject" : undefined;
  const rows = await prisma.contribution.findMany({
    where: { submissionId: id, groupId: admin.groupId },
    include: { member: { select: { id: true, name: true, memberNumber: true, email: true, phone: true } } },
    orderBy: { month: "asc" },
  });
  if (!rows.length) notFound();
  return (
    <>
      <ApprovalReview rows={rows} initialAction={action} currency={admin.group.currency} />
    </>
  );
}
