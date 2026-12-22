import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getBackendCurrentUser } from "@/lib/backend-api";
import { hasPermission } from "@/lib/permissions";
import BackupManager from "@/components/BackupManager";

export const metadata = {
  title: "Database Backups | EthioTourism",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminBackupsPage() {
  await connection();

  const user = await getBackendCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (!["admin", "super_admin"].includes(user.role)) {
    redirect("/");
  }

  if (!hasPermission(user, "backups:read")) {
    redirect("/admin");
  }

  const canCreate = hasPermission(user, "backups:create");

  return (
    <main className="admin-layout">
      <section className="admin-main">
        <header style={{ marginBottom: "1.5rem" }}>
          <Link href="/admin">Back to Admin Dashboard</Link>
          <h1>Database Backups</h1>
          <p>
            Create, review, and download PostgreSQL database backup archives.
          </p>
        </header>

        <BackupManager canCreate={canCreate} />
      </section>
    </main>
  );
}