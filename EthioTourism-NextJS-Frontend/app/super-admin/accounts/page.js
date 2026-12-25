import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getBackendCurrentUser } from "@/lib/backend-api";
import SuperAdminAccountManagement from "@/components/SuperAdminAccountManagement";

export const metadata = {
  title: "Admin Account Permissions | EthioTourism",
  robots: { index: false, follow: false },
};

export default async function SuperAdminAccountsPage() {
  await connection();
  const user = await getBackendCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "super_admin") redirect("/admin");

  return (
    <main className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-header">
          <h2>Super Admin</h2>
          <p>Platform access control</p>
        </div>
        <nav className="admin-sidebar-nav" aria-label="Super administrator navigation">
          <a className="admin-nav-link" href="/admin">Dashboard</a>
          <a className="admin-nav-link" href="/super-admin/accounts" aria-current="page">Admin account permissions</a>
        </nav>
      </aside>
      <section className="admin-main">
        <SuperAdminAccountManagement />
      </section>
    </main>
  );
}
