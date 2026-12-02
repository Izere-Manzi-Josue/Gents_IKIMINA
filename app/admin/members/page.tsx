import { prisma } from "@/lib/prisma";
import { getSessionMember } from "@/lib/session";
import { rwf } from "@/lib/format";
import Link from "next/link";
import MemberCreate from "@/components/MemberCreate";
import MemberSearch from "@/components/admin/MemberSearch";

export default async function Members({
  searchParams,
}: {
  searchParams?: Promise<{ search?: string }>;
}) {
  const admin = await getSessionMember();

  if (!admin) return null;

  const params = (await searchParams) ?? {};
  const query = String(params.search ?? "").trim();
  const numericQuery = Number(query);

  const members = await prisma.member.findMany({
    where: {
      groupId: admin.groupId,
      role: "MEMBER",
      ...(query
        ? {
            OR: [
              { name: { contains: query, mode: "insensitive" } },
              { email: { contains: query, mode: "insensitive" } },
              { phone: { contains: query, mode: "insensitive" } },
              ...(Number.isInteger(numericQuery) && numericQuery > 0
                ? [{ memberNumber: numericQuery }]
                : []),
            ],
          }
        : {}),
    },
    orderBy: {
      memberNumber: "asc",
    },
  });

  const [memberNumberStats, activeMemberCount] = await Promise.all([
    prisma.member.aggregate({ where: { groupId: admin.groupId, role: "MEMBER" }, _max: { memberNumber: true } }),
    prisma.member.count({ where: { groupId: admin.groupId, role: "MEMBER", status: "ACTIVE" } }),
  ]);

  const approvedContributions = await prisma.contribution.findMany({
    where: {
      groupId: admin.groupId,
      status: "APPROVED",
    },
    select: {
      memberId: true,
      amount: true,
      penaltyIncluded: true,
      paymentDate: true,
      month: true,
    },
  });

  const unpaidPenalties = await prisma.penalty.findMany({
    where: {
      groupId: admin.groupId,
      status: "UNPAID",
    },
    select: {
      memberId: true,
      amount: true,
    },
  });

  const contributionByMember = new Map<
    string,
    {
      shares: number;
      contributed: number;
      lastPayment: Date | null;
    }
  >();

  for (const contribution of approvedContributions) {
    const current = contributionByMember.get(contribution.memberId) ?? {
      shares: 0,
      contributed: 0,
      lastPayment: null,
    };

    current.shares += 1;
    current.contributed += contribution.amount + contribution.penaltyIncluded;

    if (
      !current.lastPayment ||
      new Date(contribution.paymentDate) > current.lastPayment
    ) {
      current.lastPayment = new Date(contribution.paymentDate);
    }

    contributionByMember.set(contribution.memberId, current);
  }

  const penaltyByMember = new Map<string, number>();

  for (const penalty of unpaidPenalties) {
    penaltyByMember.set(
      penalty.memberId,
      (penaltyByMember.get(penalty.memberId) ?? 0) + penalty.amount,
    );
  }

  const expectedMonths = 18;

  return (
    <div className="admin-members-page [width:100%]">
      {/* TOP HEADER */}
      <div className="members-toolbar [display:flex] [align-items:center] [justify-content:space-between] [gap:24px] [margin-bottom:16px] max-[700px]:[align-items:flex-start] max-[700px]:[flex-direction:column]">
        <div className="members-title [display:flex] [align-items:baseline] [gap:14px]">
          <h1>Members</h1>
          <span>
            {activeMemberCount} active
          </span>
        </div>

        <div className="members-actions [display:flex] [align-items:center] [gap:12px] max-[700px]:[width:100%]">
          <MemberSearch initialValue={query} />

          <MemberCreate
            nextMemberNumber={(memberNumberStats._max.memberNumber ?? 0) + 1}
          />
        </div>
      </div>

      {/* MEMBERS TABLE */}
      <article className="members-table-card [overflow:hidden] [border:1px_solid_#e5ddce] [border-radius:16px] [background:#fffdf9] max-[1000px]:[overflow-x:auto]">
        <div className="members-table-head [display:grid] [grid-template-columns:minmax(220px,_1.5fr)_0.55fr_1fr_1fr_0.65fr_1fr_0.7fr] [align-items:center] [gap:20px] [padding:0_26px] [min-height:48px] [background:#f4efe4] [color:#8f887d] [font-size:12px] [font-weight:600] [letter-spacing:.04em] max-[1000px]:[min-width:1000px]">
          <span>MEMBER</span>
          <span>SHARES</span>
          <span>CONTRIBUTED</span>
          <span>UNPAID PENALTY</span>
          <span>MISSING</span>
          <span>LAST PAYMENT</span>
          <span>STATUS</span>
        </div>

        {members.map((member) => {
          const financial = contributionByMember.get(member.id) ?? {
            shares: 0,
            contributed: 0,
            lastPayment: null,
          };

          const unpaidPenalty = penaltyByMember.get(member.id) ?? 0;

          const missing = Math.max(expectedMonths - financial.shares, 0);

          return (
            <Link
              href={`/admin/members/${member.id}`}
              key={member.id}
              className="member-table-row [display:grid] [grid-template-columns:minmax(220px,_1.5fr)_0.55fr_1fr_1fr_0.65fr_1fr_0.7fr] [align-items:center] [gap:20px] [padding:0_26px] [min-height:72px] [border-top:1px_solid_#eee7db] [text-decoration:none] [color:#29251f] [transition:background_.15s_ease] max-[1000px]:[min-width:1000px]"
            >
              {/* MEMBER */}
              <div className="member-cell [display:flex] [align-items:center] [gap:14px]">
                <div className="member-avatar [width:38px] [height:38px] [flex:0_0_38px] [border-radius:50%] [background:#3d875f] [color:white] [display:grid] [place-items:center] [font-size:12px] [font-weight:700] [width:35px] [height:35px] [flex:0_0_35px] [display:flex] [align-items:center] [justify-content:center] [color:#fff] [font-size:11px] [font-style:normal]">
                  {member.name
                    .split(" ")
                    .map((x) => x[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()}
                </div>

                <div>
                  <b>{member.name}</b>
                  <small>#{String(member.memberNumber).padStart(3, "0")}</small>
                </div>
              </div>

              {/* SHARES */}
              <div className="member-number [font-size:14px]">
                {financial.shares}
              </div>

              {/* CONTRIBUTED */}
              <div className="member-money [font-size:14px]">
                {rwf(financial.contributed, admin.group.currency)}
              </div>

              {/* PENALTY */}
              <div
                className={
                  unpaidPenalty > 0
                    ? "member-penalty has-penalty"
                    : "member-penalty"
                }
              >
                {unpaidPenalty > 0
                  ? rwf(unpaidPenalty, admin.group.currency)
                  : "—"}
              </div>

              {/* MISSING */}
              <div className="member-missing [color:#8e877d]">{missing}</div>

              {/* LAST PAYMENT */}
              <div className="member-last-payment [font-size:14px]">
                {financial.lastPayment
                  ? new Date(financial.lastPayment).toLocaleDateString(
                      "en-GB",
                      {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      },
                    )
                  : "—"}
              </div>

              {/* STATUS */}
              <div>
                <span
                  className={`member-status ${
                    member.status === "ACTIVE" ? "active" : "inactive"
                  } [display:inline-flex] [align-items:center] [justify-content:center] [padding:5px_13px] [border-radius:999px] [font-size:12px] [font-weight:600]`}
                >
                  {member.status === "ACTIVE" ? "Active" : "Inactive"}
                </span>
              </div>
            </Link>
          );
        })}

        {!members.length && (
          <div className="members-empty [padding:50px] [text-align:center] [color:#91897e]">
            No members found.
          </div>
        )}
      </article>
    </div>
  );
}
