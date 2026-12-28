function formatDate(date) {
  if (!date) return "Date unavailable";

  return new Date(date + "T00:00:00").toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function formatCurrency(value, displayUnit) {
  if (value === null || value === undefined) return "Not reported";

  const amount = displayUnit === "lakhs" ? value / 100000 : value;
  const formatted = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: displayUnit === "lakhs" ? 2 : 0
  }).format(amount);

  return displayUnit === "lakhs" ? `₹${formatted} lakh` : `₹${formatted}`;
}

function getFinancialYearStart(financialYear) {
  if (!financialYear) return null;
  const match = financialYear.match(/^(\d{4})-\d{2}$/);
  return match ? Number(match[1]) : null;
}

function getFiledFinancialYearStart(date) {
  if (!date) return null;
  const match = date.match(/^(\d{4})-(\d{2})-\d{2}$/);
  if (!match) return null;

  const year = Number(match[1]);
  return Number(match[2]) >= 4 ? year : year - 1;
}

function formatFinancialYear(year) {
  return `${year}-${String((year + 1) % 100).padStart(2, "0")}`;
}

const EVENT_PREVIEW_LIMIT = 5;

function CompanyTimeline({
  timeline,
  yearlyData,
  displayUnit,
  onSourceClick
}) {
  const yearsByStart = new Map();

  (yearlyData || []).forEach((year) => {
    const start = getFinancialYearStart(year.financial_year);
    if (start !== null) yearsByStart.set(start, { ...year, events: [] });
  });

  const undatedEvents = [];
  (timeline || []).forEach((event) => {
    const yearStart = getFinancialYearStart(event.financial_year) ??
      getFiledFinancialYearStart(event.filed);

    if (yearStart === null) {
      undatedEvents.push(event);
      return;
    }

    if (!yearsByStart.has(yearStart)) {
      yearsByStart.set(yearStart, {
        financial_year: formatFinancialYear(yearStart),
        year: yearStart,
        revenue_inr: null,
        profit_inr: null,
        revenue_growth: null,
        hasData: false,
        events: []
      });
    }
    yearsByStart.get(yearStart).events.push(event);
  });

  const years = [...yearsByStart.values()].sort((a, b) => a.year - b.year);

  if (years.length === 0 && undatedEvents.length === 0) {
    return (
      <section className="timeline-section">
        <div className="section-heading">
          <div>
            <h2>Company story, year by year</h2>
            <p>No accounts or dated company events were found in the available filings.</p>
          </div>
        </div>
      </section>
    );
  }

  function renderEvent(event, index) {
    return (
      <li className="year-event" key={`${event.filing_id}-${index}`}>
        <div>
          <h4>{event.title}</h4>
          <p>{event.description}</p>
          <span className="year-event-date">Filed {formatDate(event.filed)}</span>
        </div>
        {event.filing_id && (
          <button
            className="filing-source-button"
            onClick={() => onSourceClick(event.filing_id)}
            type="button"
          >
            {event.filing_id}
          </button>
        )}
      </li>
    );
  }

  return (
    <section className="timeline-section" aria-labelledby="timeline-heading">
      <div className="section-heading">
        <div>
          <h2 id="timeline-heading">Company story, year by year</h2>
          <p>Financial results are grouped by their reported year; other events follow their filing date.</p>
        </div>
      </div>

      <div className="year-story">
        {years.map((year) => (
          <article className="year-card" key={year.financial_year}>
            <div className="year-card-heading">
              <h3>FY {year.financial_year}</h3>
              <span className={year.hasData ? "year-status reported" : "year-status missing"}>
                {year.hasData ? "Accounts reported" : "No accounts filing"}
              </span>
            </div>

            {year.hasData ? (
              <div className="year-metrics">
                <div>
                  <span>Revenue</span>
                  <strong>{formatCurrency(year.revenue_inr, displayUnit)}</strong>
                </div>
                <div>
                  <span>Profit / loss</span>
                  <strong>{formatCurrency(year.profit_inr, displayUnit)}</strong>
                </div>
                {year.revenue_growth !== null && (
                  <div>
                    <span>Revenue change</span>
                    <strong className={year.revenue_growth >= 0 ? "metric-positive" : "metric-negative"}>
                      {year.revenue_growth >= 0 ? "+" : ""}
                      {year.revenue_growth.toFixed(1)}% vs previous year
                    </strong>
                  </div>
                )}
                {year.filing_id && (
                  <div className="year-source">
                    <span>Selected accounts filing</span>
                    <button
                      className="filing-source-button"
                      onClick={() => onSourceClick(year.filing_id)}
                      type="button"
                    >
                      {year.filing_id}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <p className="year-missing-note">No account values are shown or estimated for this year.</p>
            )}

            {year.events.length > 0 ? (
              <>
                <ul className="year-events">
                  {year.events.slice(0, EVENT_PREVIEW_LIMIT).map(renderEvent)}
                </ul>
                {year.events.length > EVENT_PREVIEW_LIMIT && (
                  <details className="year-events-details">
                    <summary>
                      Show {year.events.length - EVENT_PREVIEW_LIMIT} more events
                    </summary>
                    <ul className="year-events">
                      {year.events.slice(EVENT_PREVIEW_LIMIT).map((event, index) =>
                        renderEvent(event, index + EVENT_PREVIEW_LIMIT)
                      )}
                    </ul>
                  </details>
                )}
              </>
            ) : (
              <p className="year-no-events">No other major filing events recorded for this year.</p>
            )}
          </article>
        ))}
      </div>

      {undatedEvents.length > 0 && (
        <div className="undated-events">
          <h3>Events with no usable filing date</h3>
          <ul className="year-events">
            {undatedEvents.slice(0, EVENT_PREVIEW_LIMIT).map(renderEvent)}
          </ul>
          {undatedEvents.length > EVENT_PREVIEW_LIMIT && (
            <details className="year-events-details">
              <summary>
                Show {undatedEvents.length - EVENT_PREVIEW_LIMIT} more events
              </summary>
              <ul className="year-events">
                {undatedEvents.slice(EVENT_PREVIEW_LIMIT).map((event, index) =>
                  renderEvent(event, index + EVENT_PREVIEW_LIMIT)
                )}
              </ul>
            </details>
          )}
        </div>
      )}
    </section>
  );
}

export default CompanyTimeline;
