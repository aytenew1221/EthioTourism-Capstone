import Link from "next/link";

export default function NotFound() {
  return (
    <section className="container app-state-page">
      <p className="eyebrow">404 · Page not found</p>
      <h1>This destination is off the map.</h1>
      <p className="muted">
        The page may have moved, or the address may be incorrect. Continue
        exploring Ethiopia from the destination directory.
      </p>
      <div className="actions">
        <Link className="button" href="/destinations">Explore destinations</Link>
        <Link className="button button-secondary" href="/">Home</Link>
      </div>
    </section>
  );
}
