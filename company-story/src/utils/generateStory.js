
function formatYear(year) {
  return year || "Unknown year";
}


// Generate financial insights
function generateFinancialInsights(yearlyData) {

  const insights = [];

  const availableYears = yearlyData.filter(
    (item) => item.hasData
  );

  if (availableYears.length === 0) {
    return insights;
  }

  // First reported year
  const firstYear = availableYears[0];

  // Latest reported year
  const latestYear = availableYears[availableYears.length - 1];

  // Highest revenue year
  const highestRevenue = availableYears.reduce(
    (best, current) =>
      current.revenue_inr > best.revenue_inr ? current : best
  );

  // Highest profit year
  const highestProfit = availableYears.reduce(
    (best, current) =>
      current.profit_inr > best.profit_inr ? current : best
  );

  // Overall revenue change
  if (latestYear.revenue_inr > firstYear.revenue_inr) {

    const growth =
      ((latestYear.revenue_inr - firstYear.revenue_inr) /
        firstYear.revenue_inr) * 100;

    insights.push({
      category: "growth",
      severity: "positive",
      title: "Revenue increased over time",
      description:
        `Revenue increased by ${growth.toFixed(1)}% between FY ${firstYear.financial_year} and FY ${latestYear.financial_year}.`
    });

  } else if (latestYear.revenue_inr < firstYear.revenue_inr) {

    insights.push({
      category: "growth",
      severity: "warning",
      title: "Revenue declined overall",
      description:
        `Revenue in FY ${latestYear.financial_year} was lower than in FY ${firstYear.financial_year}.`
    });
  }

  // Profitability change
  if (firstYear.profit_inr < 0 && latestYear.profit_inr > 0) {

    insights.push({
      category: "profitability",
      severity: "positive",
      title: "Moved from loss to profit",
      description:
        `The company reported a loss in FY ${firstYear.financial_year} but recorded a profit in FY ${latestYear.financial_year}.`
    });

  } else if (firstYear.profit_inr > 0 && latestYear.profit_inr < 0) {

    insights.push({
      category: "profitability",
      severity: "warning",
      title: "Moved from profit to loss",
      description:
        `The company moved from profit in FY ${firstYear.financial_year} to a loss in FY ${latestYear.financial_year}.`
    });
  }

  // Highest revenue
  insights.push({
    category: "performance",
    severity: "positive",
    title: "Highest reported revenue",
    description:
      `The highest revenue was recorded in FY ${highestRevenue.financial_year}.`
  });

  // Highest profit
  insights.push({
    category: "performance",
    severity: "positive",
    title: "Highest reported profit",
    description:
      `The highest profit was recorded in FY ${highestProfit.financial_year}.`
  });

  // Detect consecutive losses
  for (let i = 1; i < availableYears.length; i++) {

    const previous = availableYears[i - 1];
    const current = availableYears[i];

    if (
      current.year === previous.year + 1 &&
      previous.profit_inr < 0 &&
      current.profit_inr < 0
    ) {
      insights.push({
        category: "profitability",
        severity: "warning",
        title: "Consecutive years of losses",
        description:
          `The company reported losses in both FY ${previous.financial_year} and FY ${current.financial_year}.`
      });
    }
  }

  return insights;
}


// Generate company event timeline
function generateTimeline(filings) {

  const events = [];

  filings.forEach((filing) => {

    let event = null;

    switch (filing.form) {

      case "Incorporation":
        event = {
          category: "milestone",
          title: "Company incorporated",
          description:
            `The company was incorporated with initial capital of ₹${filing.capital_inr?.toLocaleString("en-IN") || "unknown"}.`
        };
        break;

      case "Share allotment":
        event = {
          category: "capital",
          title: "Shares allotted",
          description:
            `${filing.shares} shares were allotted, raising ₹${filing.raised_inr?.toLocaleString("en-IN") || "an undisclosed amount"}.`
        };
        break;

      case "Director joined":
        event = {
          category: "leadership",
          title: "New director appointed",
          description: `${filing.name} joined the board of directors.`
        };
        break;

      case "Director left":
        event = {
          category: "leadership",
          title: "Director departure",
          description: `${filing.name} left the board of directors.`
        };
        break;

      case "Loan registered":
        event = {
          category: "loan",
          title: "Loan registered",
          description:
            `A loan of ₹${filing.amount_inr?.toLocaleString("en-IN")} was registered with ${filing.lender}.`
        };
        break;

      case "Loan repaid":
        event = {
          category: "loan",
          title: "Loan repayment recorded",
          description:
            `A repayment of ₹${filing.amount_inr?.toLocaleString("en-IN")} to ${filing.lender} was recorded.`
        };
        break;

      case "Annual return":
        event = {
          category: "ownership",
          title: "Annual return filed",
          description:
            `The company reported ${filing.shareholders} shareholders.`
        };
        break;

      default:
        break;
    }

    if (event) {
      events.push({
        ...event,
        filing_id: filing.id,
        filed: filing.filed,
        originalFiled: filing.originalFiled
      });
    }
  });

  // Sort events by filing date
  return events.sort((a, b) => {
    if (!a.filed) return 1;
    if (!b.filed) return -1;

    return a.filed.localeCompare(b.filed);
  });
}


// Main function
export function generateStory(cleanedData, financials) {

  const financialInsights = generateFinancialInsights(
    financials.yearlyData
  );

  const timeline = generateTimeline(cleanedData.filings);

  return {
    financialInsights,
    timeline
  };
}
