import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { cleanFilings } from "./cleanData.js";
import { prepareFinancials } from "./financials.js";
import { generateStory } from "./generateStory.js";
import { validateCompanyData } from "./validateCompanyData.js";
import { normalizeCompanyData } from "./normalizeCompanyData.js";

const sample = JSON.parse(
  readFileSync(new URL("../../public/filings.json", import.meta.url), "utf8")
);

test("sample filing cleanup and insights preserve the verified story", () => {
  const cleaned = cleanFilings(sample.filings);
  const financials = prepareFinancials(cleaned.accounts);
  const story = generateStory(cleaned, financials);

  assert.equal(cleaned.filings.length, 18);
  assert.equal(cleaned.accountFilings.length, 9);
  assert.equal(cleaned.accounts.length, 8);
  assert.deepEqual(cleaned.missingFinancialYears, ["2020-21"]);
  assert.equal(cleaned.issues.length, 5);

  const decline = story.financialInsights.find(
    (insight) => insight.title === "Significant revenue decline"
  );
  const rebound = story.financialInsights.find(
    (insight) => insight.title === "Revenue rebounded from a low base"
  );

  assert.match(decline.description, /98\.6%/);
  assert.match(rebound.description, /12,521\.8%/);
  assert.equal(
    story.financialInsights.some(
      (insight) => insight.title === "Strong revenue increase"
    ),
    false
  );
  assert.ok(rebound.filingIds.includes("S1239"));
  assert.ok(rebound.filingIds.includes("S1266"));
});

test("empty filing lists are valid and can render their empty states", () => {
  assert.equal(validateCompanyData({ company: "Example Co", filings: [] }), true);
});

test("alternate JSON field names and numeric strings are normalized", () => {
  const normalized = normalizeCompanyData({
    companyName: "Alias Company",
    records: [{
      filingId: "C1",
      formType: "Accounts",
      filingDate: "2025-10-30",
      financialYear: "2024-25",
      revenueINR: "1,24,000",
      profitINR: "-10,000"
    }]
  });

  assert.equal(normalized.company, "Alias Company");
  assert.equal(normalized.filings[0].id, "C1");
  assert.equal(normalized.filings[0].form, "Accounts");
  assert.equal(normalized.filings[0].revenue, 124000);
  assert.equal(normalized.filings[0].profit, -10000);
  assert.equal(normalized.filings[0].unit, "rupees");
  assert.equal(validateCompanyData(normalized), true);
});

test("an array-only upload is accepted with a fallback company name", () => {
  const normalized = normalizeCompanyData([
    { id: "R1", form: "Annual return", shareholders: 3 }
  ]);

  assert.equal(normalized.company, "Uploaded company");
  assert.equal(normalized.filings.length, 1);
  assert.equal(validateCompanyData(normalized), true);
});

test("upload validation rejects invalid dates, account values, and units", () => {
  const validAccount = {
    id: "A1",
    form: "Accounts",
    filed: "2025-10-30",
    financial_year: "2024-25",
    unit: "lakhs",
    revenue: 10,
    profit: 2
  };

  assert.throws(
    () => validateCompanyData({
      company: "Example Co",
      filings: [{ ...validAccount, filed: "2025-02-30" }]
    }),
    /invalid date/
  );
  assert.throws(
    () => validateCompanyData({
      company: "Example Co",
      filings: [{ ...validAccount, unit: "thousands" }]
    }),
    /unsupported unit/
  );
  assert.throws(
    () => validateCompanyData({
      company: "Example Co",
      filings: [{ ...validAccount, revenue: "10" }]
    }),
    /invalid revenue value/
  );
});

test("upload validation bounds filing count and generated year range", () => {
  const tooManyFilings = Array.from({ length: 10001 }, (_, index) => ({
    id: `F${index}`,
    form: "Other"
  }));
  assert.throws(
    () => validateCompanyData({ company: "Example Co", filings: tooManyFilings }),
    /more than 10,000 filings/
  );

  const account = (id, financial_year) => ({
    id,
    form: "Accounts",
    financial_year,
    unit: "rupees",
    revenue: 1,
    profit: 1
  });
  assert.throws(
    () => validateCompanyData({
      company: "Example Co",
      filings: [account("A1", "2000-01"), account("A2", "2101-02")]
    }),
    /cannot span more than 100 years/
  );

  assert.throws(
    () => validateCompanyData({
      company: "Example Co",
      filings: [
        { id: "F1", form: "Other", filed: "1900-01-01" },
        { id: "F2", form: "Other", filed: "2001-01-01" }
      ]
    }),
    /Filing dates cannot span more than 100 years/
  );
  assert.throws(
    () => validateCompanyData({
      company: "Example Co",
      filings: [account("A3", "2024-25")].map((item) => ({
        ...item,
        revenue: Number.MAX_VALUE,
        unit: "crores"
      }))
    }),
    /too large to convert into INR/
  );
});
