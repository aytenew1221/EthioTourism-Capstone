"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

const today = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
const money = (value) => new Intl.NumberFormat("en-ET", { style: "currency", currency: "ETB" }).format(Number(value || 0));

async function api(url, options = {}) {
  const response = await fetch(url, { cache: "no-store", ...options, headers: { Accept: "application/json", ...(options.body ? { "Content-Type": "application/json" } : {}), ...options.headers } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}

export default function AccommodationBrowser() {
  const [items, setItems] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [recipients, setRecipients] = useState([]);
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(2);
  const [rooms, setRooms] = useState(1);
  const [visitPurpose, setVisitPurpose] = useState("tourism");
  const [payment, setPayment] = useState({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const [listingData, recipientData] = await Promise.all([
        api("/api/accommodations"),
        api("/api/payment-recipients"),
      ]);
      setItems(Array.isArray(listingData.accommodations) ? listingData.accommodations : []);
      setRecipients(Array.isArray(recipientData.recipients) ? recipientData.recipients : []);
    } catch (e) { setError(e.message); }
    try {
      const data = await api("/api/accommodations?resource=reservations");
      setReservations(Array.isArray(data.reservations) ? data.reservations : []);
    } catch (e) {
      if (!/sign in|permission|unauthorized/i.test(e.message)) setError((current) => current || e.message);
      setReservations([]);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const recipientById = useMemo(() => new Map(recipients.map((r) => [r.id, r])), [recipients]);

  async function reserve(roomTypeId) {
    if (!checkIn || !checkOut || checkOut <= checkIn || checkIn < today()) { setError("Choose a check-in date today or later and a valid check-out date."); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      const data = await api("/api/accommodations", { method: "POST", body: JSON.stringify({ action: "reserve", roomTypeId, checkIn, checkOut, guests: Number(guests), rooms: Number(rooms), visitPurpose }) });
      setMessage(`Reservation ${data.reservation.id} submitted. Select a verified receiving account below to submit payment. The reservation remains pending until finance verifies payment.`);
      await load();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  async function submitPayment(reservation) {
    const selection = payment[reservation.id] || {};
    if (!selection.recipientId || !selection.method || !selection.reference?.trim()) { setError("Select the receiving account and payment method, then enter the transaction reference."); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      await api("/api/accommodations", { method: "POST", body: JSON.stringify({ action: "submit_payment", reservationId: reservation.id, recipientId: selection.recipientId, method: selection.method, reference: selection.reference.trim() }) });
      setMessage("Payment submitted for independent finance verification. The reservation is not confirmed yet.");
      setPayment((current) => ({ ...current, [reservation.id]: { ...current[reservation.id], reference: "" } }));
      await load();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  async function cancelReservation(reservation) {
    const reason = window.prompt("Why are you cancelling this reservation?", "Change of travel plans");
    if (!reason || reason.trim().length < 3) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await api("/api/accommodations", { method: "PATCH", body: JSON.stringify({ id: reservation.id, status: "cancelled", reason: reason.trim() }) });
      setMessage("Reservation cancelled and available room inventory released.");
      await load();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  return (
    <section className="section container">
      <p className="eyebrow">STAY IN ETHIOPIA</p>
      <h1>Accommodation, church guesthouses and pilgrim lodging</h1>
      <p>Find hotels and lodges as well as Ethiopian Orthodox Tewahedo Church and monastery guesthouses, pilgrim dormitories and retreat facilities. Each church or monastery sets its own visitor, room, meal and approval policies. A reservation is confirmed only after any required institutional approval and finance payment verification.</p>
      {error && <p className="error-message" role="alert">{error}</p>}
      {message && <p className="success-message" role="status" aria-live="polite">{message}</p>}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "1rem", margin: "1.5rem 0" }}>
        <label>Check-in<input type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} /></label>
        <label>Check-out<input type="date" min={checkIn || undefined} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} /></label>
        <label>Guests<input type="number" min="1" max="20" value={guests} onChange={(e) => setGuests(e.target.value)} /></label>
        <label>Purpose of visit<select value={visitPurpose} onChange={(e) => setVisitPurpose(e.target.value)}><option value="pilgrimage">Pilgrimage</option><option value="worship">Worship / church service</option><option value="retreat">Spiritual retreat</option><option value="clergy_visit">Clergy / monastic visit</option><option value="research">Research / study</option><option value="volunteering">Volunteering</option><option value="tourism">Tourism</option><option value="other">Other</option></select></label>
        <label>Rooms<input type="number" min="1" max="20" value={rooms} onChange={(e) => setRooms(e.target.value)} /></label>
      </div>
      {items.length === 0 ? <p>No published accommodation listings are available yet.</p> : <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1.25rem" }}>
        {items.map((item) => <article className="card" key={item.id}>
          <p className="eyebrow">{item.region} · {item.type?.replaceAll("_", " ")}</p><h2>{item.name}</h2>
          {item.organization?.type === "monastery" && <p><strong>Ethiopian Orthodox Tewahedo {item.institutionKind === "church" ? "Church" : "Monastery"}</strong>{item.institutionName ? ` · ${item.institutionName}` : item.organization?.name ? ` · ${item.organization.name}` : ""}</p>}
          {item.locality && <p>{item.locality}</p>}{item.address && <p>{item.address}</p>}{item.phone && <p>{item.phone}</p>}{item.description && <p>{item.description}</p>}
          {item.organization?.type === "monastery" && <div className="card" style={{ marginTop: ".75rem" }}><p><strong>Guest eligibility:</strong> {item.guestEligibility?.replaceAll("_", " ") || "all visitors"}</p><p><strong>Room arrangement:</strong> {item.genderPolicy?.replaceAll("_", " ") || "confirm with the institution"}</p><p><strong>Prior approval:</strong> {item.requiresPriorApproval ? "Required before payment" : "Not indicated"}</p><p><strong>Meals:</strong> {item.mealsProvided ? (item.mealNotes || "Provided; confirm details with the institution") : "Not provided / confirm locally"}</p>{item.prayerSpaceAvailable && <p>Prayer space available</p>}{item.quietHours && <p>Quiet hours: {item.quietHours}</p>}{item.visitorGuidelines && <p>{item.visitorGuidelines}</p>}{item.checkInInstructions && <p>{item.checkInInstructions}</p>}</div>}
          {item.roomTypes.map((room) => <div key={room.id} className="card" style={{ marginTop: "1rem" }}>
            <h3>{room.name}</h3><p>{room.maxGuests} guests per room · {money(room.pricePerNightETB)}/night</p>
            <button type="button" disabled={busy || !checkIn || !checkOut || checkOut <= checkIn} onClick={() => reserve(room.id)}>{busy ? "Submitting…" : "Request reservation"}</button>
          </div>)}
        </article>)}
      </div>}

      <section style={{ marginTop: "3rem" }}>
        <div className="staff-workspace-header"><div><p className="eyebrow">CUSTOMER ACCOUNT</p><h2>My accommodation reservations</h2></div><button type="button" className="button button-secondary" disabled={busy} onClick={load}>Refresh</button></div>
        {reservations.length === 0 ? <p>Sign in to view your reservations, or submit a room request to get started.</p> : <div className="table-wrap"><table><thead><tr><th>Property / room</th><th>Stay</th><th>Rooms / guests</th><th>Amount</th><th>Reservation / payment</th><th>Next step</th></tr></thead><tbody>
          {reservations.map((r) => {
            const orgId = r.roomType?.accommodation?.organizationId;
            const availableRecipients = recipients.filter((recipient) => recipient.organizationId === orgId);
            const choice = payment[r.id] || {};
            const awaitingInstitutionApproval = r.approvalStatus === "pending";
            return <tr key={r.id}><td>{r.roomType?.accommodation?.institutionName || r.roomType?.accommodation?.name}<br />{r.roomType?.name}</td><td>{String(r.checkIn).slice(0,10)} – {String(r.checkOut).slice(0,10)}</td><td>{r.rooms} / {r.guests}<br />{r.visitPurpose?.replaceAll("_", " ") || "—"}</td><td>{money(r.amountETB)}</td><td>{r.status} / {r.paymentStatus}<br />Approval: {r.approvalStatus?.replaceAll("_", " ") || "not required"}</td><td>
              {awaitingInstitutionApproval && <><span>Awaiting church / monastery approval. Payment will become available after approval.</span>{r.status === "pending" && <button type="button" className="button button-secondary" disabled={busy} onClick={() => cancelReservation(r)}>Cancel request</button>}</>}
              {r.approvalStatus === "rejected" && <span>This lodging request was not approved.</span>}
              {r.status === "pending" && !awaitingInstitutionApproval && r.approvalStatus !== "rejected" && !["paid", "pending"].includes(r.paymentStatus) && <div style={{ minWidth: 220, display: "grid", gap: ".5rem" }}>
                <select aria-label="Verified receiving account" value={choice.recipientId || ""} onChange={(e) => setPayment((current) => ({ ...current, [r.id]: { ...current[r.id], recipientId: e.target.value } }))}><option value="">Choose verified account</option>{availableRecipients.map((recipient) => <option key={recipient.id} value={recipient.id}>{recipient.name} — {recipient.bankName || "Telebirr"}</option>)}</select>
                {choice.recipientId && recipientById.get(choice.recipientId) && <small>Account name: {recipientById.get(choice.recipientId).accountName}<br />{recipientById.get(choice.recipientId).bankName ? `Bank: ${recipientById.get(choice.recipientId).bankName}` : ""}<br />{recipientById.get(choice.recipientId).accountNumber ? `Account: ${recipientById.get(choice.recipientId).accountNumber}` : ""}{recipientById.get(choice.recipientId).telebirrNumber ? ` · Telebirr: ${recipientById.get(choice.recipientId).telebirrNumber}` : ""}</small>}
                <select aria-label="Payment method" value={choice.method || ""} onChange={(e) => setPayment((current) => ({ ...current, [r.id]: { ...current[r.id], method: e.target.value } }))}><option value="">Payment method</option><option value="telebirr">Telebirr</option><option value="bank_transfer">Bank transfer</option></select>
                <input aria-label="Transaction reference" placeholder="Transaction reference" value={choice.reference || ""} onChange={(e) => setPayment((current) => ({ ...current, [r.id]: { ...current[r.id], reference: e.target.value } }))} />
                <button type="button" disabled={busy || availableRecipients.length === 0} onClick={() => submitPayment(r)}>Submit payment</button>
                <button type="button" className="button button-secondary" disabled={busy} onClick={() => cancelReservation(r)}>Cancel request</button>
                {availableRecipients.length === 0 && <small>No verified receiving account is available for this property yet.</small>}
              </div>}
              {r.status === "pending" && r.paymentStatus === "pending" && <span>Payment awaiting finance review</span>}
              {r.status === "confirmed" && <span>Confirmed</span>}
              {r.status === "cancelled" && <span>Cancelled</span>}
            </td></tr>;
          })}
        </tbody></table></div>}
      </section>
    </section>
  );
}
