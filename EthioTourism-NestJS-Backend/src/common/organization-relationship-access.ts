const ADMIN_ROLES = ["super_admin", "admin", "organization_admin"];

export async function getOrganizationIdsForPermission(
  prisma: any,
  actor: any,
  permission: string,
): Promise<string[]> {
  if (
    !actor?.organizationId ||
    ADMIN_ROLES.includes(actor.role)
  ) {
    return [];
  }

  const relationships =
    await prisma.organizationRelationship.findMany({
      where: {
        receiverId: actor.organizationId,
        status: "approved",
        scope: { has: permission },
        initiator: { status: "approved" },
        receiver: { status: "approved" },
      },
      select: { initiatorId: true },
    });

  return Array.from(
    new Set([
      actor.organizationId,
      ...relationships.map((item: any) => item.initiatorId),
    ]),
  );
}

export async function hasOrganizationRelationshipAccess(
  prisma: any,
  actor: any,
  sourceOrganizationId: string,
  permission: string,
): Promise<boolean> {
  if (
    !actor?.organizationId ||
    !sourceOrganizationId ||
    ADMIN_ROLES.includes(actor.role)
  ) {
    return false;
  }

  if (actor.organizationId === sourceOrganizationId) {
    return true;
  }

  const relationship =
    await prisma.organizationRelationship.findFirst({
      where: {
        initiatorId: sourceOrganizationId,
        receiverId: actor.organizationId,
        status: "approved",
        scope: { has: permission },
        initiator: { status: "approved" },
        receiver: { status: "approved" },
      },
      select: { id: true },
    });

  return Boolean(relationship);
}