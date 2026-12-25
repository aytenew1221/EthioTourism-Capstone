export const SERVICE_FEE_RATE = 0.05;

export const BANK_ACCOUNTS = [
  { id: "amhara", name: "Amhara Bank" },
  { id: "awash", name: "Awash Bank" },
  { id: "abyssinia", name: "Bank of Abyssinia" },
  { id: "cbe", name: "Commercial Bank of Ethiopia (CBE)" },
  { id: "wegagen", name: "Wegagen Bank" },
  { id: "abay", name: "Abay Bank" },
];

/**
 * Format a numeric amount as Ethiopian birr (ETB).
 */
export function formatETB(amount) {
  const value = Number(amount);

  return new Intl.NumberFormat("en-ET", {
    style: "currency",
    currency: "ETB",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

/**
 * Normalize supported Ethiopian mobile numbers to +251XXXXXXXXX.
 *
 * Examples:
 * 0912345678
 * 091-234-5678
 * +251912345678
 * 251912345678
 * 912345678
 */
export function normalizeEthiopianPhone(value) {
  if (typeof value !== "string") {
    return null;
  }

  const compact = value.trim().replace(/[\s()-]/g, "");
  let national;

  if (/^0[79]\d{8}$/.test(compact)) {
    national = compact.slice(1);
  } else if (/^(?:\+?251)[79]\d{8}$/.test(compact)) {
    national = compact.replace(/^(?:\+?251)/, "");
  } else if (/^[79]\d{8}$/.test(compact)) {
    national = compact;
  } else {
    return null;
  }

  return `+251${national}`;
}

/**
 * Calculate the subtotal, 5% service fee, and total.
 * Uses integer cents to reduce floating-point rounding errors.
 */
export function calculateServiceFee(amount) {
  if (
    amount === null ||
    amount === undefined ||
    (typeof amount === "string" && amount.trim() === "") ||
    typeof amount === "boolean"
  ) {
    return null;
  }

  const value = Number(amount);

  if (!Number.isFinite(value) || value <= 0) {
    return null;
  }

  const cents = Math.round(value * 100);

  if (!Number.isSafeInteger(cents) || cents <= 0) {
    return null;
  }

  const feeCents = Math.round(cents * SERVICE_FEE_RATE);
  const totalCents = cents + feeCents;

  if (!Number.isSafeInteger(totalCents)) {
    return null;
  }

  return {
    subtotalETB: cents / 100,
    serviceFeeETB: feeCents / 100,
    totalETB: totalCents / 100,
  };
}

/**
 * Return a configured bank account or null if incomplete.
 */
export function getBankAccount(bankId) {
  // This identifies the sender's bank only. Receiving-account details are loaded
  // from verified PostgreSQL PaymentRecipient records, never from public env vars.
  return BANK_ACCOUNTS.find((bank) => bank.id === bankId) || null;
}

/**
 * Receiving-account categories. These public values are display-only; the API
 * independently validates the selected recipient before creating a request.
 * For multiple organizations, use the PostgreSQL PaymentRecipient table.
 */
export const PAYMENT_RECIPIENTS = [];

export function getPaymentRecipient(recipientId) {
  const recipient = PAYMENT_RECIPIENTS.find((item) => item.id === recipientId);
  if (!recipient || !recipient.accountName.trim() || !recipient.accountNumber.trim()) return null;
  return recipient;
}
