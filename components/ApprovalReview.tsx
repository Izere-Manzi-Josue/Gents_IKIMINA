"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { rwf } from "@/lib/format";

type Contribution = {
  id: string;
  submissionId: string;
  month: string;
  amount: number;
  penaltyIncluded: number;
  status: string;
  paymentDate: string | Date;
  method: string;
  proofUrl?: string | null;
  note?: string | null;
  rejectionReason?: string | null;
  member: {
    id: string;
    name: string;
    memberNumber: number;
  };
};

export default function ApprovalReview({ rows, initialAction, currency = "RWF" }: { rows: Contribution[]; initialAction?: "approve" | "reject"; currency?: string }) {
  const router = useRouter();

  const [showConfirm, setShowConfirm] = useState(initialAction === "approve");
  const [showReject, setShowReject] = useState(initialAction === "reject");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const member = rows[0]?.member;

  const totalAmount = useMemo(
    () => rows.reduce((sum, row) => sum + row.amount + row.penaltyIncluded, 0),
    [rows],
  );

  const totalShares = rows.length;

  const totalPenalties = rows.reduce(
    (sum, row) => sum + row.penaltyIncluded,
    0,
  );

  async function approveTransaction() {
    if (!rows.length) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/contributions/${rows[0].submissionId}/approve`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: "APPROVED",
          }),
        },
      );

      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Failed to approve transaction");
      setShowConfirm(false);
      setShowSuccess(true);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Failed to approve this transaction.");
    } finally {
      setLoading(false);
    }
  }

  async function rejectTransaction() {
    if (!rows.length || reason.trim().length < 3) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/contributions/${rows[0].submissionId}/approve`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "REJECTED", reason: reason.trim() }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Failed to reject transaction");
      setShowReject(false);
      setMessage("Transaction rejected and the member has been notified.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to reject transaction.");
    } finally {
      setLoading(false);
    }
  }

  function finishApproval() {
    setShowSuccess(false);
    router.push("/admin/approvals");
    router.refresh();
  }

  return (
    <>
      {/* REVIEW CARD */}
      <article className="approval-review-card [background:#fffdf9] [border:1px_solid_#e3ddcf] [border-radius:16px] [padding:24px] max-[700px]:[padding:16px]">
        <div className="approval-review-header [display:flex] [align-items:center] [justify-content:space-between] [gap:20px] [margin-bottom:24px] max-[700px]:[align-items:flex-start] max-[700px]:[flex-direction:column]">
          <div>
            <span className="round large [display:grid] [place-items:center] [width:25px] [height:25px] [border-radius:50%] [background:var(--soft-green)] [color:var(--green)] [font-weight:800] [font-size:11px] [width:38px] [height:38px] [flex:0_0_38px] [display:flex] [align-items:center] [justify-content:center] [background:#dcecdf] [color:#2f6e4a] [font-weight:700]">
              {member?.name
                ?.split(" ")
                .map((x) => x[0])
                .join("")
                .slice(0, 2)}
            </span>

            <div>
              <h2>{member?.name}</h2>

              <p>
                Member #{String(member?.memberNumber).padStart(3, "0")} ·{" "}
                {rwf(totalAmount, currency)}
              </p>
            </div>
          </div>

          <span className="approval-pending-badge [padding:7px_12px] [border-radius:999px] [background:#f7ecd0] [color:#9b670d] [font-size:12px] [font-weight:700]">• Pending</span>
        </div>

        {/* ALLOCATION */}
        <div className="approval-allocation [background:#f6f1e5] [border:1px_solid_#e8dfce] [border-radius:13px] [padding:18px]">
          <div className="allocation-title [color:#9b927f] [font-size:11px] [font-weight:700] [letter-spacing:0.06em] [margin-bottom:12px]">WILL BE ALLOCATED TO</div>

          {rows.map((row) => (
            <div className="allocation-row [display:flex] [justify-content:space-between] [gap:20px] [padding:7px_0] [color:#403a32] [font-size:14px]" key={row.id}>
              <span>{formatMonth(row.month)}</span>

              <span>
                {rwf(row.amount, currency)}
                {row.penaltyIncluded > 0 && (
                  <>
                    {" + "}
                    <strong>{rwf(row.penaltyIncluded, currency)}</strong>
                  </>
                )}
              </span>
            </div>
          ))}

          <div className="allocation-total [border-top:1px_dashed_#d8cfbd] [margin-top:8px] [padding-top:12px] [display:flex] [align-items:center] [gap:8px] [color:#286d4a] [font-size:13px]">
            <span>✓</span>

            <strong>
              +{totalShares} shares
              {totalPenalties > 0 &&
                ` · ${rows.filter((x) => x.penaltyIncluded > 0).length} penalties cleared`}
            </strong>
          </div>
        </div>

        {rows[0].proofUrl && (
          <div className="approval-proof approval-review-proof [position:absolute] [right:18px] [top:69px] [width:118px] [height:96px] [display:flex] [align-items:flex-end] [justify-content:center] [padding-bottom:-1px] [border-radius:9px] [background:repeating-linear-gradient(_135deg,_#f5eddb,_#f5eddb_8px,_#fffaf0_8px,_#fffaf0_16px_)] [border:1px_solid_#e5dcc9] max-[900px]:[position:static] max-[900px]:[margin-top:15px] [grid-column:3] [grid-row:span_2] [flex-direction:column] [align-items:center] [justify-content:flex-start] max-[900px]:[grid-column:1_/_-1] max-[900px]:[grid-row:auto] max-[900px]:[align-items:flex-start] max-[900px]:[margin-top:4px] max-[380px]:[grid-column:1] max-[650px]:[grid-column:1_/_-1] [margin-top:18px] [padding:14px] [border:1px_solid_#e8e1d2] [border-radius:12px] [background:#fff]">
            <small>PROOF OF PAYMENT</small>
            <a href={rows[0].proofUrl} target="_blank" rel="noreferrer" className="proof-image-link [display:block] [color:#2f6e4a] [font-weight:700] [font-size:12px]">
              {rows[0].proofUrl.match(/\.(jpg|jpeg|png|webp)(\?|$)/i) ? <img src={rows[0].proofUrl} alt="Uploaded payment proof" /> : <span>Open uploaded proof</span>}
            </a>
          </div>
        )}
        {rows[0].note && <div className="approval-review-note [margin-top:12px] [padding:12px] [border-radius:10px] [background:#f8f4eb] [color:#6f675b]"><small>MEMBER NOTE</small><p>{rows[0].note}</p></div>}

        {/* INFORMATION */}
        <div className="approval-review-info [display:grid] [grid-template-columns:repeat(3,_1fr)] [gap:20px] [margin:22px_0] max-[700px]:[grid-template-columns:1fr] max-[700px]:[gap:14px]">
          <div>
            <span>PAYMENT DATE</span>
            <strong>
              {new Date(rows[0].paymentDate).toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </strong>
          </div>

          <div>
            <span>METHOD</span>
            <strong>{rows[0].method.replaceAll("_", " ")}</strong>
          </div>

          <div>
            <span>AMOUNT</span>
            <strong>{rwf(totalAmount, currency)}</strong>
          </div>
        </div>

        {error && <div className="settings-feedback settings-feedback-error [margin-bottom:16px] [padding:11px_14px] [border-radius:9px] [font-size:12px] [color:#a23f27] [background:#fff0e9] [border:1px_solid_#edc9ba]">{error}</div>}

        {/* ACTIONS */}
        <div className="approval-review-actions [display:flex] [justify-content:flex-end] [gap:10px] max-[700px]:[flex-direction:column] [flex-wrap:wrap]">
          <button
            type="button"
            className="secondary [border-radius:10px] [padding:11px_15px] [font-weight:700] [font-size:13px] [display:inline-flex] [align-items:center] [justify-content:center] [gap:7px] [background:#fff] [border:1px_solid_#ded6c5] [color:#6f675b]"
            onClick={() => router.push("/admin/approvals")}
          >
            Back
          </button>

          <button type="button" className="approval-reject [border:1px_solid_#e5c7bc] [background:#fffdf9] [color:#b34e38] [order:2] [min-width:110px] [border-color:#e5c2b3] max-[650px]:[flex:1]" onClick={() => setShowReject(true)}>× Reject transaction</button>
          <button type="button" className="primary [border-radius:10px] [padding:11px_15px] [font-weight:700] [font-size:13px] [display:inline-flex] [align-items:center] [justify-content:center] [gap:7px] [background:var(--green)] [color:#f5f1e8] [border:1px_solid_var(--green)]" onClick={() => setShowConfirm(true)}>✓ Approve transaction</button>
        </div>
      </article>

      {/* =====================================================
          APPROVE CONFIRMATION MODAL
          ===================================================== */}
      {showConfirm && (
        <div className="approval-modal-overlay [position:fixed] [inset:0] [z-index:9999] [display:flex] [align-items:center] [justify-content:center] [padding:24px] [background:rgba(41,_37,_31,_0.42)] [backdrop-filter:blur(2px)]">
          <div className="approval-confirm-modal [width:min(536px,_100%)] [background:#fffdf9] [border-radius:22px] [padding:32px] [box-shadow:0_24px_70px_rgba(41,_37,_31,_0.25),_0_5px_20px_rgba(41,_37,_31,_0.1)] max-[700px]:[padding:24px] max-[700px]:[border-radius:18px]">
            <div className="approval-modal-title [display:flex] [align-items:center] [gap:16px] [margin-bottom:22px]">
              <div className="approval-modal-icon [width:52px] [height:52px] [flex:0_0_52px] [display:flex] [align-items:center] [justify-content:center] [border-radius:14px] [background:#e9f3eb] [color:#2f7652] [font-size:25px] [font-weight:700]">✓</div>

              <div>
                <h2>Approve this contribution?</h2>

                <p>
                  {member?.name} · {rwf(totalAmount, currency)}
                </p>
              </div>
            </div>

            <div className="approval-modal-allocation [background:#f6f1e5] [border:1px_solid_#e7decc] [border-radius:14px] [padding:18px]">
              <div className="modal-label [color:#9b927f] [font-size:11px] [font-weight:700] [letter-spacing:0.06em] [margin-bottom:12px]">WILL BE ALLOCATED TO</div>

              {rows.map((row) => (
                <div className="modal-allocation-row [display:flex] [justify-content:space-between] [gap:20px] [padding:7px_0] [color:#403a32] [font-size:14px]" key={row.id}>
                  <span>{formatMonth(row.month)}</span>

                  <span>
                    {rwf(row.amount, currency)}
                    {row.penaltyIncluded > 0 && (
                      <>
                        {" + "}
                        <em>{rwf(row.penaltyIncluded, currency)}</em>
                      </>
                    )}
                  </span>
                </div>
              ))}

              <div className="modal-allocation-summary [border-top:1px_dashed_#d8cfbd] [margin-top:8px] [padding-top:12px] [display:flex] [align-items:center] [gap:8px] [color:#286d4a] [font-size:13px]">
                <span>✓</span>

                <strong>
                  +{totalShares} shares
                  {totalPenalties > 0 &&
                    ` · ${rows.filter((x) => x.penaltyIncluded > 0).length} penalties cleared`}
                </strong>
              </div>
            </div>

            <p className="approval-warning-text [margin:20px_0_22px] [color:#948a7d] [font-size:14px] [line-height:1.6]">
              This updates the member&apos;s balance and the group fund, and is
              recorded in the audit log. It can&apos;t be undone — corrections
              need an adjusting entry.
            </p>

            <div className="approval-modal-actions [display:flex] [justify-content:flex-end] [gap:12px] max-[700px]:[flex-direction:column-reverse]">
              <button
                type="button"
                className="secondary modal-cancel [border-radius:10px] [padding:11px_15px] [font-weight:700] [font-size:13px] [display:inline-flex] [align-items:center] [justify-content:center] [gap:7px] [background:#fff] [border:1px_solid_#ded6c5] [color:#6f675b] [min-width:100px]"
                disabled={loading}
                onClick={() => setShowConfirm(false)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="primary modal-approve [border-radius:10px] [padding:11px_15px] [font-weight:700] [font-size:13px] [display:inline-flex] [align-items:center] [justify-content:center] [gap:7px] [background:var(--green)] [color:#f5f1e8] [border:1px_solid_var(--green)] [min-width:230px]"
                disabled={loading}
                onClick={approveTransaction}
              >
                {loading ? "Approving..." : "✓ Approve transaction"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showReject && (
        <div className="approval-modal-overlay [position:fixed] [inset:0] [z-index:9999] [display:flex] [align-items:center] [justify-content:center] [padding:24px] [background:rgba(41,_37,_31,_0.42)] [backdrop-filter:blur(2px)]">
          <div className="approval-confirm-modal [width:min(536px,_100%)] [background:#fffdf9] [border-radius:22px] [padding:32px] [box-shadow:0_24px_70px_rgba(41,_37,_31,_0.25),_0_5px_20px_rgba(41,_37,_31,_0.1)] max-[700px]:[padding:24px] max-[700px]:[border-radius:18px]">
            <div className="approval-modal-title [display:flex] [align-items:center] [gap:16px] [margin-bottom:22px]"><div className="approval-modal-icon reject [width:52px] [height:52px] [flex:0_0_52px] [display:flex] [align-items:center] [justify-content:center] [border-radius:14px] [background:#e9f3eb] [color:#2f7652] [font-size:25px] [font-weight:700]">×</div><div><h2>Reject this contribution?</h2><p>{member?.name} · {rwf(totalAmount, currency)}</p></div></div>
            <label className="approval-reason-field [display:grid] [gap:7px] [text-align:left] [color:#4a4339] [font-size:12px] [font-weight:700]">Reason for rejection<textarea rows={4} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Explain what the member needs to correct…" /></label>
            {message && <p className="form-note error [margin:0] [background:var(--soft-green)] [padding:10px] [border-radius:8px] [color:var(--green)] [font-size:12px]">{message}</p>}
            <div className="approval-modal-actions [display:flex] [justify-content:flex-end] [gap:12px] max-[700px]:[flex-direction:column-reverse] p-3"><button type="button" className="secondary [border-radius:10px] [padding:11px_15px] [font-weight:700] [font-size:13px] [display:inline-flex] [align-items:center] [justify-content:center] [gap:7px] [background:#fff] [border:1px_solid_#ded6c5] [color:#6f675b]" onClick={() => setShowReject(false)} disabled={loading}>Cancel</button><button type="button" className="danger-button [border:1px_solid_#b4512d] [background:#b4512d] [color:#fff] [border-radius:10px] [padding:11px_15px] [font-weight:700] [font-size:13px] [cursor:pointer]" onClick={rejectTransaction} disabled={loading || reason.trim().length < 3}>{loading ? "Rejecting…" : "Reject transaction"}</button></div>
          </div>
        </div>
      )}

      {/* =====================================================
          SUCCESS MODAL
          ===================================================== */}
      {showSuccess && (
        <div className="approval-modal-overlay [position:fixed] [inset:0] [z-index:9999] [display:flex] [align-items:center] [justify-content:center] [padding:24px] [background:rgba(41,_37,_31,_0.42)] [backdrop-filter:blur(2px)]">
          <div className="approval-success-modal [width:min(504px,_100%)] [background:#fffdf9] [border-radius:22px] [padding:36px_38px] [text-align:center] [box-shadow:0_24px_70px_rgba(41,_37,_31,_0.25),_0_5px_20px_rgba(41,_37,_31,_0.1)] max-[700px]:[padding:24px] max-[700px]:[border-radius:18px]">
            <div className="success-check [width:64px] [height:64px] [margin:0_auto_20px] [display:flex] [align-items:center] [justify-content:center] [border-radius:50%] [background:#2f7652] [border:10px_solid_#e8f2ea] [color:white] [font-size:25px] [font-weight:700]">✓</div>

            <h2>Transaction approved</h2>

            <p>
              {member?.name}&apos;s contribution of{" "}
              <strong>{rwf(totalAmount, currency)}</strong> has been recorded.
            </p>

            <div className="success-summary [display:flex] [justify-content:center] [flex-wrap:wrap] [gap:8px] [margin-bottom:26px]">
              <span>+{totalShares} shares</span>

              {totalPenalties > 0 && (
                <span>
                  {rows.filter((x) => x.penaltyIncluded > 0).length} penalties
                  cleared
                </span>
              )}

              <span>Fund +{rwf(totalAmount, currency)}</span>
            </div>

            <div className="success-actions [display:grid] [grid-template-columns:1fr_1fr] [gap:12px] max-[700px]:[grid-template-columns:1fr]">
              <button
                type="button"
                className="secondary [border-radius:10px] [padding:11px_15px] [font-weight:700] [font-size:13px] [display:inline-flex] [align-items:center] [justify-content:center] [gap:7px] [background:#fff] [border:1px_solid_#ded6c5] [color:#6f675b]"
                onClick={() => router.push(`/admin/members/${member?.id}`)}
              >
                View member
              </button>

              <button
                type="button"
                className="primary [border-radius:10px] [padding:11px_15px] [font-weight:700] [font-size:13px] [display:inline-flex] [align-items:center] [justify-content:center] [gap:7px] [background:var(--green)] [color:#f5f1e8] [border:1px_solid_var(--green)]"
                onClick={finishApproval}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function formatMonth(month: string) {
  const [year, monthNumber] = month.split("-");

  const date = new Date(Number(year), Number(monthNumber) - 1, 1);

  return date.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}
