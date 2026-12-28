import { isValidFilingDate } from "./cleanData.js";

const MAX_FILINGS = 10000;
const MAX_FINANCIAL_YEAR_SPAN = 100;
const MAX_FILING_DATE_SPAN = 100;
const VALID_UNITS = new Set(["rupees", "lakhs", "crores"]);
const UNIT_TO_INR = {
  rupees: 1,
  lakhs: 100000,
  crores: 10000000
};
const NUMERIC_FIELDS_BY_FORM = {
  Accounts: ["revenue", "profit"],
  Incorporation: ["capital_inr"],
  "Share allotment": ["shares", "raised_inr"],
  "Loan registered": ["amount_inr"],
  "Loan repaid": ["amount_inr"],
  "Annual return": ["shareholders"]
};

export function validateCompanyData(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Invalid JSON structure.");
  }

  if (
    typeof data.company !== "string" ||
    !data.company.trim()
  ) {
    throw new Error("Company name is missing.");
  }

  if (!Array.isArray(data.filings)) {
    throw new Error("The JSON must contain a filings array.");
  }

  if (data.filings.length > MAX_FILINGS) {
    throw new Error(
      `The file contains more than ${MAX_FILINGS.toLocaleString("en-IN")} filings. Please upload a smaller file.`
    );
  }

  const accountYearStarts = [];
  const filingDateYears = [];

  data.filings.forEach((filing, index) => {
    const recordNumber = index + 1;
    if (
      !filing ||
      typeof filing !== "object" ||
      Array.isArray(filing) ||
      typeof filing.id !== "string" ||
      !filing.id.trim() ||
      typeof filing.form !== "string" ||
      !filing.form.trim()
    ) {
      throw new Error(
        `Filing ${recordNumber} must have a non-empty ID and form type.`
      );
    }

    if (
      filing.filed !== undefined &&
      filing.filed !== null &&
      !isValidFilingDate(filing.filed)
    ) {
      throw new Error(
        `Filing ${filing.id} has an invalid date. Use YYYY-MM-DD or DD/MM/YYYY.`
      );
    }
    if (typeof filing.filed === "string") {
      filingDateYears.push(
        Number(filing.filed.includes("/")
          ? filing.filed.slice(-4)
          : filing.filed.slice(0, 4))
      );
    }

    if (filing.financial_year !== undefined && filing.financial_year !== null) {
      const match = typeof filing.financial_year === "string"
        ? filing.financial_year.match(/^(\d{4})-(\d{2})$/)
        : null;
      if (!match || Number(match[2]) !== (Number(match[1]) + 1) % 100) {
        throw new Error(
          `Filing ${filing.id} has an invalid financial year. Use a value such as 2023-24.`
        );
      }
    }

    if (filing.form === "Accounts") {
      if (
        typeof filing.unit !== "string" ||
        !VALID_UNITS.has(filing.unit.toLowerCase())
      ) {
        throw new Error(
          `Accounts filing ${filing.id} has an unsupported unit. Use rupees, lakhs, or crores.`
        );
      }
      if (filing.financial_year === undefined || filing.financial_year === null) {
        throw new Error(
          `Accounts filing ${filing.id} is missing its financial year.`
        );
      }

      const multiplier = UNIT_TO_INR[filing.unit.toLowerCase()];
      for (const field of ["revenue", "profit"]) {
        if (
          typeof filing[field] === "number" &&
          !Number.isFinite(filing[field] * multiplier)
        ) {
          throw new Error(
            `Accounts filing ${filing.id} has a ${field} value too large to convert into INR.`
          );
        }
      }

      accountYearStarts.push(Number(filing.financial_year.slice(0, 4)));
    }

    const numericFields = NUMERIC_FIELDS_BY_FORM[filing.form] || [];
    for (const field of numericFields) {
      if (
        filing[field] !== undefined &&
        (typeof filing[field] !== "number" || !Number.isFinite(filing[field]))
      ) {
        throw new Error(
          `Filing ${filing.id} has an invalid ${field} value. Use a finite number.`
        );
      }

      if (filing.form === "Accounts" && filing[field] === undefined) {
        throw new Error(`Accounts filing ${filing.id} is missing ${field}.`);
      }
    }
  });

  if (
    accountYearStarts.length > 0 &&
    Math.max(...accountYearStarts) - Math.min(...accountYearStarts) >
      MAX_FINANCIAL_YEAR_SPAN
  ) {
    throw new Error(
      `Account financial years cannot span more than ${MAX_FINANCIAL_YEAR_SPAN} years.`
    );
  }

  if (
    filingDateYears.length > 0 &&
    Math.max(...filingDateYears) - Math.min(...filingDateYears) >
      MAX_FILING_DATE_SPAN
  ) {
    throw new Error(
      `Filing dates cannot span more than ${MAX_FILING_DATE_SPAN} years.`
    );
  }

  return true;
}
