"use client";

import Link from "next/link";
import { useMemo } from "react";

export type CalendarMonth = {
  key: string;
  label: string;
  paid: boolean;
  pending: boolean;
  eligible: boolean;
  penalty: number;
};

export default function MemberContributionCalendar({
  year,
  months,
  currentYear,
}: {
  year: number;
  months: CalendarMonth[];
  currentYear: number;
}) {
  const previous = useMemo(() => year - 1, [year]);
  const next = useMemo(() => year + 1, [year]);

  return (
    <article className="member-card contribution-calendar [background:#fffdf9] [border:1px_solid_#e4ddcf] [border-radius:13px] [box-shadow:none] [min-width:0] [margin:16px_0] max-[900px]:[overflow:hidden]">
      <div className="member-card-header [display:flex] [align-items:center] [justify-content:space-between] [padding:18px_20px_12px] max-[700px]:[padding-left:14px] max-[700px]:[padding-right:14px] max-[800px]:[min-height:52px]">
        <b>Contribution months</b>
        <div className="calendar-nav [display:flex] [align-items:center] [gap:8px]">
          <Link
            href={`/member/dashboard?year=${previous}`}
            aria-label="Previous year"
          >
            ‹
          </Link>
          <strong>{year}</strong>
          <Link href={`/member/dashboard?year=${next}`} aria-label="Next year">
            ›
          </Link>
        </div>
      </div>

      <p className="calendar-help text-center [margin:0_0_14px] [color:#857c6e] [font-size:11px] [line-height:1.5] max-[560px]:[font-size:10px]">
        Each month is recorded once. Paid months show a check; unpaid overdue
        months can be paid without duplicating a contribution.
      </p>

      <div className="calendar-grid p-3 [display:grid] [grid-template-columns:repeat(12,minmax(60px,1fr))] [gap:8px] max-[900px]:[grid-template-columns:repeat(6,minmax(70px,1fr))] max-[900px]:[overflow-x:auto] max-[560px]:[grid-template-columns:repeat(4,minmax(68px,1fr))] max-[560px]:[gap:6px]">
        {months.map((month) => {
          const isPayable = !month.paid && !month.pending && month.eligible;

          const cardClass = `calendar-month ${
            month.paid ? "paid" : ""
          } ${month.pending ? "pending" : ""} ${
            !month.eligible ? "future" : ""
          } [min-height:82px] [padding:10px_7px] [border:1px_solid_#e8e1d2] [border-radius:10px] [background:#fff] [display:flex] [flex-direction:column] [align-items:center] [justify-content:center] [gap:5px] [text-align:center] max-[900px]:[min-width:70px] max-[560px]:[min-width:0]`;

          const content = (
            <>
              <span>{month.label}</span>

              <strong>{month.paid ? "✓" : month.pending ? "…" : "—"}</strong>

              {month.paid ? (
                <small className="font-bold text-[9px] text-[#215c3d]">
                  PAID
                </small>
              ) : month.pending ? (
                <small className="text-[9px] font-bold text-[#a8771c]">
                  PENDING
                </small>
              ) : month.eligible ? (
                <small className="font-bold text-[9px] text-[#215c3d]">
                  Pay
                </small>
              ) : month.key.startsWith(`${currentYear}-`) ? (
                <small>Not due</small>
              ) : null}
            </>
          );

          return isPayable ? (
            <Link
              key={month.key}
              href={`/member/contribute?month=${month.key}`}
              className={`${cardClass} cursor-pointer hover:[border-color:#2f7650] hover:[background:#f5f8f3] transition-colors`}
              aria-label={`Pay contribution for ${month.label}`}
            >
              {content}
            </Link>
          ) : (
            <div className={cardClass} key={month.key}>
              {content}
            </div>
          );
        })}
      </div>
    </article>
  );
}
