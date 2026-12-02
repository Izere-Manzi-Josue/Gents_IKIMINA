"use client";
import { useState } from "react";

type Props = { member: { name: string; email: string; phone: string } };
export default function ProfileSettingsForm({ member }: Props) {
  const [name, setName] = useState(member.name);
  const [email, setEmail] = useState(member.email);
  const [phone, setPhone] = useState(member.phone);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage(""); setError("");
    if (!name.trim() || !/^\+?[0-9\s()-]{7,20}$/.test(phone.trim())) { setError("Enter your name and a valid phone number."); setBusy(false); return; }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError("Enter a valid email address."); setBusy(false); return; }
    if (newPassword && newPassword.length < 8) { setError("New password must contain at least 8 characters."); setBusy(false); return; }
    if (newPassword && newPassword !== confirmPassword) { setError("The new passwords do not match."); setBusy(false); return; }
    if (newPassword && !currentPassword) { setError("Enter your current password to change it."); setBusy(false); return; }
    try {
      const response = await fetch("/api/member/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, email, phone, currentPassword, newPassword }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update account.");
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword(""); setMessage("Your account details have been updated.");
      window.dispatchEvent(new Event("member-profile-updated"));
    } catch (e) { setError(e instanceof Error ? e.message : "Could not update account."); }
    finally { setBusy(false); }
  }
  const field = "mt-1 w-full rounded-xl border border-[#ded6c8] bg-white px-3.5 py-3 text-base text-[#29251f] outline-none transition focus:border-[#2f6e4a] focus:ring-2 focus:ring-[#2f6e4a]/10";
  return <form onSubmit={save} className="space-y-5 rounded-2xl border border-[#e4ddcf] bg-[#fffdf9] p-5 shadow-sm sm:p-7">
    <section><h2 className="text-lg font-bold">Contact information</h2><p className="mt-1 text-sm text-[#81796e]">Your updated details will be used across the member and admin system.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold">Full name<input className={field} value={name} onChange={e=>setName(e.target.value)} required maxLength={100} /></label>
        <label className="text-sm font-semibold">Email address<input className={field} type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} /></label>
        <label className="text-sm font-semibold sm:col-span-2">Phone number<input className={field} type="tel" autoComplete="tel" value={phone} onChange={e=>setPhone(e.target.value)} required /></label>
      </div>
    </section>
    <div className="h-px bg-[#eee8dc]" />
    <section><h2 className="text-lg font-bold">Change password</h2><p className="mt-1 text-sm text-[#81796e]">Leave these fields blank if you do not want to change your password.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold sm:col-span-2">Current password<input className={field} type="password" autoComplete="current-password" value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)} /></label>
        <label className="text-sm font-semibold">New password<input className={field} type="password" minLength={8} autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} /></label>
        <label className="text-sm font-semibold">Confirm new password<input className={field} type="password" minLength={8} autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} /></label>
      </div>
    </section>
    {error && <p role="alert" className="rounded-lg border border-[#edc9ba] bg-[#fff0e9] px-3 py-2.5 text-sm text-[#a23f27]">{error}</p>}
    {message && <p role="status" className="rounded-lg border border-[#cfe2d3] bg-[#edf6ef] px-3 py-2.5 text-sm text-[#27613f]">{message}</p>}
    <div className="flex justify-end"><button disabled={busy} className="rounded-xl bg-[#2f6e4a] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#24583b] disabled:opacity-60">{busy ? "Saving…" : "Save account settings"}</button></div>
  </form>;
}
