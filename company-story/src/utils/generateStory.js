
// Generate financial insights
function generateFinancialInsights(yearlyData) {
  const insights = [];
  const available = yearlyData.filter((item) => item.hasData);

  if (available.length === 0) return insights;

  const first = available[0];
  const latest = available[available.length - 1];

  const highestRevenue = available.reduce((best, item) =>
    item.revenue_inr > best.revenue_inr ? item : best
  );

  const highestProfit = available.reduce((best, item) =>
    item.profit_inr > best.profit_inr ? item : best
  );

  if (first.revenue_inr > 0) {
    const growth =
      ((latest.revenue_inr - first.revenue_inr) / first.revenue_inr) * 100;

    insights.push({
      category: "Revenue",
      severity: growth >= 0 ? "positive" : "warning",
      title: growth >= 0
        ? "Revenue increased over the reporting period"
        : "Revenue declined over the reporting period",
      description: `Revenue changed by ${Math.abs(growth).toFixed(1)}% between FY ${first.financial_year} and FY ${latest.financial_year}.`,
      filingIds: [first.filing_id, latest.filing_id]
    });
  }

  if (first.profit_inr < 0 && latest.profit_inr > 0) {
    insights.push({
      category: "Profitability",
      severity: "positive",
      title: "Moved from loss to profit",
      description: `The company reported a loss of ₹${Math.abs(first.profit_inr).toLocaleString("en-IN")} in FY ${first.financial_year}, compared with a profit of ₹${latest.profit_inr.toLocaleString("en-IN")} in FY ${latest.financial_year}.`,
      filingIds: [first.filing_id, latest.filing_id]
    });
  } else if (first.profit_inr > 0 && latest.profit_inr < 0) {
    insights.push({
      category: "Profitability",
      severity: "warning",
      title: "Moved from profit to loss",
      description: `The company moved from a profit in FY ${first.financial_year} to a loss in FY ${latest.financial_year}.`,
      filingIds: [first.filing_id, latest.filing_id]
    });
  }

  insights.push({
    category: "Performance",
    severity: "positive",
    title: "Highest reported revenue",
    description: `FY ${highestRevenue.financial_year} recorded the highest revenue among the available accounts.`,
    filingIds: [highestRevenue.filing_id]
  });

  insights.push({
    category: "Performance",
    severity: "positive",
    title: "Highest reported profit",
    description: `FY ${highestProfit.financial_year} recorded the highest profit among the available accounts.`,
    filingIds: [highestProfit.filing_id]
  });

  const significantDeclines = [];

  for (let i = 1; i < available.length; i++) {
    const previous = available[i - 1];
    const current = available[i];

    if (current.year !== previous.year + 1) continue;
    if (previous.revenue_inr <= 0) continue;

    const change =
      ((current.revenue_inr - previous.revenue_inr) /
        previous.revenue_inr) * 100;

    if (change <= -50) {
      const declineInsight = {
        category: "Revenue",
        severity: "warning",
        title: "Significant revenue decline",
        description: `Revenue fell by ${Math.abs(change).toFixed(1)}% in FY ${current.financial_year} compared with the previous year.`,
        filingIds: [previous.filing_id, current.filing_id]
      };
      significantDeclines.push({ insight: declineInsight, index: i });
      insights.push(declineInsight);
    }
  }

  significantDeclines.forEach(({ insight, index }) => {
    const declinedYear = available[index];
    const next = available[index + 1];
    if (
      next &&
      next.year === declinedYear.year + 1 &&
      next.revenue_inr > declinedYear.revenue_inr
    ) {
      insights.push({
        category: "Revenue",
        severity: "information",
        title: "Revenue rebounded from a low base",
        description: `After the ${Math.abs(((declinedYear.revenue_inr - available[index - 1].revenue_inr) / available[index - 1].revenue_inr) * 100).toFixed(1)}% decline in FY ${declinedYear.financial_year}, revenue rose ${(((next.revenue_inr - declinedYear.revenue_inr) / declinedYear.revenue_inr) * 100).toLocaleString("en-IN", { maximumFractionDigits: 1 })}% in FY ${next.financial_year} from that lower base. This describes the reported change, not its cause; both figures are retained unchanged.`,
        filingIds: [insight.filingIds[0], insight.filingIds[1], next.filing_id]
      });
    }
  });

  const lossYears = available.filter((item) => item.profit_inr < 0);

  if (lossYears.length > 0) {
    insights.push({
      category: "Profitability",
      severity: "warning",
      title: "Loss-making financial years",
      description: `The company reported losses in ${lossYears.map((item) => `FY ${item.financial_year}`).join(", ")}.`,
      filingIds: lossYears.map((item) => item.filing_id)
    });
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
        financial_year: filing.financial_year,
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
