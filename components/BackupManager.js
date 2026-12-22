"use client";

import { useCallback, useEffect, useState } from "react";

function formatSize(value) {
  if (value === null || value === undefined) return "—";

  const bytes = Number(value);
  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  if (bytes < 1024) return `${bytes} bytes`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;

  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

export default function BackupManager({ canCreate }) {
  const [backups, setBackups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const response = await fetch("/api/admin/backups", {
      method: "GET",
      cache: "no-store",
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data.message || data.error || "Unable to load database backup history."
      );
    }

    setBackups(Array.isArray(data.backups) ? data.backups : []);
  }, []);

  useEffect(() => {
    let mounted = true;

    async function loadHistory() {
      try {
        await load();
      } catch (err) {
        if (mounted) setError(err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadHistory();

    return () => {
      mounted = false;
    };
  }, [load]);

  async function createBackup() {
    const confirmed = window.confirm(
      "Create a real PostgreSQL database backup now?\n\n" +
      "The backup will be stored in the configured local backup directory. " +
      "This operation does not restore or delete database data."
    );

    if (!confirmed) return;

    setBusy(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/admin/backups", {
        method: "POST",
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || data.error || "Database backup creation failed."
        );
      }

      setMessage(data.message || "Database backup created successfully.");
      await load();
    } catch (err) {
      setError(err.message || "Database backup creation failed.");

      try {
        await load();
      } catch {
        // Keep the original backup operation error visible.
      }
    } finally {
      setBusy(false);
    }
  }

  async function refreshHistory() {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section style={{ display: "grid", gap: "1.25rem" }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: "0.75rem",
        }}
      >
        {canCreate && (
          <button
            type="button"
            className="button"
            onClick={createBackup}
            disabled={busy}
          >
            {busy ? "Creating database backup..." : "Create database backup"}
          </button>
        )}

        <button
          type="button"
          className="button"
          onClick={refreshHistory}
          disabled={loading || busy}
        >
          Refresh history
        </button>
      </div>

      {message && (
        <p role="status" style={{ color: "green" }}>
          {message}
        </p>
      )}

      {error && (
        <p role="alert" style={{ color: "crimson" }}>
          {error}
        </p>
      )}

      <div>
        <h2>Database backup history</h2>
        <p>
          Completed backups can be downloaded. Failed operations are shown
          with their status so administrators can investigate them.
        </p>
      </div>

      {loading ? (
        <p>Loading backup history...</p>
      ) : backups.length === 0 ? (
        <p>No database backup records found.</p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              minWidth: "760px",
            }}
          >
            <thead>
              <tr>
                <th align="left">Started</th>
                <th align="left">Completed</th>
                <th align="left">Status</th>
                <th align="right">Size</th>
                <th align="left">Encryption</th>
                <th align="left">SHA-256 checksum</th>
                <th align="left">Download</th>
              </tr>
            </thead>
            <tbody>
              {backups.map((item) => (
                <tr key={item.id}>
                  <td>{formatDate(item.startedAt)}</td>
                  <td>{formatDate(item.completedAt)}</td>
                  <td>{item.status}</td>
                  <td align="right">{formatSize(item.sizeBytes)}</td>
                  <td>{item.encrypted ? "Encrypted" : "Not encrypted"}</td>
                  <td>
                    <code
                      style={{
                        display: "inline-block",
                        maxWidth: "220px",
                        overflowWrap: "anywhere",
                        fontSize: "0.75rem",
                      }}
                    >
                      {item.checksumSha256 || item.errorCode || "—"}
                    </code>
                  </td>
                  <td>
                    {item.status === "completed" ? (
                      <a
                        href={`/api/admin/backups/${encodeURIComponent(item.id)}/download`}
                        download
                      >
                        Download
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div
        style={{
          padding: "1rem",
          border: "1px solid var(--line)",
          borderRadius: "10px",
        }}
      >
        <strong>Backup storage and safety</strong>
        <ul>
          <li>Backups are stored on the backend computer.</li>
          <li>Backup archives are currently not encrypted.</li>
          <li>Keep the backup directory private and protected.</li>
          <li>Restore functionality is not enabled.</li>
          <li>Download and verify a backup before considering a recovery procedure.</li>
        </ul>
      </div>
    </section>
  );
}