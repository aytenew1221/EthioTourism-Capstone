export default function Loading() {
  return (
    <section className="container app-state-page" aria-live="polite" aria-busy="true">
      <p className="eyebrow">EthioTourism</p>
      <h1>Loading your experience…</h1>
      <div className="loading-lines" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
    </section>
  );
}
