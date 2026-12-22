"use client";

import { useCallback, useEffect, useState } from "react";
import AccommodationOperations from "@/components/AccommodationOperations";

const BOOKING_STATUSES = ["pending", "approved", "cancelled", "completed"];

function formatETB(amount) {
  const value = Number(amount);

  if (!Number.isFinite(value)) {
    return "ETB 0.00";
  }

  return new Intl.NumberFormat("en-ET", {
    style: "currency",
    currency: "ETB",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

async function readResponse(response, resource = "Request") {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const serverMessage =
      typeof data.error === "string"
        ? data.error
        : typeof data.message === "string"
          ? data.message
          : "";

    if (response.status === 401) {
      throw new Error(
        serverMessage ||
          `${resource}: your session may have expired. Please sign in again.`,
      );
    }

    if (response.status === 403) {
      throw new Error(
        serverMessage ||
          `${resource}: your account does not have permission for this action.`,
      );
    }

    if (response.status === 404) {
      throw new Error(
        serverMessage || `${resource}: the requested resource was not found.`,
      );
    }

    throw new Error(
      serverMessage || `${resource} failed with HTTP ${response.status}.`,
    );
  }

  return data;
}

function getErrorMessage(error, fallback) {
  return error instanceof Error && error.message ? error.message : fallback;
}

function getBookingStatusOptions(booking) {
  if (booking.status === "pending") {
    return ["pending", "approved", "cancelled"];
  }

  if (booking.status === "approved") {
    return booking.paymentStatus === "paid"
      ? ["approved", "cancelled", "completed"]
      : ["approved", "cancelled"];
  }

  return [booking.status];
}

export default function StaffWorkspace({ staffUser, capabilities = {} }) {
  const canViewBookings = capabilities.canViewBookings === true;

  const canUpdateBookings = capabilities.canUpdateBookings === true;

  const canReviewPayments = capabilities.canReviewPayments === true;

  const canRegisterFaidaId = capabilities.canRegisterFaidaId === true;

  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [updatingIds, setUpdatingIds] = useState([]);
  const [reviewingIds, setReviewingIds] = useState([]);

  // Load only the resources this staff member is authorized to access.
  const loadWorkspace = useCallback(
    async ({ refresh = false, signal } = {}) => {
      if (refresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const errors = [];

      try {
        if (canViewBookings) {
          try {
            const response = await fetch("/api/bookings", {
              method: "GET",
              cache: "no-store",
              signal,
              headers: {
                Accept: "application/json",
              },
            });

            const data = await readResponse(response, "Loading bookings");

            if (!Array.isArray(data.bookings)) {
              throw new Error(
                "The server returned an invalid bookings response.",
              );
            }

            if (!signal?.aborted) {
              setBookings(data.bookings);
            }
          } catch (err) {
            if (err?.name === "AbortError") {
              throw err;
            }

            errors.push(getErrorMessage(err, "Unable to load bookings."));
          }
        } else {
          setBookings([]);
        }

        if (canReviewPayments) {
          try {
            const response = await fetch("/api/payments", {
              method: "GET",
              cache: "no-store",
              signal,
              headers: {
                Accept: "application/json",
              },
            });

            const data = await readResponse(response, "Loading payments");

            if (!Array.isArray(data.payments)) {
              throw new Error(
                "The server returned an invalid payments response.",
              );
            }

            if (!signal?.aborted) {
              setPayments(data.payments);
            }
          } catch (err) {
            if (err?.name === "AbortError") {
              throw err;
            }

            errors.push(getErrorMessage(err, "Unable to load payments."));
          }
        } else {
          setPayments([]);
        }

        if (!signal?.aborted) {
          setError(errors.join(" "));
        }
      } catch (err) {
        if (err?.name !== "AbortError" && !signal?.aborted) {
          setError(getErrorMessage(err, "Unable to load the staff workspace."));
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [canViewBookings, canReviewPayments],
  );

  useEffect(() => {
    const controller = new AbortController();

    const timer = setTimeout(() => {
      loadWorkspace({
        signal: controller.signal,
      });
    }, 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [loadWorkspace]);

  // ---------------------------------------------------------------------------
  // Booking status updates
  // ---------------------------------------------------------------------------

  async function updateBooking(bookingId, status) {
    if (!canUpdateBookings || !canViewBookings) {
      setError("Your account does not have permission to update bookings.");
      return;
    }

    const id = String(bookingId ?? "");

    if (!id || !BOOKING_STATUSES.includes(status) || updatingIds.includes(id)) {
      return;
    }

    const previousBooking = bookings.find(
      (booking) => String(booking.id) === id,
    );

    if (!previousBooking || previousBooking.status === status) {
      return;
    }

    if (["completed", "cancelled"].includes(previousBooking.status)) {
      setError("A completed or cancelled booking cannot be reopened.");
      return;
    }

    if (status === "completed" && previousBooking.paymentStatus !== "paid") {
      setError(
        "A booking cannot be completed until its payment has been verified.",
      );
      return;
    }

    const allowedStatuses = getBookingStatusOptions(previousBooking);

    if (!allowedStatuses.includes(status)) {
      setError("This booking status transition is not permitted.");
      return;
    }

    const reason = window.prompt(
      `Reason for changing booking status to ${status} (required):`,
      "",
    );

    if (reason === null || reason.trim().length < 3) {
      return;
    }

    const trimmedReason = reason.trim();

    if (trimmedReason.length > 1000) {
      setError("The reason must not exceed 1,000 characters.");
      return;
    }

    setError("");
    setNotice("");

    setUpdatingIds((current) => [...current, id]);

    try {
      const response = await fetch("/api/bookings", {
        method: "PATCH",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          bookingId: id,
          status,
          reason: trimmedReason,
        }),
      });

      const data = await readResponse(response, "Updating booking");

      if (!data.booking || String(data.booking.id) !== id) {
        throw new Error("The server returned an invalid booking update.");
      }

      setBookings((current) =>
        current.map((booking) =>
          String(booking.id) === id ? data.booking : booking,
        ),
      );

      setNotice(data.message || "Booking status updated successfully.");
    } catch (err) {
      setError(getErrorMessage(err, "Unable to update the booking."));
    } finally {
      setUpdatingIds((current) => current.filter((item) => item !== id));
    }
  }

  // ---------------------------------------------------------------------------
  // Register the signed-in staff member's own FAIDA ID
  // ---------------------------------------------------------------------------

  async function registerFaidaId() {
    if (!canRegisterFaidaId) {
      setError("Your account is not authorized to register a FAIDA ID here.");
      return;
    }

    const faidaId = window.prompt("Enter your own 16-digit FAIDA ID.")?.trim();

    if (!faidaId || !/^\d{16}$/.test(faidaId)) {
      window.alert("FAIDA ID must contain exactly 16 digits.");
      return;
    }

    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin", {
        method: "PATCH",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          action: "register_faida",
          faidaId,
        }),
      });

      const data = await readResponse(response, "Registering FAIDA ID");

      setNotice(data.message || "FAIDA ID registered successfully.");
    } catch (err) {
      setError(getErrorMessage(err, "Unable to register FAIDA ID."));
    }
  }

  // ---------------------------------------------------------------------------
  // Payment review
  // ---------------------------------------------------------------------------

  async function decidePayment(payment, decision) {
    if (!canReviewPayments) {
      setError("Your account cannot review payment requests.");
      return;
    }

    if (!payment?.id || !["paid", "rejected"].includes(decision)) {
      setError("Invalid payment request or decision.");
      return;
    }

    if (payment.status !== "pending") {
      setError("Only pending payment requests can be reviewed.");
      return;
    }

    if (reviewingIds.includes(String(payment.id))) {
      return;
    }

    // Demo payments must never be approved as real transfers.
    if (decision === "paid" && payment.demoOnly === true) {
      setError("Demo payments cannot be approved as real money transfers.");
      return;
    }

    const faidaId = window
      .prompt("Enter your registered 16-digit FAIDA ID:")
      ?.trim();

    if (!faidaId || !/^\d{16}$/.test(faidaId)) {
      window.alert("A valid 16-digit FAIDA ID is required.");
      return;
    }

    if (decision === "paid") {
      const reference = window
        .prompt(
          "Enter the transaction reference independently verified in the bank or payment provider records:",
        )
        ?.trim();

      if (!reference || reference.length < 4) {
        return;
      }

      if (reference.length > 200) {
        setError("The verification reference must not exceed 200 characters.");
        return;
      }

      const confirmed = window.confirm(
        "Have you independently confirmed that the money was actually received?",
      );

      if (!confirmed) {
        return;
      }

      await sendPaymentDecision(payment, decision, reference, faidaId);

      return;
    }

    const confirmed = window.confirm(`Reject payment request ${payment.id}?`);

    if (confirmed) {
      await sendPaymentDecision(payment, decision, "", faidaId);
    }
  }

  async function sendPaymentDecision(
    payment,
    decision,
    verificationReference,
    faidaId,
  ) {
    if (!canReviewPayments) {
      setError("Your account cannot review payment requests.");
      return;
    }

    const id = String(payment.id);

    setError("");
    setNotice("");

    setReviewingIds((current) => [...current, id]);

    try {
      const response = await fetch("/api/admin", {
        method: "PATCH",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          action: "verify_payment",
          paymentId: id,
          decision,
          verificationReference,
          faidaId,
        }),
      });

      const data = await readResponse(response, "Reviewing payment");

      setNotice(
        data.message || `Payment request ${id} was reviewed successfully.`,
      );

      await loadWorkspace({ refresh: true });
    } catch (err) {
      setError(getErrorMessage(err, "Unable to update the payment."));
    } finally {
      setReviewingIds((current) => current.filter((item) => item !== id));
    }
  }

  // ---------------------------------------------------------------------------
  // Loading state
  // ---------------------------------------------------------------------------

  if (loading) {
    return (
      <section className="staff-workspace" aria-busy="true">
        <p role="status" aria-live="polite">
          Loading authorized workspace informationâ€¦
        </p>
      </section>
    );
  }

  const hasWorkspaceAccess =
    canViewBookings ||
    canReviewPayments ||
    canRegisterFaidaId ||
    capabilities.canManageTransport === true ||
    capabilities.canManageAccommodation === true;

  return (
    <section className="staff-workspace">
      <div className="staff-workspace-header">
        <div>
          <p className="eyebrow">OPERATIONS</p>

          <h2>Staff workspace</h2>

          <p>
            Welcome, {staffUser?.name || "Staff member"}. Your workspace is
            controlled by your assigned permissions.
          </p>
        </div>

        <button
          type="button"
          className="button button-secondary"
          onClick={() => loadWorkspace({ refresh: true })}
          disabled={
            refreshing || updatingIds.length > 0 || reviewingIds.length > 0
          }
        >
          {refreshing ? "Refreshingâ€¦" : "Refresh workspace"}
        </button>
      </div>

      {error && (
        <div className="error-message" role="alert" aria-live="assertive">
          <p>{error}</p>

          <button
            type="button"
            className="button button-secondary"
            onClick={() => loadWorkspace({ refresh: true })}
            disabled={refreshing}
          >
            Try again
          </button>
        </div>
      )}

      {notice && (
        <p className="success-message" role="status" aria-live="polite">
          {notice}
        </p>
      )}

      {!hasWorkspaceAccess && (
        <div className="empty-state">
          <h2>No operational permissions assigned</h2>
          <p>
            Your account is recognized as staff, but your administrator has not
            assigned workspace permissions yet.
          </p>
        </div>
      )}

      {canRegisterFaidaId && (
        <div className="staff-faida-section">
          <h2>Payment verification identity</h2>

          <p>
            Register your own FAIDA ID before reviewing payment requests. Your
            ID is verified by the server and should not be shared with other
            staff members.
          </p>

          <button
            type="button"
            className="button button-secondary"
            onClick={registerFaidaId}
          >
            Register my FAIDA ID
          </button>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Payment requests                                                    */}
      {/* ------------------------------------------------------------------ */}

      {canReviewPayments && (
        <section aria-labelledby="staff-payments-heading">
          <h2 id="staff-payments-heading">Payment requests</h2>

          {payments.length === 0 ? (
            <p>No payment requests found.</p>
          ) : (
            <div className="table-scroll">
              <table>
                <caption className="sr-only">
                  Payment requests and review status
                </caption>

                <thead>
                  <tr>
                    <th scope="col">Payment</th>
                    <th scope="col">Booking</th>
                    <th scope="col">Method</th>
                    <th scope="col">Total</th>
                    <th scope="col">Status</th>
                    <th scope="col">Decision</th>
                  </tr>
                </thead>

                <tbody>
                  {payments.map((payment) => {
                    const id = String(payment.id);

                    const isReviewing = reviewingIds.includes(id);

                    const isPending = payment.status === "pending";

                    const isDemo = payment.demoOnly === true;

                    return (
                      <tr key={id}>
                        <td>{id}</td>

                        <td>{payment.bookingId}</td>

                        <td>
                          {payment.method || "Not specified"}
                          {isDemo && (
                            <span className="status-badge"> DEMO</span>
                          )}
                        </td>

                        <td>{formatETB(payment.totalETB)}</td>

                        <td>{payment.status || "Unknown"}</td>

                        <td>
                          {isPending ? (
                            <>
                              <button
                                type="button"
                                className="button button-secondary"
                                onClick={() => decidePayment(payment, "paid")}
                                disabled={isReviewing || isDemo}
                                title={
                                  isDemo
                                    ? "Demo payments cannot be approved as real transfers."
                                    : "Approve after independently verifying receipt."
                                }
                              >
                                {isReviewing ? "Reviewingâ€¦" : "Approve"}
                              </button>{" "}
                              <button
                                type="button"
                                className="button button-secondary"
                                onClick={() =>
                                  decidePayment(payment, "rejected")
                                }
                                disabled={isReviewing}
                              >
                                Reject
                              </button>
                            </>
                          ) : (
                            "Reviewed"
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <p className="form-help">
            Approve real payments only after independently confirming receipt
            with the bank or payment provider. Demo payments cannot be approved
            as real transfers.
          </p>
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Booking requests                                                    */}
      {/* ------------------------------------------------------------------ */}

      {canViewBookings && (
        <section aria-labelledby="staff-bookings-heading">
          <h2 id="staff-bookings-heading">Booking management</h2>

          {bookings.length === 0 ? (
            <div className="empty-state">
              <h3>No booking requests</h3>
              <p>
                No booking requests are currently available to your account.
              </p>
            </div>
          ) : (
            <div className="table-scroll">
              <table>
                <caption className="sr-only">
                  Customer bookings and current status
                </caption>

                <thead>
                  <tr>
                    <th scope="col">Destination</th>
                    <th scope="col">Customer</th>
                    <th scope="col">Travel date</th>
                    <th scope="col">Travelers</th>
                    <th scope="col">Amount</th>
                    <th scope="col">Booking status</th>
                    <th scope="col">Payment status</th>

                    {canUpdateBookings && <th scope="col">Update</th>}
                  </tr>
                </thead>

                <tbody>
                  {bookings.map((booking) => {
                    const id = String(booking.id);

                    const validStatus = BOOKING_STATUSES.includes(
                      booking.status,
                    );

                    const isTerminal = ["completed", "cancelled"].includes(
                      booking.status,
                    );

                    const isUpdating = updatingIds.includes(id);

                    const statusOptions = getBookingStatusOptions(booking);

                    return (
                      <tr key={id}>
                        <td>
                          {booking.destinationName || "Unknown destination"}
                        </td>

                        <td>
                          <strong>{booking.name || "Unknown customer"}</strong>

                          <br />

                          {booking.email ? (
                            <a href={`mailto:${booking.email}`}>
                              {booking.email}
                            </a>
                          ) : (
                            "No email provided"
                          )}
                        </td>

                        <td>{booking.travelDate || "Not specified"}</td>

                        <td>
                          {booking.travelers != null &&
                          Number.isFinite(Number(booking.travelers))
                            ? Number(booking.travelers)
                            : "â€”"}
                        </td>

                        <td>{formatETB(booking.amountETB)}</td>

                        <td>
                          <span
                            className={`status-badge status-${
                              validStatus ? booking.status : "unknown"
                            }`}
                          >
                            {validStatus ? booking.status : "Unknown"}
                          </span>
                        </td>

                        <td>{booking.paymentStatus || "unpaid"}</td>

                        {canUpdateBookings && (
                          <td>
                            <label
                              className="sr-only"
                              htmlFor={`booking-status-${id}`}
                            >
                              Update booking for{" "}
                              {booking.destinationName || "destination"}
                            </label>

                            <select
                              id={`booking-status-${id}`}
                              value={validStatus ? booking.status : ""}
                              disabled={
                                isUpdating || !validStatus || isTerminal
                              }
                              onChange={(event) =>
                                updateBooking(id, event.target.value)
                              }
                            >
                              {!validStatus && (
                                <option value="" disabled>
                                  Invalid status
                                </option>
                              )}

                              {statusOptions.map((status) => (
                                <option key={status} value={status}>
                                  {status.charAt(0).toUpperCase() +
                                    status.slice(1)}
                                </option>
                              ))}
                            </select>

                            {isUpdating && (
                              <span role="status" aria-live="polite">
                                {" "}
                                Savingâ€¦
                              </span>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <p className="staff-workspace-count">
            Total bookings: <strong>{bookings.length}</strong>
          </p>
        </section>
      )}

      {capabilities.canManageTransport === true && (
        <section>
          <h2>Transport operations</h2>
          <p>
            Your account has transport-management permission. Transport
            management actions should be provided through the authorized
            transport workspace.
          </p>
        </section>
      )}

      {(capabilities.canViewAccommodation === true || capabilities.canManageAccommodation === true || (capabilities.canViewPayments === true && (capabilities.canVerifyPayments === true || capabilities.canRejectPayments === true))) && (
        <AccommodationOperations capabilities={{ ...capabilities, isAdministrator: ["admin", "super_admin"].includes(staffUser?.role) }} />
      )}
    </section>
  );
}

