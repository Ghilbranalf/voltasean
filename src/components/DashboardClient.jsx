"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  DATA_URL,
  GEO_URL,
  DEFAULT_COUNTRY,
  DEFAULT_YEAR,
  countryLabel
} from "../lib/energyUtils";
import Navbar from "./Navbar";
import AseanGeoMap from "./AseanGeoMap";
import TrendLineChart from "./TrendLineChart";
import AseanBarChart from "./AseanBarChart";
import MixPieChart from "./MixPieChart";
import AseanDataTable from "./AseanDataTable";
import FooterBanner from "./FooterBanner";

export default function DashboardClient() {
  const [rows, setRows] = useState([]);
  const [geoData, setGeoData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const [selectedCountry, setSelectedCountry] = useState(DEFAULT_COUNTRY);
  const [selectedYear, setSelectedYear] = useState(DEFAULT_YEAR);
  const [isPlaying, setIsPlaying] = useState(false);

  const [activeMetric, setActiveMetric] = useState("renewables_share_elec");
  const [lineMode, setLineMode] = useState("generation");
  const [compareAvg, setCompareAvg] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [sortKey, setSortKey] = useState("electricity_generation");
  const [sortDir, setSortDir] = useState("desc");

  const loadDataset = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const [dataRes, geoRes] = await Promise.all([
        fetch(DATA_URL, { cache: "no-cache" }),
        fetch(GEO_URL, { cache: "no-cache" })
      ]);
      if (!dataRes.ok) {
        throw new Error(`HTTP ${dataRes.status} saat mengambil dataset`);
      }
      if (!geoRes.ok) {
        throw new Error(`HTTP ${geoRes.status} saat mengambil peta GeoJSON`);
      }
      const [data, geo] = await Promise.all([dataRes.json(), geoRes.json()]);
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error("Dataset kosong atau format JSON tidak sesuai.");
      }
      setRows(data);
      setGeoData(geo);
    } catch (err) {
      setErrorMsg(`Gagal memuat data (${err.message}). Coba muat ulang.`);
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

  const yearsAsc = useMemo(
    () => [...new Set(rows.map((r) => r.year))].sort((a, b) => a - b),
    [rows]
  );

  // Auto-play 2015-2024 timeline animation
  useEffect(() => {
    if (!isPlaying || yearsAsc.length === 0) return;
    const timer = setInterval(() => {
      setSelectedYear((prev) => {
        const idx = yearsAsc.indexOf(prev);
        if (idx === -1 || idx >= yearsAsc.length - 1) {
          return yearsAsc[0];
        }
        return yearsAsc[idx + 1];
      });
    }, 950);
    return () => clearInterval(timer);
  }, [isPlaying, yearsAsc]);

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
    setIsPlaying(false);
    setSelectedCountry(DEFAULT_COUNTRY);
    setSelectedYear(DEFAULT_YEAR);
    setActiveMetric("renewables_share_elec");
    setLineMode("generation");
    setCompareAvg(false);
    setSearchQuery("");
    setSortKey("electricity_generation");
    setSortDir("desc");
  }, []);

  const minYear = yearsAsc[0] || 2015;
  const maxYear = yearsAsc[yearsAsc.length - 1] || 2024;

  return (
    <>
      <a className="skip-link" href="#konten-utama">
        Lewati ke konten utama
      </a>

      <Navbar />

      <main id="konten-utama" className="container main-content">
        <section className="command-header" aria-labelledby="judul-dashboard">
          <div className="command-title-block">
            <h1 id="judul-dashboard">Transisi Energi ASEAN</h1>
            <p className="command-sub">Peta geospasial &amp; bauran kelistrikan 10 negara</p>
          </div>

          <div className="command-bar" aria-label="Kontrol tahun dan negara">
            <div className="timeline-box">
              <button
                type="button"
                id="btn-play-timeline"
                className={`play-btn${isPlaying ? " is-playing" : ""}`}
                aria-pressed={isPlaying}
                aria-label={isPlaying ? "Jeda animasi tahun" : "Putar animasi 2015 hingga 2024"}
                onClick={() => {
                  if (!isPlaying && selectedYear === maxYear) {
                    setSelectedYear(minYear);
                  }
                  setIsPlaying((prev) => !prev);
                }}
              >
                {isPlaying ? (
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
                    <rect x="2" y="2" width="3.5" height="10" rx="1" />
                    <rect x="8.5" y="2" width="3.5" height="10" rx="1" />
                  </svg>
                ) : (
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
                    <path d="M3 2L12 7L3 12V2Z" />
                  </svg>
                )}
                <span>{isPlaying ? "Jeda" : "Putar"}</span>
              </button>

              <div className="slider-wrap">
                <label htmlFor="year-slider" className="sr-only">
                  Pilih tahun analisis
                </label>
                <input
                  id="year-slider"
                  type="range"
                  className="year-slider"
                  min={minYear}
                  max={maxYear}
                  step={1}
                  value={selectedYear}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setSelectedYear(Number(e.target.value));
                  }}
                />
                <div className="slider-ticks mono" aria-hidden="true">
                  <span>{minYear}</span>
                  <span>{maxYear}</span>
                </div>
              </div>

              <span className="active-year-badge mono" id="active-year-readout">
                {selectedYear}
              </span>
            </div>

            <div className="command-select-group">
              <label htmlFor="select-country" className="sr-only">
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

              <button
                type="button"
                id="btn-reset-filter"
                className="btn-secondary"
                onClick={handleReset}
              >
                Reset
              </button>
            </div>
          </div>
        </section>

        {loading && (
          <div id="state-loading" className="status-panel" role="status" aria-live="polite">
            <p className="status-title">Memuat peta &amp; data ASEAN...</p>
          </div>
        )}

        {!loading && errorMsg && (
          <div id="state-error" className="status-panel status-error" role="alert">
            <p className="status-title">Gagal memuat data</p>
            <p className="status-text">{errorMsg}</p>
            <button
              type="button"
              id="btn-retry-load"
              className="btn-primary"
              onClick={loadDataset}
            >
              Muat Ulang
            </button>
          </div>
        )}

        {!loading && !errorMsg && rows.length > 0 && (
          <div id="dashboard-body">
            <AseanGeoMap
              geoData={geoData}
              rows={rows}
              selectedCountry={selectedCountry}
              selectedYear={selectedYear}
              activeMetric={activeMetric}
              onChangeMetric={setActiveMetric}
              onSelectCountry={setSelectedCountry}
            />

            <TrendLineChart
              rows={rows}
              selectedCountry={selectedCountry}
              selectedYear={selectedYear}
              lineMode={lineMode}
              compareAvg={compareAvg}
              onChangeMode={setLineMode}
              onToggleCompare={() => setCompareAvg((prev) => !prev)}
              onSelectYear={(y) => {
                setIsPlaying(false);
                setSelectedYear(y);
              }}
            />

            <div className="analytical-split">
              <AseanBarChart
                rows={rows}
                selectedCountry={selectedCountry}
                selectedYear={selectedYear}
                barMetric={activeMetric}
                onChangeMetric={setActiveMetric}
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
