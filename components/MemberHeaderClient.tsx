"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Menu, X, ChevronDown, Settings, UserRound } from "lucide-react";
import SignOut from "./SignOut";

type MemberUser = {
  name: string;
  memberNumber?: number | string;
};

const links = [
  ["Dashboard", "/member/dashboard"],
  ["Contribute", "/member/contribute"],
  ["History", "/member/history"],
] as const;

export default function MemberHeaderClient({ active }: { active: string }) {
  const [user, setUser] = useState<MemberUser | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const profileRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;
    const loadUser = () => fetch("/api/auth/me", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => { if (mounted && data?.user) setUser(data.user); })
      .catch(() => undefined);
    void loadUser();
    window.addEventListener("member-profile-updated", loadUser);
    return () => { mounted = false; window.removeEventListener("member-profile-updated", loadUser); };
  }, []);

  // Close profile dropdown when clicking outside or pressing Escape.
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) setProfileOpen(false);
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false);
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setProfileOpen(false);
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const name = user?.name || "Member";

  const initials =
    name
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "IK";

  const memberNumber =
    user?.memberNumber !== undefined && user?.memberNumber !== null
      ? String(user.memberNumber).padStart(3, "0")
      : "---";

  return (
    <header className="topbar [height:64px] [background:var(--paper)] [border-bottom:1px_solid_var(--line)] [display:flex] [align-items:center] [padding:0_max(20px,calc((100%_-_1180px)/2))] [gap:24px] [position:sticky] [top:0] [z-index:10] max-[800px]:[padding:0_15px] max-[800px]:[height:64px] [min-width:0] max-[800px]:[padding:0_12px] max-[800px]:[gap:10px] max-[800px]:[overflow:visible] max-[720px]:[height:58px] max-[720px]:[padding:0_14px] max-[720px]:[gap:12px] max-[700px]:[min-height:64px] max-[700px]:[height:64px] max-[700px]:[padding:0_14px] max-[700px]:[gap:10px] max-[700px]:[z-index:1000]">
      {/* Brand */}
      <Link
        className="brand [display:flex] [align-items:center] [gap:10px]"
        href="/member/dashboard"
        onClick={() => setMenuOpen(false)}
      >
        <span>IK</span>
        <i>
          <b>IKIMINA</b>
          <small>GENTS · INVESTMENT</small>
        </i>
      </Link>

      {/* Desktop Navigation */}
      <nav aria-label="Member navigation">
        {links.map(([label, href]) => (
          <Link
            key={href}
            href={href}
            className={active === href ? "selected" : ""}
            onClick={() => setMenuOpen(false)}
          >
            {label}
          </Link>
        ))}
      </nav>

      {/* Mobile Menu */}
      <div ref={menuRef} className="member-mobile-menu-wrap [display:none] [position:relative] max-[720px]:[display:block] max-[720px]:[margin-left:auto] min-[721px]:[display:none!important] [z-index:1100] max-[700px]:[display:block!important] max-[700px]:[margin-left:auto]">
        <button
          type="button"
          className="member-mobile-menu-icon [border:0] [background:transparent] [color:#29251f] [border-radius:10px] [padding:8px] [display:grid] [place-items:center] max-[720px]:[display:grid] [width:40px] [height:40px] [flex:0_0_40px]"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>

        {menuOpen && (
          <div
            className="
              member-mobile-menu
              absolute top-[calc(100%+7px)] right-0
              min-w-[190px] max-w-[calc(100vw-24px)]
              p-1.5 bg-[#fffdf9] border border-[#e0d9c9]
              rounded-xl shadow-[0_18px_45px_rgba(41,37,31,.14)]
              z-50
              max-[720px]:fixed max-[720px]:top-[65px]
              max-[720px]:left-3 max-[720px]:right-3
              max-[720px]:w-auto max-[720px]:min-w-0
              max-[720px]:max-w-none
              max-[720px]:max-h-[calc(100vh-78px)]
              max-[720px]:overflow-y-auto
              max-[720px]:p-2 max-[720px]:rounded-[14px]
              max-[720px]:z-[1200]
            "
            role="menu"
          >
            {links.map(([label, href]) => (
              <Link
                key={href}
                href={href}
                className={active === href ? "selected" : ""}
                role="menuitem"
                onClick={() => setMenuOpen(false)}
              >
                {label}
              </Link>
            ))}

            <div className="member-mobile-menu-divider h-px bg-[#e8e1d2] my-[5px] mx-1" />

            <div className="member-mobile-menu-profile flex items-center gap-[9px] p-[9px_10px]">
              <em>{initials}</em>

              <span>
                <b>{name}</b>
                <small>Member · #{memberNumber}</small>
              </span>
            </div>

            <Link
              href="/member/settings"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2 p-[9px_10px] text-[#514b40] text-sm"
            >
              <Settings size={17} />
              Account Settings
            </Link>

            <div className="member-mobile-menu-signout flex items-center p-[8px_10px] text-[#a8512c] text-[11px] font-bold">
              <SignOut />
            </div>
          </div>
        )}
      </div>

      {/* Desktop Profile Dropdown */}
      <div
        ref={profileRef}
        className="profile relative [display:flex] [align-items:center] [gap:9px] max-[800px]:[margin-left:auto] max-[800px]:[flex:0_0_auto] max-[800px]:[margin-left:0]"
      >
        <button
          type="button"
          onClick={() => setProfileOpen((open) => !open)}
          aria-label="Open account menu"
          aria-expanded={profileOpen}
          aria-haspopup="true"
          className="
            profile-trigger
            flex items-center gap-[9px]
            border-0 bg-transparent cursor-pointer
            text-left
          "
        >
          <em>{initials}</em>

          <span>
            <b>{name}</b>
            <small>Member · #{memberNumber}</small>
          </span>

          <ChevronDown
            size={17}
            className={`transition-transform duration-200 ${
              profileOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {profileOpen && (
          <div
            className="
              absolute right-0 top-full mt-3
              w-[230px] overflow-hidden
              rounded-xl border border-[#e8e1d2]
              bg-[#fffdf9]
              shadow-[0_18px_45px_rgba(41,37,31,.14)]
              z-[1300]
            "
            role="menu"
          >
            {/* Account Settings */}
            <Link
              href="/member/settings"
              role="menuitem"
              onClick={() => setProfileOpen(false)}
              className="
                flex items-center gap-3
                px-4 py-3
                text-sm font-medium text-[#514b40]
                hover:bg-[#f7f3eb]
                transition-colors
              "
            >
              <Settings size={17} />
              Account Settings
            </Link>

            {/* Sign Out */}
            <div className="border-t border-[#eee8dc] px-4 py-3 flex items-center gap-3 text-sm font-medium hover:bg-[#fff5ef]">
              <SignOut />
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
