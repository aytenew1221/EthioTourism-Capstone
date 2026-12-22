"use client";

import { useCallback, useEffect, useState } from "react";

export default function AdminOrganizationsPage({
  role,
  ownedOrganizationIds = [],
  canManageOrganizations = false,
  canVerifyPayments = false,
  canManagePayments = false,
  canViewAuditLogs = false,
}) {
  const isPlatformAdmin = role === "super_admin" || role === "admin";

  function ownsOrganization(org) {
    return (
      Array.isArray(ownedOrganizationIds) &&
      ownedOrganizationIds.includes(org.id)
    );
  }

  function canReviewOrganization(org) {
    return isPlatformAdmin && canManageOrganizations && !ownsOrganization(org);
  }

  function canVerifyRecipient(org) {
    return isPlatformAdmin && canVerifyPayments && !ownsOrganization(org);
  }

  function canDisableRecipient(org) {
    return (
      ownsOrganization(org) ||
      (isPlatformAdmin && (canManagePayments || canManageOrganizations))
    );
  }

  function canAddRecipient(org) {
    return ownsOrganization(org) ||
      (isPlatformAdmin && canManageOrganizations);
  }
  const [data, setData] = useState({
    organizations: [],
    recipients: [],
    auditLogs: [],
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [accounts, setAccounts] = useState({});
  const load = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/organizations", { cache: "no-store" });
      const json = await response.json();
      if (!response.ok)
        throw new Error(
          json.error ||
            "Unable to load organizations. Sign in as administrator.",
        );
      setData({
        organizations: json.organizations || [],
        recipients: json.recipients || [],
        auditLogs: json.auditLogs || [],
      });
    } catch (e) {
      setError(e.message || "Unable to load data.");
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Start the initial data request after mount.
    load();
  }, [load]);
  async function act(body) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/organizations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || "Action failed.");
      await load();
    } catch (e) {
      setError(e.message || "Action failed.");
    } finally {
      setBusy(false);
    }
  }
  function updateAccount(orgId, field, value) {
    setAccounts((old) => ({
      ...old,
      [orgId]: { ...(old[orgId] || {}), [field]: value },
    }));
  }
  async function addAccount(org) {
    const form = accounts[org.id] || {};
    if (!form.accountName || !form.accountNumber) {
      setError("Enter account name and account number first.");
      return;
    }
    await act({
      action: "add_recipient",
      organizationId: org.id,
      bankName: form.bankName || "",
      accountName: form.accountName,
      accountNumber: form.accountNumber,
      telebirrNumber: form.telebirrNumber || "",
    });
    setAccounts((old) => ({
      ...old,
      [org.id]: {
        bankName: "",
        accountName: "",
        accountNumber: "",
        telebirrNumber: "",
      },
    }));
  }
  return (
    <main
      className="container"
      style={{ maxWidth: 1100, padding: "36px 20px" }}
    >
      <h1>Organization and payment account management</h1>
      <p><a className="button button-secondary" href="/admin/organizations/relationships">Manage organization relationships</a></p>
      <p>
        Review organization records and manage receiving accounts according to your assigned permissions.
      </p>
      {error && <p role="alert">{error}</p>}
      <button onClick={load} disabled={busy}>
        Refresh
      </button>
      <section style={{ display: "grid", gap: 18, marginTop: 20 }}>
        {data.organizations.map((org) => (
          <article
            key={org.id}
            style={{
              border: "1px solid #d1d5db",
              borderRadius: 12,
              padding: 18,
            }}
          >
            <h2>{org.name}</h2>
            <p>
              <strong>Type:</strong>{" "}
              {org.type === "monastery"
                ? "Monastery"
                : "Registered tourism operator"}{" "}
              · <strong>Region:</strong> {org.region || "—"} ·{" "}
              <strong>Status:</strong> {org.status}
            </p>
            <p>
              <strong>Owner:</strong> {org.owner?.name || "—"} (
              {org.owner?.email || "No owner details"})
            </p>
            <p>
              <strong>Registration:</strong>{" "}
              {org.registrationNo || "Not provided"} · <strong>Contact:</strong>{" "}
              {org.contactEmail || org.contactPhone || "—"}
            </p>
            {org.description && <p>{org.description}</p>}
            {canReviewOrganization(org) && (
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 8,
                  margin: "12px 0",
                }}
              >
                <button
                  disabled={busy || org.status === "approved"}
                  onClick={() => {
                    const reason = window.prompt("Review reason (required):", "Documents reviewed");
                    const evidenceReference = window.prompt("Supporting evidence reference (required):", org.evidenceReference || "");
                    if (reason && evidenceReference) act({ action: "approve", organizationId: org.id, reason, evidenceReference });
                  }}
                >
                  Approve
                </button>
                <button
                  disabled={busy || org.status === "rejected"}
                  onClick={() => {
                    const reason = window.prompt("Reason for rejection (required):", "");
                    if (reason) act({ action: "reject", organizationId: org.id, reason });
                  }}
                >
                  Reject
                </button>
                <button
                  disabled={busy || org.status === "suspended"}
                  onClick={() =>
                    act({ action: "suspend", organizationId: org.id })
                  }
                >
                  Suspend
                </button>
              </div>
            )}
            <h3>Receiving account</h3>
            {(org.paymentRecipients || []).map((recipient) => (
              <div
                key={recipient.id}
                style={{
                  padding: 10,
                  background: "#f8fafc",
                  borderRadius: 8,
                  marginBottom: 8,
                }}
              >
                <p>
                  {recipient.bankName || "Bank not set"} ·{" "}
                  {recipient.accountName} · {recipient.accountNumber} ·{" "}
                  {recipient.verificationStatus === "verified" && recipient.isVerified ? "Verified" : "Not verified"} ·{" "}
                  {recipient.isActive ? "Active" : "Inactive"}
                </p>
                {canVerifyRecipient(org) && (
                  <button
                    disabled={
                      busy ||
                      (recipient.isVerified && recipient.isActive) ||
                      org.status !== "approved"
                    }
                    onClick={() => {
                      const reason = window.prompt("Account verification decision reason (required):", "Ownership and authorization evidence reviewed");
                      const accountOwnershipEvidenceRef = window.prompt("Account ownership/authorization evidence reference (required):", recipient.accountOwnershipEvidenceRef || "");
                      if (reason && accountOwnershipEvidenceRef) act({ action: "verify_recipient", organizationId: org.id, recipientId: recipient.id, reason, accountOwnershipEvidenceRef });
                    }}
                  >
                    Verify and activate account
                  </button>
                )}
                {canDisableRecipient(org) && (
                  <button
                    disabled={busy || !recipient.isActive}
                    onClick={() =>
                      act({
                        action: "disable_recipient",
                        organizationId: org.id,
                        recipientId: recipient.id,
                      })
                    }
                  >
                    Disable account
                  </button>
                )}
              </div>
            ))}
            {canAddRecipient(org) && (
              <details>
                <summary>Add receiving account</summary>
              <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
                <input
                  aria-label="Bank name"
                  placeholder="Bank name"
                  value={accounts[org.id]?.bankName || ""}
                  onChange={(e) =>
                    updateAccount(org.id, "bankName", e.target.value)
                  }
                />
                <input
                  aria-label="Account name"
                  placeholder="Account holder / account name"
                  required
                  value={accounts[org.id]?.accountName || ""}
                  onChange={(e) =>
                    updateAccount(org.id, "accountName", e.target.value)
                  }
                />
                <input
                  aria-label="Account number"
                  placeholder="Account number"
                  required
                  value={accounts[org.id]?.accountNumber || ""}
                  onChange={(e) =>
                    updateAccount(org.id, "accountNumber", e.target.value)
                  }
                />
                <input
                  aria-label="Telebirr number"
                  placeholder="Recipient Telebirr number (optional)"
                  value={accounts[org.id]?.telebirrNumber || ""}
                  onChange={(e) =>
                    updateAccount(org.id, "telebirrNumber", e.target.value)
                  }
                />
                <button disabled={busy} onClick={() => addAccount(org)}>
                  Save account as unverified
                </button>
              </div>
              </details>
            )}
          </article>
        ))}
        {data.organizations.length === 0 && !error && (
          <p>No organization applications found yet.</p>
        )}
      </section>
      {canViewAuditLogs && (
        <>
          <h2 style={{ marginTop: 32 }}>Recent audit history</h2>
          <ul>
            {data.auditLogs.map((log) => (
              <li key={log.id}>
                {new Date(log.createdAt).toLocaleString()} — {log.action} —{" "}
                {log.entityType} {log.entityId || ""}
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}

