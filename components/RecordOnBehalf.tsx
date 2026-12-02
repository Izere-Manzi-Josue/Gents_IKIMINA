"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";

function label(month: string) {
  const [year, monthNumber] = month.split("-").map(Number);

  const date = new Date(0);
  date.setFullYear(year, monthNumber - 1, 1);
  return date.toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
  });
}

function monthsLabel(months: string[]) {
  if (!months.length) {
    return "Select months";
  }

  const sorted = [...months].sort();

  if (sorted.length === 1) {
    return label(sorted[0]);
  }

  const first = label(sorted[0]);
  const last = label(sorted[sorted.length - 1]);

  const firstYear = sorted[0].split("-")[0];
  const lastYear = sorted[sorted.length - 1].split("-")[0];

  if (firstYear === lastYear) {
    const firstMonth = first.split(" ")[0];
    const lastMonth = last.split(" ")[0];

    return `${firstMonth}–${lastMonth} ${firstYear} (${months.length})`;
  }

  return `${first}–${last} (${months.length})`;
}

function money(value: number, currency: string) {
  return `${value.toLocaleString("en-US")} ${currency}`;
}

export default function RecordOnBehalf({
  memberId,
  memberName,
  memberNumber,
  monthlyShare,
  currency,
  missingMonths,
  penaltyMap,
  defaultPenalty,
  recordedMonths,
}: {
  memberId: string;
  memberName: string;
  memberNumber: number;
  monthlyShare: number;
  currency: string;
  missingMonths: string[];
  penaltyMap: Record<string, number>;
  defaultPenalty: number;
  recordedMonths: Set<string>;
}) {
  const router = useRouter();
  const currentYear = new Date().getFullYear();

  /*
   * The month picker is intentionally not bounded to a small list of years.
   * The treasurer can move the calendar backwards or forwards indefinitely.
   * Paid/pending months remain visible for status, but cannot be recorded twice.
   */
  const [monthsOpen, setMonthsOpen] = useState(false);
  const monthsPickerRef = useRef<HTMLDivElement>(null);
  const [visibleYear, setVisibleYear] = useState(currentYear);
  useEffect(() => {
    function closeOutside(event: MouseEvent) {
      if (monthsPickerRef.current && !monthsPickerRef.current.contains(event.target as Node)) setMonthsOpen(false);
    }
    function closeEscape(event: KeyboardEvent) { if (event.key === "Escape") setMonthsOpen(false); }
    document.addEventListener("mousedown", closeOutside);
    document.addEventListener("keydown", closeEscape);
    return () => { document.removeEventListener("mousedown", closeOutside); document.removeEventListener("keydown", closeEscape); };
  }, []);
  const currentMonthKey = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Kigali", year: "numeric", month: "2-digit",
  }).format(new Date());

  function monthKey(year: number, month: number) {
    return `${year}-${String(month).padStart(2, "0")}`;
  }

  const availableMonths = useMemo(
    () => Array.from({ length: 12 }, (_, index) => monthKey(visibleYear, index + 1)),
    [visibleYear],
  );

  /*
   * Initially select the outstanding months.
   *
   * This keeps the existing behaviour where the modal opens
   * with the member's unpaid months already selected.
   */
  const initialMonths = useMemo(() => {
    return [...missingMonths].sort();
  }, [missingMonths]);

  const [months, setMonths] = useState<string[]>(initialMonths);

  const [withPenalty, setWithPenalty] = useState(true);

  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  const [note, setNote] = useState("");

  const [busy, setBusy] = useState(false);

  const [message, setMessage] = useState("");

  /*
   * Base contribution.
   *
   * Example:
   * monthlyShare = 20,000
   * selected months = 3
   *
   * contribution = 60,000
   */
  const contributionAmount = useMemo(() => {
    return monthlyShare * months.length;
  }, [monthlyShare, months.length]);

  /*
   * Calculate penalties for EVERY selected month.
   *
   * penaltyMap is expected to contain entries such as:
   *
   * {
   *   "2026-01": 2000,
   *   "2026-02": 2000,
   *   "2026-03": 4000
   * }
   */
 const penaltyAmount = useMemo(() => {
   if (!withPenalty) {
     return 0;
   }
   return [...months].reduce(
     (sum, month) => sum + (month <= currentMonthKey ? Number(penaltyMap[month] ?? defaultPenalty) : 0),
     0,
   );
 }, [withPenalty, months, penaltyMap, defaultPenalty, currentMonthKey]);
  /*
   * FINAL PAYMENT.
   *
   * This is the important correction:
   *
   * total = contribution + penalty
   */
  const totalAmount = useMemo(() => {
    return contributionAmount + penaltyAmount;
  }, [contributionAmount, penaltyAmount]);

  /*
   * Penalty for each selected month.
   * Useful for showing the admin exactly what is being charged.
   */
  const selectedPenaltyDetails = useMemo(() => {
    return [...months].sort().map((month) => ({
      month,
      penalty: withPenalty && month <= currentMonthKey ? Number(penaltyMap[month] ?? defaultPenalty) : 0,
    }));
  }, [months, penaltyMap, withPenalty, defaultPenalty, currentMonthKey]);

  function toggleMonth(month: string) {
    setMonths((current) => {
      if (current.includes(month)) {
        return current.filter((item) => item !== month);
      }

      return [...current, month].sort();
    });

    setMessage("");
  }


  async function submit(event: React.FormEvent) {
    event.preventDefault();

    if (!months.length) {
      setMessage("Select at least one month.");
      return;
    }

    if (!date) {
      setMessage("Select the payment date.");
      return;
    }

    if (totalAmount <= 0) {
      setMessage("Payment amount must be greater than zero.");
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      const response = await fetch(`/api/members/${memberId}/record`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          /*
           * Keep the complete payment breakdown.
           */
          months,

          monthlyShare,

          penaltyIncluded: penaltyAmount,
          /*
           * `amount` is the actual amount received.
           *
           * IMPORTANT:
           * This is now contribution + penalty.
           */
          amount: totalAmount,

          paymentDate: date,

          /*
           * Proof/note is optional.
           *
           * An empty string is intentionally allowed.
           */
          note: note.trim() || null,

          memberId,

          memberNumber,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not record payment.");
      }

      setMessage(
        `Payment of ${money(totalAmount, currency)} recorded and approved.`,
      );

      setTimeout(() => {
        router.push(`/admin/members/${memberId}`);
        router.refresh();
      }, 900);
    } catch (err) {
      setMessage(
        err instanceof Error ? err.message : "Could not record payment.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="record-behalf-form [width:100%]" onSubmit={submit}>
      {/* =========================================
          PENALTY INCLUDED
      ========================================= */}

      <div className="record-behalf-field [position:relative] [width:100%] [margin-bottom:16px]">
        <label>Penalty included?</label>

        <div className="record-penalty-toggle [display:grid] [grid-template-columns:1fr_1fr] [width:100%] [height:42px] [padding:4px] [background:#eee9df] [border-radius:10px]">
          <button
            type="button"
            className={withPenalty ? "active" : ""}
            onClick={() => {
              setWithPenalty(true);
              setMessage("");
            }}
          >
            With penalty
          </button>

          <button
            type="button"
            className={!withPenalty ? "active" : ""}
            onClick={() => {
              setWithPenalty(false);
              setMessage("");
            }}
          >
            Without penalty
          </button>
        </div>
      </div>

      {/* =========================================
          AMOUNT / MONTHS / DATE
      ========================================= */}

      <div className="record-three-fields [display:grid] [grid-template-columns:minmax(0,_1fr)_minmax(0,_1.25fr)_minmax(0,_1fr)] [gap:12px] [margin-bottom:1px] max-[700px]:[grid-template-columns:1fr]">
        {/* AMOUNT */}

        <div className="record-behalf-field [position:relative] [width:100%] [margin-bottom:16px]">
          <label>Amount</label>

          <div className="record-input-with-suffix [position:relative]">
            <input value={totalAmount.toLocaleString("en-US")} readOnly />

            <span>{currency}</span>
          </div>

          {/* Small breakdown while preserving UI */}

          <div className="record-payment-breakdown">
            <div>
              <span>Contribution</span>
              <strong>{contributionAmount.toLocaleString("en-US")}</strong>
            </div>

            <div>
              <span>Penalty</span>
              <strong>{penaltyAmount.toLocaleString("en-US")}</strong>
            </div>

            <div>
              <span>Total</span>
              <strong>{totalAmount.toLocaleString("en-US")}</strong>
            </div>
          </div>
        </div>

        {/* MONTHS */}

        <div ref={monthsPickerRef} className="record-behalf-field months-field [position:relative] [width:100%] [margin-bottom:16px] [margin-top:1px]">
          <label>Months</label>

          <button
            type="button"
            className={`record-month-select ${!months.length ? "empty" : ""} [width:100%] [height:43px] [display:flex] [align-items:center] [justify-content:space-between] [padding:0_12px] [border:1px_solid_#ddd5c8] [border-radius:10px] [background:#fff] [color:#28231f] [font-family:inherit] [font-size:13px] [cursor:pointer] [text-align:left]`}
            onClick={() => setMonthsOpen((value) => !value)}
            disabled={!availableMonths.length}
          >
            <span>{monthsLabel(months)}</span>

            <span className="month-arrow [color:#8c857b] [font-size:11px]">
              {monthsOpen ? "▴" : "▾"}
            </span>
          </button>

          {monthsOpen && availableMonths.length > 0 && (
            <div className="record-month-dropdown [position:absolute] [z-index:100] [top:calc(100%_-_9px)] [left:0] [right:0] [overflow:hidden] [background:#fff] [border:1px_solid_#ded6ca] [border-radius:10px] [box-shadow:0_14px_35px_rgba(0,_0,_0,_0.14)]">
              {/* =================================
                  YEAR ACTIONS
              ================================= */}

              <div className="record-month-year-group">
                <div className="record-month-year-header [display:flex] [align-items:center] [justify-content:space-between] [padding:7px_10px] [border-bottom:1px_solid_#eee9e1] [background:#faf8f4]">
                  <button
                    type="button"
                    onClick={() => setVisibleYear((year) => year - 1)}
                    aria-label="Previous year"
                  >
                    <ChevronLeft />
                  </button>
                  <input
                    className="record-year-input [width:58px] [border:1px_solid_#e0d9c9] [border-radius:8px] [background:#fff] [color:#29251f] [text-align:center] [font:700_12px/28px_Plus_Jakarta_Sans,sans-serif] [height:28px] [padding:0_4px] [outline:none] [height:27px] [line-height:27px]"
                    type="number"
                    min="1"
                    max="9999"
                    value={visibleYear}
                    onChange={(event) => {
                      const value = Number(event.target.value);
                      if (
                        Number.isInteger(value) &&
                        value >= 1 &&
                        value <= 9999
                      ) {
                        setVisibleYear(value);
                      }
                    }}
                    aria-label="Record payment calendar year"
                  />
                  <button
                    type="button"
                    onClick={() => setVisibleYear((year) => year + 1)}
                    aria-label="Next year"
                  >
                   <ChevronRight />
                  </button>
                </div>

                <div className="record-month-dropdown-list [max-height:190px] [overflow-y:auto] [padding:5px]">
                  {availableMonths.map((month) => {
                    const selected = months.includes(month);
                    const recorded = recordedMonths.has(month);
                    const monthPenalty =
                      month <= currentMonthKey
                        ? Number(penaltyMap[month] ?? defaultPenalty)
                        : 0;

                    return (
                      <button
                        type="button"
                        key={month}
                        disabled={recorded}
                        className={[
                          "month-option",
                          selected ? "selected" : "",
                          recorded ? "locked" : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                        onClick={() => {
                          if (!recorded) toggleMonth(month);
                        }}
                      >
                        <span className="month-option-check [width:17px] [height:17px] [display:flex] [align-items:center] [justify-content:center] [flex:0_0_17px] [border:1px_solid_#d5cec2] [border-radius:4px] [background:#fff] [color:transparent] [font-size:11px] [font-weight:700]">
                          {recorded
                            ? months.includes(month)
                              ? "✓"
                              : ""
                            : selected
                              ? "✓"
                              : ""}
                        </span>

                        <span className="month-option-name">
                          {label(month)}
                        </span>

                        <span className="month-option-status [margin-left:auto] [font-size:9px] [color:#9a9182] [white-space:nowrap]">
                          {recorded
                            ? "Already recorded"
                            : withPenalty && monthPenalty > 0
                              ? `+ ${monthPenalty.toLocaleString("en-US")}`
                              : "Select"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* =================================
                  DROPDOWN FOOTER
              ================================= */}

              <div className="record-month-dropdown-footer [display:flex] [align-items:center] [justify-content:space-between] [padding:8px_10px] [border-top:1px_solid_#eee9e1] [background:#faf8f4] [color:#8e887f] [font-size:10px]">
                <span>{months.length} selected</span>

                <button type="button" onClick={() => setMonthsOpen(false)}>
                  Done
                </button>
              </div>
            </div>
          )}
        </div>

        {/* DATE */}

        <div className="record-behalf-field [position:relative] [width:100%] [margin-bottom:16px]">
          <label>Date</label>

          <input
            className="record-date-input [color-scheme:light]"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            required
          />
        </div>
      </div>

      {/* =========================================
          PROOF / NOTE
      ========================================= */}

      <div className="record-behalf-field [position:relative] [width:100%] [margin-bottom:16px]">
        <label>
          Proof / note <span>(optional)</span>
        </label>

        <textarea
          rows={2}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Received payment in cash — covers the selected months."
        />
      </div>

      {/* =========================================
          AUDIT MESSAGE
      ========================================= */}

      <div className="record-audit-message [display:flex] [align-items:flex-start] [gap:10px] [width:100%] [box-sizing:border-box] [padding:12px_14px] [margin-bottom:16px] [border-radius:10px] [background:#e7f1e8] [color:#3b7655]">
        <span className="record-audit-icon [display:flex] [align-items:center] [justify-content:center] [width:15px] [height:15px] [flex:0_0_15px] [margin-top:1px] [border:1.5px_solid_#39805a] [border-radius:50%] [font-size:9px] [font-weight:800]">
          ✓
        </span>

        <p>
          This payment will be recorded on behalf of{" "}
          <strong>{memberName}</strong> and auto-approved. The admin recording
          it will be attributed in the audit log.
        </p>
      </div>

      {/* =========================================
          MESSAGE
      ========================================= */}

      {message && (
        <div
          className={`record-form-message ${
            message.includes("Could") ||
            message.includes("Select") ||
            message.includes("greater")
              ? "error"
              : "success"
          } [margin-bottom:12px] [padding:10px_12px] [border-radius:8px] [font-size:12px]`}
        >
          {message}
        </div>
      )}

      {/* =========================================
          ACTIONS
      ========================================= */}

      <div className="record-modal-actions [display:flex] [justify-content:flex-end] [align-items:center] [gap:10px] [margin-top:2px] max-[480px]:[flex-direction:column-reverse]">
        <button
          type="button"
          className="record-cancel-button [height:42px] [padding:0_20px] [border-radius:10px] [font-family:inherit] [font-size:13px] [font-weight:600] [cursor:pointer] [transition:background_0.15s_ease,_transform_0.1s_ease] [min-width:88px] [border:1px_solid_#ddd4c7] [background:#ffffff] [color:#595149] max-[480px]:[width:100%]"
          onClick={() => router.back()}
          disabled={busy}
        >
          Cancel
        </button>

        <button
          type="submit"
          className="record-submit-button [height:42px] [padding:0_20px] [border-radius:10px] [font-family:inherit] [font-size:13px] [font-weight:600] [cursor:pointer] [transition:background_0.15s_ease,_transform_0.1s_ease] [min-width:162px] [border:0] [background:#2f7651] [color:#ffffff] max-[480px]:[width:100%]"
          disabled={busy || !months.length || totalAmount <= 0}
        >
          {busy ? "Recording…" : "Record & approve"}
        </button>
      </div>
    </form>
  );
}
