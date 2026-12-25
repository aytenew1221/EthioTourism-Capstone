import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";

import { getBackendCurrentUser } from "@/lib/backend-api";
import { ADMIN_ROLES, STAFF_ROLES, hasPermission } from "@/lib/permissions";


import StaffWorkspace from "@/components/StaffWorkspace";

export const metadata = {
  title: "Staff workspace",
  robots: {
    index: false,
    follow: false,
  },
};

const LEGACY_STAFF_ROLES = ["staff", "reception"];

const ALLOWED_STAFF_ROLES = [
  ...LEGACY_STAFF_ROLES,
  ...STAFF_ROLES,
  ...ADMIN_ROLES,
];

function StaffLoading() {
  return (
    <section className="section container">
      <p className="eyebrow">OPERATIONS</p>

      <h1>Loading staff workspace...</h1>

      <p role="status" aria-live="polite">
        Verifying your account and permissions.
      </p>
    </section>
  );
}

async function StaffContent() {
  await connection();

  const user = await getBackendCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (!ALLOWED_STAFF_ROLES.includes(user.role)) {
    redirect("/dashboard");
  }

  // NestJS validates staff employment state as part of the authenticated session.
  if (!ADMIN_ROLES.includes(user.role) && STAFF_ROLES.includes(user.role)) {
    if (!user.staffProfile || String(user.staffProfile.employmentStatus).toLowerCase() !== "active" || String(user.staffProfile.employmentVerificationStatus).toLowerCase() !== "approved") {
      redirect("/dashboard");
    }
  }

  // Booking permissions.
  const canViewBookings = hasPermission(user, "bookings:read");

  const canCreateBookings = hasPermission(user, "bookings:create");

  const canUpdateBookings = hasPermission(user, "bookings:update");

  const canManageBookings = hasPermission(user, "bookings:manage");

  // Payment permissions.
  const canViewPayments = hasPermission(user, "payments:read");

  const canVerifyPayments = hasPermission(user, "payments:verify");

  const canRejectPayments = hasPermission(user, "payments:reject");

  const canReconcilePayments = hasPermission(user, "payments:reconcile");

  const canReviewPayments =
    canViewPayments && (canVerifyPayments || canRejectPayments);

  // This flag controls access to the existing FAIDA ID workflow.
  const canRegisterFaidaId = canVerifyPayments || canRejectPayments;

  // Transport permissions.
  const canViewTransport = hasPermission(user, "transport:read");

  const canManageTransport = hasPermission(user, "transport:manage");

  const canBookTransport = hasPermission(user, "transport:book");

  // Accommodation permissions.
  const canViewAccommodation = hasPermission(user, "accommodation:read");

  const canManageAccommodation = hasPermission(user, "accommodation:manage");

  // Tour guide and trip assignment permissions.
  const canViewAssignedTrips = hasPermission(user, "assigned_trips:read");

  const canUpdateAssignedTrips = hasPermission(user, "assigned_trips:update");

  const canManageAssignedTrips = hasPermission(user, "assigned_trips:manage");

  // Destination and customer permissions.
  const canViewDestinations = hasPermission(user, "destinations:read");

  const canManageDestinations = hasPermission(user, "destinations:manage");

  const canViewCustomers = hasPermission(user, "customers:read");

  const canSupportCustomers = hasPermission(user, "customers:support");

  // Organization, reporting, and staff permissions.
  const canViewOrganizations = hasPermission(user, "organizations:read");

  const canViewReports = hasPermission(user, "reports:read");

  const canViewStaff = hasPermission(user, "staff:read");

  const canViewNotifications = hasPermission(user, "notifications:read");

  const capabilities = {
    // Existing workspace capabilities.
    canViewBookings,
    canCreateBookings,
    canUpdateBookings,
    canManageBookings,
    canReviewPayments,
    canRegisterFaidaId,
    canManageTransport,
    canManageAccommodation,

    // Additional role capabilities.
    canViewPayments,
    canVerifyPayments,
    canRejectPayments,
    canReconcilePayments,

    canViewTransport,
    canBookTransport,

    canViewAccommodation,

    canViewAssignedTrips,
    canUpdateAssignedTrips,
    canManageAssignedTrips,

    canViewDestinations,
    canManageDestinations,

    canViewCustomers,
    canSupportCustomers,

    canViewOrganizations,
    canViewReports,
    canViewStaff,
    canViewNotifications,
  };

  return (
    <section className="section container">
      <p className="eyebrow">OPERATIONS</p>

      <h1>Staff workspace</h1>

      <p>
        Welcome, {user.name}. Your workspace access is determined by your
        assigned role and administrator-managed permissions.
      </p>

      <p>
        <strong>Role:</strong> {user.role.replaceAll("_", " ")}
      </p>

      <StaffWorkspace
        staffUser={{
          id: user.id,
          name: user.name,
          role: user.role,
        }}
        capabilities={capabilities}
      />
    </section>
  );
}

export default function StaffPage() {
  return (
    <Suspense fallback={<StaffLoading />}>
      <StaffContent />
    </Suspense>
  );
}

