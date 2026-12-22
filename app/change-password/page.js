"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export default function ChangePasswordPage() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setError("");
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "Unable to change password.");
      router.replace(
        result.employmentVerificationStatus === "approved"
          ? "/staff"
          : "/staff-pending",
      );
      router.refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="container auth-section">
      <section className="auth-panel">
        <p className="eyebrow">STAFF ACCOUNT SECURITY</p>
        <h1>Change your temporary password</h1>
        <p>Set a private password before continuing.</p>
        <form className="form-stack" onSubmit={submit}>
          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}
          <label>
            Temporary password
            <input
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </label>
          <label>
            New password (at least 12 characters)
            <input
              type="password"
              required
              minLength={12}
              maxLength={1024}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </label>
          <label>
            Confirm new password
            <input
              type="password"
              required
              minLength={12}
              maxLength={1024}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </label>
          <button className="button" disabled={busy}>
            {busy ? "Saving…" : "Change password"}
          </button>
        </form>
      </section>
    </main>
  );
}
