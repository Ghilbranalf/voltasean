"use client";

import { useMemo, useRef } from "react";
import { CSV_URL, countryLabel, formatNum, safeVal } from "../lib/energyUtils";

const COLUMNS = [
  { key: "country", label: "Negara", numeric: false },
  { key: "electricity_generation", label: "Total (TWh)", numeric: true },
  { key: "fossil_electricity", label: "Fosil (TWh)", numeric: true },
  { key: "renewables_electricity", label: "Terbarukan (TWh)", numeric: true },
  { key: "renewables_share_elec", label: "Terbarukan (%)", numeric: true },
  { key: "carbon_intensity_elec", label: "Karbon (gCO2/kWh)", numeric: true }
];

export default function AseanDataTable({
  rows,
  selectedCountry,
  selectedYear,
  searchQuery,
  sortKey,
  sortDir,
  onSearchChange,
  onSortChange,
  onSelectCountry
}) {
  const searchRef = useRef(null);

  const visibleRows = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    let list = rows.filter((r) => r.year === selectedYear);

    if (query) {
      list = list.filter((r) => {
        const idName = countryLabel(r.country).toLowerCase();
        const enName = r.country.toLowerCase();
        return idName.includes(query) || enName.includes(query);
      });
    }

    return [...list].sort((a, b) => {
      const dir = sortDir === "asc" ? 1 : -1;
      if (sortKey === "country") {
        return countryLabel(a.country).localeCompare(countryLabel(b.country), "id") * dir;
      }
      return (safeVal(a[sortKey]) - safeVal(b[sortKey])) * dir;
    });
  }, [rows, selectedYear, searchQuery, sortKey, sortDir]);

  return (
    <section id="data-tabel" className="panel panel-full" aria-labelledby="heading-table">
      <div className="panel-header">
        <div className="panel-heading-group">
          <h2 id="heading-table" className="panel-title">
            Data ASEAN ({selectedYear})
          </h2>
        </div>

        <div className="table-actions">
          <div className="search-field">
            <label htmlFor="table-search" className="sr-only">
              Cari negara ASEAN
            </label>
            <input
              ref={searchRef}
              type="search"
              id="table-search"
              className="control-input"
              placeholder="Cari negara..."
              autoComplete="off"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>

          <a href={CSV_URL} download="asean-energy-2015-2024.csv" className="btn-primary btn-island">
            <span>Unduh CSV</span>
            <span className="btn-icon-well" aria-hidden="true">
              <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                <path
                  d="M7 2.25V9.25M7 9.25L4 6.25M7 9.25L10 6.25M2.5 11.75H11.5"
                  stroke="currentColor"
                  strokeWidth="1.65"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </a>
        </div>
      </div>

      <div className="table-scroll" tabIndex={0} aria-label="Tabel data dapat digulir secara horizontal">
        <table className="data-table">
          <thead>
            <tr>
              {COLUMNS.map((col) => {
                const isSorted = col.key === sortKey;
                const arrow = isSorted ? (sortDir === "asc" ? " ▲" : " ▼") : "";
                return (
                  <th key={col.key} scope="col" className={col.numeric ? "num-col" : undefined}>
                    <button
                      type="button"
                      className={`sort-btn${isSorted ? " is-sorted" : ""}`}
                      onClick={() => onSortChange(col.key)}
                    >
                      {col.label}
                      {arrow}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody id="asean-table-body">
            {visibleRows.map((r) => {
              const isSelected = r.country === selectedCountry;
              const renPct = Math.min(100, Math.max(0, safeVal(r.renewables_share_elec)));
              return (
                <tr
                  key={r.country}
                  className={isSelected ? "is-selected" : undefined}
                  onClick={() => onSelectCountry(r.country)}
                >
                  <td>
                    <button
                      type="button"
                      className="country-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectCountry(r.country);
                      }}
                    >
                      {countryLabel(r.country)}
                    </button>
                  </td>
                  <td className="num-col mono">{formatNum(r.electricity_generation, 2)}</td>
                  <td className="num-col mono">{formatNum(r.fossil_electricity, 2)}</td>
                  <td className="num-col mono">{formatNum(r.renewables_electricity, 2)}</td>
                  <td className="num-col mono">
                    <div className="table-meter-cell">
                      <span className="text-clean">{formatNum(r.renewables_share_elec, 1)}%</span>
                      <span className="mini-bar-track" aria-hidden="true">
                        <span className="mini-bar-fill" style={{ width: `${renPct}%` }} />
                      </span>
                    </div>
                  </td>
                  <td className="num-col mono">{formatNum(r.carbon_intensity_elec, 0)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {visibleRows.length === 0 && (
        <div id="table-empty" className="inline-empty">
          <p>
            Tidak ada negara yang cocok dengan &quot;{searchQuery}&quot;.
          </p>
          <button
            type="button"
            id="btn-clear-search"
            className="btn-secondary"
            onClick={() => {
              onSearchChange("");
              searchRef.current?.focus();
            }}
          >
            Hapus Pencarian
          </button>
        </div>
      )}
    </section>
  );
}
