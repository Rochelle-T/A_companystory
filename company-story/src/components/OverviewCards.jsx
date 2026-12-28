
function formatCurrency(value) {
  if (value === null || value === undefined) {
    return "N/A";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(value);
}


function OverviewCards({
  financials,
  incorporationDate
}) {

  const summary = financials?.summary;

  const cards = [
    {
      label: "Latest Revenue",
      value: formatCurrency(summary?.latestRevenue),
      description: summary?.latestYear || "No data available",
      className: "revenue-card"
    },
    {
      label: "Latest Profit",
      value: formatCurrency(summary?.latestProfit),
      description: summary?.latestYear || "No data available",
      className: "profit-card"
    },
    {
      label: "Financial Years",
      value: summary?.totalYears ?? 0,
      description: "Years with reported accounts",
      className: "years-card"
    },
    {
      label: "Incorporated On",
      value: incorporationDate
        ? new Date(incorporationDate + "T00:00:00")
            .toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric"
            })
        : "Not available",
      description: "Company incorporation",
      className: "date-card"
    }
  ];

  return (
    <section className="overview-section">

      <div className="section-heading">
        <h2>Company at a glance</h2>
        <p>Key information from the available filings</p>
      </div>

      <div className="overview-grid">

        {cards.map((card) => (

          <div
            className={`overview-card ${card.className}`}
            key={card.label}
          >
            <p className="card-label">{card.label}</p>

            <h3>{card.value}</h3>

            <p className="card-description">
              {card.description}
            </p>

          </div>

        ))}

      </div>

    </section>
  );
}

export default OverviewCards;
