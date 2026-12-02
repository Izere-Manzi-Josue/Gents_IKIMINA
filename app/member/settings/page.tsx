import { redirect } from "next/navigation";
import Link from "next/link";
import { getSessionMember } from "@/lib/session";
import MemberHeaderClient from "@/components/MemberHeaderClient";
import ProfileSettingsForm from "@/components/ProfileSettingsForm";

export default async function MemberSettingsPage() {
  const member = await getSessionMember();
  if (!member) redirect("/login");
  if (member.role !== "MEMBER") redirect("/admin");
  return (
    <main className="min-h-screen bg-[#f5f1e8] text-[#29251f]">
      <MemberHeaderClient active="/member/settings" />
      <section className="mx-auto w-full max-w-[900px] px-4 py-8 sm:px-6">
        <Link href="/member/dashboard" className="mb-5 inline-flex items-center gap-2 rounded-lg border border-[#e1dacd] bg-[#fffdf9] px-3 py-2 text-sm font-semibold text-[#4f6757] hover:bg-[#f0f6ef]">← Back to website</Link>
        <div className="mb-6"><p className="text-xs font-bold uppercase tracking-[.14em] text-[#8b8276]">Account</p><h1 className="mt-2 text-3xl font-bold">Personal settings</h1><p className="mt-2 text-sm text-[#756d61]">Update the contact details and password used to access your IKIMINA account.</p></div>
        <ProfileSettingsForm member={{ name: member.name, email: member.email ?? "", phone: member.phone }} />
      </section>
    </main>
  );
}
