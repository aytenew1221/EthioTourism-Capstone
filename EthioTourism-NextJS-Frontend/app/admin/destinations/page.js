import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getBackendCurrentUser } from "@/lib/backend-api";
import { ADMIN_ROLES, hasPermission } from "@/lib/permissions";
import DestinationManager from "@/components/DestinationManager";

export const metadata = {
  title: "Destination Management | EthioTourism",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminDestinationsPage() {
  await connection();

  const user = await getBackendCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const canReadDestinations =
    hasPermission(user, "destinations:read") ||
    hasPermission(user, "destinations:manage");

  if (!canReadDestinations) {
    redirect("/");
  }

  const canManageDestinations = hasPermission(
    user,
    "destinations:manage",
  );

  const canPublishDestinations =
    canManageDestinations &&
    (user.role === "super_admin" || user.role === "admin");

  const isSupportedRole =
    ADMIN_ROLES.includes(user.role) ||
    user.role === "destination_manager" ||
    user.role === "tourism_manager";

  if (!isSupportedRole) {
    redirect("/");
  }

  return (
    <main className="section container">
      <p className="eyebrow">DESTINATION OPERATIONS</p>

      <h1>Destination management</h1>

      <p>
        Add and manage destination records within your assigned permissions
        and organization scope.
      </p>

      <DestinationManager
        role={user.role}
        organizations={user.ownedOrganizations || []}
        organizationId={user.organizationId || ""}
        canManage={canManageDestinations}
        canPublish={canPublishDestinations}
      />
    </main>
  );
}
