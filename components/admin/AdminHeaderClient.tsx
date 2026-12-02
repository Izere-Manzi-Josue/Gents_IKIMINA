"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

type HeaderConfig = { title: string; eyebrow?: string; description?: string };
const headers: Record<string, HeaderConfig> = {
  "/admin": { title: "Group overview" },
  "/admin/approvals": { title: "Approvals", eyebrow: "APPROVAL QUEUE", description: "Verify payment references and proofs before updating member standing." },
  "/admin/members": { title: "Members", description: "Manage members and monitor their current standing." },
  "/admin/transactions": { title: "Transactions", description: "View and manage contribution transactions." },
  "/admin/penalties": { title: "Penalties", description: "Review and manage member penalties." },
  "/admin/withdrawals": { title: "Withdrawals", description: "Review and manage group withdrawals." },
  "/admin/settings": { title: "Group settings", description: "Manage your IKIMINA group configuration." },
  "/admin/reports": { title: "Financial reports", description: "Review your group's financial performance." },
  "/admin/audit-logs": { title: "System activity", description: "Review administrative activity and system events." },
};
const pill = "inline-flex h-[34px] shrink-0 items-center justify-center rounded-[9px] border px-3 text-[12px] font-semibold no-underline transition";
export default function AdminHeaderClient({ initials, currency, timezone, pendingCount = 0, activeMembers = 0 }: { initials: string; currency: string; timezone: string; pendingCount?: number; activeMembers?: number }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const header = Object.entries(headers).find(([path]) => path === "/admin" ? pathname === path : pathname.startsWith(path))?.[1] ?? { title: "IKIMINA" };
  const currentStatus = params.get("status")?.toUpperCase() || "ALL";
  const monthLabel = (() => { try { return new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: timezone }).format(new Date()); } catch { return new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(new Date()); } })();
  return <header className="relative flex min-h-[72px] w-full items-center justify-between gap-3 border-b border-[#e5ddcf] bg-[#fffdf9] px-4 py-3 sm:px-6 lg:px-7">
    <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2">{header.eyebrow && <p className="m-0 text-[11px] font-extrabold uppercase tracking-[.12em] text-[#9a9182]">{header.eyebrow}</p>}<h1 className="m-0 truncate text-lg font-bold leading-tight text-[#26231f] sm:text-xl">{header.title}</h1>
      {pathname.startsWith("/admin/approvals") && <span className="rounded-full bg-[#f9eee3] px-2.5 py-1 text-xs font-bold text-[#a65a24]">{pendingCount} pending</span>}
      {pathname.startsWith("/admin/members") && <span className="rounded-full bg-[#e7f0e7] px-2.5 py-1 text-xs font-bold text-[#2f6e4a]">{activeMembers} active members</span>}
    </div>{header.description && <p className="mt-1 hidden truncate text-sm text-[#8a8277] sm:block">{header.description}</p>}<p className="m-0 mt-1 truncate text-xs text-[#9a9286]">{monthLabel} · all figures in {currency}</p></div>
    <div className="flex shrink-0 items-center gap-2">{pathname.startsWith("/admin/penalties") && <div className="flex items-center gap-1 overflow-x-auto">{(["UNPAID", "PAID", "ALL"] as const).map(status => <Link key={status} href={`/admin/penalties?status=${status}`} className={`${pill} ${currentStatus === status ? "border-[#2f7650] bg-[#2f7650] text-white" : "border-[#e0d9c9] bg-white text-[#6f675b]"}`}>{status === "ALL" ? "All" : status[0] + status.slice(1).toLowerCase()}</Link>)}<a href="/api/admin/penalties/export" className={`${pill} border-[#e0d9c9] bg-white text-[#6f675b]`}>Export</a></div>}<div className="grid h-10 w-10 place-items-center rounded-full bg-[#2f6f4f] text-xs font-bold text-white" aria-label="Treasurer account">{initials}</div></div>
  </header>;
}
