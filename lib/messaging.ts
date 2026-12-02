import { sendEmailMessage } from "./email";

export type DeliveryResult = {
  email: boolean;
  whatsapp: boolean;
  errors: string[];
};

export async function notifyMemberChannels({
  member,
  subject,
  message,
  html,
}: {
  member: { email: string | null; phone: string };
  subject: string;
  message: string;
  html?: string;
}): Promise<DeliveryResult> {
  const results = await Promise.allSettled([
    member.email
      ? sendEmailMessage({ to: member.email, subject, html: html ?? message })
      : Promise.resolve({ sent: false as const, reason: "NO_EMAIL" }),
    sendWhatsAppMessage({ to: member.phone, message }),
  ]);

  const errors: string[] = [];
  let email = false;
  let whatsapp = false;

  const emailResult = results[0];
  if (emailResult.status === "fulfilled") email = emailResult.value.sent;
  else errors.push("EMAIL_SEND_FAILED");

  const whatsappResult = results[1];
  if (whatsappResult.status === "fulfilled") whatsapp = whatsappResult.value.sent;
  else errors.push("WHATSAPP_SEND_FAILED");

  return { email, whatsapp, errors };
}

export async function sendWhatsAppMessage({
  to,
  message,
}: {
  to: string;
  message: string;
}) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_WHATSAPP_FROM;

  if (!sid || !token || !from) {
    return { sent: false as const, reason: "WHATSAPP_NOT_CONFIGURED" as const };
  }

  const body = new URLSearchParams({
    To: to.startsWith("whatsapp:") ? to : `whatsapp:${to}`,
    From: from.startsWith("whatsapp:") ? from : `whatsapp:${from}`,
    Body: message,
  });

  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
    },
  );

  if (!response.ok) {
    return { sent: false as const, reason: "WHATSAPP_SEND_FAILED" as const };
  }

  return { sent: true as const };
}

export function inviteWhatsAppMessage({
  name,
  memberNumber,
  setupUrl,
}: {
  name: string;
  memberNumber: number;
  setupUrl: string;
}) {
  return `IKIMINA: Welcome ${name}. Your member account #${String(memberNumber).padStart(3, "0")} is ready. Create your password here: ${setupUrl}. This link expires in 48 hours.`;
}
