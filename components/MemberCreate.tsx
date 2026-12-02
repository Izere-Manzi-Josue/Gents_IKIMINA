"use client";

import { useState } from "react";

export default function MemberCreate({ nextMemberNumber = 1 }: { nextMemberNumber?: number }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{
    name: string;
    memberNumber: number;
    email: string | null;
    inviteSent: boolean;
    whatsappSent?: boolean;
    setupUrl: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  function reset() {
    setOpen(false);
    setError("");
    setResult(null);
    setCopied(false);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");

    const form = new FormData(event.currentTarget);

    try {
      const response = await fetch("/api/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          phone: form.get("phone"),
          email: form.get("email"),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not create member.");
      }

      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create member.");
    } finally {
      setBusy(false);
    }
  }

  async function copyInvite() {
    if (!result?.setupUrl) return;
    await navigator.clipboard.writeText(result.setupUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <>
      <button className="primary [border-radius:10px] [padding:11px_15px] [font-weight:700] [font-size:13px] [display:inline-flex] [align-items:center] [justify-content:center] [gap:7px] [background:var(--green)] [color:#f5f1e8] [border:1px_solid_var(--green)]" type="button" onClick={() => setOpen(true)}>
        ＋ Add member
      </button>

      {open && (
        <div className="overlay [position:fixed] [inset:0] [background:#29251f80] [display:grid] [place-items:center] [z-index:20] [padding:20px]" role="dialog" aria-modal="true" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) reset(); }}>
          {!result ? (
            <form className="modal member-create-modal [position:relative] [background:var(--paper)] [width:min(500px,100%)] [border-radius:17px] [padding:28px] [display:grid] [gap:14px] [box-shadow:0_24px_60px_#0004] [width:min(520px,_100%)]" onSubmit={submit}>
              <button className="close [position:absolute] [right:15px] [top:10px] [border:0] [background:none] [font-size:24px] [color:var(--muted)]" type="button" onClick={reset} aria-label="Close">
                ×
              </button>

              <div className="member-modal-heading [display:flex] [align-items:flex-start] [gap:12px]">
                <span className="member-modal-icon [width:36px] [height:36px] [display:grid] [place-items:center] [border-radius:10px] [background:#e1eee5] [color:#2f6e4a] [font-weight:800]">♧</span>
                <div>
                  <p className="eyebrow [font-size:10px] [letter-spacing:.15em] [font-weight:800] [color:#9a9182] [margin:0_0_8px] [margin:0] [color:#8b8276] [font-size:9px] [line-height:1.2] [font-weight:700] [letter-spacing:0.12em]">ADD MEMBER</p>
                  <h2>Add a member</h2>
                  <small>They&apos;ll get an invite to set a password.</small>
                </div>
              </div>

              <label>
                Full name
                <input name="name" placeholder="Full name" required autoFocus />
              </label>

              <div className="form-grid [display:grid] [grid-template-columns:1fr_1fr] [gap:14px] max-[800px]:[grid-template-columns:1fr]">
                <label>
                  Phone
                  <input name="phone" placeholder="+250 7xx xxx xxx" required />
                </label>

                <label>
                  Email <span className="optional [margin-left:3px] [color:#9a9287] [font-weight:400]">optional</span>
                  <input name="email" type="email" placeholder="member@example.com" />
                </label>
              </div>

              <div className="form-grid [display:grid] [grid-template-columns:1fr_1fr] [gap:14px] max-[800px]:[grid-template-columns:1fr]">
                <label>
                  Member number
                  <input value={`#${String(nextMemberNumber).padStart(3, "0")}`} readOnly />
                </label>
                <label>
                  Obligations start
                  <input value={new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(new Date())} readOnly />
                </label>
              </div>

              <div className="member-invite-note [display:flex] [gap:9px] [padding:11px_12px] [border-radius:9px] [background:#f7f1e5] [color:#756d63] [font-size:11px] [line-height:1.45]">
                <span>ⓘ</span>
                <p>
                  A secure invitation link is generated automatically. If an email is provided and email sending is configured, the member will receive the link directly.
                </p>
              </div>

              {error && <p className="form-note error [margin:0] [background:var(--soft-green)] [padding:10px] [border-radius:8px] [color:var(--green)] [font-size:12px]">{error}</p>}

              <div className="modal-actions [display:flex] [justify-content:end] [gap:9px]">
                <button className="secondary [border-radius:10px] [padding:11px_15px] [font-weight:700] [font-size:13px] [display:inline-flex] [align-items:center] [justify-content:center] [gap:7px] [background:#fff] [border:1px_solid_#ded6c5] [color:#6f675b]" type="button" onClick={reset}>
                  Cancel
                </button>
                <button className="primary [border-radius:10px] [padding:11px_15px] [font-weight:700] [font-size:13px] [display:inline-flex] [align-items:center] [justify-content:center] [gap:7px] [background:var(--green)] [color:#f5f1e8] [border:1px_solid_var(--green)]" type="submit" disabled={busy}>
                  {busy ? "Creating…" : "Create member"}
                </button>
              </div>
            </form>
          ) : (
            <div className="modal member-invite-success [position:relative] [background:var(--paper)] [width:min(500px,100%)] [border-radius:17px] [padding:28px] [display:grid] [gap:14px] [box-shadow:0_24px_60px_#0004] [text-align:center] [align-items:center]">
              <div className="invite-success-icon [width:48px] [height:48px] [border-radius:50%] [display:grid] [place-items:center] [background:#e1eee5] [color:#2f6e4a] [font-size:24px] [font-weight:800]">✓</div>
              <p className="eyebrow [font-size:10px] [letter-spacing:.15em] [font-weight:800] [color:#9a9182] [margin:0_0_8px] [margin:0] [color:#8b8276] [font-size:9px] [line-height:1.2] [font-weight:700] [letter-spacing:0.12em]">INVITE SENT</p>
              <h2>Member added</h2>
              <p>
                <strong>{result.name}</strong> (#{String(result.memberNumber).padStart(3, "0")}) is now in the group.
              </p>

              <div className="invite-status-card [width:100%] [display:flex] [gap:10px] [text-align:left] [padding:12px] [border-radius:10px] [background:#eef6f0] [color:#2f6e4a]">
                <span>{result.inviteSent ? "✓" : "!"}</span>
                <div>
                  <b>{result.inviteSent ? "Invite sent" : "Invitation link ready"}</b>
                  <small>
                    {result.inviteSent && result.whatsappSent
                      ? `Sent to ${result.email || "email"} and WhatsApp`
                      : result.inviteSent
                        ? `Sent to ${result.email}`
                        : result.whatsappSent
                          ? "Sent by WhatsApp; share the secure link below as backup."
                          : "Share the secure link below with the member."}
                  </small>
                </div>
              </div>

              <div className="invite-link-box [width:100%] [display:flex] [gap:7px] max-[720px]:[flex-direction:column]">
                <input readOnly value={result.setupUrl} aria-label="Member invitation link" />
                <button type="button" className="secondary [border-radius:10px] [padding:11px_15px] [font-weight:700] [font-size:13px] [display:inline-flex] [align-items:center] [justify-content:center] [gap:7px] [background:#fff] [border:1px_solid_#ded6c5] [color:#6f675b]" onClick={copyInvite}>
                  {copied ? "Copied" : "Copy link"}
                </button>
              </div>

              <div className="modal-actions [display:flex] [justify-content:end] [gap:9px]">
                <button
                  type="button"
                  className="secondary [border-radius:10px] [padding:11px_15px] [font-weight:700] [font-size:13px] [display:inline-flex] [align-items:center] [justify-content:center] [gap:7px] [background:#fff] [border:1px_solid_#ded6c5] [color:#6f675b]"
                  onClick={() => {
                    setResult(null);
                    setError("");
                  }}
                >
                  Add another
                </button>
                <button type="button" className="primary [border-radius:10px] [padding:11px_15px] [font-weight:700] [font-size:13px] [display:inline-flex] [align-items:center] [justify-content:center] [gap:7px] [background:var(--green)] [color:#f5f1e8] [border:1px_solid_var(--green)]" onClick={reset}>
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
