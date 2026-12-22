"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

const ADMIN_PERMISSION_OPTIONS = [
  ["users", "read", "View user accounts"],
  ["users", "manage", "Manage customer accounts"],
  ["staff", "read", "View staff accounts"],
  ["staff", "create", "Create staff accounts"],
  ["staff", "manage", "Manage staff accounts and roles"],
  ["roles", "read", "View roles"],
  ["roles", "manage", "Manage roles"],
  ["destinations", "read", "View destinations"],
  ["destinations", "manage", "Manage destinations"],
  ["bookings", "read", "View bookings"],
  ["bookings", "manage", "Manage bookings"],
  ["bookings", "approve", "Approve bookings"],
  ["bookings", "cancel", "Cancel bookings"],
  ["bookings", "update", "Update bookings"],
  ["payments", "read", "View payments"],
  ["payments", "manage", "Manage payments"],
  ["payments", "verify", "Verify payments"],
  ["payments", "reject", "Reject payments"],
  ["organizations", "read", "View organizations"],
  ["organizations", "manage", "Manage organizations"],
  ["transport", "read", "View transportation"],
  ["transport", "manage", "Manage transportation"],
  ["accommodation", "read", "View accommodation"],
  ["accommodation", "manage", "Manage accommodation"],
  ["reports", "read", "View reports and analytics"],
  ["reports", "export", "Export reports"],
  ["system_settings", "read", "View system settings"],
  ["system_settings", "manage", "Manage system settings"],
  ["audit_logs", "read", "View audit logs"],
  ["backups", "read", "View backup records"],
  ["backups", "create", "Create backup requests"],
  ["notifications", "read", "View notifications"],
];

async function parseResponse(response) {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.message || `Request failed (${response.status}).`);
  }
  return body;
}

export default function SuperAdminAccountManagement() {
  const [users, setUsers] = useState([]);
  const [selectedAdminId, setSelectedAdminId] = useState("");
  const [permissions, setPermissions] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const admins = useMemo(
    () => users.filter((user) => user.role === "admin"),
    [users],
  );
  const selectedAdmin = admins.find((user) => user.id === selectedAdminId);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin", {
        method: "GET",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      const data = await parseResponse(response);
      const list = Array.isArray(data.users) ? data.users : [];
      setUsers(list);
      setSelectedAdminId((current) =>
        list.some((user) => user.id === current && user.role === "admin")
          ? current
          : (list.find((user) => user.role === "admin")?.id || ""),
      );
    } catch (err) {
      setError(err.message || "Unable to load administrator accounts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const grants = selectedAdmin?.adminPermissionGrants || [];
    const next = {};
    for (const [resource, action] of ADMIN_PERMISSION_OPTIONS) {
      const grant = grants.find(
        (item) => item.resource === resource && item.action === action,
      );
      next[`${resource}:${action}`] = grant?.granted === true ? "allow" : "deny";
    }
    setPermissions(next);
  }, [selectedAdminId, users]);

  function setPermission(key, value) {
    setPermissions((current) => ({ ...current, [key]: value }));
  }

  async function savePermissions() {
    if (!selectedAdminId || saving) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const payload = {
        action: "replace_admin_permissions",
        userId: selectedAdminId,
        permissions: ADMIN_PERMISSION_OPTIONS.map(([resource, action]) => ({
          resource,
          action,
          granted: permissions[`${resource}:${action}`] === "allow",
        })),
      };
      const response = await fetch("/api/admin", {
        method: "PATCH",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });
      await parseResponse(response);
      setNotice(`Permissions saved for ${selectedAdmin?.name || selectedAdmin?.email}.`);
      await load();
    } catch (err) {
      setError(err.message || "Unable to save administrator permissions.");
    } finally {
      setSaving(false);
    }
  }

  const groups = [
    ["User and staff management", ["users", "staff", "roles"]],
    ["Platform operations", ["destinations", "bookings", "payments", "organizations"]],
    ["Services", ["transport", "accommodation"]],
    ["Oversight and security", ["reports", "system_settings", "audit_logs", "backups", "notifications"]],
  ];

  return (
    <section className="container section">
      <header className="section-heading">
        <p className="eyebrow">Super Administrator</p>
        <h1>Admin account management</h1>
        <p>Select an ADMIN account and assign its exact module permissions. Denied permissions are blocked by the backend.</p>
      </header>

      {error && <p className="error-message" role="alert">{error}</p>}
      {notice && <p role="status" aria-live="polite">{notice}</p>}

      {loading ? <p role="status">Loading administrator accounts…</p> : (
        <>
          <div className="form-card">
            <label className="form-field">
              <span>Select administrator account</span>
              <select value={selectedAdminId} onChange={(event) => setSelectedAdminId(event.target.value)}>
                <option value="">Choose an ADMIN account</option>
                {admins.map((admin) => (
                  <option key={admin.id} value={admin.id}>{admin.name || admin.email} — {admin.email}</option>
                ))}
              </select>
            </label>
            {!admins.length && <p>No ADMIN accounts were found. Super Admin and Organization Admin accounts are intentionally excluded.</p>}
          </div>

          {selectedAdmin && (
            <>
              <div className="form-card">
                <h2>{selectedAdmin.name || "Administrator"}</h2>
                <p>{selectedAdmin.email}</p>
                <p><strong>Role:</strong> ADMIN</p>
                <p>Choose Allow or Deny for every permission. Only explicitly allowed permissions are available to this administrator.</p>
              </div>

              {groups.map(([groupName, resources]) => (
                <section className="form-card" key={groupName}>
                  <h2>{groupName}</h2>
                  <div className="table-scroll">
                    <table>
                      <thead><tr><th>Permission</th><th>Access</th></tr></thead>
                      <tbody>
                        {ADMIN_PERMISSION_OPTIONS.filter(([resource]) => resources.includes(resource)).map(([resource, action, label]) => {
                          const key = `${resource}:${action}`;
                          return (
                            <tr key={key}>
                              <td>{label}</td>
                              <td>
                                <select aria-label={`${label} permission`} value={permissions[key] || "deny"} onChange={(event) => setPermission(key, event.target.value)}>
                                  <option value="allow">Allow</option>
                                  <option value="deny">Deny</option>
                                </select>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              ))}

              <button className="button" type="button" onClick={savePermissions} disabled={saving}>
                {saving ? "Saving permissions…" : "Save administrator permissions"}
              </button>
            </>
          )}
          <button className="button button-secondary" type="button" onClick={load} disabled={loading || saving}>Refresh accounts</button>
        </>
      )}
    </section>
  );
}
