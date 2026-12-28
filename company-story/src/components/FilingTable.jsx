import { useEffect, useMemo, useState } from "react";

const PAGE_SIZE = 25;

function formatDate(date) {
  if (!date) return "—";

  const parts = date.split("-");
  if (parts.length === 3) {
    return new Date(`${parts[0]}-${parts[1]}-${parts[2]}T00:00:00`).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  }

  return date;
}

function FilingTable({ filings, sourceRequest, onSourceFocused }) {
  const [search, setSearch] = useState("");
  const [selectedForm, setSelectedForm] = useState("All");
  const [page, setPage] = useState(0);
  const [highlightedIndex, setHighlightedIndex] = useState(null);

  const formTypes = useMemo(() => [
    "All",
    ...new Set(filings.map((filing) => filing.form).filter(Boolean))
  ], [filings]);

  const filteredFilings = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();
    return filings
      .map((filing, index) => ({ filing, index }))
      .filter(({ filing }) => {
        const matchesSearch = !searchTerm ||
          JSON.stringify(filing).toLowerCase().includes(searchTerm);
        const matchesForm = selectedForm === "All" || filing.form === selectedForm;
        return matchesSearch && matchesForm;
      });
  }, [filings, search, selectedForm]);

  const pageCount = Math.max(1, Math.ceil(filteredFilings.length / PAGE_SIZE));
  const visibleFilings = filteredFilings.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  useEffect(() => {
    setSearch("");
    setSelectedForm("All");
    setPage(0);
    setHighlightedIndex(null);
  }, [filings]);

  useEffect(() => {
    if (!sourceRequest) return;

    const sourceId = sourceRequest.filingId;
    const matchingFilings = filings.filter((filing) =>
      JSON.stringify(filing).toLowerCase().includes(sourceId.toLowerCase())
    );
    const matchIndex = matchingFilings.findIndex((filing) => filing.id === sourceId);

    setSearch(sourceId);
    setSelectedForm("All");
    setPage(matchIndex < 0 ? 0 : Math.floor(matchIndex / PAGE_SIZE));
  }, [filings, sourceRequest]);

  useEffect(() => {
    if (
      !sourceRequest ||
      search !== sourceRequest.filingId ||
      selectedForm !== "All"
    ) {
      return undefined;
    }

    const row = visibleFilings.find(({ filing }) =>
      filing.id === sourceRequest.filingId
    );
    if (!row) return undefined;

    setHighlightedIndex(row.index);
    const frame = requestAnimationFrame(() => {
      const element = document.getElementById(`filing-row-${row.index}`);
      element?.scrollIntoView({ behavior: "smooth", block: "center" });
      element?.focus({ preventScroll: true });
      onSourceFocused?.();
    });

    return () => cancelAnimationFrame(frame);
  }, [onSourceFocused, search, selectedForm, sourceRequest, visibleFilings]);

  const firstRecord = filteredFilings.length === 0 ? 0 : page * PAGE_SIZE + 1;
  const lastRecord = Math.min((page + 1) * PAGE_SIZE, filteredFilings.length);

  return (
    <section className="filing-section" aria-labelledby="filings-heading">
      <div className="section-heading">
        <div>
          <h2 id="filings-heading">Filing details</h2>
          <p>Search the source records behind the company story</p>
        </div>
      </div>

      <div className="filing-controls">
        <input
          aria-label="Search filings"
          type="search"
          placeholder="Search filings..."
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(0);
          }}
        />

        <select
          aria-label="Filter by filing type"
          value={selectedForm}
          onChange={(event) => {
            setSelectedForm(event.target.value);
            setPage(0);
          }}
        >
          {formTypes.map((form) => (
            <option key={form} value={form}>
              {form === "All" ? "All filing types" : form}
            </option>
          ))}
        </select>
      </div>

      <p className="filing-count" aria-live="polite">
        Showing {firstRecord}–{lastRecord} of {filteredFilings.length} matching records
        {" "}({filings.length} total)
      </p>

      <div className="table-wrapper">
        <table className="filing-table">
          <thead>
            <tr>
              <th>Filing ID</th>
              <th>Filing type</th>
              <th>Financial year</th>
              <th>Filed on</th>
              <th>Details</th>
            </tr>
          </thead>

          <tbody>
            {visibleFilings.map(({ filing, index }) => (
              <tr
                className={highlightedIndex === index ? "filing-row-highlight" : ""}
                id={`filing-row-${index}`}
                key={`${filing.id}-${index}`}
                tabIndex="-1"
              >
                <td>{filing.id || "—"}</td>
                <td>{filing.form || "—"}</td>
                <td>{filing.financial_year || "—"}</td>
                <td>{formatDate(filing.filed)}</td>
                <td>{filing.note || filing.name || filing.lender || "—"}</td>
              </tr>
            ))}

            {filteredFilings.length === 0 && (
              <tr>
                <td colSpan="5" className="empty-table">
                  {filings.length === 0
                    ? "No filing records are available for this company yet."
                    : "No matching filings found."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pageCount > 1 && (
        <nav className="table-pagination" aria-label="Filing table pages">
          <button
            disabled={page === 0}
            onClick={() => setPage((current) => Math.max(0, current - 1))}
            type="button"
          >
            Previous
          </button>
          <span>Page {page + 1} of {pageCount}</span>
          <button
            disabled={page + 1 >= pageCount}
            onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}
            type="button"
          >
            Next
          </button>
        </nav>
      )}
    </section>
  );
}

export default FilingTable;
