export const STAFF_ROLES = [
  'tourism_manager',
  'receptionist',
  'tour_guide',
  'finance_officer',
  'customer_support',
  'destination_manager',
  'marketing_officer',
  'transport_coordinator',
  'accommodation_officer',
];

export const ADMIN_ROLES = [
  'super_admin',
  'admin',
  'organization_admin',
];

const ORGANIZATION_ADMIN_DEFAULTS = [
  'destinations:read',
  'destinations:manage',
  'bookings:read',
  'bookings:manage',
  'bookings:approve',
  'bookings:cancel',
  'bookings:update',
  'payments:read',
  'payments:verify',
  'payments:reject',
  'organizations:read',
  'transport:read',
  'transport:manage',
  'accommodation:read',
  'accommodation:manage',
  'reports:read',
  'staff:read',
  'staff:create',
  'staff:manage',
];

const DEFAULTS = {
  staff: ['bookings:read'],
  reception: ['bookings:read', 'bookings:create'],
  tourism_manager: ['bookings:read','bookings:create','bookings:update','bookings:manage','payments:read','customers:read','destinations:read','destinations:manage','transport:read','transport:manage','transport:book','accommodation:read','accommodation:manage','reports:read','reports:operations','reports:finance','reports:transport','reports:accommodation','staff:read','organizations:read','notifications:read'],
  receptionist: ['bookings:read','bookings:create','bookings:update','payments:read','customers:read','customers:create','customers:update','destinations:read','transport:read','transport:book','accommodation:read','notifications:read'],
  tour_guide: ['assigned_trips:read','assigned_trips:update','itineraries:read','itineraries:update','destinations:read','customers:read','notifications:read'],
  finance_officer: ['payments:read','payments:verify','payments:reject','payments:reconcile','receiving_accounts:read','organizations:read','reports:read','reports:finance'],
  customer_support: ['bookings:read','bookings:support','payments:read','customers:read','customers:support','destinations:read','notifications:read'],
  destination_manager: ['destinations:read','destinations:manage','attractions:read','attractions:manage','monasteries:read','monasteries:manage','organizations:read','reports:read','reports:destinations'],
  marketing_officer: ['destinations:read','promotions:read','promotions:manage','campaigns:read','campaigns:manage','reports:read','reports:marketing'],
  transport_coordinator: ['transport:read','transport:manage','transport:book','vehicles:read','vehicles:manage','drivers:read','drivers:manage','reports:read','reports:transport'],
  accommodation_officer: ['accommodation:read','accommodation:manage','hotels:read','hotels:manage','room_availability:read','room_availability:manage','reports:read','reports:accommodation'],
  customer: ['own_records:read','own_records:manage','own_bookings:read','own_bookings:create','own_bookings:cancel','own_payments:read','own_payments:submit','own_favorites:manage'],
};

export function isAdministrator(user) {
  return Boolean(user && ADMIN_ROLES.includes(user.role));
}

export function hasPermission(user, permission) {
  if (!user || !permission) return false;

  if (user.role === 'super_admin') return true;

  const [resource, action] = permission.split(':');

  if (!resource || !action || permission.split(':').length !== 2) {
    return false;
  }

  if (user.role === 'admin' || user.role === 'organization_admin') {
    const grants = Array.isArray(user.adminPermissionGrants)
      ? user.adminPermissionGrants
      : [];

    const explicit = grants.find(
      (grant) =>
        grant.resource === resource &&
        grant.action === action,
    );

    if (explicit) return explicit.granted === true;

    if (user.role === 'admin') return false;

    return ORGANIZATION_ADMIN_DEFAULTS.includes(permission);
  }

  const grants = Array.isArray(user.permissionGrants)
    ? user.permissionGrants
    : [];

  const explicit = grants.find(
    (grant) =>
      grant.resource === resource &&
      grant.action === action,
  );

  if (explicit) return explicit.granted === true;

  const defaults = DEFAULTS[user.role] || [];

  return defaults.includes('*') || defaults.includes(permission);
}
