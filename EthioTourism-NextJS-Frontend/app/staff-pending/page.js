"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function StaffPendingPage() {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadStatus() {
      try {
        const response = await fetch("/api/auth/staff-status", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Unable to read account status.");
        }

        if (active) {
          setStatus(data);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load account status.");
        }
      }
    }

    loadStatus();

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="container auth-section">
      <section className="auth-panel">
        <p className="eyebrow">STAFF ONBOARDING</p>

        <h1>Appointment verification</h1>

        {error ? (
          <p className="error-message">{error}</p>
        ) : !status ? (
          <p>Loading account status...</p>
        ) : status.mustChangePassword ? (
          <>
            <p>Change your temporary password before continuing.</p>

            <Link className="button" href="/change-password">
              Change password
            </Link>
          </>
        ) : status.employmentVerificationStatus === "approved" ? (
          <>
            <p>
              Your appointment letter is approved. You can now access your staff
              workspace.
            </p>

            <Link className="button" href="/staff">
              Open staff workspace
            </Link>
          </>
        ) : status.employmentVerificationStatus === "rejected" ? (
          <>
            <p>
              Your appointment letter was not approved. Contact your system
              administrator for the next steps.
            </p>

            {status.employmentReviewReason && (
              <p>
                <strong>Review reason:</strong> {status.employmentReviewReason}
              </p>
            )}
          </>
        ) : (
          <p>
            Your appointment or employment letter is awaiting administrator
            review. Organizational functions remain unavailable until approval.
          </p>
        )}

        <p>
          <Link href="/login">Sign in page</Link>
        </p>
      </section>
    </main>
  );
}
