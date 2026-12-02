"use client";

import Link from "next/link";
import { useState } from "react";

export default function ForgotPasswordPage() {
  const [value, setValue] = useState("");
  const [message, setMessage] = useState("");
  const [resetUrl, setResetUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    setResetUrl("");

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: value }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not start password recovery.");
      }

      setMessage(data.message || "Check your email for password reset instructions.");
      if (data.developmentResetUrl) setResetUrl(data.developmentResetUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start password recovery.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page [min-height:100vh] [background:#f3eee5] [display:grid] [place-items:center] [padding:32px] max-[1000px]:[padding:0]">
      <section className="login-frame password-setup-card [width:min(1000px,100%)] [height:600px] [background:var(--paper)] [border:1px_solid_var(--line)] [border-radius:16px] [overflow:hidden] [display:grid] [grid-template-columns:430px_1fr] [box-shadow:0_1px_3px_#0000001a,0_12px_30px_#0000000d] max-[1000px]:[height:auto] max-[1000px]:[min-height:100vh] max-[1000px]:[border-radius:0] max-[1000px]:[border:0] max-[1000px]:[grid-template-columns:1fr]">
        <div className="login-hero hidden md:flex [background:linear-gradient(160deg,var(--green)_0%,var(--dark-green)_100%)] [color:#eaf1e7] [padding:42px_38px] [display:flex] [flex-direction:column] [justify-content:space-between] max-[1000px]:[min-height:360px] max-[1000px]:[padding:30px]">
          <div className="login-brand [display:flex] [align-items:center] [gap:11px]">
            <span>IK</span>
            <i>
              <b>IKIMINA</b>
              <small>Gents · Investment</small>
            </i>
          </div>

          <div className="login-hero-copy [display:flex] [flex-direction:column] [gap:18px]">
            <h1>Get back into your account.</h1>
            <p>
              Use the email or phone number connected to your IKIMINA account.
              We&apos;ll guide you through creating a new password.
            </p>

            <div className="login-points [display:flex] [flex-direction:column] [gap:12px] [margin-top:6px]">
              <div>
                <span>✓</span>Secure password reset link
              </div>
              <div>
                <span>✓</span>Links expire automatically
              </div>
              <div>
                <span>✓</span>Your contribution history stays intact
              </div>
            </div>
          </div>

          <div>
            <small className="login-foot [font-size:11px] [color:#9db59c] [letter-spacing:.06em]">
              Africa/Kigali · RWF · Est. {new Date().getFullYear()}
            </small>
          </div>
        </div>

        <div className="login-form-wrap [padding:54px_56px] [display:flex] [align-items:center] max-[1000px]:[padding:38px_28px] max-[560px]:[padding:32px_20px]">
          <form
            className="login-form [width:100%] [display:flex] [flex-direction:column] [gap:20px]"
            onSubmit={submit}
          >
            <div className="login-heading [display:flex] [flex-direction:column] [gap:6px]">
              <p className="eyebrow [font-size:10px] [letter-spacing:.15em] [font-weight:800] [color:#9a9182] [margin:0_0_8px] [margin:0] [color:#8b8276] [font-size:9px] [line-height:1.2] [font-weight:700] [letter-spacing:0.12em]">
                ACCOUNT RECOVERY
              </p>
              <h2 className="font-bold">Forgot your password?</h2>
              <p>Enter your email address or phone number to continue.</p>
            </div>

            <label>
              Email or phone
              <input
                value={value}
                onChange={(event) => setValue(event.target.value)}
                placeholder="you@example.com or +250..."
                autoComplete="username"
                required
              />
            </label>

            {error && (
              <p className="login-error [margin:0] [background:var(--orange-bg)] [color:#a8512c] [border-radius:8px] [padding:10px_12px] [font-size:12px]">
                {error}
              </p>
            )}
            {message && (
              <p className="form-note [margin:0] [background:var(--soft-green)] [padding:10px] [border-radius:8px] [color:var(--green)] [font-size:12px]">
                {message}
              </p>
            )}

            {resetUrl && (
              <a
                className="secondary full [border-radius:10px] [padding:11px_15px] [font-weight:700] [font-size:13px] [display:inline-flex] [align-items:center] [justify-content:center] [gap:7px] [background:#fff] [border:1px_solid_#ded6c5] [color:#6f675b] [width:100%]"
                href={resetUrl}
              >
                Open development reset link
              </a>
            )}

            <button
              className="primary full login-submit [border-radius:10px] [padding:11px_15px] [font-weight:700] [font-size:13px] [display:inline-flex] [align-items:center] [justify-content:center] [gap:7px] [background:var(--green)] [color:#f5f1e8] [border:1px_solid_var(--green)] [width:100%] [margin-top:2px] [padding:15px] [border-radius:11px] [font-size:15px]"
              disabled={busy}
            >
              {busy ? "Preparing reset…" : "Send reset instructions"}
            </button>

            <Link
              className="secondary full [border-radius:10px] [padding:11px_15px] [font-weight:700] [font-size:13px] [display:inline-flex] [align-items:center] [justify-content:center] [gap:7px] [background:#fff] [border:1px_solid_#ded6c5] [color:#6f675b] [width:100%]"
              href="/login"
            >
              Back to sign in
            </Link>
          </form>
        </div>
      </section>
    </main>
  );
}
