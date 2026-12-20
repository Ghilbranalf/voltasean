"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ADMIN1_URL,
  CITIES_URL,
  DATA_URL,
  GEO_URL,
  PLANTS_URL,
  DEFAULT_COUNTRY,
  DEFAULT_YEAR
} from "../lib/energyUtils";
import Navbar from "./Navbar";
import AseanGeoMap from "./AseanGeoMap";
import TrendLineChart from "./TrendLineChart";
import AseanBarChart from "./AseanBarChart";
import MixPieChart from "./MixPieChart";
import AseanDataTable from "./AseanDataTable";
import FooterBanner from "./FooterBanner";
import RevealSection from "./RevealSection";

export default function DashboardClient() {
  const [rows, setRows] = useState([]);
  const [geoData, setGeoData] = useState(null);
  const [admin1Data, setAdmin1Data] = useState(null);
  const [cities, setCities] = useState([]);
  const [plants, setPlants] = useState([]);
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
      const [dataRes, geoRes, plantsRes] = await Promise.all([
        fetch(DATA_URL, { cache: "no-cache" }),
        fetch(GEO_URL, { cache: "no-cache" }),
        fetch(PLANTS_URL, { cache: "no-cache" })
      ]);
      if (!dataRes.ok) throw new Error(`HTTP ${dataRes.status} saat mengambil dataset`);
      if (!geoRes.ok) throw new Error(`HTTP ${geoRes.status} saat mengambil peta GeoJSON`);
      if (!plantsRes.ok) throw new Error(`HTTP ${plantsRes.status} saat mengambil titik pembangkit`);

      const [data, geo, plantList] = await Promise.all([
        dataRes.json(),
        geoRes.json(),
        plantsRes.json()
      ]);
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error("Dataset kosong atau format JSON tidak sesuai.");
      }
      setRows(data);
      setGeoData(geo);
      setPlants(Array.isArray(plantList) ? plantList : []);

      // Load detailed ADM1 province boundaries and city labels without blocking first paint
      Promise.all([
        fetch(ADMIN1_URL).then((r) => (r.ok ? r.json() : null)),
        fetch(CITIES_URL).then((r) => (r.ok ? r.json() : []))
      ])
        .then(([adm1, cityList]) => {
          if (adm1) setAdmin1Data(adm1);
          if (Array.isArray(cityList)) setCities(cityList);
        })
        .catch(() => {});
    } catch (err) {
      setErrorMsg(`Gagal memuat data (${err.message}). Coba muat ulang.`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDataset();
  }, [loadDataset]);

  const yearsAsc = useMemo(
    () => [...new Set(rows.map((r) => r.year))].sort((a, b) => a - b),
    [rows]
  );

  const minYear = yearsAsc[0] || 2015;
  const maxYear = yearsAsc[yearsAsc.length - 1] || 2024;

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

  const handleTogglePlay = useCallback(() => {
    if (!isPlaying && selectedYear === maxYear) {
      setSelectedYear(minYear);
    }
    setIsPlaying((prev) => !prev);
  }, [isPlaying, selectedYear, minYear, maxYear]);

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

  return (
    <>
      <a className="skip-link" href="#konten-utama">
        Lewati ke konten utama
      </a>

      <Navbar ready={!loading && !errorMsg && rows.length > 0} />

      <main id="konten-utama">
        {loading && (
          <div className="container main-content" id="state-loading" role="status" aria-live="polite">
            <span className="sr-only">Memuat peta geospasial dan 273 titik pembangkit ASEAN</span>
            <div className="skeleton-stage">
              <div className="skeleton-map">
                <div className="skeleton-bar sk-w-40" />
                <div className="skeleton-pills">
                  <span className="skeleton-pill" />
                  <span className="skeleton-pill" />
                  <span className="skeleton-pill" />
                  <span className="skeleton-pill" />
                </div>
              </div>
              <div className="skeleton-dock">
                <div className="skeleton-bar sk-w-60" />
                <div className="skeleton-metric" />
                <div className="skeleton-bar sk-w-100" />
                <div className="skeleton-grid">
                  <div className="skeleton-box" />
                  <div className="skeleton-box" />
                </div>
                <div className="skeleton-bar sk-w-100" />
                <div className="skeleton-bar sk-w-80" />
              </div>
            </div>
          </div>
        )}

        {!loading && errorMsg && (
          <div className="container main-content">
            <div id="state-error" className="status-panel status-error" role="alert">
              <p className="status-title">Koneksi data terganggu</p>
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
          </div>
        )}

        {!loading && !errorMsg && rows.length > 0 && (
          <div id="dashboard-body">
            <AseanGeoMap
              geoData={geoData}
              admin1Data={admin1Data}
              cities={cities}
              plants={plants}
              rows={rows}
              selectedCountry={selectedCountry}
              selectedYear={selectedYear}
              minYear={minYear}
              maxYear={maxYear}
              isPlaying={isPlaying}
              activeMetric={activeMetric}
              onChangeMetric={setActiveMetric}
              onSelectCountry={setSelectedCountry}
              onSelectYear={(y) => {
                setIsPlaying(false);
                setSelectedYear(y);
              }}
              onTogglePlay={handleTogglePlay}
              onResetAll={handleReset}
            />

            <div className="container charts-shell">
              <RevealSection>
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
              </RevealSection>

              <div className="analytical-split">
                <RevealSection delay={60}>
                  <AseanBarChart
                    rows={rows}
                    selectedCountry={selectedCountry}
                    selectedYear={selectedYear}
                    barMetric={activeMetric}
                    onChangeMetric={setActiveMetric}
                    onSelectCountry={setSelectedCountry}
                  />
                </RevealSection>

                <RevealSection delay={140}>
                  <MixPieChart
                    rows={rows}
                    selectedCountry={selectedCountry}
                    selectedYear={selectedYear}
                  />
                </RevealSection>
              </div>

              <RevealSection delay={80}>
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
              </RevealSection>
            </div>
          </div>
        )}
      </main>

      <FooterBanner />
    </>
  );
}
