import { Suspense } from "react";
import { redirect } from "next/navigation";

import { getSessionMember } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminHeaderClient from "@/components/admin/AdminHeaderClient";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const member = await getSessionMember();

  if (!member) redirect("/login");
  if (member.role !== "ADMIN") redirect("/");

  const [pendingRows, activeMembers] = await Promise.all([
    prisma.contribution.findMany({
      where: { groupId: member.groupId, status: "PENDING" },
      select: { submissionId: true },
      distinct: ["submissionId"],
    }),
    prisma.member.count({
      where: { groupId: member.groupId, status: "ACTIVE", role: "MEMBER" },
    }),
  ]);

  const initials = member.name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <main
      className="
        admin-reference-shell
        flex min-h-screen flex-col
        bg-[#f3efe6] text-[#29251f]
        min-[720px]:flex-row
      "
    >
      <AdminSidebar
        initials={initials}
        name={member.name}
        pendingCount={pendingRows.length}
      />

      <section
        className="
          admin-reference-content
          flex min-w-0 flex-1 flex-col
        "
      >
        {/* useSearchParams() inside the header needs a Suspense boundary */}
        <Suspense
          fallback={
            <div className="min-h-[72px] w-full border-b border-[#e5ddcf] bg-[#fffdf9]" />
          }
        >
          <AdminHeaderClient
            initials={initials}
            currency={member.group.currency}
            timezone={member.group.timezone}
            pendingCount={pendingRows.length}
            activeMembers={activeMembers}
          />
        </Suspense>

        <div
          className="
            admin-reference-body
            mx-auto w-full  flex-1
            overflow-x-hidden
            px-3 pb-9 pt-4 text-xs
            sm:px-4 sm:pt-5
            lg:px-6 lg:pb-12 lg:pt-6
          "
        >
          {children}
        </div>
      </section>
    </main>
  );
}
