"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function MemberSearch({ initialValue = "" }: { initialValue?: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initialValue);
  useEffect(() => setValue(initialValue), [initialValue]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const query = value.trim();
      const next = query ? `/admin/members?search=${encodeURIComponent(query)}` : "/admin/members";
      router.replace(next, { scroll: false });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [value, router]);
  return <label className="member-search [width:240px] [height:42px] [border:1px_solid_#e1d9ca] [border-radius:12px] [background:#fffdf9] [display:flex] [align-items:center] [gap:10px] [padding:0_14px] [color:#aaa196] [font-size:14px] max-[700px]:[flex:1] [gap:8px] [min-height:40px] [border:1px_solid_#e2dacb] [border-radius:10px] [color:#9a9185] [padding:0_11px] [width:250px] max-[650px]:[width:100%]">
    <span aria-hidden="true">⌕</span>
    <input value={value} onChange={event => setValue(event.target.value)} placeholder="Search members…" aria-label="Search members" className="min-w-0 flex-1 bg-transparent text-sm text-[#403a33] outline-none" />
    {value && <button type="button" onClick={() => setValue("")} aria-label="Clear member search" className="border-0 bg-transparent text-lg leading-none text-[#8d8579]">×</button>}
  </label>;
}
