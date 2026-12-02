import Link from "next/link";

import { getSessionMember } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { rwf } from "@/lib/format";
import PenaltyActions from "@/components/PenaltyActions";
import { Search } from "lucide-react";

type SearchParams = Promise<{
  status?: string;
  search?: string;
}>;

export default async function Penalties({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const admin = await getSessionMember();

  if (!admin) {
    return null;
  }

  if (admin.role !== "ADMIN") {
    return null;
  }

  const params = await searchParams;

  const currentStatus =
    params.status === "PAID" ||
    params.status === "UNPAID" ||
    params.status === "ALL"
      ? params.status
      : "UNPAID";
  const search = String(params.search ?? "")
    .trim()
    .toLowerCase();

  /* --------------------------------
     GET ALL PENALTIES
  -------------------------------- */

  const allPenalties = await prisma.penalty.findMany({
    where: {
      groupId: admin.groupId,
    },
    include: {
      member: true,
    },
    orderBy: {
      generatedAt: "desc",
    },
  });

  /* --------------------------------
     FILTER FOR DISPLAY
  -------------------------------- */

  const penaltiesByStatus =
    currentStatus === "ALL"
      ? allPenalties
      : allPenalties.filter((penalty) => penalty.status === currentStatus);

  const penalties = search
    ? penaltiesByStatus.filter((penalty) =>
        [
          penalty.member.name,
          String(penalty.member.memberNumber),
          penalty.month,
          penalty.status,
          String(penalty.amount),
        ].some((value) => value.toLowerCase().includes(search)),
      )
    : penaltiesByStatus;

  /* --------------------------------
     STATISTICS
  -------------------------------- */

  const totalGenerated = allPenalties.reduce(
    (sum, penalty) => sum + penalty.amount,
    0,
  );

  const paidPenalties = allPenalties.filter(
    (penalty) => penalty.status === "PAID",
  );

  const unpaidPenalties = allPenalties.filter(
    (penalty) => penalty.status === "UNPAID",
  );

  const totalPaid = paidPenalties.reduce(
    (sum, penalty) => sum + penalty.amount,
    0,
  );

  const totalUnpaid = unpaidPenalties.reduce(
    (sum, penalty) => sum + penalty.amount,
    0,
  );

  /* --------------------------------
     AVATAR COLORS
  -------------------------------- */

  /* --------------------------------
   AVATAR COLORS
-------------------------------- */

  const avatarBase =
    "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white";

  const avatarClasses = [
    `${avatarBase} bg-[#5b82ad]`, // blue
    `${avatarBase} bg-[#c0623a]`, // orange
    `${avatarBase} bg-[#2f6f4e]`, // green
    `${avatarBase} bg-[#b0a79a]`, // gray
    `${avatarBase} bg-[#7b6bb0]`, // purple
  ];

  return (
    <div className="penalties-page [width:100%] [min-height:100%]">
      {/* =========================================
          PAGE HEADER
      ========================================= */}

      <header className="penalties-header [display:flex] [align-items:center] [justify-content:space-between] max-[700px]:[align-items:flex-start] max-[700px]:[flex-direction:column] max-[700px]:[gap:14px] max-[700px]:[padding:20px]">
        <div>
          <h1>Penalties</h1>
        </div>

        <div className="flex items-center gap-2 max-[700px]:w-full max-[700px]:overflow-x-auto">
          {/* UNPAID */}
          <Link
            href="/admin/penalties?status=UNPAID"
            className={`inline-flex h-9 items-center justify-center rounded-[10px] border px-4 text-[13px] no-underline transition-colors duration-200 ${
              currentStatus === "UNPAID"
                ? "border-[#26231e] bg-[#f5f1e8] font-semibold text-white"
                : "border-[#e0d9c9] bg-[#fffdf9] font-medium text-[#8a8174] hover:bg-[#f5f1e8]"
            }`}
          >
            Unpaid
          </Link>

          {/* PAID */}
          <Link
            href="/admin/penalties?status=PAID"
            className={`inline-flex h-9 items-center justify-center rounded-[10px] border px-4 text-[13px] no-underline transition-colors duration-200 ${
              currentStatus === "PAID"
                ? "border-[#26231e] bg-[#f5f1e8] font-semibold text-white"
                : "border-[#e0d9c9] bg-[#fffdf9] font-medium text-[#8a8174] hover:bg-[#f5f1e8]"
            }`}
          >
            Paid
          </Link>

          {/* ALL */}
          <Link
            href="/admin/penalties?status=ALL"
            className={`inline-flex h-9 items-center justify-center rounded-[10px] border px-4 text-[13px] no-underline transition-colors duration-200 ${
              currentStatus === "ALL"
                ? "border-[#26231e] bg-[#f5f1e8] font-semibold text-white"
                : "border-[#e0d9c9] bg-[#fffdf9] font-medium text-[#8a8174] hover:bg-[#f5f1e8]"
            }`}
          >
            All
          </Link>

          {/* SEARCH */}
          <form
            className="group flex h-9 w-[200px] items-center gap-2 rounded-[10px] border border-[#e0d9c9] bg-[#fffdf9] px-3 text-[#9a9185] transition-all duration-200 focus-within:border-[#26231e] max-[650px]:w-9 max-[650px]:shrink-0 max-[650px]:justify-center max-[650px]:gap-0 max-[650px]:px-0 max-[650px]:focus-within:w-[180px] max-[650px]:focus-within:justify-start max-[650px]:focus-within:gap-2 max-[650px]:focus-within:px-3"
            action="/admin/penalties"
            method="get"
          >
            <input type="hidden" name="status" value={currentStatus} />
            <label
              htmlFor="penalty-search"
              aria-hidden="true"
              className="flex cursor-pointer items-center"
            >
              <Search size={15} />
            </label>
            <input
              id="penalty-search"
              name="search"
              defaultValue={params.search ?? ""}
              placeholder="Search penalties..."
              aria-label="Search penalties"
              className="w-full border-0 bg-transparent text-[13px] text-[#29251f] outline-none placeholder:text-[#9a9185] max-[650px]:w-0 max-[650px]:min-w-0 max-[650px]:p-0 max-[650px]:opacity-0 max-[650px]:group-focus-within:w-full max-[650px]:group-focus-within:opacity-100"
            />
          </form>

          {/* EXPORT */}
          <a
            href="/api/admin/penalties/export"
            className="ml-0.5 inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-[#e0d9c9] bg-[#fffdf9] px-[18px] text-sm font-bold text-[#29251f] no-underline transition-colors duration-200 hover:bg-[#f5f1e8]"
          >
            <span aria-hidden="true">↥</span>
            Export CSV
          </a>
        </div>
      </header>

      {/* =========================================
          SUMMARY CARDS
      ========================================= */}

      <div className="penalty-summary-grid [display:grid] [grid-template-columns:repeat(3,_1fr)] [gap:16px] py-3 max-[1000px]:[grid-template-columns:1fr] max-[700px]:[padding:20px]">
        {/* TOTAL */}

        <article className="penalty-summary-card [min-height:115px] [padding:20px] [border:1px_solid_#e0d9c9] [border-radius:16px] [background:#fffdf9]">
          <span>TOTAL GENERATED</span>

          <strong>{rwf(totalGenerated, admin.group.currency)}</strong>

          <small>{allPenalties.length} penalties since Jan 2025</small>
        </article>

        {/* PAID */}

        <article className="penalty-summary-card paid [min-height:115px] [padding:20px] [border:1px_solid_#e0d9c9] [border-radius:16px] [background:#fffdf9]">
          <span>PAID</span>

          <strong>{rwf(totalPaid, admin.group.currency)}</strong>

          <small>{paidPenalties.length} settled</small>
        </article>

        {/* UNPAID */}

        <article className="penalty-summary-card unpaid [min-height:115px] [padding:20px] [border:1px_solid_#e0d9c9] [border-radius:16px] [background:#fffdf9]">
          <span>UNPAID</span>

          <strong>{rwf(totalUnpaid, admin.group.currency)}</strong>

          <small>{unpaidPenalties.length} outstanding</small>
        </article>
      </div>

      {/* =========================================
          PENALTIES TABLE
      ========================================= */}

      <article className="penalty-table-card [overflow:hidden] [border:1px_solid_#e0d9c9] [border-radius:16px] [background:#fffdf9] max-[1000px]:[overflow-x:auto] max-[700px]:[margin:0_20px_20px]">
        {/* TABLE HEADER */}

        <div className="penalty-table-head [display:grid] [grid-template-columns:2.1fr_1.15fr_1.45fr_0.9fr_1.15fr_0.9fr] [align-items:center] [min-height:48px] [padding:0_26px] [background:#f5f1e8] [color:#8a8174] [font-size:12px] [font-weight:700] [letter-spacing:0.04em] max-[1000px]:[min-width:900px]">
          <span>MEMBER</span>

          <span>PERIOD</span>

          <span>REASON</span>

          <span>AMOUNT</span>

          <span>GENERATED</span>

          <span>STATUS</span>
        </div>

        {/* TABLE ROWS */}

        {penalties.map((penalty, index) => {
          const initials = penalty.member.name
            .split(" ")
            .map((part) => part[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();

          const avatarClass = avatarClasses[index % avatarClasses.length];

          const generatedDate = new Date(
            penalty.generatedAt,
          ).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          });

          const period = new Date(
            `${penalty.month}-01T00:00:00`,
          ).toLocaleDateString("en-GB", {
            month: "long",
            year: "numeric",
          });

          const reason =
            penalty.status === "PAID"
              ? "Late contribution"
              : "Missed contribution";

          return (
            <div
              className="penalty-table-row [display:grid] [grid-template-columns:2.1fr_1.15fr_1.45fr_0.9fr_1.15fr_0.9fr] [align-items:center] [min-height:67px] [padding:0_26px] [border-top:1px_solid_#e9e2d6] [color:#29251f] [font-size:14px] max-[1000px]:[min-width:900px]"
              key={penalty.id}
            >
              {/* MEMBER */}

              <div className="flex items-center gap-3 font-semibold">
                <span className={avatarClass}>{initials}</span>

                <span>{penalty.member.name}</span>
              </div>

              {/* PERIOD */}

              <span className="penalty-period [color:#171512] [font-size:11px] [font-weight:600]">
                {period}
              </span>

              {/* REASON */}

              <span className="penalty-reason [color:#786f65] [font-size:11px] [color:#756d62]">
                {reason}
              </span>

              {/* AMOUNT */}

              <span className="penalty-amount [color:#171512] [font-size:11px] [font-weight:700] [font-weight:500]">
                {rwf(penalty.amount, admin.group.currency)}
              </span>

              {/* GENERATED */}

              <span className="penalty-generated [color:#786f65] [font-size:11px] [color:#756d62]">
                {generatedDate}
              </span>

              {/* STATUS */}

              <div className="penalty-status-cell [display:flex] [align-items:center] [gap:8px]">
                <span
                  className={`penalty-status-badge ${
                    penalty.status === "PAID" ? "paid" : "unpaid"
                  } [display:inline-flex] [align-items:center] [justify-content:center] [min-width:68px] [height:25px] [padding:0_11px] [border-radius:999px] [font-size:12px] [font-weight:600]`}
                >
                  {penalty.status === "PAID" ? "Paid" : "Unpaid"}
                </span>
              </div>
            </div>
          );
        })}

        {/* EMPTY */}

        {!penalties.length && (
          <div className="penalties-empty-state [min-height:180px] [display:flex] [flex-direction:column] [align-items:center] [justify-content:center] [gap:6px] [color:#8a8174]">
            <strong>No penalties found</strong>

            <span>
              There are no {currentStatus.toLowerCase()} penalties to display.
            </span>
          </div>
        )}
      </article>
    </div>
  );
}
