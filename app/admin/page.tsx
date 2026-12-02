import Link from "next/link";
import { getSessionMember } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { groupBalance, generatePenalties } from "@/lib/business";
import { rwf } from "@/lib/format";

export default async function AdminPage() {
  const m = await getSessionMember();

  if (!m) return null;

  await generatePenalties(m.groupId);

  const now = new Date();

  const currentMonth = `${now.getFullYear()}-${String(
    now.getMonth() + 1,
  ).padStart(2, "0")}`;

  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);

    return {
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: d.toLocaleDateString("en-US", {
        month: "short",
      }),
    };
  });

  const [
    balance,
    contributionAggregate,
    pending,
    pendingSubmissionRows,
    pendingAggregate,
    activeMembers,
    totalMembers,
    penaltyAggregate,
    unpaidPenaltyAggregate,
    withdrawalAggregate,
    monthlyContributions,
    monthlyWithdrawals,
    members,
  ] = await Promise.all([
    groupBalance(m.groupId),

    prisma.contribution.aggregate({
      where: {
        groupId: m.groupId,
        status: "APPROVED",
      },
      _sum: {
        amount: true,
      },
    }),

    prisma.contribution.findMany({
      where: {
        groupId: m.groupId,
        status: "PENDING",
      },
      orderBy: {
        submittedAt: "desc",
      },
      take: 5,
      select: {
        id: true,
        memberId: true,
        amount: true,
        penaltyIncluded: true,
        month: true,
        submittedAt: true,
      },
    }),

    prisma.contribution.findMany({
      where: { groupId: m.groupId, status: "PENDING" },
      select: { submissionId: true },
      distinct: ["submissionId"],
    }),

    prisma.contribution.aggregate({
      where: { groupId: m.groupId, status: "PENDING" },
      _sum: { amount: true, penaltyIncluded: true },
    }),

    prisma.member.count({
      where: {
        groupId: m.groupId,
        status: "ACTIVE",
        role: "MEMBER",
      },
    }),

    prisma.member.count({
      where: {
        groupId: m.groupId,
        role: "MEMBER",
      },
    }),

    prisma.penalty.aggregate({
      where: {
        groupId: m.groupId,
      },
      _sum: {
        amount: true,
      },
    }),

    prisma.penalty.aggregate({
      where: {
        groupId: m.groupId,
        status: "UNPAID",
      },
      _sum: {
        amount: true,
      },
    }),

    prisma.withdrawal.aggregate({
      where: {
        groupId: m.groupId,
      },
      _sum: {
        amount: true,
      },
    }),

    prisma.contribution.findMany({
      where: {
        groupId: m.groupId,
        status: "APPROVED",
        month: {
          in: months.map((x) => x.key),
        },
      },
      select: {
        month: true,
        amount: true,
      },
    }),

    prisma.withdrawal.findMany({
      where: {
        groupId: m.groupId,
        createdAt: {
          gte: new Date(now.getFullYear(), now.getMonth() - 5, 1),
        },
      },
      select: {
        amount: true,
        createdAt: true,
      },
    }),

    prisma.member.findMany({
      where: {
        groupId: m.groupId,
        role: "MEMBER",
      },
      orderBy: {
        memberNumber: "asc",
      },
      take: 5,
      select: {
        name: true,
        memberNumber: true,
        status: true,
      },
    }),
  ]);

  const contributionTotal = contributionAggregate._sum.amount ?? 0;

  const penaltyTotal = penaltyAggregate._sum.amount ?? 0;

  const unpaidPenalty = unpaidPenaltyAggregate._sum.amount ?? 0;

  const withdrawalTotal = withdrawalAggregate._sum.amount ?? 0;

  const fundValue = balance;

  const pendingAmount =
    (pendingAggregate._sum.amount ?? 0) +
    (pendingAggregate._sum.penaltyIncluded ?? 0);

  /*
   * Find the member names for pending approvals.
   */
  const pendingMemberIds = [...new Set(pending.map((item) => item.memberId))];

  const pendingMembers =
    pendingMemberIds.length > 0
      ? await prisma.member.findMany({
          where: {
            id: {
              in: pendingMemberIds,
            },
          },
          select: {
            id: true,
            name: true,
          },
        })
      : [];

  const memberMap = new Map(
    pendingMembers.map((member) => [member.id, member.name]),
  );

  /*
   * Chart values.
   */
  const chartData = months.map((month) => {
    const incoming = monthlyContributions
      .filter((item) => item.month === month.key)
      .reduce((sum, item) => sum + item.amount, 0);

    const outgoing = monthlyWithdrawals
      .filter((item) => {
        const d = new Date(item.createdAt);

        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
          2,
          "0",
        )}`;

        return key === month.key;
      })
      .reduce((sum, item) => sum + item.amount, 0);

    return {
      ...month,
      incoming,
      outgoing,
    };
  });

  const maxChartValue = Math.max(
    ...chartData.flatMap((item) => [item.incoming, item.outgoing]),
    1,
  );

  /*
   * Collection percentage.
   *
   * Uses active members and the current month's approved
   * contributions.
   */
  const currentMonthPaid = await prisma.contribution.count({
    where: {
      groupId: m.groupId,
      month: currentMonth,
      status: "APPROVED",
    },
  });

  const collectionPercentage =
    activeMembers > 0
      ? Math.round((currentMonthPaid / activeMembers) * 100)
      : 0;

  const lateOrUnpaid = Math.max(activeMembers - currentMonthPaid, 0);

  return (
    <div className="admin-dashboard-page">

      {/* MAIN KPI CARDS */}
      <div className="admin-primary-kpis [display:grid] [grid-template-columns:1fr_1fr_1fr] [gap:11px] [margin-bottom:12px] max-[900px]:[grid-template-columns:1fr]">
        <article className="admin-fund-card [background:linear-gradient(160deg,var(--green),#28603f)] [color:#eaf1e7] [min-height:102px] [padding:17px] [border:1px_solid_#e2d9ca] [border-radius:13px] [background:#fffdf9] [border-color:#2f7650] [background:#2f7650] [color:white]">
          <span>TOTAL FUND VALUE</span>

          <strong>{rwf(fundValue, m.group.currency)}</strong>

          <small>Contributions + penalties − withdrawals</small>
        </article>

        <article className="admin-large-kpi [min-height:102px] [padding:17px] [border:1px_solid_#e2d9ca] [border-radius:13px] [background:#fffdf9]">
          <span>TOTAL CONTRIBUTIONS</span>

          <strong>{rwf(contributionTotal, m.group.currency)}</strong>

          <small>Approved contributions across the group</small>
        </article>

        <article className="admin-large-kpi [min-height:102px] [padding:17px] [border:1px_solid_#e2d9ca] [border-radius:13px] [background:#fffdf9]">
          <span>TOTAL WITHDRAWALS</span>

          <strong>{rwf(withdrawalTotal, m.group.currency)}</strong>

          <small>Funds withdrawn from the group</small>
        </article>
      </div>

      {/* SECOND KPI ROW */}
      <div className="admin-secondary-kpis [display:grid] [grid-template-columns:1fr_1fr_1fr_1fr] [gap:11px] [margin-bottom:15px] max-[900px]:[grid-template-columns:1fr_1fr] max-[650px]:[grid-template-columns:1fr]">
        <article className="admin-small-kpi [min-height:82px] [padding:14px_15px] [border:1px_solid_#e2d9ca] [border-radius:12px] [background:#fffdf9]">
          <span>MEMBERS</span>

          <strong>{totalMembers}</strong>

          <small>{activeMembers} active</small>
        </article>

        <article className="admin-small-kpi warning [min-height:82px] [padding:14px_15px] [border:1px_solid_#e2d9ca] [border-radius:12px] [background:#fffdf9]">
          <span>PENDING APPROVALS</span>

          <strong>{pendingSubmissionRows.length}</strong>

          <small>{rwf(pendingAmount, m.group.currency)} awaiting review</small>
        </article>

        <article className="admin-small-kpi [min-height:82px] [padding:14px_15px] [border:1px_solid_#e2d9ca] [border-radius:12px] [background:#fffdf9]">
          <span>UNPAID PENALTIES</span>

          <strong>{rwf(unpaidPenalty, m.group.currency)}</strong>

          <small>of {rwf(penaltyTotal, m.group.currency)} generated</small>
        </article>

        <article className="admin-small-kpi [min-height:82px] [padding:14px_15px] [border:1px_solid_#e2d9ca] [border-radius:12px] [background:#fffdf9]">
          <span>COLLECTION · CURRENT</span>

          <strong>{collectionPercentage}%</strong>

          <small>
            {currentMonthPaid} of {activeMembers} paid
          </small>
        </article>
      </div>

      {/* CHARTS */}
      <div className="admin-chart-grid [display:grid] [grid-template-columns:1.7fr_0.95fr] [gap:12px] [margin-bottom:16px] max-[900px]:[grid-template-columns:1fr]">
        <article className="admin-panel chart-panel [padding:18px] [border:1px_solid_#e2d9ca] [border-radius:13px] [background:#fffdf9] [min-height:245px] [padding:17px_18px]">
          <div className="admin-panel-heading [display:flex] [align-items:center] [justify-content:space-between] [padding-bottom:11px]">
            <b>Contributions vs withdrawals</b>

            <div className="chart-legend [height:35px] [display:flex] [align-items:center] [gap:20px] [padding:0_20px] [color:#8a8177] [font-size:11px] [gap:13px]">
              <span>
                <i className="legend-in [background:#3d855f]" />
                In
              </span>

              <span>
                <i className="legend-out [background:#c45d38]" />
                Out
              </span>
            </div>
          </div>

          <div className="admin-chart [height:170px] [display:flex] [align-items:flex-end] [justify-content:space-around] [padding:5px_4px_0] [border-bottom:1px_solid_#eee7dc]">
            {chartData.map((item) => {
              const incomingHeight = Math.max(
                (item.incoming / maxChartValue) * 100,
                item.incoming ? 8 : 0,
              );

              const outgoingHeight = Math.max(
                (item.outgoing / maxChartValue) * 100,
                item.outgoing ? 8 : 0,
              );

              return (
                <div className="admin-chart-column [height:100%] [display:flex] [flex-direction:column] [justify-content:flex-end] [align-items:center] [flex:1]" key={item.key}>
                  <div className="admin-bars [width:50px] [height:125px] [display:flex] [align-items:flex-end] [justify-content:center] [gap:4px]">
                    <i
                      className="bar-in [background:#3d855f]"
                      style={{
                        height: `${incomingHeight}%`,
                      }}
                    />

                    <i
                      className="bar-out [background:#c45d38]"
                      style={{
                        height: `${outgoingHeight}%`,
                      }}
                    />
                  </div>

                  <small>{item.label}</small>
                </div>
              );
            })}
          </div>
        </article>

        {/* DONUT */}
        <article className="admin-panel collection-panel [padding:18px] [border:1px_solid_#e2d9ca] [border-radius:13px] [background:#fffdf9] [min-height:245px] [padding:17px_18px]">
          <b>On-time collection · Current</b>

          <div
            className="collection-donut [width:128px] [height:128px] [margin:12px_auto] [display:grid] [place-items:center] [border-radius:50%]"
            style={{
              background: `conic-gradient(
                #2f7650 ${collectionPercentage}%,
                #e8e1d5 ${collectionPercentage}% 100%
              )`,
            }}
          >
            <div>
              <strong>{collectionPercentage}%</strong>

              <small>on time</small>
            </div>
          </div>

          <div className="collection-summary [display:grid] [grid-template-columns:1fr_1fr] [padding-top:9px] [border-top:1px_solid_#eee7dc] [text-align:center]">
            <div>
              <strong>{currentMonthPaid}</strong>
              <span>paid</span>
            </div>

            <div>
              <strong>{lateOrUnpaid}</strong>
              <span>late / unpaid</span>
            </div>
          </div>
        </article>
      </div>

      {/* PENDING APPROVALS */}
      <article className="admin-panel approvals-panel [padding:18px] [border:1px_solid_#e2d9ca] [border-radius:13px] [background:#fffdf9] [overflow:hidden] max-[650px]:[overflow-x:auto]">
        <div className="admin-panel-heading [display:flex] [align-items:center] [justify-content:space-between] [padding-bottom:11px]">
          <b>Pending approvals</b>

          <Link href="/admin/approvals">Review all →</Link>
        </div>

        {pending.slice(0, 3).map((item) => (
          <div className="approval-row [min-height:51px] [display:grid] [grid-template-columns:1.5fr_120px_130px_100px] [align-items:center] [padding:0_17px] [border-top:1px_solid_#eee7dc] max-[650px]:[min-width:620px]" key={item.id}>
            <div className="approval-person [display:flex] [align-items:center] [gap:9px] [gap:11px] [min-width:0]">
              <i>
                {(memberMap.get(item.memberId) ?? "Member")
                  .split(" ")
                  .map((x) => x[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </i>

              <b>{memberMap.get(item.memberId) ?? "Member"}</b>
            </div>

            <span>
              {rwf(item.amount + item.penaltyIncluded, m.group.currency)}
            </span>

            <span>{item.month}</span>

            <small>{formatRelativeDate(item.submittedAt)}</small>
          </div>
        ))}

        {!pending.length && (
          <div className="admin-empty [padding:25px] [text-align:center] [color:#948b80] [font-size:10px]">No pending approvals.</div>
        )}
      </article>
    </div>
  );
}

function formatRelativeDate(value: Date) {
  const diff = Date.now() - new Date(value).getTime();

  const minutes = Math.floor(diff / 60000);

  if (minutes < 1) return "just now";

  if (minutes < 60) {
    return `${minutes} min ago`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  }

  const days = Math.floor(hours / 24);

  return `${days} day${days === 1 ? "" : "s"} ago`;
}
