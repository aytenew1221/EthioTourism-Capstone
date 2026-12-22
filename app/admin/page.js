import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getBackendCurrentUser } from "@/lib/backend-api";
import AdminDashboard from "@/components/AdminDashboard";
import { hasPermission } from "@/lib/permissions";

export const metadata = {
  title: "Admin Dashboard | EthioTourism",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminPage() {
  await connection();

  const user = await getBackendCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (!["admin", "super_admin", "organization_admin"].includes(user.role)) {
    redirect("/");
  }

  const capabilities = {
    isOrganizationAdmin: user.role === "organization_admin",
    canReadUsers: hasPermission(user, "users:read"),
    canManageUsers: hasPermission(user, "users:manage"),
    canReadStaff: hasPermission(user, "staff:read"),
    canCreateStaff: hasPermission(user, "staff:create"),
    canManageStaff: hasPermission(user, "staff:manage"),
    canReadOrganizations: hasPermission(user, "organizations:read"),
    canManageOrganizations: hasPermission(user, "organizations:manage"),
    canReadDestinations: hasPermission(user, "destinations:read"),
    canManageDestinations: hasPermission(user, "destinations:manage"),
    canReadBookings: hasPermission(user, "bookings:read"),
    canReadPayments: hasPermission(user, "payments:read"),
    canVerifyPayments: hasPermission(user, "payments:verify"),
    canRejectPayments: hasPermission(user, "payments:reject"),
    canReadNotifications: hasPermission(user, "notifications:read"),
    canReadBackups: hasPermission(user, "backups:read"),
    canCreateBackups: hasPermission(user, "backups:create"),
  };

  const canAccessStaffWorkspace =
    capabilities.canReadStaff ||
    capabilities.canCreateStaff ||
    capabilities.canManageStaff;

  return (
    <main className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-header">
          <h2>Admin Panel</h2>
          <p>EthioTourism Management</p>
        </div>

        <nav className="admin-sidebar-nav" aria-label="Admin navigation">
          <Link className="admin-nav-link" href="/admin">
            <span aria-hidden="true">*</span>
            Dashboard
          </Link>

          {user.role === "super_admin" && (
            <Link className="admin-nav-link" href="/super-admin/accounts">
              <span aria-hidden="true">*</span>
              Admin account permissions
            </Link>
          )}

          {(capabilities.canReadDestinations ||
            capabilities.canManageDestinations) && (
            <Link className="admin-nav-link" href="/admin/destinations">
              <span aria-hidden="true">*</span>
              Manage destinations
            </Link>
          )}

          {capabilities.canReadOrganizations && (
            <Link className="admin-nav-link" href="/admin/organizations">
              <span aria-hidden="true">*</span>
              Organizations and accounts
            </Link>
          )}

          {canAccessStaffWorkspace && (
            <Link className="admin-nav-link" href="/staff">
              <span aria-hidden="true">*</span>
              Staff workspace
            </Link>
          )}

          {capabilities.canReadBackups && (
            <Link className="admin-nav-link" href="/admin/backups">
              <span aria-hidden="true">*</span>
              Backup requests
            </Link>
          )}

          {capabilities.canReadNotifications && (
            <Link className="admin-nav-link" href="/notifications">
              <span aria-hidden="true">*</span>
              Notifications
            </Link>
          )}

          {(capabilities.canReadUsers ||
            capabilities.canCreateStaff ||
            capabilities.canManageStaff ||
            capabilities.canManageUsers ||
            capabilities.canReadPayments) && (
            <div className="admin-sidebar-divider" />
          )}

          {capabilities.canCreateStaff && (
            <a className="admin-nav-link" href="#create-staff">
              <span aria-hidden="true">*</span>
              Create staff account
            </a>
          )}

          {(capabilities.canReadStaff || capabilities.canManageStaff) && (
            <a className="admin-nav-link" href="#staff-management">
              <span aria-hidden="true">*</span>
              Staff accounts, roles and permissions
            </a>
          )}

          {(capabilities.canReadUsers || capabilities.canManageUsers) && (
            <a className="admin-nav-link" href="#customer-management">
              <span aria-hidden="true">*</span>
              Customer account management
            </a>
          )}

          {capabilities.canReadPayments && (
            <a className="admin-nav-link" href="#payment-requests">
              <span aria-hidden="true">*</span>
              Payment requests
            </a>
          )}
        </nav>
      </aside>

      <section className="admin-main" id="admin-dashboard">
        <header className="admin-page-header">
          <div>
            <p className="admin-eyebrow">Administration</p>
            <h1>Admin Dashboard</h1>
            <p>
              Welcome, {user.name || user.email}. Manage the tourism
              platform from one place.
            </p>
          </div>
        </header>

        <AdminDashboard {...capabilities} />
      </section>
    </main>
  );
}

