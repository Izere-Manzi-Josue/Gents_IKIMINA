"use client";

import { Upload } from "lucide-react";
import { useState } from "react";

type Props = {
currentFund: number;
currency?: string;
onAmountChange?: (amount: number) => void;
};

const categories = [
{
value: "INVESTMENT",
label: "Investment",
},
{
value: "OPERATIONAL_EXPENSE",
label: "Operational expense",
},
{
value: "EMERGENCY_FUND",
label: "Emergency fund",
},
{
value: "MEMBER_REFUND",
label: "Member refund",
},
{
value: "OTHER",
label: "Other",
},
];

export default function WithdrawalForm({
currentFund,
currency = "RWF",
onAmountChange,
}: Props) {
const [amount, setAmount] = useState("");
const [date, setDate] = useState(
new Date().toISOString().split("T")[0],
);
const [category, setCategory] = useState("INVESTMENT");
const [beneficiary, setBeneficiary] = useState("");
const [description, setDescription] = useState("");
const [documentUrl, setDocumentUrl] = useState("");

const [uploading, setUploading] = useState(false);
const [saving, setSaving] = useState(false);
const [message, setMessage] = useState("");
const [error, setError] = useState("");

const numericAmount = Number(amount.replace(/,/g, "")) || 0;

const balanceAfter = Math.max(currentFund - numericAmount, 0);

function formatAmount(value: number) {
return new Intl.NumberFormat("en-US").format(value);
}

function handleAmountChange(value: string) {
const numbersOnly = value.replace(/[^\d]/g, "");


if (!numbersOnly) {
  setAmount("");
  onAmountChange?.(0);
  return;
}

const numericValue = Number(numbersOnly);

setAmount(numbersOnly);
onAmountChange?.(numericValue);

}

async function uploadProof(file: File) {
setUploading(true);
setError("");
setMessage("");

try {
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("The document must be smaller than 5 MB.");
  }

  const allowedTypes = [
    "application/pdf",
    "image/jpeg",
    "image/png",
  ];

  if (!allowedTypes.includes(file.type)) {
    throw new Error("Only PDF, JPG and PNG files are allowed.");
  }

  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch("/api/upload", {
    method: "POST",
    body: formData,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Upload failed.");
  }

  setDocumentUrl(data.url);
  setMessage("Document uploaded successfully.");
} catch (err) {
  setError(
    err instanceof Error
      ? err.message
      : "Could not upload document.",
  );
} finally {
  setUploading(false);
}


}

async function submit(e: React.FormEvent<HTMLFormElement>) {
e.preventDefault();

setError("");
setMessage("");

if (numericAmount <= 0) {
  setError("Enter a valid withdrawal amount.");
  return;
}

if (numericAmount > currentFund) {
  setError(
    "The withdrawal cannot be greater than the current group fund.",
  );
  return;
}

if (!date) {
  setError("Please select a withdrawal date.");
  return;
}

if (!beneficiary.trim()) {
  setError("Please enter a reference or beneficiary.");
  return;
}

if (!description.trim()) {
  setError("Please enter notes or a justification.");
  return;
}

setSaving(true);

try {
  const response = await fetch("/api/withdrawals", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: numericAmount,
      date,
      category,
      beneficiary: beneficiary.trim(),
      description: description.trim(),
      documentUrl: documentUrl || null,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || "Could not record withdrawal.",
    );
  }

  setAmount("");
  setBeneficiary("");
  setDescription("");
  setDocumentUrl("");

  onAmountChange?.(0);

  setMessage("Withdrawal recorded successfully.");

  setTimeout(() => {
    window.location.reload();
  }, 700);
} catch (err) {
  setError(
    err instanceof Error
      ? err.message
      : "Could not record withdrawal.",
  );
} finally {
  setSaving(false);
}


}

return (
  <form
    className="withdrawal-form [display:grid] [grid-template-columns:minmax(0,_1fr)_minmax(0,_1fr)] [gap:20px_18px] max-[720px]:[grid-template-columns:1fr] max-[720px]:[gap:17px]"
    onSubmit={submit}
  >
    {/* TRANSACTION TYPE */}{" "}
    <div className="withdrawal-field full [min-width:0] [width:100%]">
      {" "}
      <label>Transaction type</label>
      <div className="withdrawal-type-box [min-height:50px] [display:flex] [align-items:center] [justify-content:space-between] [gap:16px] [padding:0_15px] [background:#fff0e9] [border:1px_solid_#edcdbd] [border-radius:11px] max-[720px]:[align-items:flex-start] max-[720px]:[flex-direction:column] max-[720px]:[gap:7px] max-[720px]:[padding:13px_14px]">
        <div className="withdrawal-type-left [display:flex] [align-items:center] [gap:11px] [min-width:0]">
          <span className="withdrawal-dot [width:10px] [height:10px] [flex:0_0_10px] [border-radius:999px] [background:#c45d35]" />
          <strong>Withdrawal — money out</strong>
        </div>

        <span>Reduces the group fund</span>
      </div>
    </div>
    {/* AMOUNT */}
    <div className="withdrawal-field [min-width:0]">
      <label htmlFor="amount">Amount</label>

      <div className="input-with-suffix [position:relative]">
        <input
          id="amount"
          type="text"
          inputMode="numeric"
          placeholder="1,000,000"
          value={amount ? formatAmount(numericAmount) : ""}
          onChange={(e) => handleAmountChange(e.target.value)}
          autoComplete="off"
        />

        <span>{currency}</span>
      </div>
    </div>
    {/* DATE */}
    <div className="withdrawal-field [min-width:0]">
      <label htmlFor="date">Date</label>

      <input
        id="date"
        type="date"
        value={date}
        onChange={(e) => setDate(e.target.value)}
      />
    </div>
    {/* CATEGORY */}
    <div className="withdrawal-field [min-width:0]">
      <label htmlFor="category">Category</label>

      <div className="withdrawal-select-wrapper [position:relative]">
        <select
          id="category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          {categories.map((item) => (
            <option value={item.value} key={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </div>
    </div>
    {/* REFERENCE */}
    <div className="withdrawal-field [min-width:0]">
      <label htmlFor="beneficiary">Reference</label>

      <input
        id="beneficiary"
        type="text"
        placeholder="Land plot — Kicukiro"
        value={beneficiary}
        onChange={(e) => setBeneficiary(e.target.value)}
      />
    </div>
    {/* PROOF */}
    <div className="col-span-full w-full min-w-0">
      <label className="mb-2 block text-sm font-semibold text-[#29251f]">
        Justification / proof
      </label>

      <label className="relative box-border flex min-h-[148px] w-full cursor-pointer flex-col items-center justify-center gap-2.5 overflow-hidden rounded-[14px] border border-dashed border-[#dfc89d] bg-[#fffaf0] bg-[repeating-linear-gradient(-45deg,rgba(246,238,218,0.9)_0,rgba(246,238,218,0.9)_8px,rgba(255,253,249,0.95)_8px,rgba(255,253,249,0.95)_17px)] p-5 text-center transition-colors duration-200 hover:border-[#c9ab74] focus-within:border-[#26231e] max-[440px]:min-h-[135px]">
        <input
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];

            if (file) {
              uploadProof(file);
            }
          }}
        />

        <span className="flex h-[46px] w-[46px] items-center justify-center rounded-xl border border-[#e3dbcc] bg-[#fffdf9] text-[#5f574c] shadow-[0_1px_2px_rgba(41,37,31,0.06)]">
          <Upload size={18} strokeWidth={2} aria-hidden="true" />
        </span>

        <strong
          className={`text-base font-semibold ${
            documentUrl && !uploading ? "text-[#2f6f4e]" : "text-[#6b6358]"
          }`}
        >
          {uploading
            ? "Uploading..."
            : documentUrl
              ? "Document uploaded ✓"
              : "Receipt or group resolution document"}
        </strong>

        <small className="font-mono text-[11px] tracking-[0.02em] text-[#9a9185]">
          PDF · JPG · PNG — max 5 MB
        </small>
      </label>
    </div>
    {/* NOTES */}
    <div className="withdrawal-field full [min-width:0] [width:100%]">
      <label htmlFor="description">Notes</label>

      <textarea
        id="description"
        rows={3}
        placeholder="Approved by group vote on 12 Jun 2026. Deposit toward land purchase."
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
    </div>
    {/* ERROR */}
    {error && (
      <div className="withdrawal-message withdrawal-error full [padding:11px_13px] [border-radius:9px] [font-size:12px] [line-height:1.45] [color:#a33f26] [background:#fff0e9] [border:1px_solid_#efc9ba] [width:100%]">
        {error}
      </div>
    )}
    {/* SUCCESS */}
    {message && (
      <div className="withdrawal-message withdrawal-success full [padding:11px_13px] [border-radius:9px] [font-size:12px] [line-height:1.45] [color:#27613f] [background:#edf6ef] [border:1px_solid_#cfe2d3] [width:100%]">
        {message}
      </div>
    )}
    {/* SUBMIT */}
    <button
      className="withdrawal-submit full [height:49px] [border:0] [border-radius:10px] [background:#b4512d] [color:#ffffff] [font-family:inherit] [font-size:14px] [font-weight:700] [cursor:pointer] [transition:background_150ms_ease,_transform_150ms_ease,_box-shadow_150ms_ease] [width:100%]"
      type="submit"
      disabled={saving || uploading}
    >
      {saving ? "Recording..." : "Record withdrawal"}
    </button>
  </form>
);
}
