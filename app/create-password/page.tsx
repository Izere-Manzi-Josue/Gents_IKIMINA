"use client";

import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Suspense } from "react";

function CreatePasswordForm() {
  const search = useSearchParams();
  const router = useRouter();
  const token = search.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!token) {
      setError("This invitation link is missing its security token.");
      return;
    }

    if (password.length < 8) {
      setError("Your password must contain at least 8 characters.");
      return;
    }

    if (password !== confirm) {
      setError("The passwords do not match.");
      return;
    }

    setBusy(true);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not create your password.");
      }

      setMessage("Password created successfully. Redirecting you to sign in…");
      setTimeout(() => router.push("/login"), 1200);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create your password.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page [min-height:100vh] [background:#f3eee5] [display:grid] [place-items:center] [padding:32px] max-[1000px]:[padding:0]">
      <section className="login-frame password-setup-card [width:min(1000px,100%)] [height:600px] [background:var(--paper)] [border:1px_solid_var(--line)] [border-radius:16px] [overflow:hidden] [display:grid] [grid-template-columns:430px_1fr] [box-shadow:0_1px_3px_#0000001a,0_12px_30px_#0000000d] max-[1000px]:[height:auto] max-[1000px]:[min-height:100vh] max-[1000px]:[border-radius:0] max-[1000px]:[border:0] max-[1000px]:[grid-template-columns:1fr]">
        <div className="login-hero [background:linear-gradient(160deg,var(--green)_0%,var(--dark-green)_100%)] [color:#eaf1e7] [padding:42px_38px] [display:flex] [flex-direction:column] [justify-content:space-between] max-[1000px]:[min-height:360px] max-[1000px]:[padding:30px]">
          <div className="login-brand [display:flex] [align-items:center] [gap:11px]">
            <span>IK</span>
            <i>
              <b>IKIMINA</b>
              <small>GENTS · INVESTMENT</small>
            </i>
          </div>

          <div className="login-hero-copy [display:flex] [flex-direction:column] [gap:18px]">
            <h1>Create your password.</h1>
            <p>Set a private password for your IKIMINA member account.</p>
          </div>
          <small className="text-[11px] tracking-wider text-[#9db59c]">
            Africa/Kigali · RWF · Est. {new Date().getFullYear()}
          </small>
        </div>

        <div className="login-form-wrap [padding:54px_56px] [display:flex] [align-items:center] max-[1000px]:[padding:38px_28px] max-[560px]:[padding:32px_20px]">
          <form
            className="login-form [width:100%] [display:flex] [flex-direction:column] [gap:20px]"
            onSubmit={submit}
          >
            <p className="eyebrow [font-size:10px] [letter-spacing:.15em] [font-weight:800] [color:#9a9182] [margin:0_0_8px] [margin:0] [color:#8b8276] [font-size:9px] [line-height:1.2] [font-weight:700] [letter-spacing:0.12em]">
              MEMBER INVITATION
            </p>
            <h2>Create your password</h2>
            <p className="login-heading [display:flex] [flex-direction:column] [gap:6px]">
              Choose a password of at least 8 characters. Your invitation link
              can only be used before it expires.
            </p>

            <label>
              New password
              <input
                type="password"
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="new-password"
                required
              />
            </label>

            <label>
              Confirm password
              <input
                type="password"
                minLength={8}
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                autoComplete="new-password"
                required
              />
            </label>

            {error && (
              <p className="form-note error [margin:0] [background:var(--soft-green)] [padding:10px] [border-radius:8px] [color:var(--green)] [font-size:12px]">
                {error}
              </p>
            )}
            {message && (
              <p className="form-note [margin:0] [background:var(--soft-green)] [padding:10px] [border-radius:8px] [color:var(--green)] [font-size:12px]">
                {message}
              </p>
            )}

            <button
              className="primary full [border-radius:10px] [padding:11px_15px] [font-weight:700] [font-size:13px] [display:inline-flex] [align-items:center] [justify-content:center] [gap:7px] [background:var(--green)] [color:#f5f1e8] [border:1px_solid_var(--green)] [width:100%]"
              disabled={busy}
            >
              {busy ? "Creating password…" : "Create password"}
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

export default function CreatePasswordPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <CreatePasswordForm />
    </Suspense>
  );
}