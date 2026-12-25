import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";

import { getBackendCurrentUser, backendFetch } from "@/lib/backend-api";
import { hasPermission } from "@/lib/permissions";

export const metadata = {
  title: "Transportation | Ethio Tourism",
  robots: { index: false, follow: false },
};

function TransportLoading() {
  return (
    <main className="section container" aria-live="polite">
      <p className="eyebrow">ETHIO TOURISM</p>
      <h1>Transportation management</h1>
      <p>Loading your transportation information...</p>
    </main>
  );
}

export default function TransportPage() {
  return (
    <Suspense fallback={<TransportLoading />}>
      <TransportContent />
    </Suspense>
  );
}

async function TransportContent() {
  // Defer request-specific cookies and database access until request time.
  await connection();

  const user = await getBackendCurrentUser();

  if (!user) {
    redirect("/login");
  }

  let bookings = [];
  let vehicles = [];
  let assignments = [];
  let maintenance = [];
  let loadError = false;

  const canManageTransport = hasPermission(user, "transport:manage");
  const canReadVehicles = hasPermission(user, "transport:read");
  const canReadAssignments = hasPermission(user, "assigned_trips:read");

  try {
    const [bookingResult, vehicleResult, assignmentResult, maintenanceResult] = await Promise.all([
      backendFetch("transport"),
      canReadVehicles ? backendFetch("transport?view=vehicles") : Promise.resolve({ vehicles: [] }),
      canReadAssignments ? backendFetch("transport?view=assignments") : Promise.resolve({ assignments: [] }),
      canReadVehicles ? backendFetch("transport?view=maintenance") : Promise.resolve({ maintenance: [] }),
    ]);
    bookings = bookingResult?.bookings || [];
    vehicles = vehicleResult?.vehicles || [];
    assignments = assignmentResult?.assignments || [];
    maintenance = maintenanceResult?.maintenance || [];
    if (!bookingResult) loadError = true;
  } catch (error) {
    console.error("Unable to load transportation data:", error);
    loadError = true;
  }

  return (
    <main className="section container">
      <p className="eyebrow">ETHIO TOURISM</p>
      <h1>Transportation management</h1>

      <p>
        Request private or shared transportation. Reservations remain pending
        until reviewed by authorized staff.
      </p>

      {loadError && (
        <p className="card" role="status">
          Transportation data is temporarily unavailable. Check your database
          connection and migrations, then reload this page.
        </p>
      )}

      <div className="grid">
        <section className="card">
          <h2>Transport reservations</h2>
          <p>{bookings.length} record(s)</p>

          {bookings.length > 0 ? (
            <ul>
              {bookings.map((booking) => (
                <li key={booking.id}>
                  {booking.pickupLocation} → {booking.dropoffLocation}
                  {" · "}
                  {booking.status}
                  {" · "}
                  {booking.passengerCount} passenger(s)
                </li>
              ))}
            </ul>
          ) : (
            <p>No transportation reservations to display yet.</p>
          )}
        </section>

        {canReadVehicles && (
          <section className="card">
            <h2>Fleet overview</h2>
            <p>{vehicles.length} vehicle(s)</p>

            {vehicles.length > 0 ? (
              <ul>
                {vehicles.map((vehicle) => (
                  <li key={vehicle.id}>
                    {vehicle.name} ({vehicle.plateNumber}) — {vehicle.status}
                  </li>
                ))}
              </ul>
            ) : (
              <p>No vehicles registered yet.</p>
            )}
          </section>
        )}
      </div>

      {(canReadAssignments || canReadVehicles) && (
        <div className="grid">
          {canReadAssignments && (
            <section className="card">
              <h2>Trip assignments</h2>
              {assignments.length ? (
                <ul>
                  {assignments.map((assignment) => (
                    <li key={assignment.id}>
                      {assignment.booking.pickupLocation} →{" "}
                      {assignment.booking.dropoffLocation}
                      {" · "}
                      {assignment.status}
                      {" · "}
                      {new Date(assignment.departureAt).toLocaleString()}
                      {assignment.guideStaffProfile?.fullName
                        ? ` · Guide: ${assignment.guideStaffProfile.fullName}`
                        : ""}
                    </li>
                  ))}
                </ul>
              ) : (
                <p>
                  No trip assignments are currently available in your scope.
                </p>
              )}
            </section>
          )}
          {canReadVehicles && (
            <section className="card">
              <h2>Maintenance and inspections</h2>
              {maintenance.length ? (
                <ul>
                  {maintenance.map((item) => (
                    <li key={item.id}>
                      {item.vehicle.name} ({item.vehicle.plateNumber}) —{" "}
                      {item.maintenanceType}: {item.status}
                      {" · "}
                      {new Date(item.serviceDate).toLocaleDateString()}
                    </li>
                  ))}
                </ul>
              ) : (
                <p>
                  No maintenance records are available in your organization.
                </p>
              )}
            </section>
          )}
        </div>
      )}

      <p>
        For API access, use <code>/api/transport</code>. Customers can only
        retrieve their own reservations; staff data is restricted to the
        assigned organization, and tour guides see only their own assignments.
      </p>
    </main>
  );
}
