import { redirect } from "next/navigation";
import Link from "next/link";

import { getSessionMember } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { calculateMemberStanding, generatePenalties } from "@/lib/business";
import { rwf, monthLabel } from "@/lib/format";
import MemberHeaderClient from "@/components/MemberHeaderClient";
import MemberContributionCalendar, { type CalendarMonth } from "@/components/MemberContributionCalendar";

export default async function Dashboard({ searchParams }: { searchParams?: Promise<{ year?: string }> }) {
  const m = await getSessionMember();

  if (!m) redirect("/login");
  if (m.role === "ADMIN") redirect("/admin");

  await generatePenalties(m.groupId);

  const s = await calculateMemberStanding(m.id);

  const requestedYear = Number((await searchParams)?.year);
  const calendarYear = Number.isInteger(requestedYear) && requestedYear >= 2020 && requestedYear <= new Date().getFullYear() + 5 ? requestedYear : new Date().getFullYear();
  const calendarRows = await prisma.contribution.findMany({
    where: { memberId: m.id, month: { startsWith: `${calendarYear}-` }, status: { in: ["APPROVED", "PENDING"] } },
    select: { month: true, status: true, amount: true },
  });
  const paidMonths = new Set(calendarRows.filter((row) => row.status === "APPROVED").map((row) => row.month));
  const pendingMonths = new Set(calendarRows.filter((row) => row.status === "PENDING").map((row) => row.month));
  const today = new Date();
  const calendarMonths: CalendarMonth[] = Array.from({ length: 12 }, (_, index) => {
    const key = `${calendarYear}-${String(index + 1).padStart(2, "0")}`;
    const monthDate = new Date(calendarYear, index, 1);
    const duePassed = calendarYear < today.getFullYear() || (calendarYear === today.getFullYear() && (index + 1 < today.getMonth() + 1 || today.getDate() >= m.group.dueDay));
    return { key, label: monthDate.toLocaleDateString("en-US", { month: "short" }), paid: paidMonths.has(key), pending: pendingMonths.has(key), eligible: duePassed || calendarYear > today.getFullYear() || (calendarYear === today.getFullYear() && index + 1 >= today.getMonth() + 1), penalty: duePassed ? m.group.penaltyAmount : 0 };
  });

  const progress = s.months.length
    ? Math.round((s.totalShares / s.months.length) * 100)
    : 0;


  const unpaidPenaltyCount = s.penalties.filter(
    (x) => x.status === "UNPAID",
  ).length;

  const generatedPenalty = s.penaltiesGenerated;
  const paidPenalty =
    generatedPenalty > s.penaltiesUnpaid
      ? generatedPenalty - s.penaltiesUnpaid
      : 0;

  const penaltyGeneratedPercent = generatedPenalty > 0 ? 100 : 0;

  const penaltyPaidPercent =
    generatedPenalty > 0
      ? Math.round((paidPenalty / generatedPenalty) * 100)
      : 0;

  const penaltyUnpaidPercent =
    generatedPenalty > 0
      ? Math.round((s.penaltiesUnpaid / generatedPenalty) * 100)
      : 0;

  return (
    <main className="ikimina-member-dashboard [min-height:100vh] [background:#f5f1e8] [color:#29251f]">
      <MemberHeaderClient active="/member/dashboard" />

      <section className="member-page [max-width:1175px] [margin:0_auto] [padding:29px_24px_30px] max-[700px]:[padding:22px_14px] max-[800px]:[padding:24px_14px_34px]">
        {/* HERO / INTRO */}
        <div className="member-intro [display:flex] [align-items:flex-end] [justify-content:space-between] [margin-bottom:19px] max-[700px]:[align-items:flex-start] max-[700px]:[flex-direction:column] max-[700px]:[gap:16px] [padding:2px_0_1px] max-[700px]:[padding-top:0]">
          <div>
            <h1>Welcome back, {m.name.split(" ")[0]}</h1>

            <p>
              Your savings standing as of{" "}
              {new Date().toLocaleDateString("en-GB", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
              .
            </p>
          </div>

          <Link
            href="/member/contribute"
            className=" h-[42px] inline-flex items-center gap-2 px-5 rounded-[11px] bg-[#2f6e4a] hover:bg-[#205e3b] text-white no-underline text-[13px] font-bold max-[700px]:w-full max-[700px]:justify-center"
          >
            <span className="text-white">＋</span>
            <span className="text-white"> Record a contribution</span>
          </Link>
        </div>

        {/* STAT CARDS */}
        <div className="member-stats [display:grid] [grid-template-columns:repeat(4,_1fr)] [gap:16px] [margin-bottom:20px] max-[900px]:[grid-template-columns:repeat(2,_1fr)] max-[700px]:[grid-template-columns:1fr_1fr] max-[700px]:[gap:10px] max-[450px]:[grid-template-columns:1fr] max-[800px]:[gap:12px] max-[560px]:[grid-template-columns:1fr_1fr] max-[390px]:[grid-template-columns:1fr]">
          <Stat
            label="TOTAL SHARES"
            value={String(s.totalShares)}
            hint={`${s.months.length} months · since Jan 2025`}
          />

          <Stat
            label="TOTAL CONTRIBUTED"
            value={rwf(s.totalContributed, m.group.currency)}
            hint={`${s.totalShares} shares × ${rwf(m.group.monthlyShare, "")}`}
          />

          <Stat
            label="UNPAID PENALTY"
            value={rwf(s.penaltiesUnpaid, m.group.currency)}
            hint={`${unpaidPenaltyCount} penalties outstanding`}
            alert={s.penaltiesUnpaid > 0}
          />

          <Stat
            label="MISSING MONTHS"
            value={String(s.missing.length)}
            hint={
              s.missing.length
                ? s.missing.slice(-3).map(monthLabel).join(" · ")
                : "Up to date"
            }
          />
        </div>

        <MemberContributionCalendar
          year={calendarYear}
          months={calendarMonths}
          currentYear={new Date().getFullYear()}
        />

        {/* MAIN GRID */}
        <div className="member-main-grid [display:grid] [grid-template-columns:minmax(0,_2fr)_minmax(320px,_1.08fr)] [gap:16px] [margin-bottom:20px] max-[900px]:[grid-template-columns:1fr] max-[720px]:[grid-template-columns:minmax(0,1fr)] [min-width:0]">
          {/* CONTRIBUTIONS CHART */}
          <article className="member-card contributions-card bg-[#fffdf9] border border-[#e4ddcf] rounded-[13px] shadow-none min-w-0">
            <div className="member-card-header [display:flex] [align-items:center] [justify-content:space-between] [padding:18px_20px_12px] max-[700px]:[padding-left:14px] max-[700px]:[padding-right:14px] max-[800px]:[min-height:52px]">
              <b>Contributions over time</b>
              <span>{calendarYear} · {m.group.currency}</span>
            </div>

            {(() => {
              const annual = Array.from({ length: 12 }, (_, index) => {
                const key = `${calendarYear}-${String(index + 1).padStart(2, "0")}`;
                const monthRows = calendarRows.filter((row) => row.month === key);
                const paid = monthRows.some((row) => row.status === "APPROVED");
                const pending = monthRows.some((row) => row.status === "PENDING");
                const total = monthRows.filter((row) => row.status === "APPROVED").reduce((sum, row) => sum + row.amount, 0);
                return { key, label: new Date(calendarYear, index, 1).toLocaleDateString("en-US", { month: "short" }), paid, pending, total };
              });
              const maxTotal = Math.max(m.group.monthlyShare, ...annual.map((month) => month.total));
              return <div className="contribution-chart [height:171px] [padding:0_20px] [display:grid] [grid-template-columns:repeat(12,_1fr)] [gap:14px] [align-items:end] [border-bottom:1px_solid_#e9e2d6] max-[700px]:[gap:7px] max-[700px]:[padding:0_12px]">
                {annual.map((month) => <div className="chart-column [height:100%] [display:flex] [flex-direction:column] [justify-content:flex-end] [align-items:center] [gap:8px]" key={month.key} title={`${month.label} ${calendarYear}: ${rwf(month.total, m.group.currency)}${month.pending ? " · Pending review" : ""}`}>
                  <div className="chart-bar-wrapper [width:100%] [height:132px] [display:flex] [align-items:flex-end] [justify-content:center]">
                    <div className={`chart-bar ${month.paid ? "paid" : month.pending ? "pending" : "missed"} [width:30px] [max-width:100%] [border-radius:5px_5px_3px_3px] [background:#3f895f] max-[700px]:[width:20px]`} style={{ height: month.total ? `${Math.max(12, Math.round((month.total / maxTotal) * 120))}px` : month.pending ? "18px" : "8px" }} />
                  </div>
                  <small>{month.label}</small>
                </div>)}
              </div>;
            })()}
            <div className="chart-legend h-[35px] flex items-center gap-3 px-5 text-[#8a8177] text-[11px]">
              <span>
                <i className="legend-dot paid-dot w-[6px] h-[6px] rounded-full inline-block bg-[#2f7650]" />
                Paid
              </span>

              <span>
                <i className="legend-dot missed-dot w-[6px] h-[6px] rounded-full inline-block bg-[#ead1c2]" />
                Missed month
              </span>
              <span><i className="w-[6px] h-[6px] rounded-full inline-block bg-[#d9b85d]" /> Pending review</span>
            </div>
          </article>

          {/* PENALTY SUMMARY */}
          <article className="member-card penalty-card [background:#fffdf9] [border:1px_solid_#e4ddcf] [border-radius:13px] [box-shadow:none] [min-width:0] [padding-bottom:18px] max-[720px]:[min-width:0] max-[720px]:[overflow:hidden] [overflow:hidden] max-[800px]:[width:100%] max-[800px]:[padding-bottom:14px]">
            <div className="member-card-header [display:flex] [align-items:center] [justify-content:space-between] [padding:18px_20px_12px] max-[700px]:[padding-left:14px] max-[700px]:[padding-right:14px] max-[800px]:[min-height:52px]">
              <b>Penalty summary</b>
            </div>

            <PenaltyRow
              label="Generated"
              value={rwf(generatedPenalty, m.group.currency)}
              percent={penaltyGeneratedPercent}
              type="generated"
            />

            <PenaltyRow
              label="Paid"
              value={rwf(paidPenalty, m.group.currency)}
              percent={penaltyPaidPercent}
              type="paid"
            />

            <PenaltyRow
              label="Unpaid"
              value={rwf(s.penaltiesUnpaid, m.group.currency)}
              percent={penaltyUnpaidPercent}
              type="unpaid"
            />

            <Link
              href="/member/contribute?penalty=true"
              className="settle-penalty-btn [height:42px] [margin:14px_20px_0] [display:flex] [align-items:center] [justify-content:center] [border:1px_solid_#e7c7b8] [border-radius:10px] [background:#fff2eb] [color:#b34f2e] [text-decoration:none] [font-size:13px] [font-weight:700] max-[800px]:[display:flex] max-[800px]:[width:calc(100%_-_28px)] max-[800px]:[margin:12px_14px_0] max-[800px]:[box-sizing:border-box] max-[800px]:[justify-content:center]"
            >
              Settle penalty
            </Link>
          </article>
        </div>

        {/* MONTHS TO CATCH UP */}
        <article className="member-card catchup-card [background:#fffdf9] [border:1px_solid_#e4ddcf] [border-radius:13px] [box-shadow:none] [min-width:0] [overflow:hidden]">
          <div className="member-card-header [display:flex] [align-items:center] [justify-content:space-between] [padding:18px_20px_12px] max-[700px]:[padding-left:14px] max-[700px]:[padding-right:14px] max-[800px]:[min-height:52px]">
            <b>Months to catch up</b>
            <span>Allocated oldest-first</span>
          </div>

          {s.missing.slice(0, 6).map((month) => {
            const penalty =
              s.penalties.find((p) => p.month === month)?.amount ?? 0;

            return (
              <div
                className="catchup-row [min-height:69px] [padding:10px_20px] [display:flex] [align-items:center] [justify-content:space-between] [border-bottom:1px_solid_#eee8de] max-[700px]:[align-items:flex-start] max-[700px]:[gap:12px] max-[700px]:[padding:12px_14px]"
                key={month}
              >
                <div className="catchup-month [display:flex] [align-items:center] [gap:13px] max-[450px]:[gap:9px]">
                  <div className="month-badge [width:39px] [height:39px] [border-radius:10px] [background:#fff1eb] [display:flex] [flex-direction:column] [align-items:center] [justify-content:center] [color:#b45131] [line-height:1]">
                    <strong>
                      {monthLabel(month)
                        .split(" ")[0]
                        .slice(0, 3)
                        .toUpperCase()}
                    </strong>

                    <span>{month.slice(0, 4).slice(2)}</span>
                  </div>

                  <div>
                    <b>{monthLabel(month)}</b>

                    <small>
                      Overdue since 7{" "}
                      {monthLabel(month).split(" ")[0].toLowerCase()} · penalty
                      applied
                    </small>
                  </div>
                </div>

                <div className="catchup-payment [display:flex] [align-items:center] [gap:18px] max-[700px]:[flex-direction:column] max-[700px]:[align-items:flex-end] max-[700px]:[gap:7px]">
                  <strong>
                    {rwf(m.group.monthlyShare + penalty, m.group.currency)}
                  </strong>

                  <Link
                    href={`/member/contribute?month=${month}`}
                    className="pay-now-btn [min-width:88px] [height:34px] [display:inline-flex] [align-items:center] [justify-content:center] [border:1px_solid_#b9d2c1] [border-radius:9px] [background:#edf5ef] [color:#2f6e4a] [text-decoration:none] [font-size:12px] [font-weight:700]"
                  >
                    Pay now
                  </Link>
                </div>
              </div>
            );
          })}

          {!s.missing.length && (
            <p className="empty-catchup [padding:22px_20px] [color:#8b8379] [font-size:13px]">
              You have no missing months.
            </p>
          )}
        </article>
      </section>
    </main>
  );
}

function Stat({
  label,
  value,
  hint,
  alert = false,
}: {
  label: string;
  value: string;
  hint: string;
  alert?: boolean;
}) {
  return (
    <article className={`member-stat ${alert ? "alert" : ""} [min-height:112px] [padding:17px_18px] [background:#fffdf9] [border:1px_solid_#e4ddcf] [border-radius:13px] [display:flex] [flex-direction:column] max-[700px]:[min-height:105px] max-[700px]:[padding:14px] max-[450px]:[min-height:auto] max-[800px]:[padding:16px] max-[800px]:[min-height:108px] max-[560px]:[min-height:100px]`}>
      <span>{label}</span>

      <strong>{value}</strong>

      <small>{hint}</small>
    </article>
  );
}

function PenaltyRow({
  label,
  value,
  percent,
  type,
}: {
  label: string;
  value: string;
  percent: number;
  type: "generated" | "paid" | "unpaid";
}) {
  return (
    <div
      className="
    px-5
    mt-[3px]
    min-w-0
    w-full
    flex
    flex-col
    border-0
    max-[800px]:px-[14px]
    max-[560px]:px-3
  "
    >
      <div
        className="
      flex
      items-center
      justify-between
      w-full
      mb-[5px]
      gap-[10px]
      min-w-0
    "
      >
        <span
          className="
        text-[13px]
        leading-[1.2]
        font-normal
        text-[#71695e]
      "
        >
          {label}
        </span>

        <strong
          className={`
        text-[13px]
        leading-[1.2]
        font-bold
        ${
          type === "paid"
            ? "text-[#287a52]"
            : type === "unpaid"
              ? "text-[#c15b34]"
              : "text-[#111111]"
        }
      `}
        >
          {value}
        </strong>
      </div>

      <div
        className="
      h-[7px]
      bg-[#eee8de]
      rounded-full
      overflow-hidden
      mb-[10px]
      w-full
    "
      >
        <i
          className={`
        block
        h-full
        rounded-full
        ${
          type === "paid"
            ? "bg-[#3c8c62]"
            : type === "unpaid"
              ? "bg-[#c45d36]"
              : "bg-[#c9c2b7]"
        }
      `}
          style={{
            width: `${Math.max(percent, percent > 0 ? 5 : 0)}%`,
          }}
        />
      </div>
    </div>
  );
}
