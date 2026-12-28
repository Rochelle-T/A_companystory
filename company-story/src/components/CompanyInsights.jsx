function InsightCard({ insight, onSourceClick }) {
  return (
    <article className={`insight-card ${insight.severity}`}>
      <div className="insight-card-top">
        <span className="insight-category">{insight.category}</span>
        <span className={`insight-status ${insight.severity}`}>
          {insight.severity === "positive"
            ? "Positive"
            : insight.severity === "warning"
              ? "Attention"
              : "Information"}
        </span>
      </div>

      <h3>{insight.title}</h3>
      <p>{insight.description}</p>

      {insight.filingIds?.length > 0 && (
        <div className="insight-sources" aria-label="Source filings">
          <span>Source filings:</span>
          {insight.filingIds.map((filingId, index) => (
            <button
              className="insight-source"
              key={`${filingId}-${index}`}
              onClick={() => onSourceClick(filingId)}
              type="button"
            >
              {filingId}
            </button>
          ))}
        </div>
      )}
    </article>
  );
}

function getFeaturedInsights(insights) {
  const featured = [];
  const add = (insight) => {
    if (insight && !featured.includes(insight)) featured.push(insight);
  };

  add(insights.find((insight) =>
    insight.title === "Revenue increased over the reporting period" ||
    insight.title === "Revenue declined over the reporting period"
  ));
  add(insights.find((insight) =>
    insight.title === "Moved from loss to profit" ||
    insight.title === "Moved from profit to loss"
  ));
  add(insights.find((insight) =>
    insight.title === "Revenue rebounded from a low base" ||
    insight.title === "Significant revenue decline"
  ));

  if (featured.length === 0) featured.push(...insights.slice(0, 3));
  return featured;
}

function CompanyInsights({ insights, onSourceClick }) {
  const availableInsights = insights || [];

  if (availableInsights.length === 0) {
    return (
      <section className="insights-section" aria-labelledby="insights-heading">
        <div className="section-heading">
          <div>
            <h2 id="insights-heading">The story in brief</h2>
            <p>No account filings are available to summarize yet.</p>
          </div>
        </div>
      </section>
    );
  }

  const featuredInsights = getFeaturedInsights(availableInsights);

  return (
    <section className="insights-section" aria-labelledby="insights-heading">
      <div className="section-heading">
        <div>
          <h2 id="insights-heading">The story in brief</h2>
          <p>Key changes from reported accounts. Select a filing ID to inspect its source.</p>
        </div>
      </div>

      <div className="insights-grid featured-insights">
        {featuredInsights.map((insight) => (
          <InsightCard
            insight={insight}
            key={`${insight.category}-${insight.title}`}
            onSourceClick={onSourceClick}
          />
        ))}
      </div>

      {availableInsights.length > featuredInsights.length && (
        <details className="insights-details">
          <summary>View all {availableInsights.length} financial insights</summary>
          <div className="insights-grid">
            {availableInsights.map((insight, index) => (
              <InsightCard
                insight={insight}
                key={`${insight.category}-${insight.title}-${index}`}
                onSourceClick={onSourceClick}
              />
            ))}
          </div>
        </details>
      )}
    </section>
  );
}

export default CompanyInsights;
