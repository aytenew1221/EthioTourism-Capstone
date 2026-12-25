"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { isValidEmail, normalizeEmail } from "@/lib/email-utils";

export default function RegisterPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    organizationUnitId: "",
    name: "",
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function updateField(event) {
    const { name, value } = event.target;

    setForm((old) => ({
      ...old,
      [name]: value,
    }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");

    if (!["government-tourism", "orthodox-tewahedo"].includes(form.organizationUnitId)) {
      setError("Select an organizational unit first.");
      return;
    }

    const name = form.name.trim();
    const email = normalizeEmail(form.email);
    const password = form.password;

    if (name.length < 2 || name.length > 80) {
      setError("Please enter your full name (2â€“80 characters).");
      return;
    }

    if (!isValidEmail(email) || email.length > 254) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 12 || password.length > 1024) {
      setError("Your password must contain 12â€“1024 characters.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          organizationUnitId: form.organizationUnitId,
          name,
          email,
          password,
        }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.error || result.message || "Unable to create account.");
      }
      // Email verification is optional; customers can sign in immediately.
      router.replace("/login");
    } catch (err) {
      setError(err.message || "Unable to create account. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="auth-section container">
      <div className="auth-panel">
        <p className="eyebrow">CREATE AN ACCOUNT</p>

        <h1>Register</h1>

        <p>
          Select the organizational unit you are registering with, then create your customer account. Registration does not grant staff or administrator access.
        </p>

        <form className="form-stack" onSubmit={submit}>
          <label htmlFor="register-organization-unit">
            Organizational unit (select first)
            <select
              id="register-organization-unit"
              name="organizationUnitId"
              required
              value={form.organizationUnitId}
              onChange={updateField}
              disabled={loading}
            >
              <option value="">Select your organizational unit</option>
              <option value="government-tourism">Government Tourism Organization</option>
              <option value="orthodox-tewahedo">Ethiopian Orthodox Tewahedo Churches and Monasteries Organization</option>
            </select>
          </label>
          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}

          <label htmlFor="register-name">
            Full name
            <input
              id="register-name"
              name="name"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              maxLength={80}
              value={form.name}
              onChange={updateField}
              disabled={loading}
            />
          </label>

          <label htmlFor="register-email">
            Email address
            <input
              id="register-email"
              type="email"
              name="email"
              autoComplete="email"
              required
              maxLength={254}
              value={form.email}
              onChange={updateField}
              disabled={loading}
            />
          </label>

          <label htmlFor="register-password">
            Password
            <input
              id="register-password"
              type="password"
              name="password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={1024}
              value={form.password}
              onChange={updateField}
              disabled={loading}
            />
            <small>Use at least 12 characters.</small>
          </label>

          <button className="button" type="submit" disabled={loading}>
            {loading ? "Creating accountâ€¦" : "Create account"}
          </button>
        </form>

        <p>
          Already registered? <Link href="/login">Sign in</Link>
        </p>
      </div>
    </section>
  );
}

