"use client";

import { useState } from "react";

export default function OrganizationApplicationPage() {
  const [form, setForm] = useState({
    type: "registered_tourism",
    name: "",
    registrationNo: "",
    region: "",
    contactEmail: "",
    contactPhone: "",
    description: "",
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  function change(event) {
    setForm((old) => ({ ...old, [event.target.name]: event.target.value }));
  }
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/organizations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "Unable to submit application.");
      setMessage(
        data.message ||
          "Application submitted. You can check the status from your account.",
      );
      setForm({
        type: "registered_tourism",
        name: "",
        registrationNo: "",
        region: "",
        contactEmail: "",
        contactPhone: "",
        description: "",
      });
    } catch (e) {
      setError(e.message || "Request failed.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="container" style={{ maxWidth: 820, padding: "40px 20px" }}>
      <h1>Register a tourism organization</h1>
      <p>
        Apply for a registered tourism operator or monastery account. Your
        application must be approved before its receiving account can be used at
        checkout.
      </p>
      <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
        <label>
          Organization type
          <select name="type" value={form.type} onChange={change}>
            <option value="registered_tourism">
              Government-registered tourism operator
            </option>
            <option value="monastery">Monastery</option>
          </select>
        </label>
        <label>
          Organization name
          <input
            name="name"
            value={form.name}
            onChange={change}
            required
            minLength={2}
            maxLength={160}
          />
        </label>
        <label>
          Registration / license number (if applicable)
          <input
            name="registrationNo"
            value={form.registrationNo}
            onChange={change}
            maxLength={100}
          />
        </label>
        <label>
          Region / city
          <input
            name="region"
            value={form.region}
            onChange={change}
            required
            minLength={2}
            maxLength={100}
          />
        </label>
        <label>
          Contact email
          <input
            type="email"
            name="contactEmail"
            value={form.contactEmail}
            onChange={change}
            maxLength={254}
          />
        </label>
        <label>
          Contact phone
          <input
            type="tel"
            name="contactPhone"
            value={form.contactPhone}
            onChange={change}
            maxLength={40}
          />
        </label>
        <label>
          Description
          <textarea
            name="description"
            value={form.description}
            onChange={change}
            rows={4}
            maxLength={2000}
          />
        </label>
        {message && <p role="status">{message}</p>}
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={busy}>
          {busy ? "Submitting…" : "Submit for review"}
        </button>
      </form>
    </main>
  );
}
