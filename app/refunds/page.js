"use client";

import { useCallback, useEffect, useState } from "react";

export default function RefundsPage() {
  const [payments, setPayments] = useState([]);
  const [refunds, setRefunds] = useState([]);
  const [paymentId, setPaymentId] = useState("");
  const [amountETB, setAmountETB] = useState("");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [paymentResponse, refundResponse] = await Promise.all([
        fetch("/api/payments?mine=1", { cache: "no-store", credentials: "same-origin" }),
        fetch("/api/payments/refunds", { cache: "no-store", credentials: "same-origin" }),
      ]);
      const [paymentData, refundData] = await Promise.all([
        paymentResponse.json(), refundResponse.json(),
      ]);
      if (!paymentResponse.ok) throw new Error(paymentData.error || "Unable to load refundable payments.");
      if (!refundResponse.ok) throw new Error(refundData.error || "Unable to load refund requests.");
      setPayments(Array.isArray(paymentData.payments) ? paymentData.payments : []);
      setRefunds(Array.isArray(refundData.refunds) ? refundData.refunds : []);
    } catch (cause) {
      setError(cause.message || "Unable to load refund information.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);
    try {
      const response = await fetch("/api/payments/refunds", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          paymentId,
          reason,
          ...(amountETB.trim() ? { amountETB: Number(amountETB) } : {}),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Refund request failed.");
      setMessage(data.message || "Refund request submitted.");
      setPaymentId("");
      setAmountETB("");
      setReason("");
      await load();
    } catch (cause) {
      setError(cause.message || "Refund request failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="section container">
      <p className="eyebrow">PAYMENT SUPPORT</p>
      <h1>Refund requests</h1>
      <p>Request a refund for a verified payment after its booking has been cancelled. Submitting a request does not transfer money.</p>

      {message && <p className="success-message" role="status">{message}</p>}
      {error && <p className="error-message" role="alert">{error}</p>}

      <div className="auth-panel">
        <h2>Submit a refund request</h2>
        {loading ? <p>Loading your payments…</p> : payments.length === 0 ? (
          <p>No verified payments for cancelled bookings are currently eligible for a refund request.</p>
        ) : (
          <form className="form-stack" onSubmit={submit}>
            <label>
              Payment
              <select required value={paymentId} onChange={(event) => setPaymentId(event.target.value)}>
                <option value="">Choose a payment</option>
                {payments.map((payment) => (
                  <option key={payment.id} value={payment.id}>
                    {payment.id.slice(0, 8)} · {payment.totalETB} ETB · {payment.method}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Refund amount in ETB (leave blank for full refund)
              <input type="number" min="0.01" step="0.01" value={amountETB} onChange={(event) => setAmountETB(event.target.value)} />
            </label>
            <label>
              Reason for refund
              <textarea required minLength={10} maxLength={1500} rows={4} value={reason} onChange={(event) => setReason(event.target.value)} />
            </label>
            <button className="button" type="submit" disabled={submitting || !paymentId}>
              {submitting ? "Submitting…" : "Submit refund request"}
            </button>
          </form>
        )}
      </div>

      <div className="section-heading">
        <h2>Your refund history</h2>
        <button className="button button-secondary" type="button" onClick={() => void load()} disabled={loading}>Refresh</button>
      </div>
      {loading ? <p>Loading refund history…</p> : refunds.length === 0 ? <p>No refund requests yet.</p> : (
        <div className="table-responsive">
          <table>
            <thead><tr><th>Request</th><th>Amount</th><th>Status</th><th>Reason</th><th>Provider reference</th></tr></thead>
            <tbody>
              {refunds.map((refund) => (
                <tr key={refund.id}>
                  <td>{refund.id.slice(0, 8)}</td>
                  <td>{refund.amountETB.toLocaleString()} ETB</td>
                  <td>{refund.status}</td>
                  <td>{refund.decisionReason || refund.reason}</td>
                  <td>{refund.providerReference || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="form-hint">An approved request is not yet a completed refund. Finance staff must perform the transfer through the bank or payment provider and record its real reference before the request can be marked processed.</p>
    </section>
  );
}
