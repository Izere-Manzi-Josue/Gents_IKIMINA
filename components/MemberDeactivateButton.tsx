"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TriangleAlert, X } from "lucide-react";

export default function MemberDeactivateButton({
  memberId,
  status,
  memberName,
}: {
  memberId: string;
  status: string;
  memberName: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inactive = status !== "ACTIVE";

  async function updateStatus(nextStatus: "ACTIVE" | "INACTIVE") {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/members/${memberId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "Could not update member status.");
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update member status.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (inactive) {
    return (
      <button
        type="button"
        className="secondary [border-radius:10px] [padding:11px_15px] [font-weight:700] [font-size:13px] [display:inline-flex] [align-items:center] [justify-content:center] [gap:7px] [background:#fff] [border:1px_solid_#ded6c5] [color:#6f675b]"
        onClick={() => updateStatus("ACTIVE")}
        disabled={busy}
      >
        {busy ? "Activating…" : "Activate member"}
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        className="danger-outline [height:40px] [padding:0_18px] [border:1px_solid_#e4c1b3] [border-radius:11px] [background:#fffdf9] text-[#b03504] [font-weight:600]"
        onClick={() => setOpen(true)}
      >
        Deactivate
      </button>
      {open && (
        <div
          className="overlay [position:fixed] [inset:0] [background:#29251f80] [display:grid] [place-items:center] [z-index:20] [padding:20px]"
          role="dialog"
          aria-modal="true"
          onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setOpen(false); }}
        >
          <div className="modal deactivate-modal [position:relative] [background:var(--paper)] [width:min(500px,100%)] [border-radius:17px] [padding:28px] [display:grid] [gap:14px] [box-shadow:0_24px_60px_#0004] [width:min(430px,100%)] [text-align:center] [align-items:center]">
            <button
              className="close [position:absolute] [right:15px] [top:10px] [border:0] [background:none] [font-size:24px] [color:var(--muted)]"
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
            >
              <X />
            </button>
            <div className="flex items-center justify-center">
              <div className="grid p-3 h-[48px] w-[48px] justify-items-center place-items-center rounded-full bg-[#fff1eb] font-extrabold text-[#b4512d]">
                <TriangleAlert />
              </div>
            </div>
           <h2>Deactivate {memberName}?</h2>
            <p className="modal-copy [margin:-5px_0_0] [color:#7a7268] [font-size:12px] [line-height:1.55]">
              They will no longer be able to log in or submit transactions.
              Their shares, contributions and penalties are kept — you can
              reactivate them anytime.
            </p>
            {error && (
              <p className="form-note error [margin:0] [background:var(--soft-green)] [padding:10px] [border-radius:8px] [color:var(--green)] [font-size:12px]">
                {error}
              </p>
            )}
            <div className="modal-actions [display:flex] [justify-content:end] [gap:9px]">
              <button
                type="button"
                className="secondary [border-radius:10px] [padding:11px_15px] [font-weight:700] [font-size:13px] [display:inline-flex] [align-items:center] [justify-content:center] [gap:7px] [background:#fff] [border:1px_solid_#ded6c5] [color:#6f675b]"
                onClick={() => setOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="danger-button [border:1px_solid_#b4512d] [background:#b4512d] [color:#fff] [border-radius:10px] [padding:11px_15px] [font-weight:700] [font-size:13px] [cursor:pointer]"
                onClick={() => updateStatus("INACTIVE")}
                disabled={busy}
              >
                {busy ? "Deactivating…" : "Deactivate"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
