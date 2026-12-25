"use client";

import Link from "next/link";

export default function ErrorPage({ error, reset }) {
  return (
    <section className="container app-state-page" role="alert">
      <p className="eyebrow">Something went wrong</p>
      <h1>We could not load this page.</h1>
      <p className="muted">
        Your account and saved bookings have not been intentionally changed.
        Please try again. If the problem continues, return to the home page.
      </p>
      {process.env.NODE_ENV === "development" && error?.message ? (
        <pre className="app-error-detail">{error.message}</pre>
      ) : null}
      <div className="actions">
        <button className="button" type="button" onClick={() => reset()}>
          Try again
        </button>
        <Link className="button button-secondary" href="/">
          Go to home
        </Link>
      </div>
    </section>
  );
}
