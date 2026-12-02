"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Frontend validation states
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const router = useRouter();

  // Validate email or Rwanda phone number
  function validateEmail(value: string) {
    const trimmed = value.trim();

    if (!trimmed) {
      return "Email or phone number is required.";
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^(?:\+?250|0)?7[2389]\d{7}$/;

    if (!emailRegex.test(trimmed) && !phoneRegex.test(trimmed)) {
      return "Enter a valid email or Rwanda phone number.";
    }

    return "";
  }

  // Validate password
  function validatePassword(value: string) {
    if (!value) {
      return "Password is required.";
    }

    if (value.length < 8) {
      return "Password must contain at least 8 characters.";
    }

    return "";
  }

  // Handle email changes
  function handleEmailChange(value: string) {
    setEmail(value);

    if (emailError) {
      setEmailError(validateEmail(value));
    }
  }

  // Handle password changes
  function handlePasswordChange(value: string) {
    setPassword(value);

    if (passwordError) {
      setPasswordError(validatePassword(value));
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();

    // Validate before sending request
    const emailValidation = validateEmail(email);
    const passwordValidation = validatePassword(password);

    setEmailError(emailValidation);
    setPasswordError(passwordValidation);

    if (emailValidation || passwordValidation) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      const r = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
          remember,
        }),
      });

      const d = await r.json();

      if (!r.ok) {
        setError(d.error || "Sign in failed");
        setLoading(false);
        return;
      }

      router.replace(d.redirectTo);
      router.refresh();
    } catch {
      setError("Unable to connect. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen w-full bg-[#f8f7f3]">
      <div className="flex min-h-screen w-full flex-col lg:flex-row">
        {/* BRANDING SECTION */}
        <section className="login-hero relative flex min-h-[280px] w-full flex-col justify-between overflow-hidden bg-[linear-gradient(160deg,var(--green)_0%,var(--dark-green)_100%)] justify-items-center px-6 py-8 text-[#eaf1e7] sm:px-10 sm:py-10 lg:min-h-screen lg:w-[45%] lg:px-12 lg:py-12 xl:px-16 xl:py-14">
          <div className="login-brand flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 text-lg font-bold">
              IK
            </span>

            <i className="flex flex-col not-italic">
              <b className="text-lg tracking-wide">IKIMINA</b>
              <small className="text-xs text-[#c4d3bf]">
                Gents · Investment
              </small>
            </i>
          </div>

          <div className="login-hero-copy my-10 flex max-w-xl flex-col gap-5 lg:my-0">
            <div>
              <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl xl:text-6xl">
                Save together.
                <br />
                Grow together.
              </h1>
            </div>

            <p className="max-w-md text-sm leading-7 text-[#d0ddcb] sm:text-base">
              One transparent record for the group's contributions, shares and
              penalties — replacing the spreadsheet, keeping every transfer
              proof-backed.
            </p>

            <div className="login-points mt-2 flex flex-col gap-4 text-sm text-[#e0e9dc]">
              <div className="flex items-center gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15 text-xs">
                  ✓
                </span>
                20,000 RWF monthly share, tracked per month
              </div>

              <div className="flex items-center gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15 text-xs">
                  ✓
                </span>
                Automatic penalties for missed months
              </div>

              <div className="flex items-center gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15 text-xs">
                  ✓
                </span>
                Every payment verified by the treasurer
              </div>
            </div>
          </div>

          <small className="text-[11px] tracking-wider text-[#9db59c]">
            Africa/Kigali · RWF · Est. {new Date().getFullYear()}
          </small>
        </section>

        {/* LOGIN SECTION */}
        <section className="flex min-h-[calc(100vh-280px)] w-full flex-1 items-center justify-center px-5 py-12 sm:px-10 lg:min-h-screen lg:w-[55%] lg:px-12 xl:px-20">
          <form
            onSubmit={submit}
            noValidate
            className="flex w-full max-w-[440px] flex-col gap-6"
          >
            {/* HEADING */}
            <div className="flex flex-col gap-2">
              <h2 className="text-3xl font-bold tracking-tight text-[#26372b] sm:text-4xl">
                Welcome back
              </h2>

              <p className="text-sm leading-6 text-[#817b70]">
                Sign in to view your savings standing.
              </p>
            </div>

            {/* EMAIL */}
            <label className="flex flex-col gap-2 text-sm font-semibold text-[#514d44]">
              Email or phone
              <input
                type="text"
                value={email}
                onChange={(e) => handleEmailChange(e.target.value)}
                onBlur={() => setEmailError(validateEmail(email))}
                placeholder="you@example.com or +250..."
                autoComplete="username"
                aria-invalid={!!emailError}
                aria-describedby={emailError ? "email-error" : undefined}
                className={`h-12 w-full rounded-xl border bg-white px-4 text-sm font-normal outline-none transition focus:ring-2 ${
                  emailError
                    ? "border-red-500 focus:border-red-500 focus:ring-red-100"
                    : "border-[#e0d9c9] focus:border-[var(--green)] focus:ring-[var(--green)]/10"
                }`}
              />
              {emailError && (
                <span
                  id="email-error"
                  className="text-xs font-normal text-red-600"
                >
                  {emailError}
                </span>
              )}
            </label>

            {/* PASSWORD */}
            <label className="flex flex-col gap-2 text-sm font-semibold text-[#514d44]">
              Password
              <div
                className={`flex h-12 w-full items-center rounded-xl border bg-white px-4 transition focus-within:ring-2 ${
                  passwordError
                    ? "border-red-500 focus-within:ring-red-100"
                    : "border-[#e0d9c9] focus-within:border-[var(--green)] focus-within:ring-[var(--green)]/10"
                }`}
              >
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => handlePasswordChange(e.target.value)}
                  onBlur={() => setPasswordError(validatePassword(password))}
                  autoComplete="current-password"
                  aria-invalid={!!passwordError}
                  aria-describedby={
                    passwordError ? "password-error" : undefined
                  }
                  className="h-full min-w-0 flex-1 bg-transparent text-sm font-normal outline-none"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="ml-3 shrink-0 text-xs font-semibold text-[var(--green)] hover:opacity-70"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              {passwordError && (
                <span
                  id="password-error"
                  className="text-xs font-normal text-red-600"
                >
                  {passwordError}
                </span>
              )}
            </label>

            {/* OPTIONS */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-[13px]">
              <label className="flex cursor-pointer items-center gap-2 font-medium text-[#6f675b]">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 accent-[var(--green)]"
                />
                Remember me
              </label>

              <a
                href="/forgot-password"
                className="font-semibold text-[var(--green)] hover:underline"
              >
                Forgot password?
              </a>
            </div>

            {/* SERVER ERROR */}
            {error && (
              <p className="m-0 rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            )}

            {/* SUBMIT */}
            <button
              type="submit"
              disabled={loading}
              className="flex h-[52px] w-full items-center justify-center rounded-xl border border-[var(--green)] bg-[var(--green)] px-5 text-sm font-bold text-white transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>

            {/* DIVIDER */}
            <div className="flex items-center gap-4 text-xs text-[#aaa294]">
              <span className="h-px flex-1 bg-[#e8e3d9]" />
              Secure access
              <span className="h-px flex-1 bg-[#e8e3d9]" />
            </div>

            {/* HELP */}
            <p className="text-center text-xs leading-6 text-[#9a9182]">
              Members are added by the group admin.
              <br />
              Contact your treasurer for access.
            </p>
          </form>
        </section>
      </div>
    </main>
  );
}
