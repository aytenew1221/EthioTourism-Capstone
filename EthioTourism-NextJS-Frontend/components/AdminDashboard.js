"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const EMPTY_DATA = {
  users: [],
  bookings: [],
  payments: [],
  organizations: [],
  organizationUnits: [],
  pendingStaffAppointments: [],
};

const STAFF_ROLES = [
  { value: "tourism_manager", label: "Tourism Manager" },
  { value: "receptionist", label: "Receptionist" },
  { value: "tour_guide", label: "Tour Guide" },
  { value: "finance_officer", label: "Finance Officer" },
  { value: "customer_support", label: "Customer Support Officer" },
  { value: "destination_manager", label: "Destination Manager" },
  { value: "marketing_officer", label: "Marketing Officer" },
  { value: "transport_coordinator", label: "Transport Coordinator" },
  { value: "accommodation_officer", label: "Accommodation Officer" },
];

const LEGACY_STAFF_ROLES = [
  { value: "staff", label: "Legacy Staff" },
  { value: "reception", label: "Legacy Reception" },
];

const STAFF_ROLE_VALUES = STAFF_ROLES.map((role) => role.value);

const STAFF_PERMISSION_OPTIONS = [
  // Bookings
  ["bookings", "read", "View bookings"],
  ["bookings", "create", "Create bookings"],
  ["bookings", "update", "Update bookings"],
  ["bookings", "approve", "Approve bookings"],
  ["bookings", "cancel", "Cancel bookings"],
  ["bookings", "manage", "Manage booking operations"],
  ["bookings", "support", "Support booking requests"],

  // Payments
  ["payments", "read", "View payments"],
  ["payments", "submit", "Submit payment records"],
  ["payments", "verify", "Verify payments"],
  ["payments", "reject", "Reject payments"],
  ["payments", "reconcile", "Reconcile payments"],
  ["payments", "refund", "Manage refunds"],

  // Transport
  ["transport", "read", "View transport operations"],
  ["transport", "book", "Book transport"],
  ["transport", "manage", "Manage transport operations"],
  ["vehicles", "read", "View vehicles"],
  ["vehicles", "manage", "Manage vehicles"],
  ["drivers", "read", "View drivers"],
  ["drivers", "manage", "Manage drivers"],
  ["transport_pricing", "read", "View transport pricing"],
  ["transport_pricing", "manage", "Manage transport pricing"],
  ["transport_assignments", "read", "View transport assignments"],
  ["transport_assignments", "assign", "Assign transport"],
  ["maintenance", "read", "View vehicle maintenance"],
  ["maintenance", "manage", "Manage vehicle maintenance"],
  ["assigned_trips", "read", "View assigned trips"],
  ["assigned_trips", "update", "Update assigned trips"],
  ["assigned_trips", "manage", "Manage assigned trips"],
  ["itineraries", "read", "View itineraries"],
  ["itineraries", "update", "Update itineraries"],

  // Accommodation
  ["properties", "read", "View accommodation properties"],
  ["properties", "manage", "Manage accommodation properties"],
  ["rooms", "read", "View rooms"],
  ["rooms", "manage", "Manage rooms"],
  ["room_availability", "read", "View room availability"],
  ["room_availability", "manage", "Manage room availability"],
  ["hotels", "read", "View hotels"],
  ["hotels", "manage", "Manage hotels"],
  ["accommodation_reservations", "read", "View accommodation reservations"],
  ["accommodation_reservations", "create", "Create accommodation reservations"],
  ["accommodation_reservations", "update", "Update accommodation reservations"],
  ["accommodation_reservations", "cancel", "Cancel accommodation reservations"],

  // Destinations
  ["destinations", "read", "View destinations"],
  ["destinations", "create", "Create destinations"],
  ["destinations", "edit", "Edit destinations"],
  ["destinations", "manage", "Manage destinations"],
  ["attractions", "read", "View attractions"],
  ["attractions", "manage", "Manage attractions"],
  ["monasteries", "read", "View monasteries"],
  ["monasteries", "manage", "Manage monasteries"],
  ["promotions", "read", "View promotions"],
  ["promotions", "manage", "Manage promotions"],
  ["campaigns", "read", "View marketing campaigns"],
  ["campaigns", "manage", "Manage marketing campaigns"],
  ["destinations", "publish", "Publish destinations"],
  ["destinations", "archive", "Archive destinations"],
  ["destinations", "restore", "Restore destinations"],

  // Organizations
  ["organizations", "read", "View organizations"],
  ["organizations", "manage", "Manage organizations"],
  ["organization_verification", "review", "Review organization applications"],
  ["organization_evidence", "read", "View organization evidence"],
  ["organization_evidence", "review", "Review organization evidence"],
  ["receiving_accounts", "read", "View receiving accounts"],
  ["receiving_accounts", "verify", "Verify receiving accounts"],

  // Staff
  ["staff", "read", "View staff records"],
  ["staff", "create", "Create staff accounts"],
  ["staff", "edit", "Edit staff accounts"],
  ["staff", "deactivate", "Deactivate staff accounts"],
  ["staff", "assign", "Assign staff roles"],
  ["staff_permissions", "read", "View staff permissions"],
  ["staff_permissions", "assign", "Assign staff permissions"],

  // Reports
  ["reports", "read", "View reports"],
  ["reports", "operations", "View operational reports"],
  ["reports", "finance", "View financial reports"],
  ["reports", "transport", "View transport reports"],
  ["reports", "accommodation", "View accommodation reports"],
  ["reports", "destinations", "View destination reports"],
  ["reports", "marketing", "View marketing reports"],
  ["reports", "export", "Export reports"],

  // Customers
  ["customers", "read", "View customer profiles"],
  ["customers", "create", "Create customer records"],
  ["customers", "update", "Update customer records"],
  ["customers", "support", "Handle customer support"],
  ["customer_support", "read", "View customer support requests"],
  ["customer_support", "manage", "Manage customer support"],

  // System
  ["notifications", "read", "View notifications"],
  ["notifications", "manage", "Manage notifications"],
  ["audit_logs", "read", "View audit logs"],
  ["backups", "backup", "Create backups"],
  ["backups", "recover", "Recover backups"],
  ["system", "manage", "Manage system settings"],
];

const STAFF_ROLE_DEFAULT_PERMISSIONS = {
  tourism_manager: [
    "bookings:read", "bookings:create", "bookings:update", "bookings:manage",
    "payments:read", "customers:read", "destinations:read", "destinations:manage",
    "transport:read", "transport:manage", "transport:book", "accommodation:read",
    "accommodation:manage", "reports:read", "reports:operations", "reports:finance",
    "reports:transport", "reports:accommodation", "staff:read", "organizations:read",
    "notifications:read",
  ],
  receptionist: [
    "bookings:read", "bookings:create", "bookings:update", "payments:read",
    "customers:read", "customers:create", "customers:update", "destinations:read",
    "transport:read", "transport:book", "accommodation:read", "notifications:read",
  ],
  tour_guide: [
    "assigned_trips:read", "assigned_trips:update", "itineraries:read",
    "itineraries:update", "destinations:read", "customers:read", "notifications:read",
  ],
  finance_officer: [
    "payments:read", "payments:verify", "payments:reject", "payments:reconcile",
    "receiving_accounts:read", "organizations:read", "reports:read", "reports:finance",
  ],
  customer_support: [
    "bookings:read", "bookings:support", "payments:read", "customers:read",
    "customers:support", "destinations:read", "notifications:read",
  ],
  destination_manager: [
    "destinations:read", "destinations:manage", "attractions:read", "attractions:manage",
    "monasteries:read", "monasteries:manage", "organizations:read", "reports:read",
    "reports:destinations",
  ],
  marketing_officer: [
    "destinations:read", "promotions:read", "promotions:manage", "campaigns:read",
    "campaigns:manage", "reports:read", "reports:marketing",
  ],
  transport_coordinator: [
    "transport:read", "transport:manage", "transport:book", "vehicles:read",
    "vehicles:manage", "drivers:read", "drivers:manage", "reports:read",
    "reports:transport",
  ],
  accommodation_officer: [
    "accommodation:read", "accommodation:manage", "hotels:read", "hotels:manage",
    "room_availability:read", "room_availability:manage", "reports:read",
    "reports:accommodation",
  ],
  staff: ["bookings:read"],
  reception: ["bookings:read", "bookings:create"],
};

const ETB_FORMATTER = new Intl.NumberFormat("en-ET", {
  style: "currency",
  currency: "ETB",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatETB(value) {
  const amount = Number(value);

  if (!Number.isFinite(amount) || amount < 0) {
    return "ETB Ã¢â‚¬â€";
  }

  return ETB_FORMATTER.format(amount);
}

function isStaffRole(role) {
  return (
    STAFF_ROLE_VALUES.includes(role) || role === "staff" || role === "reception"
  );
}

function getRoleLabel(role) {
  const modernRole = STAFF_ROLES.find((item) => item.value === role);

  if (modernRole) return modernRole.label;

  const legacyRole = LEGACY_STAFF_ROLES.find((item) => item.value === role);

  if (legacyRole) return legacyRole.label;

  if (role === "super_admin") return "Super Administrator";
  if (role === "admin") return "Administrator";
  if (role === "organization_admin") return "Organization Administrator";
  if (role === "customer") return "Customer";

  return role || "Unknown";
}

function getStaffProfile(user) {
  return user?.staffProfile || null;
}

function getEmploymentStatus(user) {
  const profile = getStaffProfile(user);

  return (
    profile?.employmentStatus ||
    user?.employmentStatus ||
    "unknown"
  ).toLowerCase();
}

function getAccountStatus(user) {
  if (user?.deletedAt) return "deleted";
  return user?.isActive === false ? "inactive" : "active";
}

function getEmploymentVerificationStatus(user) {
  const profile = getStaffProfile(user);

  return (
    profile?.employmentVerificationStatus ||
    user?.employmentVerificationStatus ||
    "unknown"
  ).toLowerCase();
}

async function readResponse(response) {
  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(
      result.error ||
        result.message ||
        `Request failed with status ${response.status}.`,
    );
    error.status = response.status;
    throw error;
  }

  return result;
}

export default function AdminDashboard({
  canReadUsers = false,
  canManageUsers = false,
  canReadStaff = false,
  canCreateStaff = false,
  canManageStaff = false,
  canReadBookings = false,
  canReadPayments = false,
  canVerifyPayments = false,
  canRejectPayments = false,
  isOrganizationAdmin = false,
}) {
  const [data, setData] = useState(EMPTY_DATA);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyAction, setBusyAction] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [accountStatusFilter, setAccountStatusFilter] = useState("all");
  const [accountSearch, setAccountSearch] = useState("");
  const [passwordResetResult, setPasswordResetResult] = useState(null);
  const [copyPasswordStatus, setCopyPasswordStatus] = useState("");

  const [employmentFile, setEmploymentFile] = useState(null);

  const [selectedStaffPermissions, setSelectedStaffPermissions] = useState({});

  const [staffForm, setStaffForm] = useState({
    name: "",
    email: "",
    password: "",
    organizationUnitId: "",
    role: "",
    organizationId: "",
    department: "",
    phone: "",
    staffIdentifier: "",
  });

  const [editingStaffId, setEditingStaffId] = useState("");
  const editFormRef = useRef(null);
  const passwordResetDialogRef = useRef(null);
  const [editingStaffPermissions, setEditingStaffPermissions] = useState({});

  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    organizationId: "",
    department: "",
    phone: "",
    staffIdentifier: "",
  });

  const load = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const response = await fetch("/api/admin", {
        method: "GET",
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      });

      const result = await readResponse(response);

      if (
        !Array.isArray(result.users) ||
        !Array.isArray(result.bookings) ||
        !Array.isArray(result.payments) ||
        !Array.isArray(result.organizations) ||
        !Array.isArray(result.organizationUnits)
      ) {
        throw new Error("The admin API returned an invalid data format.");
      }

      setData({
        users: result.users,
        bookings: result.bookings,
        payments: result.payments,
        organizations: result.organizations,
        organizationUnits: result.organizationUnits,
        pendingStaffAppointments: [],
      });
    } catch (err) {
      if (err?.status === 401 || err?.status === 403) {
        setData(EMPTY_DATA);
      }

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load administration data.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Initial request after mount.
    load();
  }, [load]);

  useEffect(() => {
    if (!editingStaffId) return;

    editFormRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, [editingStaffId]);

  useEffect(() => {
    if (!passwordResetResult) return;

    passwordResetDialogRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [passwordResetResult]);

  async function adminAction(payload, successMessage) {
    if (busyAction) return false;

    setError("");
    setNotice("");

    const actionKey = `${payload.action}:${
      payload.userId || payload.paymentId || ""
    }`;

    setBusyAction(actionKey);

    try {
      const response = await fetch("/api/admin", {
        method: "PATCH",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });

      await readResponse(response);

      setNotice(successMessage);

      await load({ silent: true });

      return true;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "The requested action failed.",
      );

      return false;
    } finally {
      setBusyAction("");
    }
  }

  async function createStaff(event) {
    event.preventDefault();
    if (!canCreateStaff) return;

    if (isOrganizationAdmin && !staffForm.organizationId) {
      setError("Select your approved organization before creating a staff account.");
      return;
    }

    const phone = String(staffForm.phone || "").trim();
    const staffIdentifier = String(staffForm.staffIdentifier || "").trim();

    if (
      phone.length < 7 ||
      phone.length > 40 ||
      !/^[0-9+\s().-]+$/.test(phone)
    ) {
      setError("Enter a valid phone number (7–40 characters).");
      return;
    }

    if (staffIdentifier.length < 1 || staffIdentifier.length > 80) {
      setError("Enter a staff identifier (1–80 characters).");
      return;
    }

    if (!employmentFile) {
      setError(
        "Upload the employment letter before creating the staff account.",
      );
      return;
    }

    if (employmentFile.size > 3 * 1024 * 1024) {
      setError("Employment letter must not exceed 3 MB.");
      return;
    }

    if (
      !["application/pdf", "image/jpeg", "image/png"].includes(
        employmentFile.type,
      )
    ) {
      setError("Only PDF, JPG, and PNG employment letters are accepted.");
      return;
    }

    try {
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => {
          resolve(String(reader.result).split(",")[1] || "");
        };

        reader.onerror = () => {
          reject(new Error("Unable to read employment letter."));
        };

        reader.readAsDataURL(employmentFile);
      });

      const success = await adminAction(
        {
          action: "create_staff",
          ...staffForm,
          employmentLetter: {
            fileName: employmentFile.name,
            mimeType: employmentFile.type,
            base64,
          },
          permissions: Object.entries(selectedStaffPermissions)
            .filter(([, mode]) => mode === "allow" || mode === "deny")
            .map(([key, mode]) => {
              const [resource, action] = key.split(":");

              return {
                resource,
                action,
                granted: mode === "allow",
              };
            }),
        },
        "Staff account created and activated. No employment-letter approval is pending.",
      );

      if (success) {
        setSelectedStaffPermissions({});
        setStaffForm({
          name: "",
          email: "",
          password: "",
          organizationUnitId: "",
          role: "",
          organizationId: "",
          department: "",
          phone: "",
          staffIdentifier: "",
        });

        setEmploymentFile(null);

        const fileInput = document.getElementById("staff-employment-letter");

        if (fileInput) fileInput.value = "";
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to process the employment letter.",
      );
    }
  }

  function beginEditStaff(user) {
    const profile = getStaffProfile(user);

    setEditingStaffId(user.id);

    setEditingStaffPermissions(
      Object.fromEntries(
        (Array.isArray(user.staffPermissions) ? user.staffPermissions : []).map(
          (permission) => [
            `${permission.resource}:${permission.action}`,
            permission.granted ? "allow" : "deny",
          ],
        ),
      ),
    );

    setEditForm({
      name: user.name || "",
      email: user.email || "",
      organizationId: profile?.organizationId || "",
      department: profile?.department || "",
      phone: profile?.phone || "",
      staffIdentifier: profile?.employeeReference || "",
    });

    setError("");
    setNotice("");
  }

  function cancelEditStaff() {
    setEditingStaffId("");
    setEditingStaffPermissions({});

    setEditForm({
      name: "",
      email: "",
      organizationId: "",
      department: "",
      phone: "",
      staffIdentifier: "",
    });
  }

  async function saveStaffEdit(event) {
    event.preventDefault();
    if (!canManageStaff) return;

    if (!editingStaffId) return;

    const success = await adminAction(
      {
        action: "edit_staff",
        userId: editingStaffId,
        ...editForm,
      },
      "Staff account details updated successfully.",
    );

    if (success) {
      cancelEditStaff();
    }
  }

  async function saveStaffPermissions() {
    if (!canManageStaff || !editingStaffId) return;

    const permissions = Object.entries(editingStaffPermissions)
      .filter(([, mode]) => mode === "allow" || mode === "deny")
      .map(([key, mode]) => {
        const [resource, action] = key.split(":");

        return {
          resource,
          action,
          granted: mode === "allow",
        };
      });

    await adminAction(
      {
        action: "replace_permissions",
        userId: editingStaffId,
        permissions,
      },
      "Staff permissions saved successfully.",
    );
  }

  async function changeStaffStatus(user) {
    if (!canManageStaff) return;

    const currentStatus = getEmploymentStatus(user);

    const nextStatus = currentStatus === "active" ? "inactive" : "active";

    const message =
      nextStatus === "active"
        ? `Activate ${user.name || user.email}'s staff account?`
        : `Deactivate ${user.name || user.email}'s staff account? This will block staff access.`;

    if (!window.confirm(message)) return;

    await adminAction(
      {
        action: "set_staff_status",
        userId: user.id,
        status: nextStatus,
      },
      `Staff account ${nextStatus} successfully.`,
    );
  }

  async function registerMyFaida() {
    const faidaId = window
      .prompt(
        "Register your own 16-digit FAIDA ID. The system stores a keyed hash, not the full ID:",
      )
      ?.trim();

    if (!faidaId || !/^\d{16}$/.test(faidaId)) {
      window.alert("FAIDA ID must contain exactly 16 digits.");
      return;
    }

    await adminAction(
      {
        action: "register_faida",
        faidaId,
      },
      "Your FAIDA ID has been registered securely.",
    );
  }

  function removeAccount(user) {
    const isStaffAccount = isStaffRole(user.role) &&
      !["admin", "super_admin", "organization_admin"].includes(user.role);

    const canDelete = isStaffAccount
      ? (isOrganizationAdmin ? canManageStaff : canManageUsers)
      : user.role === "customer" && canManageUsers;

    if (!canDelete || getAccountStatus(user) === "deleted") return;

    if (
      ["admin", "super_admin", "organization_admin"].includes(user.role) ||
      !window.confirm(
        `Move ${user.email} to Deleted accounts? The account will lose access. You can restore it later.`,
      )
    ) {
      return;
    }

    adminAction(
      {
        action: "delete_user",
        userId: user.id,
      },
      `Account ${user.email} moved to Deleted accounts.`,
    );
  }

  function restoreAccount(user) {
    const isStaffAccount = isStaffRole(user.role);
    const canRestore = isStaffAccount
      ? (isOrganizationAdmin ? canManageStaff : canManageUsers)
      : user.role === "customer" && canManageUsers;

    if (!canRestore || getAccountStatus(user) !== "deleted") return;

    if (!window.confirm(
      `Restore ${user.email}? The account will remain inactive until separately activated.`
    )) {
      return;
    }

    adminAction(
      {
        action: "restore_user",
        userId: user.id,
      },
      `Account ${user.email} restored. Its account status has not been activated.`,
    );
  }

  function changeAccountStatus(user) {
    const isStaffAccount = isStaffRole(user.role);
    const canManageAccount = isStaffAccount
      ? (isOrganizationAdmin ? canManageStaff : canManageUsers)
      : user.role === "customer" && canManageUsers;

    if (!canManageAccount || getAccountStatus(user) === "deleted") return;

    const nextIsActive = user.isActive === false;

    if (
      nextIsActive &&
      isStaffAccount &&
      (
        getEmploymentStatus(user) !== "active" ||
        getEmploymentVerificationStatus(user) !== "approved"
      )
    ) {
      window.alert(
        "This staff account can only be activated when employment status is active and the employment letter is approved."
      );
      return;
    }

    const actionLabel = nextIsActive ? "Activate" : "Deactivate";

    if (!window.confirm(
      `${actionLabel} account ${user.email}? This changes account access, not employment status.`
    )) {
      return;
    }

    adminAction(
      {
        action: "set_user_status",
        userId: user.id,
        isActive: nextIsActive,
      },
      `Account ${user.email} ${nextIsActive ? "activated" : "deactivated"}.`,
    );
  }
  function resetStaffPassword(user) {
    if (
      !canManageStaff ||
      !isStaffRole(user.role) ||
      getAccountStatus(user) === "deleted"
    ) {
      setError("You are not permitted to reset this staff account.");
      return;
    }

    if (busyAction) return;

    const confirmed = window.confirm(
      `Open the password-change form for ${user.email}? Their existing sessions will be invalidated when you save the new password, and they must change it at their next login.`,
    );

    if (!confirmed) return;

    setError("");
    setNotice("");
    setPasswordResetResult({
      userId: user.id,
      email: user.email,
      newPassword: "",
      confirmPassword: "",
    });
  }

  async function submitStaffPasswordReset(event) {
    event.preventDefault();

    if (!passwordResetResult || busyAction) return;

    const { userId, newPassword, confirmPassword } = passwordResetResult;

    if (typeof newPassword !== "string" || newPassword.length < 12) {
      setError("The new password must contain at least 12 characters.");
      return;
    }

    if (newPassword.length > 1024) {
      setError("The new password is too long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("The new passwords do not match.");
      return;
    }

    setError("");
    setNotice("");
    setBusyAction(`reset_staff_password:${userId}`);

    try {
      const response = await fetch("/api/admin", {
        method: "PATCH",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          action: "reset_staff_password",
          userId,
          newPassword,
        }),
      });

      const result = await readResponse(response);

      setPasswordResetResult(null);
      setNotice(
        result.message ||
          "Staff password updated. The staff member must change it at their next login.",
      );

      await load({ silent: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update the staff password.",
      );
    } finally {
      setBusyAction("");
    }
  }
  function handleStaffAction(user, action) {
    switch (action) {
      case "reset-password":
        resetStaffPassword(user);
        break;

      case "edit":
        beginEditStaff(user);
        break;

      case "employment":
        changeStaffStatus(user);
        break;

      case "account":
        changeAccountStatus(user);
        break;

      case "delete":
        removeAccount(user);
        break;

      case "restore":
        restoreAccount(user);
        break;

      default:
        break;
    }
  }

  function changeRole(user, newRole) {
    if (!canManageStaff) return;

    if (
      !isStaffRole(user.role) ||
      !STAFF_ROLE_VALUES.includes(newRole) ||
      newRole === user.role ||
      ["admin", "super_admin", "organization_admin"].includes(user.role) ||
      user.role === "customer"
    ) {
      return;
    }

    const oldLabel = getRoleLabel(user.role);
    const newLabel = getRoleLabel(newRole);

    const confirmed = window.confirm(
      `Change ${user.name || user.email}'s role from ${oldLabel} to ${newLabel}?\n\n` +
        "The organization and employment status will remain unchanged.\n\n" +
        "Previously granted permissions will be revoked and must be reassigned by the administrator.",
    );

    if (!confirmed) return;

    adminAction(
      {
        action: "set_role",
        userId: user.id,
        role: newRole,
      },
      `Role changed for ${user.email}. Review and assign permissions for the new role.`,
    );
  }

  function verifyPayment(payment) {
    if (!canVerifyPayments) return;

    const reference = window.prompt("Enter the transaction reference:")?.trim();

    if (!reference) return;

    const faidaId = window
      .prompt("Enter YOUR registered 16-digit FAIDA ID :")
      ?.trim();

    if (!faidaId || !/^\d{16}$/.test(faidaId)) {
      window.alert("A valid 16-digit FAIDA ID is required.");
      return;
    }

    const confirmed = window.confirm(
      `Confirm that payment ${payment.id} was actually received and verified using the provider or bank records?`,
    );

    if (!confirmed) return;

    adminAction(
      {
        action: "verify_payment",
        paymentId: payment.id,
        decision: "paid",
        verificationReference: reference,
        faidaId,
      },
      `Verification decision submitted for payment ${payment.id}.`,
    );
  }

  function rejectPayment(payment) {
    if (!canRejectPayments) return;

    const faidaId = window.prompt("Enter YOUR registered FAIDA ID:")?.trim();

    if (!faidaId || !/^\d{16}$/.test(faidaId)) {
      window.alert("A valid 16-digit FAIDA ID is required.");
      return;
    }

    const confirmed = window.confirm(
      `Reject payment request ${payment.id}? Make sure the decision is supported by your payment records.`,
    );

    if (!confirmed) return;

    adminAction(
      {
        action: "verify_payment",
        paymentId: payment.id,
        decision: "rejected",
        faidaId,
      },
      `Rejection decision submitted for payment ${payment.id}.`,
    );
  }

  if (loading) {
    return (
      <section className="container section">
        <p role="status" aria-live="polite">
          Loading administration dataÃ¢â‚¬Â¦
        </p>
      </section>
    );
  }

  if (
    error &&
    !data.users.length &&
    !data.bookings.length &&
    !data.payments.length
  ) {
    return (
      <section className="container section">
        <p className="error-message" role="alert">
          {error}
        </p>

        <button className="button" type="button" onClick={() => load()}>
          Try again
        </button>
      </section>
    );
  }

  const pendingPayments = data.payments.filter(
    (payment) => payment.status === "pending",
  ).length;

  const filteredUsers = data.users.filter((user) => {
    const matchesRole =
      roleFilter === "all" || user.role === roleFilter;

    const searchText = accountSearch.trim().toLowerCase();
    const matchesSearch =
      !searchText ||
      (user.name || "").toLowerCase().includes(searchText) ||
      (user.email || "").toLowerCase().includes(searchText);

    const matchesStatus =
      accountStatusFilter === "all" ||
      getAccountStatus(user) === accountStatusFilter;

    return matchesRole && matchesStatus && matchesSearch;
  });

  const filteredStaffUsers = filteredUsers.filter(
    (user) => isStaffRole(user.role),
  );

  const filteredCustomerUsers = filteredUsers.filter(
    (user) => user.role === "customer",
  );

  return (
    <section className="container section">
      {error && (
        <p className="error-message" role="alert" aria-live="polite">
          {error}
        </p>
      )}

      {notice && (
        <p role="status" aria-live="polite">
          {notice}
        </p>
      )}

      {passwordResetResult && (
        <div
          ref={passwordResetDialogRef}
          className="form-card"
          role="dialog"
          aria-modal="true"
          aria-labelledby="staff-password-reset-title"
        >
          <h3 id="staff-password-reset-title">
            Change Staff Password
          </h3>

          <p>
            Account: <strong>{passwordResetResult.email}</strong>
          </p>

          <p>
            Enter a temporary password. The staff member must choose
            their own password when they next sign in.
          </p>

          <form className="form-stack" onSubmit={submitStaffPasswordReset}>
            <label className="form-field">
              <span>New password *</span>
              <input
                type="password"
                required
                minLength={12}
                maxLength={1024}
                autoComplete="new-password"
                value={passwordResetResult.newPassword}
                onChange={(event) =>
                  setPasswordResetResult((current) => ({
                    ...current,
                    newPassword: event.target.value,
                  }))
                }
              />
            </label>

            <label className="form-field">
              <span>Confirm new password *</span>
              <input
                type="password"
                required
                minLength={12}
                maxLength={1024}
                autoComplete="new-password"
                value={passwordResetResult.confirmPassword}
                onChange={(event) =>
                  setPasswordResetResult((current) => ({
                    ...current,
                    confirmPassword: event.target.value,
                  }))
                }
              />
            </label>

            <div className="staff-actions">
              <button
                className="button"
                type="submit"
                disabled={Boolean(busyAction)}
              >
                {busyAction ? "Saving..." : "Save New Password"}
              </button>

              <button
                className="button button-secondary"
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() => setPasswordResetResult(null)}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
      <button
        className="button button-secondary"
        type="button"
        disabled={refreshing || Boolean(busyAction)}
        onClick={() => load({ silent: true })}
      >
        {refreshing ? "RefreshingÃ¢â‚¬Â¦" : "Refresh dashboard"}
      </button>

      <div className="dashboard-stats">
        {(canReadUsers || canReadStaff) && (
          <div>
            <strong>{data.users.length}</strong>
            <span>Accounts</span>
          </div>
        )}

        {canReadBookings && (
          <div>
            <strong>{data.bookings.length}</strong>
            <span>Bookings</span>
          </div>
        )}

        {canReadPayments && (
          <div>
            <strong>{pendingPayments}</strong>
            <span>Pending payments</span>
          </div>
        )}
      </div>

      <p>
        <button
          className="button button-secondary"
          type="button"
          onClick={registerMyFaida}
          disabled={Boolean(busyAction)}
        >
          Register my FAIDA ID for payment verification
        </button>
      </p>

      {canCreateStaff && (
        <>
      <h2 id="create-staff">Create staff account</h2>

      <form className="form-card" onSubmit={createStaff}>
        <label>
          <select
            required
            value={staffForm.organizationUnitId}
            onChange={(event) =>
              setStaffForm({
                ...staffForm,
                organizationUnitId: event.target.value,
                organizationId: "",
              })
            }
          >
            <option value="">Select an organizational unit</option>
            {data.organizationUnits.map((unit) => (
              <option key={unit.id} value={unit.id}>
                {unit.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Full name
          <input
            required
            minLength={2}
            maxLength={100}
            value={staffForm.name}
            onChange={(event) =>
              setStaffForm({
                ...staffForm,
                name: event.target.value,
              })
            }
          />
        </label>

        <label>
          Email address
          <input
            required
            type="email"
            maxLength={254}
            value={staffForm.email}
            onChange={(event) =>
              setStaffForm({
                ...staffForm,
                email: event.target.value,
              })
            }
          />
        </label>

        <label>
          Staff role
          <select
            required
            value={staffForm.role}
            onChange={(event) => {
              setStaffForm({
                ...staffForm,
                role: event.target.value,
              });
              setSelectedStaffPermissions({});
            }}
          >
            <option value="">Select a staff role</option>

            {STAFF_ROLES.map((role) => (
              <option key={role.value} value={role.value}>
                {role.label}
              </option>
            ))}
          </select>
        </label>

        <label>
          Temporary password (minimum 12 characters)
          <input
            required
            type="password"
            minLength={12}
            maxLength={1024}
            autoComplete="new-password"
            value={staffForm.password}
            onChange={(event) =>
              setStaffForm({
                ...staffForm,
                password: event.target.value,
              })
            }
          />
        </label>

        <label>
          {isOrganizationAdmin
            ? "Your approved organization / monastery (required)"
            : "Specific approved organization / monastery (optional)"}
          <select
            required={isOrganizationAdmin}
            value={staffForm.organizationId}
            onChange={(event) =>
              setStaffForm({
                ...staffForm,
                organizationId: event.target.value,
              })
            }
          >
            {!isOrganizationAdmin && (
              <option value="">No specific organization assigned yet</option>
            )}

            {data.organizations
              .filter(
                (organization) =>
                  organization.status === "approved" &&
                  organization.organizationUnitId ===
                    staffForm.organizationUnitId,
              )
              .map((organization) => (
                <option key={organization.id} value={organization.id}>
                  {organization.name} (
                  {organization.type === "monastery"
                    ? "Orthodox monastery"
                    : "Government tourism organization"}
                  )
                </option>
              ))}
          </select>
        </label>

        <label>
          Department (optional)
          <input
            maxLength={120}
            value={staffForm.department}
            onChange={(event) =>
              setStaffForm({
                ...staffForm,
                department: event.target.value,
              })
            }
          />
        </label>

        <label>
          Phone number (required)
          <input
            required
            minLength={7}
            maxLength={40}
            inputMode="tel"
            value={staffForm.phone}
            onChange={(event) =>
              setStaffForm({
                ...staffForm,
                phone: event.target.value,
              })
            }
          />
        </label>

        <label>
          Staff identifier (required)
          <input
            required
            minLength={1}
            maxLength={80}
            value={staffForm.staffIdentifier}
            onChange={(event) =>
              setStaffForm({
                ...staffForm,
                staffIdentifier: event.target.value,
              })
            }
          />
        </label>

        <label>
          Employment letter (PDF, JPG, PNG; maximum 3 MB)
          <input
            id="staff-employment-letter"
            type="file"
            required
            accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png"
            onChange={(event) =>
              setEmploymentFile(event.target.files?.[0] || null)
            }
          />
        </label>

        {employmentFile && (
          <p className="form-help">Selected: {employmentFile.name}</p>
        )}

        <fieldset className="form-card">
          <legend>Staff permissions</legend>

          <p className="form-help">
            Permissions checked by default come from the selected staff role.
            Use the override selector to allow or deny individual permissions.
          </p>

          {STAFF_PERMISSION_OPTIONS.map(([resource, action, label]) => {
            const key = `${resource}:${action}`;
            const mode = selectedStaffPermissions[key] || "default";
            const roleDefaults =
              STAFF_ROLE_DEFAULT_PERMISSIONS[staffForm.role] || [];
            const checked =
              mode === "allow" ||
              (mode === "default" && roleDefaults.includes(key));

            return (
              <div key={key} className="form-field">
                <label>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(event) =>
                      setSelectedStaffPermissions((current) => ({
                        ...current,
                        [key]: event.target.checked ? "allow" : "deny",
                      }))
                    }
                  />
                  {" "}{label}
                </label>

                <select
                  aria-label={`${label} permission override`}
                  value={mode}
                  onChange={(event) =>
                    setSelectedStaffPermissions((current) => {
                      const next = { ...current };
                      const value = event.target.value;

                      if (value === "default") {
                        delete next[key];
                      } else {
                        next[key] = value;
                      }

                      return next;
                    })
                  }
                >
                  <option value="default">Role default</option>
                  <option value="allow">Allow</option>
                  <option value="deny">Deny</option>
                </select>
              </div>
            );
          })}
        </fieldset>

        <p className="form-help"></p>

        <button className="button" type="submit" disabled={Boolean(busyAction)}>
          {busyAction.startsWith("create_staff:")
            ? "Creating staff accountÃ¢â‚¬Â¦"
            : "Create and activate staff account"}
        </button>
      </form>
        </>
      )}

      {(canReadStaff || (canReadUsers && !isOrganizationAdmin)) && (
        <section aria-label="Account filters" className="account-filter-panel">
          <div className="account-filter-row">
            <input
              id="account-search"
              className="account-filter-search"
              type="search"
              aria-label="Search accounts by name or email"
              value={accountSearch}
              onChange={(event) => setAccountSearch(event.target.value)}
              placeholder="Search accounts..."
              autoComplete="off"
            />

            <select
              id="account-role-filter"
              className="account-filter-select"
              aria-label="Filter accounts by role"
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value)}
            >
              <option value="all">All roles</option>

              {STAFF_ROLES.map((role) => (
                <option key={role.value} value={role.value}>
                  {role.label}
                </option>
              ))}

              {LEGACY_STAFF_ROLES.map((role) => (
                <option key={role.value} value={role.value}>
                  {role.label}
                </option>
              ))}

              {!isOrganizationAdmin && canReadUsers && (
                <option value="customer">Customer</option>
              )}
            </select>

            <select
              id="account-status-filter"
              className="account-filter-select"
              aria-label="Filter accounts by status"
              value={accountStatusFilter}
              onChange={(event) => setAccountStatusFilter(event.target.value)}
            >
              <option value="all">All account statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="deleted">Deleted</option>
            </select>
          </div>

          <p className="form-help">
            Filters apply to the staff and customer account tables.
            Employment status is managed separately from account status.
          </p>
        </section>
      )}

      {canReadStaff && (
        <>
          <h2 id="staff-management">Staff account management and role permissions</h2>

          <p className="form-help">
            Role changes and individual permission overrides remain available
            to authorized administrators. Organization Admins can only manage
            staff belonging to their own organization.
          </p>

          {filteredStaffUsers.length === 0 ? (
            <p>No staff accounts match the selected filters.</p>
          ) : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Employment status</th>
                    <th>Account status</th>
                    <th>Change role</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredStaffUsers.map((user) => {
                    const isStaff = isStaffRole(user.role);
                    const isAdmin = [
                      "admin",
                      "super_admin",
                      "organization_admin",
                    ].includes(user.role);

                    const isDeleted =
                      getAccountStatus(user) === "deleted";

                    const isEditing = editingStaffId === user.id;
                    const employmentStatus = getEmploymentStatus(user);
                    const verificationStatus =
                      getEmploymentVerificationStatus(user);

                    const canActivate =
                      employmentStatus === "active" &&
                      verificationStatus === "approved";

                    const canManageThisAccount = isOrganizationAdmin
                      ? canManageStaff
                      : canManageUsers;

                    return (
                      <tr key={user.id}>
                        <td>{user.name || "—"}</td>
                        <td>{user.email}</td>
                        <td>{getRoleLabel(user.role)}</td>

                        <td>
                          {isStaff ? (
                            <>
                              <strong>
                                {employmentStatus === "active"
                                  ? "Active"
                                  : employmentStatus === "inactive"
                                    ? "Inactive"
                                    : employmentStatus === "on_leave"
                                      ? "On leave"
                                      : "Unknown"}
                              </strong>

                              {verificationStatus !== "unknown" && (
                                <small className="form-help">
                                  Employment letter: {verificationStatus}
                                </small>
                              )}
                            </>
                          ) : (
                            "Not applicable"
                          )}
                        </td>

                        <td>
                          <strong>
                            {getAccountStatus(user) === "deleted"
                              ? "Deleted"
                              : getAccountStatus(user) === "inactive"
                                ? "Inactive"
                                : "Active"}
                          </strong>
                        </td>

                        <td>
                          {isStaff && canManageStaff && !isDeleted ? (
                            <select
                              aria-label={`Change staff role for ${user.email}`}
                              value={user.role}
                              disabled={Boolean(busyAction)}
                              onChange={(event) =>
                                changeRole(user, event.target.value)
                              }
                            >
                              {LEGACY_STAFF_ROLES.some(
                                (role) => role.value === user.role,
                              ) && (
                                <option value={user.role}>
                                  {getRoleLabel(user.role)} (current)
                                </option>
                              )}

                              {STAFF_ROLES.map((role) => (
                                <option key={role.value} value={role.value}>
                                  {role.label}
                                </option>
                              ))}
                            </select>
                          ) : (
                            "—"
                          )}
                        </td>

                        <td>
                          {isAdmin ? (
                            "Administrator protected"
                          ) : (
                            <div className="staff-actions">
                              <select
                                aria-label={`Actions for ${user.email}`}
                                value=""
                                disabled={Boolean(busyAction)}
                                onChange={(event) => {
                                  const action = event.target.value;
                                  event.target.value = "";
                                  handleStaffAction(user, action);
                                }}
                              >
                                <option value="" disabled>
                                  Select action...
                                </option>

                                {isDeleted ? (
                                  canManageThisAccount && (
                                    <option value="restore">
                                      Restore account
                                    </option>
                                  )
                                ) : (
                                  <>
                                    {canManageStaff && (
                                      <>
                                        {isStaff && (
                                          <option value="reset-password">
                                            Reset staff password
                                          </option>
                                        )}
                                        <option value="edit">
                                          Edit staff details
                                        </option>
                                        <option value="employment">
                                          {employmentStatus === "active"
                                            ? "Deactivate employment"
                                            : "Activate employment"}
                                        </option>
                                      </>
                                    )}

                                    {canManageThisAccount && (
                                      <>
                                        <option
                                          value="account"
                                          disabled={
                                            user.isActive === false &&
                                            !canActivate
                                          }
                                        >
                                          {user.isActive === false
                                            ? "Activate account"
                                            : "Deactivate account"}
                                        </option>

                                        <option value="delete">
                                          Move to Deleted accounts
                                        </option>
                                      </>
                                    )}
                                  </>
                                )}
                              </select>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
      {canReadUsers && !isOrganizationAdmin && (
        <>
          <h2 id="customer-management">Customer account management</h2>

          {filteredCustomerUsers.length === 0 ? (
            <p>No customer accounts match the selected filters.</p>
          ) : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Registration date</th>
                    <th>Account status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredCustomerUsers.map((user) => {
                    const isDeleted =
                      getAccountStatus(user) === "deleted";

                    return (
                      <tr key={user.id}>
                        <td>{user.name || "—"}</td>
                        <td>{user.email}</td>

                        <td>
                          {user.createdAt
                            ? new Date(user.createdAt).toLocaleDateString()
                            : "—"}
                        </td>

                        <td>
                          <strong>
                            {isDeleted
                              ? "Deleted"
                              : user.isActive === false
                                ? "Inactive"
                                : "Active"}
                          </strong>
                        </td>

                        <td>
                          {canManageUsers && (
                            <div className="staff-actions">
                              {!isDeleted && (
                                <>
                                  <button
                                    type="button"
                                    className="button button-secondary"
                                    disabled={Boolean(busyAction)}
                                    onClick={() => changeAccountStatus(user)}
                                  >
                                    {user.isActive === false
                                      ? "Activate account"
                                      : "Deactivate account"}
                                  </button>

                                  <button
                                    type="button"
                                    className="button button-danger"
                                    disabled={Boolean(busyAction)}
                                    onClick={() => removeAccount(user)}
                                  >
                                    Soft delete
                                  </button>
                                </>
                              )}

                              {isDeleted && (
                                <button
                                  type="button"
                                  className="button button-secondary"
                                  disabled={Boolean(busyAction)}
                                  onClick={() => restoreAccount(user)}
                                >
                                  Restore
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
      {canManageStaff && editingStaffId && (
        <form ref={editFormRef} className="form-card" onSubmit={saveStaffEdit}>
          <h3>Edit staff account</h3>

          <label>
            Full name
            <input
              required
              minLength={2}
              maxLength={100}
              value={editForm.name}
              onChange={(event) =>
                setEditForm({
                  ...editForm,
                  name: event.target.value,
                })
              }
            />
          </label>

          <label>
            Email address
            <input
              required
              type="email"
              maxLength={254}
              value={editForm.email}
              onChange={(event) =>
                setEditForm({
                  ...editForm,
                  email: event.target.value,
                })
              }
            />
          </label>

          <label>
            Organization
            <select
              required
              value={editForm.organizationId}
              onChange={(event) =>
                setEditForm({
                  ...editForm,
                  organizationId: event.target.value,
                })
              }
            >
              <option value="">Select organization</option>

              {data.organizations
                .filter((organization) => organization.status === "approved")
                .map((organization) => (
                  <option key={organization.id} value={organization.id}>
                    {organization.name}
                  </option>
                ))}
            </select>
          </label>

          <label>
            Department
            <input
              maxLength={120}
              value={editForm.department}
              onChange={(event) =>
                setEditForm({
                  ...editForm,
                  department: event.target.value,
                })
              }
            />
          </label>

          <label>
            Phone
            <input
              maxLength={40}
              value={editForm.phone}
              onChange={(event) =>
                setEditForm({
                  ...editForm,
                  phone: event.target.value,
                })
              }
            />
          </label>

          <label>
            Staff identifier
            <input
              maxLength={80}
              value={editForm.staffIdentifier}
              onChange={(event) =>
                setEditForm({
                  ...editForm,
                  staffIdentifier: event.target.value,
                })
              }
            />
          </label>

          {canManageStaff && (
            <fieldset className="form-card">
            <legend>Staff permission overrides</legend>

            <p className="form-help"></p>

            {STAFF_PERMISSION_OPTIONS.map(([resource, action, label]) => {
              const key = `${resource}:${action}`;

              return (
                <label key={key} className="form-field">
                  <span>{label}</span>

                  <select
                    value={editingStaffPermissions[key] || "default"}
                    onChange={(event) =>
                      setEditingStaffPermissions((current) => {
                        const next = { ...current };
                        const value = event.target.value;

                        if (value === "default") {
                          delete next[key];
                        } else {
                          next[key] = value;
                        }

                        return next;
                      })
                    }
                  >
                    <option value="default">Role default</option>
                    <option value="allow">Allow</option>
                    <option value="deny">Deny</option>
                  </select>
                </label>
              );
            })}
          </fieldset>
          )}

          {canManageStaff && (
          <button
            className="button"
            type="button"
            disabled={Boolean(busyAction)}
            onClick={saveStaffPermissions}
          >
            {busyAction.startsWith("replace_permissions:")
              ? "Saving permissions..."
              : "Save permissions"}
          </button>
          )}

          <button
            className="button"
            type="submit"
            disabled={Boolean(busyAction)}
          >
            {busyAction.startsWith("edit_staff:")
              ? "SavingÃ¢â‚¬Â¦"
              : "Save staff changes"}
          </button>

          <button
            className="button button-secondary"
            type="button"
            disabled={Boolean(busyAction)}
            onClick={cancelEditStaff}
          >
            Cancel
          </button>
        </form>
      )}

      {canReadPayments && (
        <>
      <h2 id="payment-requests">Payment requests</h2>

      {data.payments.length === 0 ? (
        <p>No payment requests yet.</p>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Payment ID</th>
                <th>Booking ID</th>
                <th>Method / Bank</th>
                <th>Recipient account</th>
                <th>Total</th>
                <th>Status</th>
                <th>Verification</th>
              </tr>
            </thead>

            <tbody>
              {data.payments.map((payment) => (
                <tr key={payment.id}>
                  <td>{payment.id}</td>

                  <td>{payment.bookingId || "Ã¢â‚¬â€"}</td>

                  <td>
                    {payment.method || "Ã¢â‚¬â€"}
                    {payment.bankName ? ` Ã¢â‚¬â€ ${payment.bankName}` : ""}
                  </td>

                  <td>
                    {payment.recipientType === "registered_tourism"
                      ? "Registered tourism operator"
                      : payment.recipientType === "monastery"
                        ? "Monastery own account"
                        : payment.recipientType === "unassigned"
                          ? "Not assigned"
                          : "Ã¢â‚¬â€"}

                    {payment.recipientName
                      ? ` Ã¢â‚¬â€ ${payment.recipientName}`
                      : ""}
                  </td>

                  <td>{formatETB(payment.totalETB)}</td>

                  <td>{payment.status || "unknown"}</td>

                  <td>
                    {payment.status === "pending" ? (
                      <div>
                        {canVerifyPayments && (
                          <button
                            className="button button-secondary"
                            type="button"
                            disabled={Boolean(busyAction)}
                            onClick={() => verifyPayment(payment)}
                          >
                            Verify payment
                          </button>
                        )}{" "}
                        {canRejectPayments && (
                          <button
                            className="button button-secondary"
                            type="button"
                            disabled={Boolean(busyAction)}
                            onClick={() => rejectPayment(payment)}
                          >
                            Reject
                          </button>
                        )}
                        {!canVerifyPayments && !canRejectPayments && (
                          <span>No review permission</span>
                        )}
                      </div>
                    ) : (
                      payment.verificationReference || "Ã¢â‚¬â€"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
        </>
      )}
    </section>
  );
}



