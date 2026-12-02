"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Member = {
  id: string;
  name: string;
  email?: string | null;
  phone: string;
  memberNumber: number;
  status: "ACTIVE" | "SUSPENDED" | "INACTIVE";
};

export default function MemberEdit({ member }: { member: Member }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(member.name);
  const [email, setEmail] = useState(member.email ?? "");
  const [phone, setPhone] = useState(member.phone);
  const [status, setStatus] = useState<Member["status"]>(member.status);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  function openEditor() {
    setName(member.name);
    setEmail(member.email ?? "");
    setPhone(member.phone);
    setStatus(member.status);
    setMsg("");
    setOpen(true);
  }

  async function save() {
    setBusy(true);
    setMsg("");

    try {
      const response = await fetch(`/api/members/${member.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim() || null,
          phone: phone.trim(),
          status,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Could not update member.");
      }

      setMsg("Member updated successfully.");
      router.refresh();
      setTimeout(() => setOpen(false), 500);
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "Could not update member.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className="secondary [border-radius:10px] [padding:11px_15px] [font-weight:700] [font-size:13px] [display:inline-flex] [align-items:center] [justify-content:center] [gap:7px] [background:#fff] [border:1px_solid_#ded6c5] text-[#4a4237]" onClick={openEditor}>
        Edit member
      </button>

      {open && (
        <div className="member-edit-overlay [position:fixed] [inset:0] [z-index:9999] [display:flex] [align-items:center] [justify-content:center] [background:rgba(35,_34,_29,_0.38)] [padding:20px] max-[600px]:[align-items:flex-end] max-[600px]:[padding:0] max-[560px]:[padding:12px]" role="dialog" aria-modal="true" aria-labelledby="member-edit-title" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setOpen(false); }}>
          <div className="member-edit-modal [width:min(560px,100%)] [width:500px] [max-width:100%] [background:#fffdf9] [border-radius:18px] [padding:26px_28px_28px] [box-shadow:0_25px_60px_rgba(0,_0,_0,_0.22),_0_4px_15px_rgba(0,_0,_0,_0.08)] max-[600px]:[width:100%] max-[600px]:[border-radius:18px_18px_0_0] max-[600px]:[padding:24px_20px] max-[560px]:[padding:20px_18px_20px] max-[560px]:[border-radius:14px] max-[560px]:[max-height:calc(100vh_-_24px)] max-[560px]:[overflow:auto]">
            <button className="close [position:absolute] [right:15px] [top:10px] [border:0] [background:none] [font-size:24px] [color:var(--muted)]" type="button" onClick={() => setOpen(false)} aria-label="Close">
              ×
            </button>

            <div className="member-edit-header [display:flex] [align-items:center] [gap:13px] [margin-bottom:20px]">
              <div className="member-edit-avatar [width:46px] [height:46px] [display:flex] [align-items:center] [justify-content:center] [border-radius:50%] [background:#c75c35] [color:#fff] [font-size:15px] [font-weight:700]">
                {name.split(" ").filter(Boolean).map((x) => x[0]).join("").slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h2 id="member-edit-title">Edit {member.name}</h2>
                <p>Update account details without changing financial history.</p>
              </div>
            </div>

            <div className="member-edit-two-columns [display:grid] [grid-template-columns:1fr_1fr] [gap:12px] max-[600px]:[grid-template-columns:1fr] max-[600px]:[gap:0] max-[560px]:[grid-template-columns:1fr]">
              <div className="member-edit-field [margin-bottom:14px]">
                <label htmlFor="member-edit-name">Full name</label>
                <input id="member-edit-name" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>

              <div className="member-edit-field [margin-bottom:14px]">
                <label htmlFor="member-edit-number">Member number</label>
                <input id="member-edit-number" value={`#${String(member.memberNumber).padStart(3, "0")}`} readOnly />
              </div>
            </div>

            <div className="member-edit-two-columns [display:grid] [grid-template-columns:1fr_1fr] [gap:12px] max-[600px]:[grid-template-columns:1fr] max-[600px]:[gap:0] max-[560px]:[grid-template-columns:1fr]">
              <div className="member-edit-field [margin-bottom:14px]">
                <label htmlFor="member-edit-email">Email</label>
                <input id="member-edit-email" value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="member@example.com" />
              </div>

              <div className="member-edit-field [margin-bottom:14px]">
                <label htmlFor="member-edit-phone">Phone</label>
                <input id="member-edit-phone" value={phone} onChange={(e) => setPhone(e.target.value)} required />
              </div>
            </div>

            <div className="member-edit-field [margin-bottom:14px]">
              <label>Account status</label>
              <div className="member-status-toggle member-status-toggle-three [display:grid] [grid-template-columns:1fr_1fr] [height:40px] [padding:3px] [background:#eee9dd] [border-radius:10px] [grid-template-columns:repeat(3,1fr)] max-[560px]:[grid-template-columns:1fr_1fr_1fr]">
                {(["ACTIVE", "SUSPENDED", "INACTIVE"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={status === value ? "active" : ""}
                    onClick={() => setStatus(value)}
                  >
                    {value === "ACTIVE" ? "Active" : value === "SUSPENDED" ? "Suspended" : "Inactive"}
                  </button>
                ))}
              </div>
            </div>

            {msg && <p className={`form-note ${msg.includes("successfully") ? "" : "error"} [margin:0] [background:var(--soft-green)] [padding:10px] [border-radius:8px] [color:var(--green)] [font-size:12px]`}>{msg}</p>}

            <div className="member-edit-actions [display:flex] [justify-content:flex-end] [gap:10px] [margin-top:22px] max-[600px]:[display:grid] max-[600px]:[grid-template-columns:1fr_1fr] max-[560px]:[display:grid] max-[560px]:[grid-template-columns:1fr_1fr]">
              <button type="button" className="member-edit-cancel [height:41px] [padding:0_20px] [border-radius:10px] [font-size:13px] [font-weight:600] [cursor:pointer] [border:1px_solid_#ddd4c4] [background:#fffefa] [color:#655f57] max-[600px]:[width:100%] max-[560px]:[width:100%] max-[560px]:[padding:0_10px]" onClick={() => setOpen(false)} disabled={busy}>
                Cancel
              </button>
              <button type="button" className="member-edit-save [height:41px] [padding:0_20px] [border-radius:10px] [font-size:13px] [font-weight:600] [cursor:pointer] [min-width:135px] [border:1px_solid_#2f7656] [background:#2f7656] [color:white] max-[600px]:[width:100%] max-[560px]:[width:100%] max-[560px]:[padding:0_10px]" onClick={save} disabled={busy || !name.trim() || !phone.trim()}>
                {busy ? "Saving…" : "Save changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
