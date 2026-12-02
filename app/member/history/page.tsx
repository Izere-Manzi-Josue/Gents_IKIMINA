import { redirect } from "next/navigation";
import Link from "next/link";

import { getSessionMember } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import MemberHeaderClient from "@/components/MemberHeaderClient";


export default async function HistoryPage({
  searchParams,
}: {
  searchParams?: Promise<{ status?: string }>;
}) {
  const m = await getSessionMember();

  if (!m) {
    redirect("/login");
  }

  if (m.role === "ADMIN") {
    redirect("/admin");
  }

  const params = (await searchParams) ?? {};
  const requestedStatus = String(params.status ?? "ALL").toUpperCase();

  const status = ["ALL", "APPROVED", "PENDING"].includes(requestedStatus)
    ? requestedStatus
    : "ALL";

  // Fetch only this member's contributions
  const contributions = await prisma.contribution.findMany({
    where: {
      memberId: m.id,
      ...(status !== "ALL" ? { status: status as "APPROVED" | "PENDING" } : {}),
    },
    orderBy: {
      submittedAt: "desc",
    },
  });

  return (
    <>
      <MemberHeaderClient active="/member/history" />

      <div className="flex gap-3 pt-5 justify-center">
        <Link
          href="/member/history"
          aria-current="page"
          className="history-filter active flex h-[35px] items-center justify-center rounded-[9px] border px-4 text-[12px] font-semibold cursor-pointer transition-colors max-[800px]:px-[13px]"
        >
          My Transactions
        </Link>

        <Link
          href="/member/penalties"
          className="history-filter flex h-[35px] items-center justify-center rounded-[9px] border border-[#e2dacc] bg-[#fffdf9] px-4 text-[11px] font-[inherit] text-[#756d63] cursor-pointer transition-colors max-[800px]:px-[13px]"
        >
          Penalties
        </Link>
      </div>

      <main className="history-page [min-height:calc(100vh_-_68px)] [padding:28px_32px_35px] [background:#f5f1e8] [color:#29251f] max-[800px]:[padding:22px_14px_30px]">
        {/* PAGE HEADER */}
        <div className="history-intro [margin-bottom:14px]">
          <h1>My Transactions</h1>

          <p>Every contribution you&apos;ve submitted to your group.</p>
        </div>

        {/* TRANSACTION FILTERS */}
        <div
          className="
            history-filters
            flex
            justify-end
            gap-2
            mt-[-49px]
            mb-[17px]
            text-center
            max-[800px]:justify-start
            max-[800px]:mt-[15px]
          "
        >
          <Link
            href="/member/history"
            className={`
              history-filter
              flex
              h-[35px]
              items-center
              justify-center
              rounded-[9px]
              border
              border-[#e2dacc]
              bg-[#fffdf9]
              px-4
              text-[11px]
              font-[inherit]
              text-[#756d63]
              cursor-pointer
              transition-colors
              hover:bg-[#f5f1e8]
              max-[800px]:px-[13px]
              ${status === "ALL" ? "active" : ""}
            `}
          >
            All
          </Link>

          <Link
            href="/member/history?status=APPROVED"
            className={`
              history-filter
              flex
              h-[35px]
              items-center
              justify-center
              rounded-[9px]
              border
              border-[#e2dacc]
              bg-[#fffdf9]
              px-4
              text-[11px]
              font-[inherit]
              text-[#756d63]
              cursor-pointer
              transition-colors
              hover:bg-[#f5f1e8]
              max-[800px]:px-[13px]
              ${status === "APPROVED" ? "active" : ""}
            `}
          >
            Approved
          </Link>

          <Link
            href="/member/history?status=PENDING"
            className={`
              history-filter
              flex
              h-[35px]
              items-center
              justify-center
              rounded-[9px]
              border
              border-[#e2dacc]
              bg-[#fffdf9]
              px-4
              text-[11px]
              font-[inherit]
              text-[#756d63]
              cursor-pointer
              transition-colors
              hover:bg-[#f5f1e8]
              max-[800px]:px-[13px]
              ${status === "PENDING" ? "active" : ""}
            `}
          >
            Pending
          </Link>
        </div>

        {/* TRANSACTIONS TABLE */}
        <section className="history-table-card [overflow:hidden] [border:1px_solid_#e2d9ca] [border-radius:13px] [background:#fffdf9]">
          <div className="history-table-scroll [width:100%] [overflow-x:auto]">
            {/* TABLE HEADER */}
            <div className="history-row history-heading [min-width:900px] [display:grid] [grid-template-columns:140px_1.6fr_130px_180px_120px_125px] [align-items:center] [min-height:54px] [padding:0_20px] [border-bottom:1px_solid_#ece4d8] [background:#f3ede2] [color:#8a8176] [font-size:10px] [font-weight:600] [text-transform:uppercase] [letter-spacing:0.02em]">
              <span>Date</span>
              <span>Type</span>
              <span>Amount</span>
              <span>Months</span>
              <span>Penalty</span>
              <span>Status</span>
            </div>

            {/* TRANSACTION RECORDS */}
            {contributions.map((item) => {
              const total = item.amount + item.penaltyIncluded;

              return (
                <div
                  className="history-row [min-width:900px] [display:grid] [grid-template-columns:140px_1.6fr_130px_180px_120px_125px] [align-items:center] [min-height:54px] [padding:0_20px] [border-bottom:1px_solid_#ece4d8]"
                  key={item.id}
                >
                  <span className="history-date [color:#625b52] [font-size:11px]">
                    {formatDate(item.paymentDate)}
                  </span>

                  <span className="history-type [color:#191714] [font-size:11px] [font-weight:600]">
                    Contribution
                  </span>

                  <span className="history-amount [color:#171512] [font-size:12px] [font-weight:700]">
                    {formatNumber(total)}
                  </span>

                  <span className="history-month [color:#786f65] [font-size:11px]">
                    {item.month}
                  </span>

                  <span
                    className={
                      item.penaltyIncluded > 0
                        ? "history-penalty"
                        : "history-no-penalty"
                    }
                  >
                    {item.penaltyIncluded > 0
                      ? formatNumber(item.penaltyIncluded)
                      : "—"}
                  </span>

                  <span>
                    <StatusBadge status={item.status} />
                  </span>
                </div>
              );
            })}

            {/* EMPTY STATE */}
            {!contributions.length && (
              <div className="history-empty [padding:35px_20px] [text-align:center] [color:#91887d] [font-size:11px]">
                {status === "PENDING"
                  ? "No pending transactions."
                  : status === "APPROVED"
                    ? "No approved transactions."
                    : "No contributions recorded yet."}
              </div>
            )}
          </div>
        </section>
      </main>
    </>
  );
}

/* =========================================================
   HELPERS
   ========================================================= */

function formatDate(value: Date | string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

/* =========================================================
   CONTRIBUTION STATUS
   ========================================================= */

function StatusBadge({ status }: { status: string }) {
  const normalized = status.toUpperCase();

  let label = normalized;

  let badgeClass =
    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium leading-none";

  let dotClass = "h-1.5 w-1.5 rounded-full";

  if (normalized === "APPROVED") {
    label = "Approved";
    badgeClass += " border-green-300 bg-green-100 text-green-800";
    dotClass += " bg-green-500";
  } else if (normalized === "PENDING") {
    label = "Pending";
    badgeClass += " border-yellow-300 bg-yellow-100 text-yellow-800";
    dotClass += " bg-yellow-500";
  } else if (normalized === "REJECTED") {
    label = "Rejected";
    badgeClass += " border-red-300 bg-red-100 text-red-800";
    dotClass += " bg-red-500";
  } else {
    badgeClass += " border-gray-300 bg-gray-100 text-gray-800";
    dotClass += " bg-gray-400";
  }

  return (
    <span className={badgeClass}>
      <i className={dotClass} />
      {label}
    </span>
  );
}
