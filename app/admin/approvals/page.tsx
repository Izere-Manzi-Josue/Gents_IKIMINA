"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ExternalLink, FileText, ImageOff } from "lucide-react";

import { rwf } from "@/lib/format";
import FlagMemberModal from "@/components/admin/FlagMemberModal";

type ApprovalRow = {
  id: string;
  name: string;
  memberNumber: string | number;

  months: string[];

  amount: number;
  penalty: number;
  total: number;

  paymentDate?: string | null;
  method?: string | null;
  proofUrl?: string | null;

  status: "PENDING" | "APPROVED" | "REJECTED";

  submittedAt?: string | null;
  penaltyMonths: number;

  monthlyShare?: number | null;
  currency?: string;
};

type ApprovalTab = "PENDING" | "ALL";

export default function Approvals() {
  const router = useRouter();
  const [rows, setRows] = useState<ApprovalRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [tab, setTab] = useState<ApprovalTab>("PENDING");

  const [selectedRow, setSelectedRow] = useState<ApprovalRow | null>(null);

  const [actingId, setActingId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [confirmAction, setConfirmAction] = useState<{ row: ApprovalRow; status: "APPROVED" | "REJECTED" } | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  async function load() {
    try {
      setLoading(true);

      const response = await fetch("/api/contributions", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Could not load contributions.");
      }

      const data = await response.json();

      const map = new Map<string, ApprovalRow>();

      for (const contribution of data) {
        const submissionId = contribution.submissionId;

        if (!submissionId) {
          continue;
        }

        const existing = map.get(submissionId);

        const amount = Number(contribution.amount || 0);

        const penalty = Number(contribution.penaltyIncluded || 0);

        const row: ApprovalRow =
          existing ??
          ({
            id: submissionId,

            name: contribution.member?.name ?? "Unknown member",

            memberNumber: contribution.member?.memberNumber ?? "---",

            months: [],

            amount: 0,
            penalty: 0,
            total: 0,

            paymentDate: contribution.paymentDate ?? null,

            method: contribution.method ?? null,

            proofUrl: contribution.proofUrl ?? null,

            status: contribution.status ?? "PENDING",

            submittedAt: contribution.submittedAt ?? null,

            penaltyMonths: 0,
            monthlyShare: contribution.monthlyShare ?? null,
            currency: contribution.member?.group?.currency ?? "RWF",
          } as ApprovalRow);

        row.months.push(contribution.month);

        row.amount += amount;

        row.penalty += penalty;
        if (penalty > 0) row.penaltyMonths += 1;

        row.total = row.amount + row.penalty;

        if (!row.paymentDate && contribution.paymentDate) {
          row.paymentDate = contribution.paymentDate;
        }

        if (!row.method && contribution.method) {
          row.method = contribution.method;
        }

        if (!row.proofUrl && contribution.proofUrl) {
          row.proofUrl = contribution.proofUrl;
        }

        if (!row.submittedAt && contribution.submittedAt) {
          row.submittedAt = contribution.submittedAt;
        }

        if (!row.monthlyShare && contribution.monthlyShare) {
          row.monthlyShare = Number(contribution.monthlyShare);
        }

        map.set(submissionId, row);
      }

      setRows(Array.from(map.values()));
    } catch (error) {
      console.error(error);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  /*
   * One submissionId = one approval request.
   */
  const pendingCount = useMemo(() => {
    return rows.filter((row) => row.status === "PENDING").length;
  }, [rows]);

  const visibleRows = useMemo(() => {
    const query = search.trim().toLowerCase();

    return rows.filter((row) => {
      const matchesTab = tab === "ALL" || row.status === "PENDING";

      if (!matchesTab) return false;
      if (!query) return true;

      return [
        row.name,
        String(row.memberNumber),
        row.status,
        row.method ?? "",
        row.paymentDate ?? "",
        row.months.join(" "),
      ].some((value) => value.toLowerCase().includes(query));
    });
  }, [rows, tab, search]);

  async function processApproval() {
    if (!confirmAction) return;
    setActingId(confirmAction.row.id); setActionError("");
    try {
      const response = await fetch(`/api/contributions/${confirmAction.row.id}/approve`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: confirmAction.status, reason: rejectReason.trim() }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not process this contribution.");
      setConfirmAction(null); setRejectReason("");
      await load();
      router.refresh();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not process this contribution.");
    } finally { setActingId(null); }
  }

  async function flagMember(data: { reason: string; message: string }) {
    if (!selectedRow) {
      return;
    }

    const response = await fetch(`/api/contributions/${selectedRow.id}/flag`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        reason: data.reason,
        message: data.message,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Could not flag the contribution.");
    }

    setSelectedRow(null);

    await load();
  }

  function formatDate(value?: string | null) {
    if (!value) {
      return "—";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  function formatMonth(month: string) {
    if (!month) {
      return month;
    }

    const [year, monthNumber] = month.split("-");

    if (!year || !monthNumber) {
      return month;
    }

    const date = new Date(Number(year), Number(monthNumber) - 1, 1);

    return date.toLocaleDateString("en-GB", {
      month: "short",
      year: "numeric",
    });
  }

  function formatMethod(method?: string | null) {
    if (!method) {
      return "—";
    }

    if (method === "MOBILE_MONEY") return "MoMo transfer";
    if (method === "BANK") return "Bank transfer";
    if (method === "CASH") return "Cash";

    return method
      .replaceAll("_", " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  function getInitials(name: string) {
    return name
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }

  function getSystemOwed(row: ApprovalRow) {
    if (!row.monthlyShare) {
      return row.total;
    }

    return row.monthlyShare * row.months.length + row.penalty;
  }

  function isMatch(row: ApprovalRow) {
    return Math.round(getSystemOwed(row)) === Math.round(row.total);
  }

  return (
    <>
      {/* PAGE HEADER */}

        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 pb-2">
          <h1 className="truncate text-[17px] font-bold leading-tight text-[#26231f] sm:text-[19px] lg:text-[20px]">
            Approvals
          </h1>

          <span className="inline-flex min-h-[26px] shrink-0 items-center justify-center rounded-full bg-[#f9eee3] px-3 text-[11px] font-semibold leading-none text-[#a65a24]">
            {pendingCount} pending
          </span>
        </div>

      {/* APPROVAL CARD */}
      <article className="card approvals-card [background:var(--paper)] [border:1px_solid_var(--line)] [border-radius:14px] [padding:20px] [overflow:hidden] [padding:0]">
        {/* TABS */}
        <div className="approvals-toolbar [display:flex] [align-items:center] [justify-content:flex-end] [padding:12px_16px] [border-bottom:1px_solid_#e7dfd2] [background:#fffdf9] max-[560px]:[justify-content:stretch] [justify-content:space-between] [gap:14px] max-[650px]:[align-items:stretch] max-[650px]:[flex-direction:column]">
          <div
            role="tablist"
            aria-label="Approval filter"
            className="flex w-full items-center gap-2 min-[560px]:w-auto"
          >
            {(
              [
                { value: "PENDING", label: "Pending" },
                { value: "ALL", label: "All" },
              ] as const
            ).map(({ value, label }) => {
              const selected = tab === value;

              return (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setTab(value)}
                  className={`
          inline-flex h-[28px] flex-1 cursor-pointer items-center justify-center
          rounded-[8px] border px-3 text-[12px] font-semibold leading-none
          transition-colors
          focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2f7650]
          min-[560px]:flex-none
          ${
            selected
              ? "border-[#26231f] bg-[#26231f] text-white"
              : "border-[#e5ddcf] bg-[#fffdf9] text-[#8a8277] hover:bg-[#f8f3ea] hover:text-[#403a33]"
          }
        `}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <label
            className="approval-search [display:flex] [align-items:center] [gap:8px] [min-height:38px] [border:1px_solid_#e2dacb] [border-radius:10px] [background:#fffdf9] [color:#9a9185] [padding:0_11px] [width:min(280px,_100%)] max-[900px]:[width:230px] max-[650px]:[width:100%]"
            aria-label="Search approval requests"
          >
            <span>⌕</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search approvals..."
              type="search"
            />
          </label>
        </div>

        {/* LOADING */}
        {loading && (
          <div className="approval-empty [min-height:220px] [display:flex] [align-items:center] [justify-content:center] [flex-direction:column] [color:#8a8174] [font-size:12px] [padding:45px_20px] [text-align:center] [color:#8b8276]">
            Loading approval requests...
          </div>
        )}

        {/* REQUEST CARDS */}
        {!loading && visibleRows.length > 0 && (
          <div className="approval-card-list [display:flex] [flex-direction:column] [gap:12px] [padding:16px] max-[560px]:[padding:10px]">
            {visibleRows.map((row) => {
              const match = isMatch(row);

              return (
                <section
                  className={`approval-request ${
                    row.status !== "PENDING" ? "approval-request-processed" : ""
                  } [border:1px_solid_#e4dbce] [border-radius:12px] [background:#fffdf9] [padding:16px] [transition:border-color_0.15s_ease,_box-shadow_0.15s_ease] max-[560px]:[padding:13px] [padding:20px] [border-radius:14px]`}
                  key={row.id}
                >
                  {/* MEMBER HEADER */}
                  <div className="approval-request-top [display:flex] [align-items:center] [justify-content:space-between] [margin-bottom:17px] [align-items:flex-start] [gap:14px] [margin-bottom:18px] max-[560px]:[gap:10px] max-[380px]:[align-items:flex-start] [margin-bottom:20px]">
                    <div className="approval-person [display:flex] [align-items:center] [gap:9px] [gap:11px] [min-width:0]">
                      <span className="approval-avatar [display:flex] [align-items:center] [justify-content:center] [width:38px] [height:38px] [border-radius:50%] [background:#7a65b0] [color:white] [font-size:11px] [font-weight:800] [flex:0_0_38px] [background:#7564a9] [color:#ffffff] max-[560px]:[width:35px] max-[560px]:[height:35px] max-[560px]:[flex-basis:35px] [width:42px] [height:42px] [flex-basis:42px]">
                        {getInitials(row.name)}
                      </span>

                      <div>
                        <strong>{row.name}</strong>

                        <small>
                          Member #{String(row.memberNumber).padStart(3, "0")}
                          {row.submittedAt &&
                            ` · submitted ${formatRelativeDate(
                              row.submittedAt,
                            )}`}
                        </small>
                      </div>
                    </div>

                    <span
                      className={`approval-status ${row.status.toLowerCase()} [display:inline-flex] [align-items:center] [gap:6px] [padding:6px_10px] [border-radius:999px] [background:#f8edd3] [color:#9a6718] [font-size:10px] [font-weight:700] [white-space:nowrap] max-[560px]:[padding:5px_8px] max-[560px]:[font-size:9px] max-[380px]:[font-size:8px] [padding:6px_12px] [background:#f8e9d3] [color:#a56b13]`}
                    >
                      <span />

                      {row.status === "PENDING" ? "Pending" : row.status}
                    </span>
                  </div>

                  {/* DETAILS */}
                  <div className="approval-details relative [display:grid] [grid-template-columns:1fr_1fr_1fr] [gap:20px_35px] [padding-right:190px] max-[900px]:[padding-right:0] max-[650px]:[grid-template-columns:1fr_1fr] max-[650px]:[gap:14px] [grid-template-columns:minmax(120px,_1fr)_minmax(120px,_1fr)_minmax(120px,_1fr)] [gap:18px_28px] [padding-bottom:16px] max-[900px]:[grid-template-columns:repeat(2,_minmax(0,_1fr))] max-[900px]:[gap:16px] max-[560px]:[grid-template-columns:1fr_1fr] max-[560px]:[gap:14px_12px] max-[380px]:[grid-template-columns:1fr] [grid-template-columns:repeat(3,_minmax(0,_1fr))] [gap:22px_44px] [padding-bottom:48px] max-[650px]:[gap:16px] max-[900px]:[padding-bottom:20px]">
                    <div>
                      <small>TYPE</small>

                      <strong>
                        {row.penalty > 0
                          ? "Contribution + penalty"
                          : "Contribution, no penalty"}
                      </strong>
                    </div>

                    <div>
                      <small>AMOUNT</small>

                      <strong>{rwf(row.total, row.currency ?? "RWF")}</strong>
                    </div>

                    <div>
                      <small>PAYMENT DATE</small>

                      <strong>{formatDate(row.paymentDate)}</strong>
                    </div>

                    <div>
                      <small>MONTHS COVERED</small>

                      <strong>
                        {row.months.map(formatMonth).join("–")} (
                        {row.months.length})
                      </strong>
                    </div>

                    <div>
                      <small>PENALTY DECLARED</small>

                      <strong>
                        {row.penalty > 0
                          ? rwf(row.penalty, row.currency ?? "RWF")
                          : "None"}
                      </strong>
                    </div>

                    <div>
                      <small>METHOD</small>

                      <strong>{formatMethod(row.method)}</strong>
                    </div>

                    {/* PROOF OF PAYMENT — right side, matching the reference screenshot */}
                    <div className="absolute right-0 top-0 flex w-[168px] flex-col items-center gap-2 max-[900px]:static max-[900px]:col-span-full max-[900px]:mt-1 max-[900px]:w-full max-[900px]:items-start">
                      {row.proofUrl ? (
                        <>
                          <a
                            href={row.proofUrl}
                            target="_blank"
                            rel="noreferrer"
                            aria-label="Open payment proof"
                            className="group relative block h-[122px] w-[168px] shrink-0 overflow-hidden rounded-[12px] border border-[#e7dfcf] bg-[repeating-linear-gradient(135deg,#f4eedf_0px,#f4eedf_10px,#fbf7eb_10px,#fbf7eb_20px)] shadow-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2f7650] max-[560px]:h-[105px] max-[560px]:w-[150px]"
                          >
                            {/* Keep the soft beige reference background visible while the proof loads. */}
                            <span className="absolute inset-0 bg-[repeating-linear-gradient(135deg,#f4eedf_0px,#f4eedf_10px,#fbf7eb_10px,#fbf7eb_20px)]" />

                            {(row.proofUrl.includes("type=image") || /\.(jpg|jpeg|png|webp)(\?|$)/i.test(row.proofUrl)) && (
                              <img
                                src={row.proofUrl}
                                alt="Payment proof"
                                onError={(event) => {
                                  event.currentTarget.style.display = "none";
                                }}
                                className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity group-hover:opacity-100"
                              />
                            )}

                            {/* Filename pill — styled like the reference screenshot. */}
                            <span className="absolute left-1/2 top-1/2 max-w-[145px] -translate-x-1/2 -translate-y-1/2 truncate rounded-[4px] bg-white/90 px-2 py-1 font-mono text-[9px] leading-none text-[#8a8175] shadow-[0_1px_2px_rgba(41,37,31,0.04)]">
                              {getProofName(row.proofUrl)}
                            </span>

                            <span className="absolute inset-0 flex items-center justify-center bg-[#51483d]/15 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                              <ExternalLink
                                className="h-4 w-4 text-[#ffffff]"
                                aria-hidden="true"
                              />
                            </span>
                          </a>

                          <a
                            href={row.proofUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[12px] font-medium leading-none text-[#2f7650] no-underline hover:underline"
                          >
                            View proof
                            <ExternalLink
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                          </a>
                        </>
                      ) : (
                        <>
                          <div className="flex h-[122px] w-[168px] shrink-0 flex-col items-center justify-center gap-1 rounded-[12px] border border-[#e7dfcf] bg-[repeating-linear-gradient(135deg,#f4eedf_0px,#f4eedf_10px,#fbf7eb_10px,#fbf7eb_20px)] text-[#a69c8f] max-[560px]:h-[105px] max-[560px]:w-[150px]">
                            <ImageOff className="h-4 w-4" aria-hidden="true" />
                            <span className="rounded-[4px] bg-white/90 px-2 py-1 text-[9px] font-medium text-[#8a8175]">
                              No proof uploaded
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* SYSTEM COMPARISON */}
                  <div
                    className={`approval-comparison ${
                      match ? "matches" : "mismatch"
                    } [min-height:28px] [display:flex] [align-items:center] [gap:8px] [padding:7px_10px] [border-radius:8px] [margin-top:2px] [font-size:10px] max-[560px]:[align-items:flex-start] max-[560px]:[flex-wrap:wrap] [min-height:40px] [margin-top:0] [padding:9px_12px] [border-radius:10px] [font-size:12px]`}
                  >
                    <span className="comparison-icon [width:14px] [height:14px] [flex:0_0_14px] [display:flex] [align-items:center] [justify-content:center] [border-radius:50%] [font-size:9px] [font-weight:800]">
                      {match ? "✓" : "!"}
                    </span>

                    <span>
                      {match
                        ? `System owed ${rwf(
                            getSystemOwed(row),
                            row.currency ?? "RWF",
                          )}, declared ${rwf(
                            row.total,
                            row.currency ?? "RWF",
                          )} — matches`
                        : `System owed ${rwf(
                            getSystemOwed(row),
                            row.currency ?? "RWF",
                          )}, declared ${rwf(
                            row.total,
                            row.currency ?? "RWF",
                          )} — amount differs`}
                    </span>

                    <small>
                      {row.months.length} overdue month
                      {row.months.length === 1 ? "" : "s"} ·{" "}
                      {row.penalty > 0
                        ? `${row.penaltyMonths} penalties`
                        : "no penalty"}
                    </small>
                  </div>

                  {/* ACTIONS */}
                  {row.status === "PENDING" && (
                    <div className="approval-request-actions flex items-center justify-end gap-2 mt-4 max-[560px]:gap-2 max-[650px]:flex-wrap">

                      <button
                        type="button"
                        className="approval-reject border border-[#e5c2b3] bg-[#fffdf9] text-[#b34e38] order-2 min-w-[110px] max-[650px]:flex-1"
                        disabled={actingId === row.id}
                        onClick={() => { setActionError(""); setRejectReason(""); setConfirmAction({ row, status: "REJECTED" }); }}
                      >
                        × Reject
                      </button>

                      <button
                        type="button"
                        className="approval-flag border border-[#e2d6c6] bg-[#fffdf9] text-[#6f675b] order-1 max-[650px]:hidden"
                        disabled={actingId === row.id}
                        onClick={() => setSelectedRow(row)}
                      >
                        Flag &amp; message
                      </button>

                      <button
                        type="button"
                        className="approval-approve border border-[#2f6e4a] bg-[#2f6e4a] text-white order-3 min-w-[130px] max-[650px]:flex-1"
                        disabled={actingId === row.id}
                        onClick={() => { setActionError(""); setConfirmAction({ row, status: "APPROVED" }); }}
                      >
                        ✓ {actingId === row.id ? "Saving..." : "Approve"}
                      </button>
                    </div>
                  )}

                  {/* PROCESSED */}
                  {row.status !== "PENDING" && (
                    <div className="approval-processed-footer [display:flex] [align-items:center] [justify-content:space-between] [gap:12px] [margin-top:12px] [padding-top:12px] [border-top:1px_solid_#ece4d8] [color:#8b8276] [font-size:10px] max-[560px]:[flex-direction:column] max-[560px]:[align-items:flex-start]">
                      <span>
                        This request has been {row.status.toLowerCase()}.
                      </span>

                      {/* <Link href={`/admin/approvals/${row.id}`}>
                        View details →
                      </Link> */}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}

        {/* EMPTY */}
        {!loading && visibleRows.length === 0 && (
          <div className="approval-empty [min-height:220px] [display:flex] [align-items:center] [justify-content:center] [flex-direction:column] [color:#8a8174] [font-size:12px] [padding:45px_20px] [text-align:center] [color:#8b8276]">
            {tab === "PENDING"
              ? "No pending approval requests."
              : "No contribution requests found."}
          </div>
        )}
      </article>

      {/* FLAG MODAL */}
      {selectedRow && (
        <FlagMemberModal
          open={true}
          memberName={selectedRow.name}
          contributionAmount={selectedRow.total}
          currency={selectedRow.currency ?? "RWF"}
          defaultReason="AMOUNT_MISMATCH"
          onClose={() => setSelectedRow(null)}
          onSubmit={flagMember}
        />
      )}
      {confirmAction && <div className="fixed inset-0 z-[2200] grid place-items-center bg-[#1d211d]/55 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !actingId) setConfirmAction(null); }}>
        <section role="alertdialog" aria-modal="true" aria-labelledby="approval-confirm-title" className="w-full max-w-[440px] rounded-2xl border border-[#e4ddcf] bg-[#fffdf9] p-6 shadow-2xl">
          <div className={`mb-4 grid h-11 w-11 place-items-center rounded-full ${confirmAction.status === "APPROVED" ? "bg-[#e7f0e7] text-[#2f6e4a]" : "bg-[#fff0e9] text-[#a23f27]"}`}>{confirmAction.status === "APPROVED" ? "✓" : "!"}</div>
          <h2 id="approval-confirm-title" className="text-lg font-bold">{confirmAction.status === "APPROVED" ? "Approve contribution?" : "Reject contribution?"}</h2>
          <p className="mt-2 text-sm leading-6 text-[#756d61]">{confirmAction.status === "APPROVED" ? `Confirm approval of ${rwf(confirmAction.row.total, confirmAction.row.currency ?? "RWF")} for ${confirmAction.row.name}.` : `Confirm rejection of the contribution submitted by ${confirmAction.row.name}.`}</p>
          {confirmAction.status === "REJECTED" && <label className="mt-4 block text-sm font-semibold">Reason for rejection<textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)} rows={3} maxLength={500} placeholder="Explain why this contribution is being rejected…" className="mt-2 w-full rounded-lg border border-[#ded6c8] bg-white p-3 text-sm outline-none focus:border-[#2f6e4a]" /></label>}
          {actionError && <p className="mt-3 rounded-lg bg-[#fff0e9] p-2 text-sm text-[#a23f27]">{actionError}</p>}
          <div className="mt-6 flex justify-end gap-2"><button disabled={!!actingId} onClick={() => setConfirmAction(null)} className="rounded-lg border border-[#e4ddcf] px-4 py-2 text-sm font-semibold">Cancel</button><button disabled={!!actingId || (confirmAction.status === "REJECTED" && !rejectReason.trim())} onClick={processApproval} className={`rounded-lg px-4 py-2 text-sm font-bold text-white disabled:opacity-60 ${confirmAction.status === "APPROVED" ? "bg-[#2f6e4a]" : "bg-[#a23f27]"}`}>{actingId ? "Processing…" : confirmAction.status === "APPROVED" ? "Yes, approve" : "Yes, reject"}</button></div>
        </section>
      </div>}
    </>
  );
}

function formatRelativeDate(value?: string | null) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const diff = Date.now() - date.getTime();

  const minutes = Math.floor(diff / (1000 * 60));

  if (minutes < 1) {
    return "just now";
  }

  if (minutes < 60) {
    return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  }

  const days = Math.floor(hours / 24);

  return `${days} day${days === 1 ? "" : "s"} ago`;
}

function getProofName(url: string) {
  try {
    const pathname = new URL(url).pathname;

    const name = pathname.split("/").pop();

    return name || "Payment proof";
  } catch {
    return "Payment proof";
  }
}
