"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function VerifyEmailPage() {
  const [status, setStatus] = useState("Checking verification link...");
  const [error, setError] = useState("");
  const [verified, setVerified] = useState(false);
  const [email, setEmail] = useState("");
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMessage, setResendMessage] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");

    if (!token) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStatus(
        params.get("sent") === "1"
          ? "Registration received. Check your inbox and click the verification link. Also check your spam or junk folder."
          : "Enter your email address below to request a new verification link. Links expire after 30 minutes."
      );
      return;
    }

    let cancelled = false;

    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            result.error || result.message || "Unable to verify this email address."
          );
        }

        if (!cancelled) {
          setVerified(true);
          setStatus(result.message || "Email verified successfully.");
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message);
          setStatus("");
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function resendVerification(event) {
    event.preventDefault();
    setError("");
    setResendMessage("");

    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setResendLoading(true);

    try {
      const response = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          result.error || result.message || "Unable to request a verification email."
        );
      }

      setResendMessage(
        result.message ||
          "If an unverified account exists for this email, a verification link will be sent."
      );
    } catch (err) {
      setError(err.message || "Unable to request a verification email.");
    } finally {
      setResendLoading(false);
    }
  }

  return (
    <section className="auth-section container">
      <div className="auth-panel">
        <p className="eyebrow">EMAIL VERIFICATION</p>
        <h1>Verify your email</h1>

        {status && (
          <p role="status" aria-live="polite">
            {status}
          </p>
        )}

        {error && (
          <p className="error-message" role="alert">
            {error}
          </p>
        )}

        {resendMessage && (
          <p role="status" aria-live="polite">
            {resendMessage}
          </p>
        )}

        {verified ? (
          <p>You can now sign in with your verified account.</p>
        ) : (
          <form className="form-stack" onSubmit={resendVerification}>
            <label htmlFor="verification-email">
              Email address
              <input
                id="verification-email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={resendLoading}
              />
            </label>

            <button className="button" type="submit" disabled={resendLoading}>
              {resendLoading ? "Sending..." : "Resend verification email"}
            </button>
          </form>
        )}

        <p>
          <Link href="/login">Go to sign in</Link> ·{" "}
          <Link href="/register">Register</Link>
        </p>
      </div>
    </section>
  );
}
