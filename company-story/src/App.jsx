
import { useCallback, useEffect, useRef, useState } from "react";

import Header from "./components/Header";
import OverviewCards from "./components/OverviewCards";

import { cleanFilings } from "./utils/cleanData";
import { validateCompanyData } from "./utils/validateCompanyData";
import { normalizeCompanyData } from "./utils/normalizeCompanyData";
import { prepareFinancials } from "./utils/financials";
import { generateStory } from "./utils/generateStory";
import FinancialCharts from "./components/FinancialCharts";
import CompanyTimeline from "./components/CompanyTimeline";
import DataQualityReport from "./components/DataQuality";
import FilingTable from "./components/FilingTable";
import CompanyInsights from "./components/CompanyInsights";
import "./App.css";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
// Process raw company data
function processCompanyData(data) {
  const normalizedData = normalizeCompanyData(data);

  validateCompanyData(normalizedData);

  const cleanedData = cleanFilings(normalizedData.filings);

  const financials = prepareFinancials(cleanedData.accounts);

  const story = generateStory(cleanedData, financials);

  const incorporation = cleanedData.filings.find(
    (filing) => filing.form === "Incorporation"
  );

  return {
    company: normalizedData.company,
    cleanedData,
    financials,
    story,
    incorporationDate: incorporation?.filed || null
  };
}


function App() {

  const [dashboardData, setDashboardData] = useState(null);

  const [isCustomData, setIsCustomData] = useState(false);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");
  const [importMessage, setImportMessage] = useState("");
  const [displayUnit, setDisplayUnit] = useState("rupees");
  const [sourceRequest, setSourceRequest] = useState(null);
  const sourceRequestSequence = useRef(0);

  const handleSourceClick = useCallback((filingId) => {
    sourceRequestSequence.current += 1;
    setSourceRequest({ filingId, sequence: sourceRequestSequence.current });
  }, []);

  const handleSourceFocused = useCallback(() => {
    setSourceRequest(null);
  }, []);


  // Load default sample company
  async function loadSampleData() {

    setLoading(true);
    setError("");

    try {

      const response = await fetch("/filings.json");

      if (!response.ok) {
        throw new Error("Could not load sample company data.");
      }

      const data = await response.json();

      const processed = processCompanyData(data);

      setDashboardData(processed);
      setIsCustomData(false);
      setSourceRequest(null);
      setImportMessage("");

    } catch (err) {

      setError(err.message);

    } finally {

      setLoading(false);

    }
  }


  // Load sample data when application starts
  useEffect(() => {
    loadSampleData();
  }, []);


  // Handle user JSON upload
  async function handleFileUpload(event) {

    const file = event.target.files?.[0];

    // Allow selecting the same file again
    event.target.value = "";

    if (!file) return;

    setError("");
    setImportMessage("");

    try {

      if (!file.name.toLowerCase().endsWith(".json")) {
        throw new Error("Please upload a JSON file.");
      }

      if (file.size > MAX_UPLOAD_BYTES) {
        throw new Error("The file is larger than 10 MB. Please upload a smaller JSON file.");
      }

      const text = await file.text();

      const data = JSON.parse(text);

      const processed = processCompanyData(data);

      setDashboardData(processed);
      setIsCustomData(true);
      setSourceRequest(null);
      setImportMessage(
        `Imported ${processed.cleanedData.filings.length} unique filing records.`
      );

    } catch (err) {
      setImportMessage("");
      setError(
        err instanceof SyntaxError
          ? "Invalid JSON file. Please check its formatting."
          : err instanceof Error
            ? err.message
            : "Could not process this file."
      );

    }
  }


  // Display loading state
  if (loading) {
    return <div className="status-message">Loading company data...</div>;
  }


  // Display initial loading error
  if (!dashboardData) {
    return (
      <div className="status-message">
        <h2>Unable to load company data</h2>
        <p>{error}</p>

        <button onClick={loadSampleData}>
          Try again
        </button>
      </div>
    );
  }


  const { company, cleanedData, financials, story, incorporationDate } =
    dashboardData;


  const availableYears = financials.yearlyData.filter(
    (item) => item.hasData
  );

  const reportingPeriod = availableYears.length > 0
    ? `${availableYears[0].financial_year} – ${
        availableYears[availableYears.length - 1].financial_year
      }`
    : null;


  return (

    <main className="dashboard-container">

      <Header
        companyName={company}
        reportingPeriod={reportingPeriod}
        isCustomData={isCustomData}
        onFileUpload={handleFileUpload}
        onReset={loadSampleData}
      />


      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      {importMessage && (
        <div className="success-message" role="status" aria-live="polite">
          {importMessage}
        </div>
      )}


      <OverviewCards
        financials={financials}
        incorporationDate={incorporationDate}
        displayUnit={displayUnit}
      />


      <CompanyInsights
        insights={story.financialInsights}
        onSourceClick={handleSourceClick}
      />

      <FinancialCharts
        yearlyData={financials.yearlyData}
        displayUnit={displayUnit}
        onUnitChange={setDisplayUnit}
      />

      <CompanyTimeline
        timeline={story.timeline}
        yearlyData={financials.yearlyData}
        displayUnit={displayUnit}
        onSourceClick={handleSourceClick}
      />

      <DataQualityReport cleanedData={cleanedData} />

      <FilingTable
        filings={cleanedData.filings}
        sourceRequest={sourceRequest}
        onSourceFocused={handleSourceFocused}
      />

    </main>
  );
}

export default App;
