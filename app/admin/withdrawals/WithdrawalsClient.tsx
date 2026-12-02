"use client";

import { useMemo, useState } from "react";
import { rwf } from "@/lib/format";
import WithdrawalForm from "@/components/WithdrawalForm";

type Withdrawal = {
id: string;
date: string;
beneficiary: string | null;
category: string;
amount: number;
description: string | null;
};

type Props = {
initialRows?: Withdrawal[];
currentFund: number;
currency: string;
};

export default function WithdrawalsClient({
initialRows = [],
currentFund,
currency,
}: Props) {
const [search, setSearch] = useState("");
const filteredRows = useMemo(() => {
  const query = search.trim().toLowerCase();
  if (!query) return initialRows;
  return initialRows.filter((row) =>
    [row.beneficiary ?? "", row.category, row.description ?? "", String(row.amount)]
      .some((value) => value.toLowerCase().includes(query)),
  );
}, [initialRows, search]);

return (
  <div className="withdrawals-page [min-height:100%] [background:#f5f1e8] [color:#29251f]">
    {/* TOP HEADER */}{" "}
    <header className="withdrawals-topbar [display:flex] [align-items:center] [padding:5_16px] ">
      {" "}
      <h1>Record a withdrawal</h1>{" "}
    </header>
    <main className="w-full">
      <div
        className="
  grid
  w-full
  grid-cols-1
  gap-[22px]
  items-start
  min-[1051px]:grid-cols-[minmax(0,640px)_minmax(300px,396px)]
"
      >
        {/* FORM */}
        <section className="withdrawal-form-card [width:100%] [padding:26px] [background:#fffdf9] [border:1px_solid_#e5dfd2] [border-radius:15px] [box-shadow:0_1px_2px_rgba(41,_37,_31,_0.02)] max-[720px]:[padding:18px] max-[720px]:[border-radius:13px] max-[440px]:[padding:15px]">
          <WithdrawalForm currentFund={currentFund} currency={currency} />
        </section>

        {/* FUND IMPACT */}
        <aside className="fund-impact-card [width:100%] [box-sizing:border-box] [padding:25px_24px] [background:#fffdf9] [border:1px_solid_#e5dfd2] [border-radius:15px] [box-shadow:0_1px_2px_rgba(41,_37,_31,_0.02)] max-[1050px]:[max-width:none] max-[720px]:[padding:20px]">
          <h2>Fund impact</h2>

          <div className="fund-row [min-height:28px] [display:flex] [align-items:center] [justify-content:space-between] [gap:20px]">
            <span>Current fund value</span>

            <strong>{rwf(currentFund, currency)}</strong>
          </div>

          <div className="fund-row withdrawal-row [min-height:28px] [display:flex] [align-items:center] [justify-content:space-between] [gap:20px] [background:#fdf7f3]">
            <span>This withdrawal</span>

            <strong>−{rwf(0, currency)}</strong>
          </div>

          <div className="fund-divider [height:1px] [margin:7px_0_13px] [background:#e9e2d7]" />

          <div className="fund-balance [display:flex] [align-items:center] [justify-content:space-between] [gap:20px]">
            <span>Balance after</span>

            <strong>{rwf(currentFund, currency)}</strong>
          </div>

          <div className="fund-warning [display:flex] [align-items:flex-start] [gap:10px] [margin-top:18px] [padding:13px_14px] [border-radius:10px] [background:#fff0e9] max-[440px]:[padding:12px]">
            <span className="warning-icon [flex:0_0_auto] [color:#b4512d] [font-size:18px] [line-height:1]">
              △
            </span>

            <p>
              Withdrawals reduce the group fund and are permanently logged in
              the audit trail with your name attached.
            </p>
          </div>
        </aside>
      </div>

      {/* HISTORY */}
      <section className="withdrawal-history-card [margin-top:24px] [background:#fffdf9] [border:1px_solid_#e5dfd2] [border-radius:15px] [overflow:hidden]">
        <div className="withdrawal-history-header [padding:22px_24px] [border-bottom:1px_solid_#ebe5da] max-[720px]:[padding:18px] [display:flex] [align-items:flex-start] [justify-content:space-between] [gap:16px] max-[650px]:[flex-direction:column]">
          <div>
            <h2 className="font-semibold">Withdrawal history</h2>

            <p>Previous money-out transactions recorded for the group.</p>
          </div>

          {/* <label className="withdrawal-search [display:flex] [align-items:center] [gap:8px] [min-height:38px] [border:1px_solid_#e2dacb] [border-radius:10px] [background:#fffdf9] [color:#9a9185] [padding:0_11px] [width:240px] [flex:0_0_240px] max-[650px]:[width:100%] max-[768px]:[height:30px]">
          <span aria-hidden="true">⌕</span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search withdrawals..."
            aria-label="Search withdrawals"
          />
        </label> */}
        </div>

        <div className="withdrawal-table [width:100%] [overflow-x:auto]">
          <div className="withdrawal-table-head [min-width:850px] [display:grid] [grid-template-columns:110px_minmax(170px,_1.2fr)_minmax(150px,_1fr)_140px_minmax(200px,_1.5fr)] [gap:18px] [align-items:center] [padding:14px_24px] [background:#faf7f1] [color:#8a8174] [font-size:10px] [font-weight:700] [text-transform:uppercase] [letter-spacing:0.06em]">
            <span>Date</span>
            <span>Reference</span>
            <span>Category</span>
            <span>Amount</span>
            <span>Notes</span>
          </div>

          {filteredRows.map((withdrawal) => (
            <div
              className="withdrawal-table-row [min-width:850px] [display:grid] [grid-template-columns:110px_minmax(170px,_1.2fr)_minmax(150px,_1fr)_140px_minmax(200px,_1.5fr)] [gap:18px] [align-items:center] [padding:14px_24px] [border-top:1px_solid_#eee8dd] [color:#554d43] [font-size:12px]"
              key={withdrawal.id}
            >
              <span>
                {new Date(withdrawal.date).toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
              </span>

              <span className="withdrawal-beneficiary [color:#29251f] [font-weight:600]">
                {withdrawal.beneficiary || "—"}
              </span>

              <span>
                {withdrawal.category
                  .replaceAll("_", " ")
                  .replace(/\b\w/g, (char) => char.toUpperCase())}
              </span>

              <span className="withdrawal-amount [color:#b4512d] [font-weight:700]">
                −{rwf(withdrawal.amount, currency)}
              </span>

              <span>{withdrawal.description || "—"}</span>
            </div>
          ))}

          {filteredRows.length === 0 && (
            <div className="withdrawal-empty [padding:40px_24px] [text-align:center] [color:#948a7d] [font-size:13px]">
              {initialRows.length === 0
                ? "No withdrawals have been recorded yet."
                : "No withdrawals match your search."}
            </div>
          )}
        </div>
      </section>
    </main>
  </div>
);
}
