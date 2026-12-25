"use client";

import { useEffect, useState } from "react";

export default function OrganizationRelationshipsPage({
  role,
  ownedOrganizationIds = [],
  canManageOrganizations = false,
}) {
  const isPlatformAdmin = role === "super_admin" || role === "admin";
  const isOrganizationAdmin = role === "organization_admin";

  function ownsOrganization(organizationId) {
    return (
      Array.isArray(ownedOrganizationIds) &&
      ownedOrganizationIds.includes(organizationId)
    );
  }

  function canCreateRelationship() {
    return (
      (isPlatformAdmin && canManageOrganizations) ||
      isOrganizationAdmin
    );
  }

  function canReviewRelationship(relationship) {
    if (!isPlatformAdmin || !canManageOrganizations) return false;

    return (
      !ownsOrganization(relationship.initiatorId) &&
      !ownsOrganization(relationship.receiverId)
    );
  }
  const [organizations, setOrganizations] = useState([]);
  const [availableOrganizations, setAvailableOrganizations] = useState([]);
  const [relationships, setRelationships] = useState([]);
  const [form, setForm] = useState({ initiatorId: "", receiverId: "", relationshipType: "service_partnership", scope: ["transport", "booking_referrals", "bookings:read", "payments:read"] });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    setError("");
    try {
      const [orgResponse, relResponse] = await Promise.all([
        fetch("/api/organizations", { cache: "no-store" }),
        fetch("/api/organizations/relationships", { cache: "no-store" }),
      ]);
      const orgData = await orgResponse.json();
      const relData = await relResponse.json();
      if (!orgResponse.ok) throw new Error(orgData.error || "Unable to load organizations.");
      if (!relResponse.ok) throw new Error(relData.error || "Unable to load relationships.");
      setOrganizations(orgData.organizations || []);
      setRelationships(relData.relationships || []);
      setAvailableOrganizations(relData.availableOrganizations || []);
    } catch (e) { setError(e.message || "Unable to load organization collaboration data."); }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Load organization relationships after mount.
    load();
  }, []);

  async function submit(event) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/organizations/relationships", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to create relationship.");
      setNotice("Collaboration request created. It is pending platform administrator review and approval.");
      setForm({ ...form, receiverId: "" });
      await load();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  async function decide(id, decision) {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/organizations/relationships", {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, decision }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update relationship.");
      setNotice(`Relationship ${decision}.`); await load();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  const approved = organizations.filter((o) => o.status === "approved");
  const availableInitiators = isOrganizationAdmin
    ? approved.filter((o) => ownsOrganization(o.id))
    : approved;
  const availableReceivers = (isOrganizationAdmin ? availableOrganizations : approved)
    .filter((o) => o.id !== form.initiatorId);
  const scopes = ["destination_services", "transport", "accommodation", "guiding", "booking_referrals", "payment_coordination", "bookings:read", "bookings:update", "bookings:approve", "bookings:cancel", "payments:read", "payments:verify", "payments:reject"];

  return (
    <main className="container section">
      <p className="eyebrow">ORGANIZATION MANAGEMENT</p>
      <h1>Organization relationships</h1>
      <p>Set up controlled partnerships between approved organizations. A request becomes active only after platform administrator approval. Selected scopes define the permitted collaboration.</p>
      {error && <p className="error-message" role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {canCreateRelationship() && availableInitiators.length > 0 && (
      <form className="form-card" onSubmit={submit}>
        <h2>Request a collaboration</h2>
        <label>Initiating organization
          <select required value={form.initiatorId} onChange={(e) => setForm({ ...form, initiatorId: e.target.value, receiverId: "" })}>
            <option value="">Select organization</option>
            {availableInitiators.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </label>
        <label>Receiving organization
          <select required value={form.receiverId} onChange={(e) => setForm({ ...form, receiverId: e.target.value })}>
            <option value="">Select partner</option>
            {availableReceivers.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </label>
        <label>Relationship type
          <select value={form.relationshipType} onChange={(e) => setForm({ ...form, relationshipType: e.target.value })}>
            <option value="service_partnership">Service partnership</option>
            <option value="destination_management">Destination management</option>
            <option value="transport_provider">Transport provider</option>
            <option value="referral">Booking referral</option>
          </select>
        </label>
        <fieldset>
          <legend>Collaboration scope</legend>
          {scopes.map((scope) => <label key={scope}>
            <input type="checkbox" checked={form.scope.includes(scope)} onChange={(e) => setForm({ ...form, scope: e.target.checked ? [...form.scope, scope] : form.scope.filter((x) => x !== scope) })} />
            {scope.replaceAll("_", " ")}
          </label>)}
        </fieldset>
        <button className="button" type="submit" disabled={busy || !form.scope.length}>{busy ? "Saving…" : "Create request"}</button>
      </form>
      )}
      <h2>Existing relationships</h2>
      {relationships.length === 0 ? <p>No organization relationships have been created yet.</p> : (
        <div className="table-responsive"><table>
          <thead><tr><th>Initiator</th><th>Partner</th><th>Type</th><th>Scope</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>{relationships.map((r) => <tr key={r.id}>
            <td>{r.initiator?.name || r.initiatorId}</td><td>{r.receiver?.name || r.receiverId}</td><td>{r.relationshipType}</td><td>{(r.scope || []).join(", ")}</td><td>{r.status}</td>
            <td>{r.status === "pending" && canReviewRelationship(r) && <><button className="button button-secondary" disabled={busy} onClick={() => decide(r.id, "approved")}>Approve</button>{" "}<button className="button button-secondary" disabled={busy} onClick={() => decide(r.id, "rejected")}>Reject</button></>}</td>
          </tr>)}</tbody>
        </table></div>
      )}
    </main>
  );
}

