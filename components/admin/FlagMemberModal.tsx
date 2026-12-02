"use client";

import { useEffect, useState } from "react";

type FlagReason =
| "AMOUNT_MISMATCH"
| "MISSING_PROOF"
| "WRONG_MONTH"
| "WRONG_REFERENCE"
| "OTHER";

type Props = {
open: boolean;
memberName: string;
contributionAmount: number;
currency?: string;
defaultReason?: FlagReason;
defaultMessage?: string;
onClose: () => void;
onSubmit?: (data: {
reason: FlagReason;
message: string;
}) => Promise<void> | void;
};

const reasons: {
value: FlagReason;
label: string;
}[] = [
{
value: "AMOUNT_MISMATCH",
label: "Amount mismatch — penalty missing",
},
{
value: "MISSING_PROOF",
label: "Payment proof missing",
},
{
value: "WRONG_MONTH",
label: "Wrong contribution month",
},
{
value: "WRONG_REFERENCE",
label: "Incorrect payment reference",
},
{
value: "OTHER",
label: "Other issue",
},
];

function formatAmount(amount: number, currency: string) {
return `${new Intl.NumberFormat("en-US").format(
    amount,
  )} ${currency}`;
}

export default function FlagMemberModal({
open,
memberName,
contributionAmount,
currency = "RWF",
defaultReason = "AMOUNT_MISMATCH",
defaultMessage,
onClose,
onSubmit,
}: Props) {
const [reason, setReason] =
useState<FlagReason>(defaultReason);

const [message, setMessage] = useState(
defaultMessage ||
`Hi ${memberName} — your payment needs a quick correction. Please review the contribution details, top up if necessary, and resubmit. Thank you.`,
);

const [saving, setSaving] = useState(false);
const [error, setError] = useState("");

useEffect(() => {
if (!open) return;


setReason(defaultReason);

setMessage(
  defaultMessage ||
    `Hi ${memberName} — your payment needs a quick correction. Please review the contribution details, top up if necessary, and resubmit. Thank you.`,
);

setError("");
setSaving(false);


}, [
open,
memberName,
defaultReason,
defaultMessage,
]);

useEffect(() => {
if (!open) return;


function handleEscape(event: KeyboardEvent) {
  if (event.key === "Escape") {
    onClose();
  }
}

document.addEventListener(
  "keydown",
  handleEscape,
);

document.body.style.overflow = "hidden";

return () => {
  document.removeEventListener(
    "keydown",
    handleEscape,
  );

  document.body.style.overflow = "";
};


}, [open, onClose]);

if (!open) {
return null;
}

async function handleSubmit() {
setError("");


if (!message.trim()) {
  setError(
    "Please enter a message to the member.",
  );
  return;
}

if (!onSubmit) {
  onClose();
  return;
}

setSaving(true);

try {
  await onSubmit({
    reason,
    message: message.trim(),
  });

  onClose();
} catch (err) {
  setError(
    err instanceof Error
      ? err.message
      : "Could not send the message.",
  );
} finally {
  setSaving(false);
}


}

return (
<div
className="flag-modal-overlay [position:fixed] [inset:0] [z-index:1000] [display:flex] [align-items:center] [justify-content:center] [padding:24px] [background:rgba(38,_35,_30,_0.42)] [backdrop-filter:blur(2px)] [-webkit-backdrop-filter:blur(2px)] max-[650px]:[align-items:flex-end] max-[650px]:[padding:10px]"
onMouseDown={(event) => {
if (event.target === event.currentTarget) {
onClose();
}
}}
> <div
     className="flag-modal [width:min(604px,_100%)] [box-sizing:border-box] [padding:34px_34px_33px] [background:#fffdf9] [border:1px_solid_rgba(225,_218,_207,_0.8)] [border-radius:21px] [box-shadow:0_24px_70px_rgba(42,_37,_30,_0.18),_0_8px_25px_rgba(42,_37,_30,_0.08)] [animation:flagModalIn_160ms_ease-out] max-[650px]:[max-height:calc(100vh_-_20px)] max-[650px]:[overflow-y:auto] max-[650px]:[padding:23px_20px_20px] max-[650px]:[border-radius:18px]"
     role="dialog"
     aria-modal="true"
     aria-labelledby="flag-modal-title"
   >
{/* HEADER */} <div className="flag-modal-header [display:flex] [align-items:flex-start] [gap:16px] [margin-bottom:22px] max-[650px]:[gap:12px]"> <div className="flag-modal-icon [width:56px] [height:56px] [flex:0_0_56px] [display:flex] [align-items:center] [justify-content:center] [border-radius:15px] [background:#faebcb] [color:#a46a08] max-[650px]:[width:48px] max-[650px]:[height:48px] max-[650px]:[flex-basis:48px] [font-size:25px] [line-height:1] [font-family:Arial,_sans-serif]"> <span aria-hidden="true">⚑</span> </div>


      <div className="flag-modal-heading [min-width:0] [flex:1]">
        <h2 id="flag-modal-title">
          Flag &amp; message member
        </h2>

        <p>
          {memberName} · contribution{" "}
          {formatAmount(
            contributionAmount,
            currency,
          )}
        </p>
      </div>

      <button
        type="button"
        className="flag-modal-close [display:none] [width:34px] [height:34px] [align-items:center] [justify-content:center] [border:0] [border-radius:8px] [background:transparent] [color:#7b7165] [cursor:pointer] max-[650px]:[display:flex] [font-size:27px] [line-height:1]"
        onClick={onClose}
        aria-label="Close"
      >
        ×
      </button>
    </div>

    {/* REASON */}
    <div className="flag-modal-field [margin-top:19px]">
      <label htmlFor="flag-reason">
        Reason for flag
      </label>

      <div className="flag-modal-select [position:relative]">
        <select
          id="flag-reason"
          value={reason}
          onChange={(event) =>
            setReason(
              event.target.value as FlagReason,
            )
          }
        >
          {reasons.map((item) => (
            <option
              key={item.value}
              value={item.value}
            >
              {item.label}
            </option>
          ))}
        </select>

        <span
          className="flag-select-arrow [position:absolute] [top:50%] [right:15px] [transform:translateY(-50%)] [color:#93897b] [font-size:18px] [line-height:1] [pointer-events:none]"
          aria-hidden="true"
        >
          ▾
        </span>
      </div>
    </div>

    {/* MESSAGE */}
    <div className="flag-modal-field [margin-top:19px]">
      <label htmlFor="flag-message">
        Message to member
      </label>

      <textarea
        id="flag-message"
        value={message}
        onChange={(event) =>
          setMessage(event.target.value)
        }
        rows={4}
        placeholder="Write a message to the member..."
      />
    </div>

    {/* INFORMATION */}
    <div className="flag-modal-info [display:flex] [align-items:flex-start] [gap:11px] [margin-top:20px] [padding:14px_15px] [border-radius:12px] [background:#f7f2e8] [color:#8d8478]">
      <span
        className="flag-info-icon [flex:0_0_auto] [margin-top:1px] [color:#928878] [font-size:17px] [line-height:1]"
        aria-hidden="true"
      >
        ⓘ
      </span>

      <p>
        The transaction stays{" "}
        <strong>Pending</strong> and the member is
        notified. This neither approves nor rejects it.
      </p>
    </div>

    {/* ERROR */}
    {error && (
      <div className="flag-modal-error [margin-top:12px] [padding:10px_12px] [border:1px_solid_#edc9ba] [border-radius:9px] [background:#fff0e9] [color:#a23f27] [font-size:12px]">
        {error}
      </div>
    )}

    {/* ACTIONS */}
    <div className="flag-modal-actions [display:flex] [justify-content:flex-end] [align-items:center] [gap:10px] [margin-top:21px] max-[650px]:[display:grid] max-[650px]:[grid-template-columns:1fr_1fr] max-[420px]:[grid-template-columns:1fr]">
      <button
        type="button"
        className="flag-modal-cancel [height:52px] [padding:0_25px] [border-radius:12px] [font-family:inherit] [font-size:13px] [font-weight:700] [cursor:pointer] [transition:background_150ms_ease,_transform_150ms_ease,_border-color_150ms_ease] [border:1px_solid_#ded5c5] [background:#fffdf9] [color:#514a41] max-[650px]:[width:100%] max-[650px]:[min-width:0] max-[650px]:[padding:0_12px]"
        onClick={onClose}
        disabled={saving}
      >
        Cancel
      </button>

      <button
        type="button"
        className="flag-modal-submit [height:52px] [padding:0_25px] [border-radius:12px] [font-family:inherit] [font-size:13px] [font-weight:700] [cursor:pointer] [transition:background_150ms_ease,_transform_150ms_ease,_border-color_150ms_ease] [min-width:220px] [border:1px_solid_#2f6e4a] [background:#2f6e4a] [color:#fff] max-[650px]:[width:100%] max-[650px]:[min-width:0] max-[650px]:[padding:0_12px] max-[420px]:[order:-1]"
        onClick={handleSubmit}
        disabled={saving}
      >
        {saving
          ? "Sending..."
          : "Flag & send message"}
      </button>
    </div>
  </div>
</div>


);
}
