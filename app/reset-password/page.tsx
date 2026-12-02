"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Suspense } from "react";

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setBusy(true);
    setError("");
    setMessage("");

    const token = searchParams.get("token");

    if (!token) {
      setError("This password reset link is invalid or missing.");
      setBusy(false);
      return;
    }

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not reset your password.");
      }

      setMessage("Password updated. You can now sign in.");

      setTimeout(() => {
        router.push("/login");
      }, 1000);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not reset your password.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page min-h-screen bg-[#f3eee5]">
      <section
        className="login-frame h-[600px]

    overflow-hidden
    rounded-[18px]
    border
    border-[#ddd7ca]
    bg-[#fffdfa]

    shadow-[0_1px_3px_#0000001a,0_12px_30px_#0000000d]

 flex

   
  "
      >
        {/* =========================================================
            LEFT SIDE
        ========================================================== */}
        <div
          className="
          hidden md:flex md:flex-col
            bg-[linear-gradient(160deg,#2f7650_0%,#205b3d_100%)]
            text-[#edf5ed]
            px-[46px]
            py-[50px]

           
            justify-between

            max-[1000px]:min-h-[390px]
            max-[1000px]:px-[32px]
            max-[1000px]:py-[34px]

            max-[560px]:min-h-[360px]
            max-[560px]:px-[24px]
          "
        >
          {/* Brand */}
          <div className="flex items-center gap-[12px]">
            <div
              className="
                h-[46px]
                w-[46px]
                rounded-[12px]
                bg-[#ffffff1f]
                flex
                items-center
                justify-center
                text-[17px]
                font-bold
                text-white
              "
            >
              IK
            </div>

            <div className="flex flex-col leading-[1.05]">
              <span
                className="
                  text-[16px]
                  font-bold
                  tracking-[0.01em]
                  text-white
                "
              >
                IKIMINA
              </span>

              <span
                className="
                  mt-[4px]
                  text-[10px]
                  uppercase
                  tracking-[0.15em]
                  text-[#b5ccb6]
                "
              >
                Gents · Investment
              </span>
            </div>
          </div>

          {/* Main message */}
          <div className="max-w-[370px]">
            <h1
              className="
                text-[42px]
                leading-[1.08]
                font-bold
                tracking-[-0.025em]
                text-white

                max-[1000px]:text-[36px]
                max-[560px]:text-[30px]
              "
            >
              Create a new
              <br />
              password.
            </h1>

            <p
              className="
                mt-[22px]
                max-w-[350px]
                text-[15px]
                leading-[1.75]
                text-[#c9dbca]

                max-[560px]:text-[13px]
              "
            >
              Choose a strong password for your IKIMINA account. Your account
              and contribution history will remain unchanged.
            </p>

            {/* Benefits */}
            <div className="mt-[26px] flex flex-col gap-[14px]">
              <div className="flex items-center gap-[12px]">
                <span
                  className="
                    flex
                    h-[27px]
                    w-[27px]
                    shrink-0
                    items-center
                    justify-center
                    rounded-[7px]
                    bg-[#ffffff1c]
                    text-[14px]
                    text-[#c7dcc8]
                  "
                >
                  ✓
                </span>

                <span className="text-[13px] text-[#e0ebe0]">
                  Use at least 8 characters
                </span>
              </div>

              <div className="flex items-center gap-[12px]">
                <span
                  className="
                    flex
                    h-[27px]
                    w-[27px]
                    shrink-0
                    items-center
                    justify-center
                    rounded-[7px]
                    bg-[#ffffff1c]
                    text-[14px]
                    text-[#c7dcc8]
                  "
                >
                  ✓
                </span>

                <span className="text-[13px] text-[#e0ebe0]">
                  Keep your password private
                </span>
              </div>

              <div className="flex items-center gap-[12px]">
                <span
                  className="
                    flex
                    h-[27px]
                    w-[27px]
                    shrink-0
                    items-center
                    justify-center
                    rounded-[7px]
                    bg-[#ffffff1c]
                    text-[14px]
                    text-[#c7dcc8]
                  "
                >
                  ✓
                </span>

                <span className="text-[13px] text-[#e0ebe0]">
                  Your contribution history stays intact
                </span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div>
            <span
              className="
                text-[11px]
                tracking-[0.06em]
                text-[#9fbea1]
              "
            >
              Africa/Kigali · RWF · Est. {new Date().getFullYear()}
            </span>
          </div>
        </div>

        {/* =========================================================
            RIGHT SIDE
        ========================================================== */}
        <div
          className="
    flex
    items-center
    justify-center

    px-[26px]
    py-[54px]

    max-[1000px]:px-[38px]
    max-[1000px]:py-[38px]

    max-[760px]:px-[20px]
    max-[560px]:py-[32px]
  "
        >
          <form
            onSubmit={submit}
            className="
      w-full
      max-w-[620px]
      mx-auto

      flex
      flex-col
      gap-5
    "
          >
            {/* Heading */}
            <div className="flex flex-col gap-[6px]">
              <h2 className="text-[30px] font-bold text-[#29251f]">
                Create a new password
              </h2>

              <p className="text-[13px] text-[#756d63] leading-[1.6]">
                Enter a new password below to secure your account.
              </p>
            </div>

            {/* Password */}
            <label
              className="
        flex
        flex-col
        gap-2

        text-[12px]
        font-semibold
        text-[#514a41]
      "
            >
              New password
              <input
                type="password"
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your new password"
                autoComplete="new-password"
                required
                className="
          w-full
          h-[56px]

          rounded-[11px]
          border
          border-[#e0d9c9]

          bg-white

          px-[15px]

          text-[14px]
          text-[#29251f]

          outline-none

          placeholder:text-[#aaa298]

          transition

          focus:border-[#2f7650]
          focus:ring-2
          focus:ring-[#2f7650]/10
        "
              />
              <span
                className="
          text-[10px]
          font-normal
          text-[#9a9182]
        "
              >
                Password must contain at least 8 characters.
              </span>
            </label>

            {/* Error */}
            {error && (
              <p
                className="
          m-0
          rounded-[8px]
          bg-[#fff0e9]
          px-3
          py-[10px]

          text-[12px]
          text-[#a8512c]
        "
              >
                {error}
              </p>
            )}

            {/* Success */}
            {message && (
              <p
                className="
          m-0
          rounded-[8px]
          bg-[#edf7ef]
          px-3
          py-[10px]

          text-[12px]
          text-[#2f7650]
        "
              >
                {message}
              </p>
            )}

            {/* Update button */}
            <button
              type="submit"
              disabled={busy}
              className="
        w-full

        mt-[2px]

        rounded-[11px]

        border
        border-[#2f7650]
        bg-[#2f7650]

        px-[15px]
        py-[15px]

        text-[15px]
        font-bold
        text-[#f5f1e8]

        inline-flex
        items-center
        justify-center

        transition

        hover:bg-[#286746]

        disabled:cursor-not-allowed
        disabled:opacity-60
      "
            >
              {busy ? "Updating password…" : "Update password"}
            </button>

            {/* Divider - same style as login */}
            <div
              className="
        flex
        items-center
        gap-[12px]

        text-[12px]
        text-[#b7af9f]
      "
            >
              <span className="h-px flex-1 bg-[#e5ddd1]" />

              <span className="shrink-0">secure access</span>

              <span className="h-px flex-1 bg-[#e5ddd1]" />
            </div>

            {/* Back to login */}
            <Link
              href="/login"
              className="
        w-full

        rounded-[10px]

        border
        border-[#ded6c5]
        bg-white

        px-[15px]
        py-[12px]

        text-[13px]
        font-bold
        text-[#6f675b]

        inline-flex
        items-center
        justify-center

        transition

        hover:bg-[#faf7f1]
      "
            >
              Back to sign in
            </Link>

            {/* Bottom information */}
            <p
              className="
        text-center
        m-0

        text-[12px]
        text-[#9a9182]
        leading-[1.6]
      "
            >
              Members are added by the group admin.
              <br />
              Contact your treasurer for access.
            </p>
          </form>
        </div>
      </section>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          Loading...
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}