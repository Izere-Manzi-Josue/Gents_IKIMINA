"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutGrid,
  CheckCircle2,
  Users,
  ListOrdered,
  AlertTriangle,
  ArrowUpRight,
  Settings,
  LogOut,
  Menu,
  X,
  type LucideIcon,
} from "lucide-react";
import SignOut from "@/components/SignOut";

const links: { label: string; href: string; Icon: LucideIcon }[] = [
  { label: "Overview", href: "/admin", Icon: LayoutGrid },
  { label: "Approvals", href: "/admin/approvals", Icon: CheckCircle2 },
  { label: "Members", href: "/admin/members", Icon: Users },
  { label: "Transactions", href: "/admin/transactions", Icon: ListOrdered },
  { label: "Penalties", href: "/admin/penalties", Icon: AlertTriangle },
  { label: "Withdrawals", href: "/admin/withdrawals", Icon: ArrowUpRight },
  { label: "Settings", href: "/admin/settings", Icon: Settings },
];

type Props = { initials: string; name: string; pendingCount: number };

/* ---------- shared pieces ---------- */

function Brand({ onClick }: { onClick?: () => void }) {
  return (
    <Link
      href="/admin"
      onClick={onClick}
      className="flex items-center gap-2.5 text-inherit no-underline"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#2f7650] text-center text-[12px] font-bold leading-none tracking-normal text-white">
        IK
      </span>
      <span className="flex min-w-0 flex-col">
        <b className="text-[13px] font-bold leading-tight tracking-wide text-[#29251f]">
          IKIMINA
        </b>
        <small className="truncate text-[8px] font-semibold uppercase leading-tight tracking-[0.12em] text-[#9a9182]">
          Treasurer console
        </small>
      </span>
    </Link>
  );
}

function Badge({ count }: { count: number }) {
  return (
    <span
      className="
        ml-auto inline-flex shrink-0 items-center justify-center
        h-[18px] min-w-[18px] rounded-full bg-[#c65b35] px-1.5
        text-center text-[10px] font-bold leading-none tabular-nums tracking-normal text-white

        lg:h-5 lg:min-w-5 lg:text-[11px]
      "
      aria-label={`${count} pending`}
    >
      <span className="block leading-none">{count > 99 ? "99+" : count}</span>
    </span>
  );
}

function Avatar({ initials }: { initials: string }) {
  return (
    <div
      className="
        flex aspect-square h-[34px] w-[34px] shrink-0 items-center justify-center
        rounded-full bg-[#2f7650] p-0
        text-center text-[11px] font-bold uppercase leading-none tracking-normal text-white

        lg:h-9 lg:w-9 lg:text-[12px]
      "
      aria-hidden="true"
    >
      <span className="block w-full text-center leading-none">{initials}</span>
    </div>
  );
}

function UserInfo({ name }: { name: string }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <b className="truncate text-[12px] font-semibold leading-tight text-[#29251f]">
        {name}
      </b>
      <small className="truncate text-[10px] leading-tight text-[#9a9182]">
        Treasurer · Admin
      </small>
    </div>
  );
}

export default function AdminSidebar({ initials, name, pendingCount }: Props) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/admin"
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);

  const close = () => setMenuOpen(false);

  /* Close the drawer on navigation */
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  /* Close on Escape, and when the screen grows into the desktop layout */
  useEffect(() => {
    const media = window.matchMedia("(min-width: 720px)");

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    function onChange(event: MediaQueryListEvent) {
      if (event.matches) setMenuOpen(false);
    }

    window.addEventListener("keydown", onKey);
    media.addEventListener("change", onChange);
    return () => {
      window.removeEventListener("keydown", onKey);
      media.removeEventListener("change", onChange);
    };
  }, []);

  /* Lock page scroll while the drawer is open */
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const navItems = (
    <>
      {links.map(({ label, href, Icon }) => {
        const active = isActive(href);

        return (
          <Link
            key={href}
            href={href}
            onClick={close}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-[42px] items-center gap-3 rounded-[10px] px-3 text-[13px] no-underline transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2f7650] ${
              active
                ? "bg-[#E7F0E7] text-[#2F6E4A]"
                : "text-[#6F675B] hover:bg-[#F5F1E8] hover:text-[#29251F]"
            }`}
          >
            <Icon
              className={`h-[17px] w-[17px] shrink-0 ${
                active ? "text-[#2f7650]" : "text-[#9a9182]"
              }`}
              aria-hidden="true"
            />
            <span className="truncate">{label}</span>
            {label === "Approvals" && pendingCount > 0 && (
              <Badge count={pendingCount} />
            )}
          </Link>
        );
      })}
    </>
  );

  return (
    <aside
      className="
        sticky top-0 z-40 w-full
        border-b border-[#e5ddcf] bg-[#fffdf9]

        min-[720px]:h-screen min-[720px]:w-[180px] min-[720px]:shrink-0
        min-[720px]:self-start
        min-[720px]:border-b-0 min-[720px]:border-r min-[720px]:bg-[#faf7f0]
        lg:w-[210px]
      "
    >
      {/* ================= MOBILE TOP BAR ================= */}
      <div className="flex h-14 items-center justify-between gap-3 px-4 min-[720px]:hidden">
        <Brand onClick={close} />

        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="admin-mobile-menu"
          className="grid h-10 w-10 place-items-center rounded-[10px] border-0 bg-transparent text-[#29251f] transition hover:bg-[#f1ebdf] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2f7650]"
        >
          {menuOpen ? (
            <X className="h-6 w-6" aria-hidden="true" />
          ) : (
            <Menu className="h-6 w-6" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* ================= MOBILE DRAWER ================= */}
      {menuOpen && (
        <div className="min-[720px]:hidden">
          {/* tap-outside backdrop */}
          <button
            type="button"
            aria-label="Close menu"
            onClick={close}
            tabIndex={-1}
            className="fixed inset-x-0 bottom-0 top-14 cursor-default border-0 bg-[#29251f]/30 p-0"
          />

          <div
            id="admin-mobile-menu"
            className="
              absolute inset-x-0 top-full z-10
              flex max-h-[calc(100dvh-56px)] flex-col gap-1 overflow-y-auto
              rounded-b-2xl border-b border-[#e8e1d2] bg-[#fffdf9]
              p-3 shadow-[0_18px_45px_rgba(41,37,31,0.16)]
            "
          >
            <nav className="flex flex-col gap-1" aria-label="Admin navigation">
              {navItems}
            </nav>

            <div className="mx-1 my-2 h-px bg-[#e8e1d2]" />

            <div className="flex items-center gap-3 px-2 py-1.5">
              <Avatar initials={initials} />
              <UserInfo name={name} />
            </div>

            {/* The whole row is tappable: the SignOut button is stretched over it */}
            <div
              className="
                relative flex min-h-[44px] items-center gap-3 rounded-[10px]
                px-3 text-[13px] font-semibold text-[#a8512c]
                hover:bg-[#f9eee3]
                [&_button]:absolute [&_button]:inset-0 [&_button]:cursor-pointer [&_button]:opacity-0
              "
            >
              <LogOut className="h-[17px] w-[17px]" aria-hidden="true" />
              <span>Sign out</span>
              <SignOut />
            </div>
          </div>
        </div>
      )}

      {/* ================= DESKTOP SIDEBAR ================= */}
      <div className="hidden h-full flex-col px-3.5 pb-4 pt-5 min-[720px]:flex">
        <div className="px-2 pb-6">
          <Brand />
        </div>

        <nav
          className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto"
          aria-label="Admin navigation"
        >
          {navItems}
        </nav>

          <SignOut />
        <div className="mt-3 flex items-center gap-2.5 border-t border-[#e7dfd2] px-1.5 pt-3.5">
          <Avatar initials={initials} />
          <UserInfo name={name} />
        </div>
      </div>
    </aside>
  );
}
