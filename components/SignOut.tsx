"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";

export default function SignOut() {
  const router = useRouter();

  async function signOut() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      className="
    group
    inline-flex
    items-center
    justify-center
    gap-2
    h-[36px]
    px-5
    rounded-[9px]
    border
    border-[#f0d6d2]
    bg-[#fff7f5]
    text-[#bd5145]
    text-[12px]
    font-semibold
    tracking-[0.01em]
    cursor-pointer
    transition-all
    duration-200
    hover:bg-[#bd5145]
    hover:border-[#bd5145]
    hover:text-white
    active:scale-[0.97]
    focus-visible:outline-2
    focus-visible:outline-[#bd5145]
    focus-visible:outline-offset-2
    max-[560px]:h-[34px]
    max-[560px]:px-2.5
  "
      onClick={signOut}
      aria-label="Sign out"
      title="Sign out"
    >
      
        <LogOut
          size={16}
          strokeWidth={2}
          aria-hidden="true"
          className="transition-transform duration-200 group-hover:translate-x-[1px]"
        />
        <span>Sign out</span>
    </button>
  );
}
