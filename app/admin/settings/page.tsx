import { getSessionMember } from "@/lib/session";
import SettingsForm from "@/components/SettingsForm";

export default async function Settings() {
const member = await getSessionMember();

if (!member) {
return null;
}

  return (<div className="settings-page [background:#f5f1e8] [color:#29251f]">
   
  <SettingsForm
    adminEmail={member.email ?? ""}
    group={{
      id: member.group.id,
      name: member.group.name,
      monthlyShare: member.group.monthlyShare,
      penaltyAmount: member.group.penaltyAmount,
      penaltyPercent: member.group.penaltyPercent,
      dueDay: member.group.dueDay,
      currency: member.group.currency,
      timezone: member.group.timezone,
    }}
  />
</div>


);
}
