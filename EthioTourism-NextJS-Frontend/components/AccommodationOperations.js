"use client";

import { useCallback, useEffect, useState } from "react";

const today = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
const money = (value) => new Intl.NumberFormat("en-ET", { style: "currency", currency: "ETB" }).format(Number(value || 0));

async function request(url, options) {
  const response = await fetch(url, { cache: "no-store", ...options, headers: { Accept: "application/json", ...(options?.body ? { "Content-Type": "application/json" } : {}), ...options?.headers } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}

export default function AccommodationOperations({ capabilities = {} }) {
  const canRead = capabilities.canViewAccommodation === true || capabilities.canManageAccommodation === true;
  const canManage = capabilities.canManageAccommodation === true;
  const canReadPayments = capabilities.canViewPayments === true;
  const canVerify = capabilities.canVerifyPayments === true;
  const canReject = capabilities.canRejectPayments === true;
  const [accommodations, setAccommodations] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [payments, setPayments] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState("");
  const [listing, setListing] = useState({ name: "", region: "", locality: "", type: "monastery_guesthouse", institutionKind: "monastery", institutionName: "", description: "", phone: "", organizationId: "", guestEligibility: "all_visitors", genderPolicy: "any", requiresPriorApproval: true, mealsProvided: false, mealNotes: "", prayerSpaceAvailable: false, quietHours: "", visitorGuidelines: "", checkInInstructions: "" });
  const [room, setRoom] = useState({ name: "Standard room", maxGuests: "2", totalRooms: "1", pricePerNightETB: "" });
  const [availability, setAvailability] = useState({ roomTypeId: "", date: "", availableRooms: "1", pricePerNightETB: "", closed: false });

  const load = useCallback(async () => {
    setBusy(true); setError("");
    try {
      const tasks = [];
      if (canRead) tasks.push(request("/api/accommodations?resource=manage").then((d) => {
        const orgs = d.organizations || [];
        setAccommodations(d.accommodations || []);
        setOrganizations(orgs);
        if (capabilities.isAdministrator !== true && orgs[0]) setListing((current) => ({ ...current, organizationId: current.organizationId || orgs[0].id, type: orgs[0].type === "monastery" ? (current.type === "hotel" ? "monastery_guesthouse" : current.type) : (current.type === "monastery_guesthouse" ? "hotel" : current.type) }));
      }));
      if (canRead) tasks.push(request("/api/accommodations?resource=reservations").then((d) => setReservations(d.reservations || [])).catch((e) => { if (!canManage) throw e; }));
      if (canReadPayments && (canVerify || canReject)) tasks.push(request("/api/accommodations?resource=payments").then((d) => setPayments(d.payments || [])));
      await Promise.all(tasks);
      setSelected((current) => current || "");
    } catch (e) { setError(e.message || "Unable to load accommodation operations."); }
    finally { setBusy(false); }
  }, [canRead, canManage, canReadPayments, canVerify, canReject, capabilities.isAdministrator]);

  useEffect(() => {
    let active = true;
    // Defer the initial request until after the effect has started. The loader
    // updates component state after its network requests complete.
    Promise.resolve().then(() => {
      if (active) return load();
      return undefined;
    });
    return () => { active = false; };
  }, [load]);

  const chosen = accommodations.find((item) => item.id === selected) || accommodations[0] || null;
  const selectedOrganization = organizations.find((org) => org.id === listing.organizationId) || organizations[0] || chosen?.organization || null;
  const isOrthodoxOrganization = selectedOrganization?.type === "monastery";
  const allRooms = accommodations.flatMap((item) => (item.roomTypes || []).map((r) => ({ ...r, accommodationName: item.name })));

  async function submit(action, payload, success) {
    setError(""); setNotice(""); setBusy(true);
    try { await request("/api/accommodations", { method: "POST", body: JSON.stringify({ action, ...payload }) }); setNotice(success); await load(); }
    catch (e) { setError(e.message || "Action failed."); }
    finally { setBusy(false); }
  }

  async function reviewPayment(paymentId, decision) {
    const reason = window.prompt(`Required reason for ${decision}:`, "");
    if (!reason || reason.trim().length < 3) return;
    setBusy(true); setError(""); setNotice("");
    try { await request("/api/accommodations", { method: "PATCH", body: JSON.stringify({ action: "review_payment", paymentId, decision, reason: reason.trim() }) }); setNotice(`Accommodation payment ${decision}.`); await load(); }
    catch (e) { setError(e.message || "Payment review failed."); }
    finally { setBusy(false); }
  }

  async function reviewListing(accommodationId, decision) {
    const reason = window.prompt(`Required reason for ${decision}:`, "");
    if (!reason || reason.trim().length < 3) return;
    setBusy(true); setError("");
    try { await request("/api/accommodations", { method: "PATCH", body: JSON.stringify({ action: "review_accommodation", accommodationId, decision, reason: reason.trim() }) }); setNotice(`Accommodation ${decision}.`); await load(); }
    catch (e) { setError(e.message || "Accommodation review failed."); }
    finally { setBusy(false); }
  }

  async function reviewReservation(reservationId, decision) {
    const reason = window.prompt(`Reason for ${decision} this church/monastery stay:`, "");
    if (!reason || reason.trim().length < 3) return;
    setBusy(true); setError(""); setNotice("");
    try { await request("/api/accommodations", { method: "PATCH", body: JSON.stringify({ action: "review_reservation", reservationId, decision, reason: reason.trim() }) }); setNotice(`Lodging request ${decision}.`); await load(); }
    catch (e) { setError(e.message || "Lodging approval failed."); }
    finally { setBusy(false); }
  }

  async function updateReservation(id, status) {
    const reason = window.prompt(`Required reason for ${status}:`, "");
    if (!reason || reason.trim().length < 3) return;
    setBusy(true); setError("");
    try { await request("/api/accommodations", { method: "PATCH", body: JSON.stringify({ id, status, reason: reason.trim() }) }); setNotice(`Reservation ${status}.`); await load(); }
    catch (e) { setError(e.message || "Reservation update failed."); }
    finally { setBusy(false); }
  }

  if (!canRead && !canReadPayments) return null;

  return <section className="staff-workspace accommodation-operations">
    <div className="staff-workspace-header"><div><p className="eyebrow">LODGING & ROOM INVENTORY</p><h2>Accommodation operations</h2><p>Manage organization-owned properties, room inventory, reservations and payment review.</p></div><button className="button button-secondary" type="button" onClick={load} disabled={busy}>{busy ? "Loading…" : "Refresh"}</button></div>
    {error && <p className="error-message" role="alert">{error}</p>}{notice && <p className="success-message" role="status">{notice}</p>}

    {canManage && <div className="form-card">
      <h3>{isOrthodoxOrganization ? "Register church or monastery guest accommodation" : "Register accommodation"}</h3>
      <p>{isOrthodoxOrganization ? "Register a monastery guesthouse, pilgrim dormitory, church guesthouse or retreat facility. Set the house rules and approval requirements according to the institution’s own policy." : "Register an organization-owned lodging property for administrator review."}</p>
      <form className="form-grid" onSubmit={(e) => { e.preventDefault(); submit("create_accommodation", { ...listing, organizationId: listing.organizationId || selectedOrganization?.id || "" }, "Accommodation submitted for administrator review."); }}>
        {capabilities.isAdministrator === true && <label>Owning organization<select required value={listing.organizationId} onChange={(e) => { const org = organizations.find((item) => item.id === e.target.value); setListing({ ...listing, organizationId: e.target.value, type: org?.type === "monastery" ? "monastery_guesthouse" : "hotel" }); }}><option value="">Select approved organization</option>{organizations.map((org) => <option key={org.id} value={org.id}>{org.name} ({org.type === "monastery" ? "Orthodox Church / Monastery" : "Government / tourism organization"})</option>)}</select></label>}
        <label>Facility name<input required minLength="2" maxLength="160" value={listing.name} onChange={(e) => setListing({ ...listing, name: e.target.value })} /></label>
        <label>Region<input required value={listing.region} onChange={(e) => setListing({ ...listing, region: e.target.value })} /></label>
        <label>Locality<input value={listing.locality} onChange={(e) => setListing({ ...listing, locality: e.target.value })} /></label>
        <label>Facility type<select value={listing.type} onChange={(e) => setListing({ ...listing, type: e.target.value })}>{isOrthodoxOrganization ? <><option value="monastery_guesthouse">Monastery guesthouse</option><option value="pilgrim_dormitory">Pilgrim dormitory</option><option value="church_guesthouse">Church guesthouse</option><option value="retreat_house">Retreat / spiritual renewal house</option><option value="clergy_guesthouse">Clergy guesthouse</option></> : <><option value="hotel">Hotel</option><option value="lodge">Lodge</option><option value="guesthouse">Guesthouse</option><option value="resort">Resort</option><option value="camp">Camp</option></>}</select></label>
        {isOrthodoxOrganization && <>
          <label>Institution type<select value={listing.institutionKind} onChange={(e) => setListing({ ...listing, institutionKind: e.target.value, type: e.target.value === "church" ? "church_guesthouse" : "monastery_guesthouse" })}><option value="monastery">Monastery</option><option value="church">Church</option></select></label>
          <label>Church / monastery name<input required minLength="2" maxLength="160" value={listing.institutionName} onChange={(e) => setListing({ ...listing, institutionName: e.target.value })} placeholder="Name of the individual church or monastery site" /></label>
          <label>Who may stay?<select value={listing.guestEligibility} onChange={(e) => setListing({ ...listing, guestEligibility: e.target.value })}><option value="all_visitors">All visitors</option><option value="pilgrims">Pilgrims / worship visitors</option><option value="clergy">Clergy</option><option value="monastics">Monastic community</option><option value="approved_groups">Pre-approved groups</option></select></label>
          <label>Room / gender arrangement<select value={listing.genderPolicy} onChange={(e) => setListing({ ...listing, genderPolicy: e.target.value })}><option value="any">No special restriction</option><option value="men_only">Men only</option><option value="women_only">Women only</option><option value="separate_rooms">Separate rooms / dormitories</option><option value="contact_before_booking">Contact institution before booking</option></select></label>
          <label className="checkbox-label"><input type="checkbox" checked={listing.requiresPriorApproval} onChange={(e) => setListing({ ...listing, requiresPriorApproval: e.target.checked })} /> Require church / monastery approval before payment</label>
          <label className="checkbox-label"><input type="checkbox" checked={listing.mealsProvided} onChange={(e) => setListing({ ...listing, mealsProvided: e.target.checked })} /> Meals are provided</label>
          <label>Meal details<input value={listing.mealNotes} onChange={(e) => setListing({ ...listing, mealNotes: e.target.value })} placeholder="Meal times, fasting meals, availability or charges" /></label>
          <label className="checkbox-label"><input type="checkbox" checked={listing.prayerSpaceAvailable} onChange={(e) => setListing({ ...listing, prayerSpaceAvailable: e.target.checked })} /> Prayer space available</label>
          <label>Quiet hours<input value={listing.quietHours} onChange={(e) => setListing({ ...listing, quietHours: e.target.value })} placeholder="e.g. 9:00 PM – 5:00 AM" /></label>
          <label className="form-grid-wide">Visitor and religious-site guidelines<textarea rows="3" value={listing.visitorGuidelines} onChange={(e) => setListing({ ...listing, visitorGuidelines: e.target.value })} placeholder="Dress code, photography, restricted areas, conduct, service times and local instructions" /></label>
          <label className="form-grid-wide">Check-in and approval instructions<textarea rows="2" value={listing.checkInInstructions} onChange={(e) => setListing({ ...listing, checkInInstructions: e.target.value })} placeholder="Who to contact on arrival, required prior notice and check-in window" /></label>
        </>}
        <label>Contact phone<input value={listing.phone} onChange={(e) => setListing({ ...listing, phone: e.target.value })} /></label>
        <label className="form-grid-wide">Description<textarea rows="2" value={listing.description} onChange={(e) => setListing({ ...listing, description: e.target.value })} /></label>
        <button className="button button-primary" disabled={busy}>Submit facility</button>
      </form>
    </div>}

    {canRead && <>
      <div className="form-card"><h3>Properties and room types</h3>
        {accommodations.length === 0 ? <p>No accommodation records are assigned to this organization yet.</p> : <>
          <label>Property<select value={chosen?.id || ""} onChange={(e) => setSelected(e.target.value)}>{accommodations.map((a) => <option key={a.id} value={a.id}>{a.name} — {a.status}</option>)}</select></label>
          {chosen && <><p><strong>Organization:</strong> {chosen.organization?.name || "—"} · <strong>Institution:</strong> {chosen.institutionName || chosen.organization?.name || "—"} · <strong>Facility:</strong> {chosen.type?.replaceAll("_", " ")}</p>{chosen.organization?.type === "monastery" && <div className="form-card"><p><strong>Guest eligibility:</strong> {chosen.guestEligibility?.replaceAll("_", " ") || "all visitors"} · <strong>Room policy:</strong> {chosen.genderPolicy?.replaceAll("_", " ") || "any"}</p><p><strong>Prior approval:</strong> {chosen.requiresPriorApproval ? "Required" : "Not required"} · <strong>Meals:</strong> {chosen.mealsProvided ? "Provided" : "Not provided"} · <strong>Prayer space:</strong> {chosen.prayerSpaceAvailable ? "Available" : "Not specified"}</p>{chosen.mealNotes && <p>{chosen.mealNotes}</p>}{chosen.quietHours && <p>Quiet hours: {chosen.quietHours}</p>}{chosen.visitorGuidelines && <p>{chosen.visitorGuidelines}</p>}</div>}<div className="table-wrap"><table><thead><tr><th>Room type</th><th>Capacity</th><th>Rooms</th><th>Nightly price</th><th>Status</th></tr></thead><tbody>{(chosen.roomTypes || []).map((r) => <tr key={r.id}><td>{r.name}</td><td>{r.maxGuests}</td><td>{r.totalRooms}</td><td>{money(r.pricePerNightETB)}</td><td>{r.active ? "Active" : "Inactive"}</td></tr>)}</tbody></table></div>
          {capabilities.isAdministrator === true && chosen && chosen.status === "pending" && <div className="button-row"><button className="button button-primary" type="button" disabled={busy} onClick={() => reviewListing(chosen.id, "active")}>Publish</button><button className="button button-secondary" type="button" disabled={busy} onClick={() => reviewListing(chosen.id, "rejected")}>Reject</button></div>}</>}
        </>}
      </div>
      {canManage && chosen && <div className="form-card"><h3>Add room type</h3><form className="form-grid" onSubmit={(e) => { e.preventDefault(); submit("create_room_type", { accommodationId: chosen.id, ...room, maxGuests: Number(room.maxGuests), totalRooms: Number(room.totalRooms), pricePerNightETB: Number(room.pricePerNightETB) }, "Room type created."); }}>
        <label>Room name<input required value={room.name} onChange={(e) => setRoom({ ...room, name: e.target.value })} /></label><label>Max guests<input type="number" min="1" max="20" required value={room.maxGuests} onChange={(e) => setRoom({ ...room, maxGuests: e.target.value })} /></label><label>Total rooms<input type="number" min="1" required value={room.totalRooms} onChange={(e) => setRoom({ ...room, totalRooms: e.target.value })} /></label><label>Price per night (ETB)<input type="number" min="1" step="0.01" required value={room.pricePerNightETB} onChange={(e) => setRoom({ ...room, pricePerNightETB: e.target.value })} /></label><button className="button button-primary" disabled={busy || chosen.status !== "active"}>Create room type</button>{chosen.status !== "active" && <small>Property must be published before adding bookable room inventory.</small>}
      </form></div>}
      {canManage && allRooms.length > 0 && <div className="form-card"><h3>Set daily availability</h3><form className="form-grid" onSubmit={(e) => { e.preventDefault(); if (availability.date < today()) { setError("Availability date cannot be in the past."); return; } submit("set_availability", { ...availability, availableRooms: Number(availability.availableRooms), pricePerNightETB: availability.pricePerNightETB ? Number(availability.pricePerNightETB) : null }, "Room availability saved."); }}>
        <label>Room type<select required value={availability.roomTypeId} onChange={(e) => setAvailability({ ...availability, roomTypeId: e.target.value })}><option value="">Select room</option>{allRooms.map((r) => <option key={r.id} value={r.id}>{r.accommodationName} — {r.name}</option>)}</select></label><label>Date<input type="date" required value={availability.date} onChange={(e) => setAvailability({ ...availability, date: e.target.value })} /></label><label>Available rooms<input type="number" min="0" required value={availability.availableRooms} onChange={(e) => setAvailability({ ...availability, availableRooms: e.target.value })} /></label><label>Override price (optional)<input type="number" min="1" step="0.01" value={availability.pricePerNightETB} onChange={(e) => setAvailability({ ...availability, pricePerNightETB: e.target.value })} /></label><label className="checkbox-label"><input type="checkbox" checked={availability.closed} onChange={(e) => setAvailability({ ...availability, closed: e.target.checked })} /> Close sales for this date</label><button className="button button-primary" disabled={busy || !availability.roomTypeId}>Save availability</button>
      </form></div>}
      <div className="form-card"><h3>Reservations</h3>{reservations.length === 0 ? <p>No reservations found.</p> : <div className="table-wrap"><table><thead><tr><th>Property / room</th><th>Dates</th><th>Guests / rooms</th><th>Amount</th><th>Status / approval</th><th>Action</th></tr></thead><tbody>{reservations.map((r) => <tr key={r.id}><td>{r.roomType?.accommodation?.institutionName || r.roomType?.accommodation?.name}<br />{r.roomType?.name}</td><td>{String(r.checkIn).slice(0,10)} – {String(r.checkOut).slice(0,10)}</td><td>{r.guests} / {r.rooms}<br />{r.visitPurpose?.replaceAll("_", " ") || "—"}</td><td>{money(r.amountETB)}</td><td>{r.status} / {r.paymentStatus}<br />{r.approvalStatus?.replaceAll("_", " ")}</td><td>{r.approvalStatus === "pending" && canManage ? <div className="button-row"><button type="button" className="button button-primary" disabled={busy} onClick={() => reviewReservation(r.id,"approved")}>Approve stay</button><button type="button" className="button button-secondary" disabled={busy} onClick={() => reviewReservation(r.id,"rejected")}>Reject stay</button></div> : r.status === "pending" ? <button type="button" className="button button-secondary" disabled={busy} onClick={() => updateReservation(r.id,"cancelled")}>Cancel</button> : r.status === "confirmed" && r.paymentStatus === "paid" ? <button type="button" className="button button-secondary" disabled={busy} onClick={() => updateReservation(r.id,"completed")}>Complete</button> : "—"}</td></tr>)}</tbody></table></div>}</div>
    </>}

    {canReadPayments && (canVerify || canReject) && <div className="form-card"><h3>Accommodation payment verification</h3>{payments.length === 0 ? <p>No accommodation payments found.</p> : <div className="table-wrap"><table><thead><tr><th>Property</th><th>Method / reference</th><th>Amount</th><th>Status</th><th>Review</th></tr></thead><tbody>{payments.map((p) => <tr key={p.id}><td>{p.accommodationBooking?.roomType?.accommodation?.name}</td><td>{p.method}<br />{p.reference}</td><td>{money(p.amountETB)}</td><td>{p.status}</td><td>{p.status === "pending" ? <div className="button-row">{canVerify && <button type="button" className="button button-primary" disabled={busy} onClick={() => reviewPayment(p.id,"verified")}>Verify</button>}{canReject && <button type="button" className="button button-secondary" disabled={busy} onClick={() => reviewPayment(p.id,"rejected")}>Reject</button>}</div> : "Reviewed"}</td></tr>)}</tbody></table></div>}</div>}
  </section>;
}
