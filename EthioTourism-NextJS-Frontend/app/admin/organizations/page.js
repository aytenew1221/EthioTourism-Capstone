import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getBackendCurrentUser } from "@/lib/backend-api";
import { ADMIN_ROLES, hasPermission } from "@/lib/permissions";
import OrganizationsClient from "./OrganizationsClient";

export const metadata = {
  title: "Organization Management | EthioTourism",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function OrganizationsPage() {
  await connection();

  const user = await getBackendCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (!ADMIN_ROLES.includes(user.role)) {
    redirect("/");
  }

  const canReadOrganizations = hasPermission(user, "organizations:read");

  if (!canReadOrganizations) {
    redirect("/");
  }

  return (
    <OrganizationsClient
      role={user.role}
      ownedOrganizationIds={user.ownedOrganizationIds || []}
      canManageOrganizations={hasPermission(user, "organizations:manage")}
      canVerifyPayments={hasPermission(user, "payments:verify")}
      canManagePayments={hasPermission(user, "payments:manage")}
      canViewAuditLogs={
        user.role === "super_admin" ||
        hasPermission(user, "audit_logs:read")
      }
    />
  );
}
