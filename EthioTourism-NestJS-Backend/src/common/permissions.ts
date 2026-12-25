import { ROLE_PERMISSIONS, STAFF_ROLES } from "./roles";

type PermissionGrant = {
  resource: string;
  action: string;
  granted: boolean;
};

type PermissionUser = {
  role?: string;
  organizationId?: string | null;
  ownedOrganizationIds?: string[];
  ownedOrganizations?: Array<{ id: string }>;
  permissionGrants?: PermissionGrant[];
  adminPermissionGrants?: PermissionGrant[];
};

/**
 * Platform-level administrator roles.
 */
export const ADMIN_ROLES = [
  "super_admin",
  "admin",
  "organization_admin",
] as const;

/**
 * True when the account belongs to one of the three
 * platform administrator roles.
 */
export function isAdministrator(
  user: PermissionUser | null | undefined,
): boolean {
  return (
    !!user && ADMIN_ROLES.includes(user.role as (typeof ADMIN_ROLES)[number])
  );
}

/**
 * Verify that the authenticated user actually owns
 * the requested organization.
 *
 * Uses organization ownership loaded from the database.
 * Never trusts an organization ID supplied by the request.
 */
export function isOrganizationOwner(
  user: PermissionUser | null | undefined,
  organizationId: string | null | undefined,
): boolean {
  if (!user || !organizationId) return false;

  const ownedIds = Array.isArray(user.ownedOrganizationIds)
    ? user.ownedOrganizationIds
    : [];

  const ownedOrganizations = Array.isArray(user.ownedOrganizations)
    ? user.ownedOrganizations
    : [];

  return (
    ownedIds.includes(organizationId) ||
    ownedOrganizations.some(
      (organization) => organization.id === organizationId,
    )
  );
}

/**
 * Check administrator permissions.
 *
 * SUPER_ADMIN: unrestricted platform access.
 * ADMIN: only explicitly granted permissions.
 * ORGANIZATION_ADMIN: organization-level defaults.
 *
 * IMPORTANT:
 * Controllers must separately enforce organization ownership
 * for ORGANIZATION_ADMIN operations.
 */
export function hasAdminPermission(
  user: PermissionUser | null | undefined,
  permission: string,
): boolean {
  if (!user?.role || !permission) return false;

  if (user.role === "super_admin") return true;

  if (user.role !== "admin" && user.role !== "organization_admin") {
    return false;
  }

  const [resource, action] = permission.split(":");

  if (!resource || !action || permission.split(":").length !== 2) {
    return false;
  }

  const grants = Array.isArray(user.adminPermissionGrants)
    ? user.adminPermissionGrants
    : [];

  const explicitGrant = grants.find(
    (grant) => grant.resource === resource && grant.action === action,
  );

  // Explicit grants override defaults, including explicit denial.
  if (explicitGrant) {
    return explicitGrant.granted === true;
  }

  // ADMIN receives no permissions unless explicitly granted.
  if (user.role === "admin") {
    return false;
  }

  // ORGANIZATION_ADMIN receives these defaults,
  // but controllers must still enforce organization ownership.
  const organizationAdminDefaults = [
    "destinations:read",
    "destinations:manage",
    "bookings:read",
    "bookings:manage",
    "bookings:approve",
    "bookings:cancel",
    "bookings:update",
    "payments:read",
    "payments:verify",
    "payments:reject",
    "organizations:read",
    "transport:read",
    "transport:manage",
    "accommodation:read",
    "accommodation:manage",
    "reports:read",
    "staff:read",
    "staff:create",
    "staff:manage",
  ];

  return organizationAdminDefaults.includes(permission);
}

/**
 * Keep specialist staff and customer permissions separate
 * from platform administrator grants.
 */
export function hasLegacyPermission(
  user: PermissionUser | null | undefined,
  permission: string,
): boolean {
  if (!user?.role || !permission) return false;

  // Administrator permissions must use hasAdminPermission().
  if (isAdministrator(user)) {
    return false;
  }

  const [resource, action] = permission.split(":");

  if (!resource || !action || permission.split(":").length !== 2) {
    return false;
  }

  const grants = Array.isArray(user.permissionGrants)
    ? user.permissionGrants
    : [];

  const explicitGrant = grants.find(
    (grant) => grant.resource === resource && grant.action === action,
  );

  if (explicitGrant) {
    return explicitGrant.granted === true;
  }

  const defaults = ROLE_PERMISSIONS[user.role] || [];

  return defaults.includes("*") || defaults.includes(permission);
}

/**
 * Identify specialist staff roles.
 * Administrator roles are deliberately excluded.
 */
export function isStaffRole(role: string | undefined): boolean {
  return !!role && STAFF_ROLES.includes(role);
}

