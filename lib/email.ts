type InviteEmail = {
  to: string;
  name: string;
  memberNumber: number;
  setupUrl: string;
};

export async function sendMemberInvite({
  to,
  name,
  memberNumber,
  setupUrl,
}: InviteEmail) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !from) {
    return { sent: false, reason: "EMAIL_NOT_CONFIGURED" as const };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: "Your IKIMINA member account is ready",
      html: `
        <div style="margin:0;background:#f5f1e8;padding:32px 16px;font-family:Arial,sans-serif;color:#29251f">
          <div style="max-width:560px;margin:0 auto;background:#fffdf9;border:1px solid #e0d9c9;border-radius:18px;overflow:hidden">
            <div style="background:#2f6e4a;color:#fff;padding:28px 30px">
              <div style="font-size:12px;font-weight:700;letter-spacing:.12em">IKIMINA</div>
              <div style="font-size:11px;opacity:.8;margin-top:3px">GENTS · INVESTMENT</div>
            </div>
            <div style="padding:30px">
              <p style="margin:0 0 8px;color:#6f675b;font-size:13px">Member #${String(memberNumber).padStart(3, "0")}</p>
              <h1 style="margin:0 0 14px;font-size:25px">Welcome, ${escapeHtml(name)}</h1>
              <p style="line-height:1.6;color:#6f675b">Your IKIMINA member account has been created. Use the button below to create your personal password and sign in.</p>
              <a href="${setupUrl}" style="display:inline-block;margin:14px 0 20px;background:#2f6e4a;color:#fff;text-decoration:none;padding:13px 20px;border-radius:10px;font-weight:700">Create my password</a>
              <p style="font-size:12px;line-height:1.6;color:#8a8174">This invitation link expires in 48 hours. If you did not expect this account, you can ignore this email.</p>
            </div>
          </div>
        </div>
      `,
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error("Resend invite failed:", detail);
    return { sent: false, reason: "EMAIL_SEND_FAILED" as const };
  }

  return { sent: true as const };
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export async function sendPasswordResetEmail({
  to,
  name,
  resetUrl,
}: {
  to: string;
  name: string;
  resetUrl: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) return { sent: false as const };

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: "Reset your IKIMINA password",
      html: `
        <div style="margin:0;background:#f5f1e8;padding:32px 16px;font-family:Arial,sans-serif;color:#29251f">
          <div style="max-width:560px;margin:0 auto;background:#fffdf9;border:1px solid #e0d9c9;border-radius:18px;padding:30px">
            <div style="font-weight:800;color:#2f6e4a;letter-spacing:.08em">IKIMINA</div>
            <h1 style="font-size:24px;margin:18px 0 10px">Reset your password</h1>
            <p style="color:#6f675b;line-height:1.6">Hello ${escapeHtml(name)}, use the button below to choose a new password.</p>
            <a href="${resetUrl}" style="display:inline-block;margin:12px 0 18px;background:#2f6e4a;color:#fff;text-decoration:none;padding:13px 20px;border-radius:10px;font-weight:700">Reset password</a>
            <p style="font-size:12px;color:#8a8174">This link expires in 1 hour.</p>
          </div>
        </div>
      `,
    }),
  });

  if (!response.ok) {
    console.error("Resend password reset failed:", await response.text().catch(() => ""));
    return { sent: false as const };
  }

  return { sent: true as const };
}

export async function sendEmailMessage({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) return { sent: false as const, reason: "EMAIL_NOT_CONFIGURED" as const };

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to: [to], subject, html }),
  });

  if (!response.ok) return { sent: false as const, reason: "EMAIL_SEND_FAILED" as const };
  return { sent: true as const };
}
