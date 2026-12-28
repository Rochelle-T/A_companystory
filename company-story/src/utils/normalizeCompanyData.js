function firstDefined(object, keys) {
  for (const key of keys) {
    if (object?.[key] !== undefined && object[key] !== null) return object[key];
  }
  return undefined;
}

function normalizeNumber(value) {
  if (typeof value === "number") return value;
  if (typeof value !== "string") return value;

  const normalized = value.trim().replace(/,/g, "");
  if (normalized === "") return value;

  const number = Number(normalized);
  return Number.isFinite(number) ? number : value;
}

function normalizeFiling(filing) {
  if (!filing || typeof filing !== "object" || Array.isArray(filing)) {
    return filing;
  }

  const id = firstDefined(filing, ["id", "filing_id", "filingId", "filingid"]);
  const form = firstDefined(filing, ["form", "form_type", "formType", "type"]);
  const filed = firstDefined(filing, ["filed", "filing_date", "filingDate", "date"]);
  const financialYear = firstDefined(
    filing,
    ["financial_year", "financialYear", "fy", "FY"]
  );
  const revenue = firstDefined(filing, ["revenue", "revenue_inr", "revenueINR"]);
  const profit = firstDefined(filing, ["profit", "profit_inr", "profitINR"]);
  const unitValue = firstDefined(filing, ["unit", "amount_unit", "amountUnit"]);

  const unit = unitValue
    ? String(unitValue).trim().toLowerCase()
    : revenue !== undefined || profit !== undefined
      ? "rupees"
      : undefined;

  return {
    ...filing,
    ...(id !== undefined ? { id: String(id) } : {}),
    ...(form !== undefined ? { form: String(form) } : {}),
    ...(filed !== undefined ? { filed } : {}),
    ...(financialYear !== undefined ? { financial_year: String(financialYear) } : {}),
    ...(revenue !== undefined ? { revenue: normalizeNumber(revenue) } : {}),
    ...(profit !== undefined ? { profit: normalizeNumber(profit) } : {}),
    ...(unit !== undefined ? { unit } : {})
  };
}

export function normalizeCompanyData(data) {
  if (Array.isArray(data)) {
    return {
      company: "Uploaded company",
      filings: data.map(normalizeFiling)
    };
  }

  if (!data || typeof data !== "object") return data;

  const company = firstDefined(data, ["company", "companyName", "company_name", "name"]);
  const filings = firstDefined(data, ["filings", "records", "data"]);

  return {
    ...data,
    ...(company !== undefined ? { company: String(company) } : {}),
    ...(Array.isArray(filings)
      ? { filings: filings.map(normalizeFiling) }
      : {})
  };
}
