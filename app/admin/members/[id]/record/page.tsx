import { notFound, redirect } from "next/navigation";
import { getSessionMember } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { expectedMonths, generatePenalties } from "@/lib/business";
import RecordOnBehalf from "@/components/RecordOnBehalf";

export default async function RecordOnBehalfPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const admin = await getSessionMember();

  if (!admin) redirect("/login");
  if (admin.role !== "ADMIN") redirect("/");

  const { id } = await params;

  const member = await prisma.member.findFirst({
    where: {
      id,
      groupId: admin.groupId,
      role: "MEMBER",
    },
    include: {
      group: true,
    },
  });

  if (!member) notFound();

  await generatePenalties(admin.groupId);
  const months = await expectedMonths(member, member.group);

  const coveredRows = await prisma.contribution.findMany({
    where: {
      memberId: member.id,
      status: {
        in: ["PENDING", "APPROVED"],
      },
    },
    select: {
      month: true,
    },
  });

  const covered = new Set(coveredRows.map((row) => row.month));

  const missing = months.filter((month) => !covered.has(month));

  const penalties = await prisma.penalty.findMany({
    where: {
      memberId: member.id,
      status: "UNPAID",
    },
    select: {
      month: true,
      amount: true,
    },
  });

  // Build the penalty map for the UI from existing unpaid penalty records,
  // while also covering overdue months whose ledger row has not been generated yet.
  // This lets Record on behalf preview 22,000 RWF (20,000 + 2,000) for an
  // eligible overdue month instead of incorrectly showing contribution only.
  const penaltyMap: Record<string, number> = Object.fromEntries(
    penalties.map((item) => [item.month, item.amount]),
  );
  const dateParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Kigali", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const currentYear = Number(dateParts.find((part) => part.type === "year")?.value);
  const currentMonth = Number(dateParts.find((part) => part.type === "month")?.value);
  const currentDay = Number(dateParts.find((part) => part.type === "day")?.value);
  const currentKey = `${currentYear}-${String(currentMonth).padStart(2, "0")}`;
  const joinedKey = `${member.dateJoined.getFullYear()}-${String(member.dateJoined.getMonth() + 1).padStart(2, "0")}`;
  const configuredPenalty = member.group.penaltyAmount || Math.round(member.group.monthlyShare * member.group.penaltyPercent / 100) || 2000;
  for (const month of months) {
    const overdue = month <= currentKey;
    if (overdue && month !== joinedKey && penaltyMap[month] === undefined) {
      penaltyMap[month] = configuredPenalty;
    }
  }

  const lockedRows = await prisma.contribution.findMany({
    where: {
      memberId: member.id,
      status: { in: ["PENDING", "APPROVED"] },
    },
    select: { month: true },
  });

  const recordedMonths = new Set(lockedRows.map((row) => row.month));

  // Member initials
  const initials = member.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((name) => name[0])
    .join("")
    .toUpperCase();

  return (
    <div className="record-behalf-overlay [position:fixed] [inset:0] [z-index:9999] [display:flex] [align-items:center] [justify-content:center] [padding:24px] [background:rgba(31,_35,_31,_0.42)] [backdrop-filter:blur(2px)] [-webkit-backdrop-filter:blur(2px)] [animation:recordOverlayIn_0.18s_ease-out] max-[640px]:[align-items:flex-end] max-[640px]:[padding:0]">
      {/* =========================================
          MODAL
      ========================================= */}
      <div
        className="record-behalf-modal [width:min(520px,_100%)] [max-height:calc(100vh_-_48px)] [overflow-y:auto] [background:#fffdf9] [border-radius:18px] [box-shadow:0_30px_70px_rgba(0,_0,_0,_0.24),_0_8px_24px_rgba(0,_0,_0,_0.12)] [padding:28px] [animation:recordModalIn_0.2s_ease-out] max-[640px]:[width:100%] max-[640px]:[max-height:92vh] max-[640px]:[border-radius:18px_18px_0_0] max-[640px]:[padding:22px_18px]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="record-behalf-title"
      >
        {/* =====================================
            MODAL HEADER
        ===================================== */}
        <div className="record-behalf-modal-header [display:flex] [align-items:center] [gap:14px] [margin-bottom:22px]">
          <div className="record-behalf-avatar [width:46px] [height:46px] [flex:0_0_46px] [display:flex] [align-items:center] [justify-content:center] [border-radius:50%] [background:#c75b32] [color:white] [font-size:14px] [font-weight:700]">{initials}</div>

          <div>
            <h1 id="record-behalf-title">
              Record on behalf of {member.name.split(" ")[0]}
            </h1>

            <p>For a member who paid you in cash or off-app.</p>
          </div>
        </div>

        {/* =====================================
            FORM
        ===================================== */}
        <div className="record-behalf-form [width:100%]">
          <RecordOnBehalf
            memberId={member.id}
            memberName={member.name}
            memberNumber={member.memberNumber}
            monthlyShare={member.group.monthlyShare}
            currency={member.group.currency}
            missingMonths={missing}
            penaltyMap={penaltyMap}
            defaultPenalty={configuredPenalty}
            recordedMonths={recordedMonths}
          />
        </div>
      </div>
    </div>
  );
}
