"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { rwf } from "@/lib/format";

type Transaction = {
  id: string;
  date: Date | string;
  member: string;
  memberNumber: number | null;
  type: "CONTRIBUTION" | "WITHDRAWAL";
  amount: number;
  detail: string;
  status: string;
  proofUrl?: string | null;
  method?: string | null;
  reference?: string | null;
  paymentDate?: Date | string | null;
  note?: string | null;
  beneficiary?: string | null;
  category?: string | null;
  description?: string | null;
  submissionId?: string;
};

type Props = {
  transactions: Transaction[];
  currency: string;
};

export default function TransactionsClient({
  transactions,
  currency,
}: Props) {
  const router = useRouter();
  const [rows, setRows] = useState(transactions);
  const [filter, setFilter] = useState<
    "ALL" | "CONTRIBUTION" | "WITHDRAWAL"
  >("ALL");

  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Transaction | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState("");

  const filteredTransactions = useMemo(() => {
    return rows.filter((transaction) => {
      const matchesFilter =
        filter === "ALL" || transaction.type === filter;

      const query = search.trim().toLowerCase();

      const matchesSearch =
        !query ||
        transaction.member.toLowerCase().includes(query) ||
        transaction.detail.toLowerCase().includes(query) ||
        transaction.status.toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [rows, filter, search]);

  function formatDate(date: Date | string) {
    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  function initials(name: string) {
    return name
      .split(" ")
      .map((x) => x[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }

  function exportCsv() {
    window.location.href = "/api/reports/contributions.csv";
  }

  async function deleteTransaction() {
    if (!confirmDelete) return;
    setDeleting(true); setActionError("");
    try {
      const response = await fetch(`/api/admin/transactions/${confirmDelete.id}?type=${confirmDelete.type}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not delete transaction.");
      const removed = confirmDelete.type === "CONTRIBUTION"
        ? (confirmDelete.submissionId || confirmDelete.id)
        : confirmDelete.id;
      setRows(current => current.filter(row => confirmDelete.type === "CONTRIBUTION" ? (row.submissionId || row.id) !== removed : row.id !== removed));
      setConfirmDelete(null);
      setSelected(null);
      router.refresh();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not delete transaction.");
    } finally { setDeleting(false); }
  }

  return (
    <div className="transactions-page [width:100%] [min-width:0]">
      {/* HEADER */}
      <div className="transactions-toolbar [display:flex] [align-items:center] [justify-content:space-between] [gap:20px] [margin-bottom:16px] max-[1100px]:[padding:20px] max-[1100px]:[flex-direction:column] max-[1100px]:[align-items:stretch] max-[700px]:[padding:16px] max-[700px]:[margin-bottom:20px] max-[480px]:[gap:14px]">

        {/* TITLE */}
        <div className="transactions-title">
          <h1 className="">
            Transactions
          </h1>
        </div>

        {/* FILTERS */}
        <div className="transactions-filters [display:flex] [align-items:center] [justify-content:flex-end] [gap:9px] [min-width:0] max-[1100px]:[width:100%] max-[1100px]:[justify-content:flex-start] max-[1100px]:[flex-wrap:wrap] max-[700px]:[gap:7px] max-[480px]:[display:grid] max-[480px]:[grid-template-columns:repeat(3,minmax(0,1fr))]">

          {/* ALL */}
          <button
            type="button"
            className={`filter-button ${
              filter === "ALL" ? "active" : ""
            } [height:40px] [padding:0_17px] [border:1px_solid_#e1dacd] [border-radius:11px] [background:#fffdf9] [color:#625d54] [font-size:14px] [font-weight:500] [cursor:pointer] [transition:0.18s_ease] [white-space:nowrap] max-[650px]:[padding:0_13px] max-[480px]:[width:100%] max-[480px]:[padding:0_7px] max-[480px]:[font-size:12px]`}
            onClick={() => setFilter("ALL")}
          >
            All
          </button>

          {/* CONTRIBUTIONS */}
          <button
            type="button"
            className={`filter-button ${
              filter === "CONTRIBUTION" ? "active" : ""
            } [height:40px] [padding:0_17px] [border:1px_solid_#e1dacd] [border-radius:11px] [background:#fffdf9] [color:#625d54] [font-size:14px] [font-weight:500] [cursor:pointer] [transition:0.18s_ease] [white-space:nowrap] max-[650px]:[padding:0_13px] max-[480px]:[width:100%] max-[480px]:[padding:0_5px] max-[480px]:[font-size:11px]`}
            onClick={() => setFilter("CONTRIBUTION")}
          >
            Contributions
          </button>

          {/* WITHDRAWALS */}
          <button
            type="button"
            className={`filter-button ${
              filter === "WITHDRAWAL" ? "active" : ""
            } [height:40px] [padding:0_17px] [border:1px_solid_#e1dacd] [border-radius:11px] [background:#fffdf9] [color:#625d54] [font-size:14px] [font-weight:500] [cursor:pointer] [transition:0.18s_ease] [white-space:nowrap] max-[650px]:[padding:0_13px] max-[480px]:[width:100%] max-[480px]:[padding:0_5px] max-[480px]:[font-size:11px]`}
            onClick={() => setFilter("WITHDRAWAL")}
          >
            Withdrawals
          </button>

          {/* SEARCH */}
          <div className="transactions-search [width:184px] [height:40px] [display:flex] [align-items:center] [gap:8px] [padding:0_13px] [border:1px_solid_#e1dacd] [border-radius:11px] [background:#fffdf9] [flex-shrink:0] max-[700px]:[width:100%] max-[700px]:[order:10] max-[480px]:[grid-column:1/-1] max-[480px]:[height:42px]">

            <span className="[font-size:17px] [color:#8b8275]">
              ⌕
            </span>

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              className="[width:100%] [min-width:0] [border:0] [outline:0] [background:transparent] [font-size:14px] [color:#403a32]"
            />
          </div>

          {/* EXPORT */}
          <button
            type="button"
            className="export-button [height:40px] [padding:0_17px] [border:1px_solid_#e1dacd] [border-radius:11px] [background:#fffdf9] [color:#625d54] [font-size:14px] [font-weight:600] [cursor:pointer] [transition:0.18s_ease] [display:flex] [align-items:center] [justify-content:center] [gap:8px] [white-space:nowrap] max-[650px]:[padding:0_13px] max-[480px]:[grid-column:1/-1] max-[480px]:[width:100%]"
            onClick={exportCsv}
          >
            <span>↥</span>
            Export
          </button>
        </div>
      </div>

      {/* TABLE */}
      <article className="transactions-table-card [width:100%] [min-width:0] [border:1px_solid_#e4ddcf] [border-radius:17px] [background:#fffdf9] [box-shadow:0_1px_2px_rgba(35,_30,_20,_0.02)] [overflow:hidden] max-[1100px]:[overflow-x:auto] max-[700px]:[border-radius:14px]">

        <div className="transactions-table [width:100%] [min-width:950px]">

          {/* TABLE HEADER */}
          <div className="transactions-row transactions-heading [min-height:48px] [display:grid] [grid-template-columns:130px_minmax(210px,_1fr)_150px_130px_150px_110px] [align-items:center] [column-gap:0] [padding:0_25px] [border-bottom:1px_solid_#eee7da] [background:#f4efe4] [color:#8b8377] [font-size:12px] [font-weight:600] [letter-spacing:0.04em]">

            <span>DATE</span>
            <span>MEMBER</span>
            <span>TYPE</span>
            <span>AMOUNT</span>
            <span>DETAIL</span>
            <span>STATUS</span>
          </div>

          {/* ROWS */}
          {filteredTransactions.map((transaction) => {
            const contribution =
              transaction.type === "CONTRIBUTION";

            return (
              <div
                className={`transactions-row ${
                  !contribution
                    ? "withdrawal-row bg-red-50 hover:bg-red-200 transition-colors duration-200"
                    : ""
                } [min-height:67px] [display:grid] [grid-template-columns:130px_minmax(210px,_1fr)_150px_130px_150px_110px] [align-items:center] [column-gap:0] [padding:0_25px] [border-bottom:1px_solid_#eee7da] [color:#5f594f] [font-size:14px]`}
                key={`${transaction.type}-${transaction.id}`}
              >
                {/* DATE */}
                <span className="transaction-date [color:#756d61] [white-space:nowrap]">
                  {formatDate(transaction.date)}
                </span>

                {/* MEMBER */}
                <span className="transaction-member [display:flex] [align-items:center] [gap:11px] [color:#29251f] [min-width:0]">
                  <i
                    className={
                      contribution
                        ? "member-avatar contribution-avatar"
                        : "member-avatar withdrawal-avatar"
                    }
                  >
                    {initials(transaction.member)}
                  </i>

                  <b className="[min-width:0] [overflow:hidden] [text-overflow:ellipsis] [white-space:nowrap]">
                    {transaction.member}

                    {transaction.memberNumber && (
                      <small>
                        #{String(transaction.memberNumber).padStart(3, "0")}
                      </small>
                    )}
                  </b>
                </span>

                {/* TYPE */}
                <span
                  className={`transaction-type ${
                    contribution ? "income" : "expense"
                  } [min-height:36px] [display:flex] [align-items:center] [gap:8px]  [color:#2f6e4a] [font-size:14px] [white-space:nowrap] [width:fit-content]`}
                >
                  <i />
                  {contribution ? "Contribution" : "Withdrawal"}
                </span>

                {/* AMOUNT */}
                <span
                  className={`transaction-amount ${
                    contribution ? "income" : "expense"
                  } [font-size:15px] [font-weight:600] [white-space:nowrap]`}
                >
                  {contribution ? "+" : "-"}
                  {rwf(transaction.amount, currency)}
                </span>

                {/* DETAIL */}
                <span className="transaction-detail [color:#716a60] [font-size:14px] [overflow:hidden] [text-overflow:ellipsis] [white-space:nowrap]">
                  {transaction.detail}
                </span>

                {/* STATUS */}
                <span className="flex gap-2">
                  <b
                    className={`transaction-status-pill ${transaction.status.toLowerCase()} [width:fit-content] [display:inline-flex] [align-items:center] [padding:5px_12px] [border-radius:999px] [font-size:12px] [font-weight:600] [white-space:nowrap]`}
                  >
                    {transaction.status.charAt(0).toUpperCase() +
                      transaction.status.slice(1).toLowerCase()}
                  </b>

                  <button type="button" onClick={() => setSelected(transaction)} className="rounded-lg border border-[#d9e4d9] bg-[#f1f7f1] px-2.5 py-1.5 text-xs font-bold text-[#2f6e4a] hover:bg-[#e7f0e7]">View</button>
                  <button type="button" onClick={() => { setConfirmDelete(transaction); setActionError(""); }} className="rounded-lg border border-[#edc9ba] bg-[#fff0e9] px-2.5 py-1.5 text-xs font-bold text-[#a23f27] hover:bg-[#ffe4d9]">Delete</button>
                </span>
              </div>
            );
          })}

          {/* EMPTY */}
          {!filteredTransactions.length && (
            <div className="transactions-empty [padding:60px_20px] [text-align:center] [color:#8a8378] [min-height:220px] [display:flex] [flex-direction:column] [align-items:center] [justify-content:center] [gap:6px]">
              <b>No transactions found</b>
              <span>
                Try changing the filter or search term.
              </span>
            </div>
          )}
        </div>
      </article>
      {selected && <div className="fixed inset-0 z-[2000] grid place-items-center bg-[#1d211d]/45 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) setSelected(null); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="transaction-detail-title" className="max-h-[90vh] w-full max-w-[620px] overflow-y-auto rounded-2xl border border-[#e4ddcf] bg-[#fffdf9] p-5 shadow-2xl sm:p-7">
          <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-widest text-[#8b8276]">Transaction details</p><h2 id="transaction-detail-title" className="mt-1 text-xl font-bold">{selected.type === "CONTRIBUTION" ? "Member contribution" : "Group withdrawal"}</h2></div><button onClick={() => setSelected(null)} className="rounded-lg border border-[#e4ddcf] px-3 py-1.5 text-sm">Close</button></div>
          <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">{[["Member / beneficiary", selected.member], ["Date", formatDate(selected.date)], ["Type", selected.type], ["Amount", rwf(selected.amount, currency)], ["Status", selected.status], ["Description / month", selected.detail], ["Payment method", selected.method || "—"], ["Reference", selected.reference || "—"], ["Beneficiary", selected.beneficiary || "—"], ["Category", selected.category || "—"]].map(([label,value]) => <div key={label}><dt className="text-xs font-semibold uppercase tracking-wide text-[#8b8276]">{label}</dt><dd className="mt-1 break-words font-semibold text-[#29251f]">{value}</dd></div>)}</dl>
          {selected.note && <p className="mt-4 rounded-xl bg-[#f7f3ea] p-3 text-sm"><b>Note:</b> {selected.note}</p>}
          {selected.proofUrl && <div className="mt-5"><p className="mb-2 text-xs font-bold uppercase tracking-wide text-[#8b8276]">Payment / withdrawal proof</p>{selected.proofUrl.includes("type=image") || /\.(jpg|jpeg|png|webp)(\?|$)/i.test(selected.proofUrl) ? <a href={selected.proofUrl} target="_blank" rel="noreferrer"><img src={selected.proofUrl} alt="Transaction proof" className="max-h-[360px] w-full rounded-xl border border-[#e4ddcf] bg-white object-contain" /></a> : <a className="font-semibold text-[#2f6e4a] underline" href={selected.proofUrl} target="_blank" rel="noreferrer">Open supporting document</a>}</div>}
        </section>
      </div>}
      {confirmDelete && <div className="fixed inset-0 z-[2100] grid place-items-center bg-[#1d211d]/55 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget && !deleting) setConfirmDelete(null); }}>
        <section role="alertdialog" aria-modal="true" className="w-full max-w-[430px] rounded-2xl border border-[#edc9ba] bg-[#fffdf9] p-6 shadow-2xl"><div className="mb-4 grid h-11 w-11 place-items-center rounded-full bg-[#fff0e9] text-xl text-[#a23f27]">!</div><h2 className="text-lg font-bold">Delete this transaction?</h2><p className="mt-2 text-sm leading-6 text-[#756d61]">This will permanently remove <b>{confirmDelete.type.toLowerCase()}</b> {confirmDelete.detail} for {confirmDelete.member} from the transaction records. This action cannot be undone.</p>{actionError && <p className="mt-3 rounded-lg bg-[#fff0e9] p-2 text-sm text-[#a23f27]">{actionError}</p>}<div className="mt-6 flex justify-end gap-2"><button disabled={deleting} onClick={() => setConfirmDelete(null)} className="rounded-lg border border-[#e4ddcf] px-4 py-2 text-sm font-semibold">Cancel</button><button disabled={deleting} onClick={deleteTransaction} className="rounded-lg bg-[#a23f27] px-4 py-2 text-sm font-bold text-white disabled:opacity-60">{deleting ? "Deleting…" : "Yes, delete"}</button></div></section>
      </div>}
    </div>
  );
}
