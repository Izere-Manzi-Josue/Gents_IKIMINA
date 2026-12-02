"use client";

import { useState } from "react";

export default function MemberInviteButton({
  memberId,
  disabled = false,
}: {
  memberId: string;
  disabled?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function send() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/members/${memberId}/invite`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not send invite.");
      if (data.inviteSent && data.whatsappSent) {
        setMessage("Invite sent by email and WhatsApp.");
      } else if (data.inviteSent) {
        setMessage("Invite sent by email. WhatsApp is not configured.");
      } else if (data.whatsappSent) {
        setMessage("Invite sent by WhatsApp. Email is not configured.");
      } else {
        await navigator.clipboard.writeText(data.setupUrl);
        setMessage("Email is not configured, so the invite link was copied.");
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not send invite.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="invite-inline-action [display:grid] [gap:5px]">
      <button type="button" className="secondary compact [border-radius:10px] [padding:11px_15px] [font-weight:700] [font-size:13px] [display:inline-flex] [align-items:center] [justify-content:center] [gap:7px] [background:#fff] [border:1px_solid_#ded6c5] [color:#6f675b]" disabled={disabled || busy} onClick={send}>
        {busy ? "Sending…" : "Send invite"}
      </button>
      {message && <small>{message}</small>}
    </div>
  );
}
