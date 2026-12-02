import { redirect } from "next/navigation";
import Link from "next/link";
import { getSessionMember } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import MemberHeaderClient from "@/components/MemberHeaderClient";


export default async function PenaltiesPage() {
  const m = await getSessionMember();

  if (!m) redirect("/login");
  if (m.role === "ADMIN") redirect("/admin");

  const penalties = await prisma.penalty.findMany({
    where: {
      memberId: m.id,
    },
    orderBy: {
      generatedAt: "desc",
    },
  });

  return (
    <>
      <MemberHeaderClient active="/member/penalties" />

      <div className="flex gap-3 pt-5 justify-center">
        <Link
          href="/member/history"
          className="history-filter flex h-[35px] items-center justify-center rounded-[9px] border px-4 text-[12px] font-semibold cursor-pointer transition-colors max-[800px]:px-[13px]"
        >
          My Transactions
        </Link>

        <Link
          href="/member/penalties"
          aria-current="page"
          className="history-filter active flex h-[35px] items-center justify-center rounded-[9px] border px-4 text-[12px] font-semibold cursor-pointer transition-colors max-[800px]:px-[13px]"
        >
          Penalties
        </Link>
      </div>

      <main className="history-page [min-height:calc(100vh_-_68px)] [padding:28px_32px_35px] [background:#f5f1e8] [color:#29251f] max-[800px]:[padding:22px_14px_30px]">
        <div className="history-intro [margin-bottom:14px]">
          <h1>My Penalties</h1>
          <p>View all penalties recorded on your account.</p>
        </div>

        <section className="penalties-section">
          <div className="history-table-card [overflow:hidden] [border:1px_solid_#e2d9ca] [border-radius:13px] [background:#fffdf9]">
            <div className="history-table-scroll [width:100%] [overflow-x:auto]">
              <div className="penalty-row penalty-heading [padding:0_20px] [min-width:850px] [display:grid] [grid-template-columns:160px_1fr_130px_150px_140px] [align-items:center] [min-height:53px] [border-bottom:1px_solid_#ece4d8] [background:#f3ede2] [color:#8a8176] [font-size:10px] [font-weight:600] [text-transform:uppercase]">
                <span>Period</span>
                <span>Reason</span>
                <span>Amount</span>
                <span>Status</span>
                <span>Generated</span>
              </div>

              {penalties.map((penalty) => (
                <div
                  className="penalty-row [padding:0_20px] [min-width:850px] [display:grid] [grid-template-columns:160px_1fr_130px_150px_140px] [align-items:center] [min-height:53px] [border-bottom:1px_solid_#ece4d8]"
                  key={penalty.id}
                >
                  <span className="penalty-period [color:#171512] [font-size:11px] [font-weight:600]">
                    {formatMonth(penalty.month)}
                  </span>

                  <span className="penalty-reason [color:#756d62] [font-size:11px]">
                    {"Missed contribution"}
                  </span>

                  <span className="penalty-amount [color:#171512] [font-size:11px] [font-weight:500]">
                    {formatNumber(penalty.amount)}
                  </span>

                  <span>
                    <PenaltyStatusBadge status={penalty.status} />
                  </span>

                  <span className="penalty-generated [color:#756d62] [font-size:11px]">
                    {formatDate(penalty.generatedAt)}
                  </span>
                </div>
              ))}

              {!penalties.length && (
                <div className="history-empty [padding:35px_20px] [text-align:center] [color:#91887d] [font-size:11px]">
                  No penalties on your account.
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
    </>
  );
}

function formatDate(value: Date | string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function formatMonth(value: string) {
  const [year, month] = value.split("-");
  if (!year || !month) return value;

  return new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
  }).format(new Date(Number(year), Number(month) - 1, 1));
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function PenaltyStatusBadge({ status }: { status: string }) {
  const normalized = status.toUpperCase();

  let label = normalized;
  let badgeClass =
    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium leading-none";

  let dotClass = "h-1.5 w-1.5 rounded-full";

  if (normalized === "UNPAID") {
    label = "Unpaid";
    badgeClass += " border-red-300 bg-red-100 text-red-800";
    dotClass += " bg-red-500";
  } else if (normalized === "PAID") {
    label = "Paid";
    badgeClass += " border-green-300 bg-green-100 text-green-800";
    dotClass += " bg-green-500";
  } else if (normalized === "WAIVED") {
    label = "Waived";
    badgeClass += " border-gray-300 bg-gray-100 text-gray-800";
    dotClass += " bg-gray-400";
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
