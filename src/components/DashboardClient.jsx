"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  DATA_URL,
  DEFAULT_COUNTRY,
  DEFAULT_YEAR,
  countryLabel
} from "../lib/energyUtils";
import Navbar from "./Navbar";
import SummaryBand from "./SummaryBand";
import TrendLineChart from "./TrendLineChart";
import AseanBarChart from "./AseanBarChart";
import MixPieChart from "./MixPieChart";
import AseanDataTable from "./AseanDataTable";
import FooterBanner from "./FooterBanner";

export default function DashboardClient() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const [selectedCountry, setSelectedCountry] = useState(DEFAULT_COUNTRY);
  const [selectedYear, setSelectedYear] = useState(DEFAULT_YEAR);
  const [lineMode, setLineMode] = useState("generation");
  const [barMetric, setBarMetric] = useState("renewables_share_elec");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortKey, setSortKey] = useState("electricity_generation");
  const [sortDir, setSortDir] = useState("desc");

  const loadDataset = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch(DATA_URL, { cache: "no-cache" });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} saat mengambil ${DATA_URL}`);
      }
      const data = await res.json();
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error("Dataset kosong atau format JSON tidak sesuai.");
      }
      setRows(data);
    } catch (err) {
      setErrorMsg(
        `Gagal memuat dataset (${err.message}). Coba muat ulang data atau periksa koneksi Anda.`
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDataset();
  }, [loadDataset]);

  const countries = useMemo(
    () =>
      [...new Set(rows.map((r) => r.country))].sort((a, b) =>
        countryLabel(a).localeCompare(countryLabel(b), "id")
      ),
    [rows]
  );

  const years = useMemo(
    () => [...new Set(rows.map((r) => r.year))].sort((a, b) => b - a),
    [rows]
  );

  const handleSortChange = useCallback(
    (key) => {
      if (sortKey === key) {
        setSortDir((prev) => (prev === "desc" ? "asc" : "desc"));
      } else {
        setSortKey(key);
        setSortDir(key === "country" ? "asc" : "desc");
      }
    },
    [sortKey]
  );

  const handleReset = useCallback(() => {
    setSelectedCountry(DEFAULT_COUNTRY);
    setSelectedYear(DEFAULT_YEAR);
    setLineMode("generation");
    setBarMetric("renewables_share_elec");
    setSearchQuery("");
    setSortKey("electricity_generation");
    setSortDir("desc");
  }, []);

  return (
    <>
      <a className="skip-link" href="#konten-utama">
        Lewati ke konten utama
      </a>

      <Navbar />

      <main id="konten-utama" className="container main-content">
        <section className="page-intro" aria-labelledby="judul-dashboard">
          <div className="intro-copy">
            <h1 id="judul-dashboard">Transisi Energi &amp; Bauran Kelistrikan ASEAN (2015-2024)</h1>
            <p className="intro-desc">
              Evaluasi pergeseran pembangkitan listrik energi fosil terhadap energi terbarukan di 10
              negara ASEAN berdasarkan data tahunan{" "}
              <a
                href="https://ourworldindata.org/energy"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-link"
              >
                Our World in Data (Ember &amp; Energy Institute)
              </a>
              .
            </p>
          </div>

          <form
            className="filter-bar"
            id="filter-form"
            aria-label="Filter negara dan tahun analisis"
            onSubmit={(e) => e.preventDefault()}
          >
            <div className="control-group">
              <label htmlFor="select-country" className="control-label">
                Negara Fokus
              </label>
              <select
                id="select-country"
                className="control-select"
                name="country"
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(e.target.value)}
                disabled={countries.length === 0}
              >
                {countries.length === 0 ? (
                  <option value={DEFAULT_COUNTRY}>{DEFAULT_COUNTRY}</option>
                ) : (
                  countries.map((c) => (
                    <option key={c} value={c}>
                      {countryLabel(c)}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="control-group">
              <label htmlFor="select-year" className="control-label">
                Tahun Analisis
              </label>
              <select
                id="select-year"
                className="control-select"
                name="year"
                value={String(selectedYear)}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                disabled={years.length === 0}
              >
                {years.length === 0 ? (
                  <option value={DEFAULT_YEAR}>{DEFAULT_YEAR}</option>
                ) : (
                  years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))
                )}
              </select>
            </div>

            <button
              type="button"
              id="btn-reset-filter"
              className="btn-secondary"
              onClick={handleReset}
            >
              Reset Default
            </button>
          </form>
        </section>

        {loading && (
          <div id="state-loading" className="status-panel" role="status" aria-live="polite">
            <p className="status-title">Memuat dataset kelistrikan ASEAN (2015-2024)...</p>
            <p className="status-text">
              Mengambil 100 baris data historis untuk 10 negara dari berkas lokal JSON.
            </p>
          </div>
        )}

        {!loading && errorMsg && (
          <div id="state-error" className="status-panel status-error" role="alert">
            <p className="status-title">Gagal memuat data kelistrikan</p>
            <p className="status-text">{errorMsg}</p>
            <button
              type="button"
              id="btn-retry-load"
              className="btn-primary"
              onClick={loadDataset}
            >
              Muat Ulang Data
            </button>
          </div>
        )}

        {!loading && !errorMsg && rows.length > 0 && (
          <div id="dashboard-body">
            <SummaryBand
              rows={rows}
              selectedCountry={selectedCountry}
              selectedYear={selectedYear}
            />

            <TrendLineChart
              rows={rows}
              selectedCountry={selectedCountry}
              selectedYear={selectedYear}
              lineMode={lineMode}
              onChangeMode={setLineMode}
            />

            <div className="analytical-split">
              <AseanBarChart
                rows={rows}
                selectedCountry={selectedCountry}
                selectedYear={selectedYear}
                barMetric={barMetric}
                onChangeMetric={setBarMetric}
                onSelectCountry={setSelectedCountry}
              />

              <MixPieChart
                rows={rows}
                selectedCountry={selectedCountry}
                selectedYear={selectedYear}
              />
            </div>

            <AseanDataTable
              rows={rows}
              selectedCountry={selectedCountry}
              selectedYear={selectedYear}
              searchQuery={searchQuery}
              sortKey={sortKey}
              sortDir={sortDir}
              onSearchChange={setSearchQuery}
              onSortChange={handleSortChange}
              onSelectCountry={setSelectedCountry}
            />
          </div>
        )}
      </main>

      <FooterBanner />
    </>
  );
}
