import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getDestination, destinations } from "@/data/destinations";
import FavoriteButton from "@/components/FavoriteButton";
import { backendFetch, getBackendCurrentUser } from "@/lib/backend-api";


export function generateStaticParams() {
  return destinations.map((destination) => ({ id: destination.id }));
}

async function getDestinationRecord(id) {
  try {
    const result = await backendFetch(`destinations?id=${encodeURIComponent(String(id))}&pageSize=1`);
    const row = result?.destinations?.[0];
    if (row) {
      const data = row.data && typeof row.data === "object" ? row.data : {};
      return { ...data, id: row.id, name: row.name, region: row.region, category: row.category, description: row.description, coordinates: row.coordinates, image: row.image || data.image || "/images/ethiopia.jpg", price: Number(data.price || 0), duration: data.duration || "Check locally", bestTime: data.bestTime || "Confirm seasonal conditions", highlights: Array.isArray(data.highlights) ? data.highlights : [], itinerary: Array.isArray(data.itinerary) ? data.itinerary : [], tagline: data.tagline || "Explore Ethiopian heritage and landscapes." };
    }
  } catch (error) {
    console.error("Database destination lookup failed:", error);
  }
  return getDestination(id);
}

export async function generateMetadata({ params }) {
  await connection();
  const { id } = await params;
  const destination = await getDestinationRecord(id);

  if (!destination) return { title: "Destination not found" };

  return {
    title: destination.name,
    description: destination.description,
  };
}

export default async function DestinationDetailsPage({ params }) {
  await connection();
  const { id } = await params;
  const destination = await getDestinationRecord(id);

  if (!destination) notFound();

  const user = await getBackendCurrentUser();
  const favoriteIds = Array.isArray(user?.favorites) ? user.favorites : [];
  const initialSaved = favoriteIds.includes(String(destination.id));

  return (
    <section className="section container detail-page">
      <Link href="/destinations">← All destinations</Link>
      <p className="eyebrow">
        {destination.region} · {destination.category}
      </p>
      <h1>{destination.name}</h1>
      <img
        className="detail-image"
        src={destination.image}
        alt={`Illustration for ${destination.name}`}
      />
      <p className="lead">{destination.tagline}</p>
      <p>{destination.description}</p>
      {destination.descriptionAm && (
        <section className="amharic-description-panel" lang="am" dir="auto" aria-label="Description in Amharic">
          <h2>በአማርኛ</h2>
          <p>{destination.descriptionAm}</p>
        </section>
      )}

      <div className="dashboard-stats">
        <div>
          <strong>{destination.duration}</strong>
          <span>Suggested duration</span>
        </div>
        <div>
          <strong>{destination.bestTime}</strong>
          <span>When to visit</span>
        </div>
        <div>
          <strong>{destination.price.toLocaleString("en-US")} ETB</strong>
          <span>Illustrative planning estimate</span>
        </div>
      </div>

      <h2>Highlights</h2>
      <ul>
        {destination.highlights.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <h2>Suggested itinerary</h2>
      <ol>
        {destination.itinerary.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ol>

      <FavoriteButton destinationId={destination.id} initialSaved={initialSaved} />

      <p className="notice">
        This is a tourism discovery demo. Confirm travel advice, opening hours,
        permits, prices, and access with local authorities or qualified guides
        before making arrangements.
      </p>
    </section>
  );
}
