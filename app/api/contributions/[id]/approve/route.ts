import {NextResponse} from "next/server";import {prisma} from "@/lib/prisma";import {getSessionMember} from "@/lib/session";import {audit} from "@/lib/audit";
import { notifyMemberChannels } from "@/lib/messaging";
export async function PATCH(req:Request,{params}:{params:Promise<{id:string}>}){const admin=await getSessionMember();if(!admin||admin.role!=="ADMIN")return NextResponse.json({error:"Forbidden"},{status:403});const {id}=await params;const b=await req.json().catch(()=>({}));if(b.status!=="APPROVED"&&b.status!=="REJECTED")return NextResponse.json({error:"Choose approve or reject."},{status:400});const reason=String(b.reason||"").trim();if(b.status==="REJECTED"&&(!reason||reason.length>500))return NextResponse.json({error:"A rejection reason of up to 500 characters is required."},{status:400});const status=b.status;const rows=await prisma.contribution.findMany({where:{submissionId:id,groupId:admin.groupId}});if(!rows.length)return NextResponse.json({error:"Submission not found"},{status:404});if(rows.some((row)=>row.status!=="PENDING"))return NextResponse.json({error:"This submission has already been reviewed."},{status:409});await prisma.contribution.updateMany({where:{submissionId:id,groupId:admin.groupId},data:{status,reviewedAt:new Date(),reviewedById:admin.id,rejectionReason:status==="REJECTED"?reason || "Rejected by treasurer":null}});
if(status==="APPROVED"){
  for(const r of rows){if(r.penaltyIncluded>0)await prisma.penalty.updateMany({where:{memberId:r.memberId,month:r.month,status:"UNPAID"},data:{status:"PAID",paidAt:new Date()}})}
}const memberIds = [...new Set(rows.map((r) => r.memberId))];
  const members = await prisma.member.findMany({ where: { id: { in: memberIds }, groupId: admin.groupId }, select: { id: true, name: true, email: true, phone: true } });
  for (const member of members) {
    const memberRows = rows.filter((r) => r.memberId === member.id);
    const months = memberRows.map((r) => r.month).join(", ");
    const total = memberRows.reduce((sum, r) => sum + r.amount + r.penaltyIncluded, 0);
    const title = `Contribution ${status === "APPROVED" ? "approved" : "rejected"}`;
    const message = status === "APPROVED"
      ? `IKIMINA: Your payment of ${total.toLocaleString()} ${admin.group.currency} for ${months} has been approved.`
      : `IKIMINA: Your payment for ${months} was rejected. Reason: ${reason || "Rejected by treasurer"}.`;
    await prisma.notification.create({ data: { groupId: admin.groupId, memberId: member.id, title, message } });
    await notifyMemberChannels({
      member,
      subject: `IKIMINA payment ${status.toLowerCase()}`,
      message,
      html: `<div style="font-family:Arial,sans-serif;color:#29251f"><h2>IKIMINA payment ${status === "APPROVED" ? "approved" : "rejected"}</h2><p>${message}</p></div>`,
    });
  }
  await audit({groupId:admin.groupId,memberId:admin.id,action:status,entity:"ContributionSubmission",entityId:id});return NextResponse.json({ok:true,status})}
