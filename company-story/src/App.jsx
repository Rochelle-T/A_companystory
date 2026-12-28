function App() {
  return (
    <main className="page">
      <section className="welcome-card" aria-labelledby="page-title">
        <div className="brand-mark" aria-hidden="true">
          CS
        </div>
        <p className="eyebrow">Company Story</p>
        <h1 id="page-title">Your workspace is ready.</h1>
        <p className="description">
          React and Vite are set up. You can now build your company story with
          filings, financials, and milestones.
        </p>
        <div className="status">
          <span className="status-dot" />
          Ready for development
        </div>
      </section>
    </main>
  );
}

export default App;