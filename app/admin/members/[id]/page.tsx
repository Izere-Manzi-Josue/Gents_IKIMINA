import { notFound } from "next/navigation";
import Link from "next/link";

import { prisma } from "@/lib/prisma";
import { getSessionMember } from "@/lib/session";
import { rwf } from "@/lib/format";

import MemberEdit from "@/components/MemberEdit";
import MemberInviteButton from "@/components/MemberInviteButton";
import MemberDeactivateButton from "@/components/MemberDeactivateButton";
import { ChevronLeft } from "lucide-react";

export default async function MemberDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const admin = await getSessionMember();

  if (!admin) return null;

  if (admin.role !== "ADMIN") {
    return null;
  }

  const { id } = await params;

  const member = await prisma.member.findFirst({
    where: {
      id,
      groupId: admin.groupId,
      role: "MEMBER",
    },
  });

  if (!member) {
    notFound();
  }

  const [contributions, penalties] = await Promise.all([
    prisma.contribution.findMany({
      where: {
        memberId: member.id,
      },
      orderBy: {
        submittedAt: "desc",
      },
    }),

    prisma.penalty.findMany({
      where: {
        memberId: member.id,
      },
      orderBy: {
        month: "desc",
      },
    }),
  ]);

  /* --------------------------------
     CALCULATE MEMBER STATISTICS
  -------------------------------- */

  const approvedContributions = contributions.filter(
    (item) => item.status === "APPROVED",
  );

  const totalShares = approvedContributions.length;

  const totalContributed = approvedContributions.reduce(
    (sum, item) => sum + item.amount,
    0,
  );

  const unpaidPenalties = penalties.filter((item) => item.status === "UNPAID");

  const unpaidPenalty = unpaidPenalties.reduce(
    (sum, item) => sum + item.amount,
    0,
  );

  /*
   * Keep 18 months here to match the reference UI.
   * You can later make this dynamically calculated.
   */
  const expectedMonths = 18;

  const missingMonths = Math.max(expectedMonths - totalShares, 0);

  const initials = member.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const status =
    member.status === "ACTIVE"
      ? "Active"
      : member.status === "SUSPENDED"
        ? "Suspended"
        : "Inactive";

  return (
    <div className="member-detail-page [width:100%] [min-width:0]">
      {/* =========================================
          TOP TOOLBAR
      ========================================= */}

      <div className="member-detail-toolbar bg-[#fffdf9] p-5 -m-6 [display:flex] [align-items:center] [justify-content:space-between] [margin-bottom:26px] [gap:16px] max-[700px]:[margin-left:-16px] max-[700px]:[margin-right:-16px] max-[700px]:[padding:16px] max-[700px]:[flex-wrap:wrap] max-[700px]:[align-items:flex-start] max-[480px]:[margin-bottom:18px] max-[480px]:[gap:12px]">
        <Link
          href="/admin/members"
          className="back-members [display:flex] [align-items:center] [gap:7px] text-[#2d2419] [text-decoration:none] [font-size:15px] [font-weight:500] [flex-shrink:0]"
        >
          <span className="[display:flex] [align-items:center]">
            <ChevronLeft size={20} />
          </span>
          <span>Back to members</span>
        </Link>

        <div className="member-detail-actions [display:flex] [gap:10px] [align-items:center] [flex-wrap:wrap] [justify-content:flex-end] max-[700px]:[width:100%] max-[700px]:[justify-content:flex-start] max-[480px]:[gap:7px]">
          <MemberEdit member={member} />

          {!member.passwordHash && member.email && (
            <MemberInviteButton memberId={member.id} />
          )}

          <MemberDeactivateButton
            memberId={member.id}
            status={member.status}
            memberName={member.name}
          />
        </div>
      </div>

      {/* =========================================
          MEMBER PROFILE
      ========================================= */}

      <article className="member-profile-card [min-height:120px] [padding:24px] [border:1px_solid_#e4ddcf] [border-radius:16px] [background:#fffdf9] [display:flex] [align-items:center] [justify-content:space-between] [gap:25px] [margin-bottom:20px] max-[700px]:[padding:18px] max-[700px]:[align-items:stretch] max-[700px]:[flex-direction:column] max-[700px]:[gap:18px] max-[480px]:[padding:15px]">
        <div className="member-profile-left [display:flex] [align-items:center] [gap:20px] [min-width:0] max-[700px]:[align-items:flex-start] max-[480px]:[gap:13px]">
          <div className="member-profile-avatar [width:68px] [height:68px] [min-width:68px] [border-radius:50%] [display:grid] [place-items:center] [background:#c85e35] [color:white] [font-size:22px] [font-weight:700] max-[480px]:[width:54px] max-[480px]:[height:54px] max-[480px]:[min-width:54px] max-[480px]:[font-size:18px]">
            {initials}
          </div>

          <div className="member-profile-info [min-width:0] [width:100%]">
            <div className="member-profile-name [display:flex] [align-items:center] [gap:12px] [flex-wrap:wrap]">
              <h1 className="[margin:0] [min-width:0] [overflow-wrap:anywhere]">
                {member.name}
              </h1>

              <span
                className={`member-status ${
                  member.status === "ACTIVE" ? "active" : "inactive"
                } [display:inline-flex] [align-items:center] [justify-content:center] [padding:5px_13px] [border-radius:999px] [font-size:12px] [font-weight:600] [white-space:nowrap]`}
              >
                {status}
              </span>
            </div>

            <p className="member-contact [margin:6px_0_3px] [color:#81786d] [font-size:14px] [line-height:1.6] [overflow-wrap:anywhere]">
              Member #{String(member.memberNumber).padStart(3, "0")}
              {" · "}
              {member.phone}
              {member.email && (
                <>
                  {" · "}
                  <a
                    href={`mailto:${member.email}`}
                    className="[overflow-wrap:anywhere]"
                  >
                    {member.email}
                  </a>
                </>
              )}
            </p>

            <small className="member-joined [color:#9c9489] [line-height:1.5] [display:block]">
              Joined{" "}
              {new Date(member.createdAt).toLocaleDateString("en-GB", {
                month: "long",
                year: "numeric",
              })}
              {" · "}
              {expectedMonths} months in the group
            </small>
          </div>
        </div>

        <Link
          href={`/admin/members/${member.id}/record`}
          className="record-behalf [min-height:44px] [padding:0_18px] [border:1px_solid_#b9d2bd] [border-radius:11px] [display:flex] [align-items:center] [justify-content:center] [color:#277049] [text-decoration:none] [font-weight:600] [background:#edf4ed] [flex-shrink:0] max-[700px]:[width:100%] max-[480px]:[min-height:42px] max-[480px]:[padding:0_14px]"
        >
          Record on behalf
        </Link>
      </article>

      {/* =========================================
          STAT CARDS
      ========================================= */}

      <div className="member-detail-stats [display:grid] [grid-template-columns:repeat(4,_1fr)] [gap:16px] [margin-bottom:20px] max-[1000px]:[grid-template-columns:repeat(2,_1fr)] max-[700px]:[grid-template-columns:1fr] max-[480px]:[gap:10px]">
        {/* TOTAL SHARES */}

        <article className="member-detail-stat [min-height:116px] [padding:18px_20px] [border:1px_solid_#e5ddcf] [border-radius:15px] [background:#fffdf9] max-[480px]:[min-height:100px] max-[480px]:[padding:15px]">
          <span>TOTAL SHARES</span>

          <strong>{totalShares}</strong>

          <small>of {expectedMonths} months</small>
        </article>

        {/* TOTAL CONTRIBUTED */}

        <article className="member-detail-stat [min-height:116px] [padding:18px_20px] [border:1px_solid_#e5ddcf] [border-radius:15px] [background:#fffdf9] max-[480px]:[min-height:100px] max-[480px]:[padding:15px]">
          <span>TOTAL CONTRIBUTED</span>

          <strong className="[overflow-wrap:anywhere]">
            {rwf(totalContributed, admin.group.currency)}
          </strong>

          <small>{admin.group.currency}</small>
        </article>

        {/* UNPAID PENALTY */}

        <article className="member-detail-stat penalty [min-height:116px] [padding:18px_20px] [border:1px_solid_#e5ddcf] [border-radius:15px] [background:#fffdf9] max-[480px]:[min-height:100px] max-[480px]:[padding:15px]">
          <span>UNPAID PENALTY</span>

          <strong className="[overflow-wrap:anywhere]">
            {rwf(unpaidPenalty, admin.group.currency)}
          </strong>

          <small>
            {admin.group.currency} · {unpaidPenalties.length}{" "}
            {unpaidPenalties.length === 1 ? "penalty" : "penalties"}
          </small>
        </article>

        {/* MISSING MONTHS */}

        <article className="member-detail-stat [min-height:116px] [padding:18px_20px] [border:1px_solid_#e5ddcf] [border-radius:15px] [background:#fffdf9] max-[480px]:[min-height:100px] max-[480px]:[padding:15px]">
          <span>MISSING MONTHS</span>

          <strong>{missingMonths}</strong>

          <small>
            {missingMonths > 0 ? "Contribution required" : "Up to date"}
          </small>
        </article>
      </div>

      {/* =========================================
          TRANSACTIONS + PENALTIES
      ========================================= */}

      <div className="member-detail-grid [display:grid] [grid-template-columns:minmax(0,_2fr)_minmax(300px,_.9fr)] [gap:18px] max-[1000px]:[grid-template-columns:1fr] max-[480px]:[gap:12px]">
        {/* =====================================
            TRANSACTION HISTORY
        ===================================== */}

        <article className="member-transactions-card [min-width:0] [border:1px_solid_#e5ddcf] [border-radius:16px] [background:#fffdf9] [overflow:hidden]">
          <div className="detail-card-title [padding:19px_20px] [border-bottom:1px_solid_#ece5d9] [font-size:15px] max-[480px]:[padding:16px]">
            <b>Transaction history</b>
          </div>

          {/* Horizontal scrolling is only used when necessary on small screens */}
          <div className="[width:100%] [overflow-x:auto]">
            <div className="detail-table [min-width:650px]">
              {/* TABLE HEADER */}

              <div className="detail-table-head [display:grid] [grid-template-columns:1.1fr_1fr_.9fr_1.1fr_.8fr] [align-items:center] [gap:15px] [padding:0_20px] [min-height:45px] [background:#f5f0e5] [color:#8e867a] [font-size:11px] [letter-spacing:.05em]">
                <span>DATE</span>

                <span>TYPE</span>

                <span>AMOUNT</span>

                <span>MONTHS</span>

                <span>STATUS</span>
              </div>

              {/* TABLE ROWS */}

              {contributions.slice(0, 10).map((contribution) => {
                const contributionDate = new Date(
                  contribution.paymentDate,
                ).toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                });

                const contributionAmount =
                  contribution.amount + contribution.penaltyIncluded;

                const formattedStatus =
                  contribution.status.charAt(0).toUpperCase() +
                  contribution.status.slice(1).toLowerCase();

                return (
                  <div
                    className="detail-table-row [display:grid] [grid-template-columns:1.1fr_1fr_.9fr_1.1fr_.8fr] [align-items:center] [gap:15px] [padding:0_20px] [min-height:56px] [border-bottom:1px_solid_#eee7dc] [font-size:14px]"
                    key={contribution.id}
                  >
                    <span>{contributionDate}</span>

                    <span>Contribution</span>

                    <span>{rwf(contributionAmount, admin.group.currency)}</span>

                    <span>{contribution.month}</span>

                    <span>
                      <b
                        className={`transaction-status ${contribution.status.toLowerCase()} [display:inline-flex] [width:fit-content] [padding:5px_11px] [border-radius:999px] [font-size:11px] [padding:5px_12px] [font-size:12px] [font-weight:600] [white-space:nowrap]`}
                      >
                        {formattedStatus}
                      </b>
                    </span>
                  </div>
                );
              })}

              {!contributions.length && (
                <div className="members-empty [padding:50px] [text-align:center] [color:#91897e]">
                  No transaction history.
                </div>
              )}
            </div>
          </div>
        </article>

        {/* =====================================
            PENALTIES
        ===================================== */}

        <article className="member-penalties-card [min-width:0] [border:1px_solid_#e5ddcf] [border-radius:16px] [background:#fffdf9] [overflow:hidden]">
          <div className="detail-card-title [padding:19px_20px] [border-bottom:1px_solid_#ece5d9] [font-size:15px] max-[480px]:[padding:16px]">
            <b>Penalties</b>
          </div>

          <div className="penalty-list [width:100%]">
            {penalties.slice(0, 6).map((penalty) => {
              const generatedDate = new Date(
                penalty.generatedAt,
              ).toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
              });

              const penaltyStatus =
                penalty.status.charAt(0).toUpperCase() +
                penalty.status.slice(1).toLowerCase();

              return (
                <div
                  className="penalty-detail-row [min-height:82px] [padding:16px_20px] [border-bottom:1px_solid_#eee7dc] [display:flex] [align-items:center] [justify-content:space-between] [gap:15px] max-[480px]:[padding:14px_16px] max-[480px]:[gap:10px]"
                  key={penalty.id}
                >
                  <div className="[min-width:0]">
                    <b>{penalty.month}</b>

                    <small className="[display:block]">
                      Generated {generatedDate}
                    </small>
                  </div>

                  <span
                    className={`penalty-status ${penalty.status.toLowerCase()} [display:inline-flex] [align-items:center] [justify-content:center] [width:fit-content] [padding:5px_11px] [border-radius:999px] [font-size:11px] [white-space:nowrap] [flex-shrink:0]`}
                  >
                    {rwf(penalty.amount, admin.group.currency)}

                    {" · "}

                    {penaltyStatus}
                  </span>
                </div>
              );
            })}

            {!penalties.length && (
              <div className="penalties-empty [padding:35px_20px] [color:#938b80] [text-align:center]">
                No penalties.
              </div>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}
