import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getBackendCurrentUser } from "@/lib/backend-api";
import { ADMIN_ROLES, hasPermission } from "@/lib/permissions";
import RelationshipsClient from "./RelationshipsClient";

export const metadata = {
  title: "Organization Relationships | EthioTourism",
  robots: { index: false, follow: false },
};

export default async function OrganizationRelationshipsPage() {
  await connection();

  const user = await getBackendCurrentUser();

  if (!user) redirect("/login");
  if (!ADMIN_ROLES.includes(user.role)) redirect("/");
  if (!hasPermission(user, "organizations:read")) redirect("/");

  return (
    <RelationshipsClient
      role={user.role}
      ownedOrganizationIds={user.ownedOrganizationIds || []}
      canManageOrganizations={hasPermission(user, "organizations:manage")}
    />
  );
}
