import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getBackendCurrentUser } from "@/lib/backend-api";
import { getDestination } from "@/data/destinations";
import FavoriteButton from "@/components/FavoriteButton";

export const metadata = {
  title: "My dashboard",
  robots: { index: false, follow: false },
};

const ACCOUNT_TYPES = {
  super_admin: "Super Administrator",
  admin: "System Administrator",
  organization_admin: "Organization Administrator",
  staff: "Staff",
  reception: "Reception Staff",
  receptionist: "Receptionist",
  tourism_manager: "Tourism Manager",
  tour_guide: "Tour Guide",
  finance_officer: "Finance Officer",
  customer_support: "Customer Support Officer",
  destination_manager: "Destination Manager",
  marketing_officer: "Marketing Officer",
  transport_coordinator: "Transport Coordinator",
  accommodation_officer: "Accommodation Officer",
  customer: "Traveler",
};

function getAccountType(role) {
  if (typeof role !== "string") {
    return "Unknown Account";
  }

  return ACCOUNT_TYPES[role.toLowerCase()] || "Unknown Account";
}

function DashboardLoading() {
  return (
    <section className="section container">
      <p className="eyebrow">YOUR TRAVEL SPACE</p>
      <h1>Loading your dashboard...</h1>
      <p role="status" aria-live="polite">
        Checking your account and saved destinations.
      </p>
    </section>
  );
}

async function DashboardContent() {
  // Request-dependent work stays inside the Suspense boundary.
  await connection();

  const user = await getBackendCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role === "super_admin") {
    redirect("/admin");
  }

  const favoriteDestinations = (user.favorites || [])
    .map((id) => getDestination(id))
    .filter(Boolean);

  const accountType = getAccountType(user.role);

  return (
    <section className="section container">
      <p className="eyebrow">YOUR TRAVEL SPACE</p>
      <h1>Welcome, {user.name}</h1>
      <p>Review your saved destinations and keep exploring.</p>

      <div className="dashboard-stats">
        <div>
          <strong>{favoriteDestinations.length}</strong>
          <span>Saved destinations</span>
        </div>

        <div>
          <strong>{accountType}</strong>
          <span>Account type</span>
        </div>
      </div>

      <div className="section-heading">
        <h2>Booking and payment support</h2>
        <Link href="/refunds">View refund requests and request a refund â†’</Link>
      </div>

      <div className="section-heading">
        <h2>Your favorites</h2>
        <Link href="/destinations">Find more places â†’</Link>
      </div>

      {favoriteDestinations.length === 0 ? (
        <div className="empty-state">
          <h3>No favorites saved yet</h3>
          <p>Browse destinations and select â€œSave favoriteâ€ to add one here.</p>
          <Link className="button" href="/destinations">
            Explore destinations
          </Link>
        </div>
      ) : (
        <div className="destination-grid">
          {favoriteDestinations.map((destination) => (
            <article className="destination-card" key={destination.id}>
              <img
                src={destination.image}
                alt={destination.name}
                loading="lazy"
              />

              <div className="card-body">
                <p className="eyebrow">{destination.region}</p>
                <h3>{destination.name}</h3>
                <p>{destination.tagline}</p>

                <FavoriteButton destinationId={destination.id} initialSaved />
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <DashboardContent />
    </Suspense>
  );
}
