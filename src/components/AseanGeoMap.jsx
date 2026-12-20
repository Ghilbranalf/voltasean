"use client";

import { useMemo, useState } from "react";
import { geoMercator, geoPath, geoGraticule } from "d3-geo";
import {
  CHOROPLETH_STOPS,
  METRIC_CONFIG,
  QUICK_COUNTRIES,
  countryLabel,
  formatNum,
  getChoroplethColor,
  safeVal
} from "../lib/energyUtils";

const MAP_WIDTH = 760;
const MAP_HEIGHT = 440;

// Small nations get interactive ring callouts so they are effortless to hover/tap
const MICRO_MARKERS = [
  { country: "Singapore", coords: [103.82, 1.35], labelDx: -10, labelDy: 18, anchor: "end" },
  { country: "Brunei", coords: [114.72, 4.53], labelDx: 0, labelDy: -12, anchor: "middle" }
];

export default function AseanGeoMap({
  geoData,
  rows,
  selectedCountry,
  selectedYear,
  activeMetric,
  onChangeMetric,
  onSelectCountry
}) {
  const [hoveredCountry, setHoveredCountry] = useState(null);

  const yearMap = useMemo(() => {
    const m = new Map();
    rows.forEach((r) => {
      if (r.year === selectedYear) m.set(r.country, r);
    });
    return m;
  }, [rows, selectedYear]);

  const { minVal, maxVal, aseanAvgCarbon } = useMemo(() => {
    const yearRows = [...yearMap.values()];
    const vals = yearRows.map((r) => r[activeMetric]).filter((v) => v !== null && v !== undefined);
    const ciVals = yearRows
      .map((r) => r.carbon_intensity_elec)
      .filter((v) => v !== null && v !== undefined);
    return {
      minVal: vals.length ? Math.min(...vals) : 0,
      maxVal: vals.length ? Math.max(...vals) : 100,
      aseanAvgCarbon: ciVals.length
        ? ciVals.reduce((acc, v) => acc + v, 0) / ciVals.length
        : 0
    };
  }, [yearMap, activeMetric]);

  const { projection, pathGen, graticulePath } = useMemo(() => {
    if (!geoData) return { projection: null, pathGen: null, graticulePath: "" };
    const proj = geoMercator().fitExtent(
      [
        [18, 22],
        [MAP_WIDTH - 18, MAP_HEIGHT - 22]
      ],
      geoData
    );
    const gen = geoPath(proj);
    const grat = geoGraticule().step([10, 10])();
    return {
      projection: proj,
      pathGen: gen,
      graticulePath: gen(grat) || ""
    };
  }, [geoData]);

  const activeData = yearMap.get(selectedCountry) || null;
  const prevData = useMemo(
    () => rows.find((r) => r.country === selectedCountry && r.year === selectedYear - 1) || null,
    [rows, selectedCountry, selectedYear]
  );

  const { genRank, renRank } = useMemo(() => {
    const list = [...yearMap.values()].filter((r) => r.electricity_generation !== null);
    const byGen = [...list].sort((a, b) => b.electricity_generation - a.electricity_generation);
    const byRen = [...list].sort(
      (a, b) => safeVal(b.renewables_share_elec) - safeVal(a.renewables_share_elec)
    );
    return {
      genRank: byGen.findIndex((r) => r.country === selectedCountry) + 1,
      renRank: byRen.findIndex((r) => r.country === selectedCountry) + 1
    };
  }, [yearMap, selectedCountry]);

  let yoyLabel = `Awal ${selectedYear}`;
  let yoyPositive = true;
  if (activeData && prevData && prevData.electricity_generation > 0) {
    const pct =
      ((activeData.electricity_generation - prevData.electricity_generation) /
        prevData.electricity_generation) *
      100;
    yoyPositive = pct >= 0;
    yoyLabel = `${pct >= 0 ? "+" : ""}${formatNum(pct, 1)}% YoY`;
  }

  const metricInfo = METRIC_CONFIG[activeMetric];
  const inspectedCountry = hoveredCountry || selectedCountry;
  const inspectedRow = yearMap.get(inspectedCountry) || null;

  const renPct = activeData ? Math.min(100, Math.max(0, safeVal(activeData.renewables_share_elec))) : 0;
  const fosPct = activeData ? Math.min(100, Math.max(0, safeVal(activeData.fossil_share_elec))) : 0;
  const carbonPct = activeData
    ? Math.min(100, Math.max(4, (safeVal(activeData.carbon_intensity_elec) / 950) * 100))
    : 0;
  const avgCarbonPct = Math.min(100, Math.max(4, (aseanAvgCarbon / 950) * 100));

  return (
    <section id="peta" className="geo-cockpit" aria-labelledby="heading-geo">
      <div className="panel geo-map-panel">
        <div className="panel-header">
          <div className="panel-heading-group">
            <h2 id="heading-geo" className="panel-title">
              Peta Geospasial ASEAN ({selectedYear})
            </h2>
          </div>

          <div className="segmented-control" role="group" aria-label="Pilih lapisan metrik peta">
            {Object.entries(METRIC_CONFIG).map(([key, cfg]) => (
              <button
                key={key}
                type="button"
                className={`seg-btn${activeMetric === key ? " is-active" : ""}`}
                aria-pressed={activeMetric === key}
                onClick={() => onChangeMetric(key)}
              >
                {cfg.shortLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="geo-stage">
          {!geoData || !pathGen ? (
            <div className="geo-placeholder">Memuat peta vektor ASEAN...</div>
          ) : (
            <svg
              viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
              className="geo-svg"
              role="img"
              aria-label={`Peta choropleth ${metricInfo.title} 10 negara ASEAN tahun ${selectedYear}`}
            >
              <path d={graticulePath} className="geo-graticule" />

              {geoData.features.map((feature) => {
                const code = feature.properties.country;
                const row = yearMap.get(code);
                const val = row ? row[activeMetric] : null;
                const fill = getChoroplethColor(val, minVal, maxVal);
                const isSelected = code === selectedCountry;
                const isHovered = code === hoveredCountry;

                return (
                  <path
                    key={code}
                    d={pathGen(feature) || ""}
                    fill={fill}
                    className={`geo-country${isSelected ? " is-selected" : ""}${isHovered ? " is-hovered" : ""}`}
                    tabIndex={0}
                    role="button"
                    aria-label={`${countryLabel(code)}: ${formatNum(val, metricInfo.decimals)}${metricInfo.unit}`}
                    aria-pressed={isSelected}
                    onMouseEnter={() => setHoveredCountry(code)}
                    onMouseLeave={() => setHoveredCountry(null)}
                    onFocus={() => setHoveredCountry(code)}
                    onBlur={() => setHoveredCountry(null)}
                    onClick={() => onSelectCountry(code)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelectCountry(code);
                      }
                    }}
                  />
                );
              })}

              {projection &&
                MICRO_MARKERS.map((m) => {
                  const pt = projection(m.coords);
                  if (!pt) return null;
                  const [cx, cy] = pt;
                  const row = yearMap.get(m.country);
                  const val = row ? row[activeMetric] : null;
                  const isSelected = m.country === selectedCountry;
                  const isHovered = m.country === hoveredCountry;

                  return (
                    <g
                      key={m.country}
                      className={`geo-marker${isSelected ? " is-selected" : ""}${isHovered ? " is-hovered" : ""}`}
                      tabIndex={0}
                      role="button"
                      aria-label={`${countryLabel(m.country)}: ${formatNum(val, metricInfo.decimals)}${metricInfo.unit}`}
                      onMouseEnter={() => setHoveredCountry(m.country)}
                      onMouseLeave={() => setHoveredCountry(null)}
                      onFocus={() => setHoveredCountry(m.country)}
                      onBlur={() => setHoveredCountry(null)}
                      onClick={() => onSelectCountry(m.country)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onSelectCountry(m.country);
                        }
                      }}
                    >
                      <circle cx={cx} cy={cy} r={11} className="geo-marker-hit" />
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isSelected ? 6 : 4.5}
                        fill={getChoroplethColor(val, minVal, maxVal)}
                        className="geo-marker-dot"
                      />
                      <text
                        x={cx + m.labelDx}
                        y={cy + m.labelDy}
                        textAnchor={m.anchor}
                        className="geo-marker-label"
                      >
                        {countryLabel(m.country)}
                      </text>
                    </g>
                  );
                })}
            </svg>
          )}

          {inspectedRow && (
            <div className="geo-hud" aria-live="polite">
              <div className="geo-hud-head">
                <span className="geo-hud-country">{countryLabel(inspectedCountry)}</span>
                <span className="geo-hud-year mono">{selectedYear}</span>
              </div>
              <div className="geo-hud-metrics mono">
                <div>
                  <span className="geo-hud-key">Terbarukan</span>
                  <strong className="text-clean">
                    {formatNum(inspectedRow.renewables_share_elec, 1)}%
                  </strong>
                </div>
                <div>
                  <span className="geo-hud-key">Total</span>
                  <strong>{formatNum(inspectedRow.electricity_generation, 1)} TWh</strong>
                </div>
                <div>
                  <span className="geo-hud-key">Karbon</span>
                  <strong>{formatNum(inspectedRow.carbon_intensity_elec, 0)} g</strong>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="geo-legend">
          <span className="geo-legend-label">{metricInfo.title}</span>
          <div className="geo-legend-scale">
            <span className="mono">
              {formatNum(minVal, metricInfo.decimals)}
              {metricInfo.unit}
            </span>
            <div className="geo-legend-swatches" aria-hidden="true">
              {CHOROPLETH_STOPS.map((color) => (
                <span key={color} style={{ backgroundColor: color }} />
              ))}
            </div>
            <span className="mono">
              {formatNum(maxVal, metricInfo.decimals)}
              {metricInfo.unit}
            </span>
          </div>
        </div>
      </div>

      <aside className="panel telemetry-panel" aria-label="Telemetri negara fokus">
        <div className="telemetry-top">
          <div>
            <p className="metric-kicker">
              {countryLabel(selectedCountry)} ({selectedYear})
            </p>
            <div className="hero-value-row">
              <span className="hero-number mono">
                {activeData ? formatNum(activeData.electricity_generation, 2) : "N/A"}
              </span>
              <span className="hero-unit">TWh</span>
            </div>
          </div>

          <div className="rank-pills mono">
            <span className="data-chip">#{genRank} Skala</span>
            <span className="data-chip data-chip-accent">#{renRank} Hijau</span>
          </div>
        </div>

        <p className={`yoy-tag mono${yoyPositive ? " is-up" : " is-down"}`}>{yoyLabel}</p>

        <div className="split-meter">
          <div className="split-meter-labels">
            <span>
              Terbarukan <strong className="mono text-clean">{formatNum(renPct, 1)}%</strong>
            </span>
            <span>
              Fosil <strong className="mono text-fossil">{formatNum(fosPct, 1)}%</strong>
            </span>
          </div>
          <div className="split-meter-track" aria-hidden="true">
            <div className="split-meter-clean" style={{ width: `${renPct}%` }} />
            <div className="split-meter-fossil" style={{ width: `${fosPct}%` }} />
          </div>
          <div className="split-meter-sub mono">
            <span>{activeData ? `${formatNum(activeData.renewables_electricity, 1)} TWh` : "-"}</span>
            <span>{activeData ? `${formatNum(activeData.fossil_electricity, 1)} TWh` : "-"}</span>
          </div>
        </div>

        <div className="carbon-meter">
          <div className="split-meter-labels">
            <span>Intensitas Karbon</span>
            <strong className="mono">
              {activeData ? `${formatNum(activeData.carbon_intensity_elec, 0)} gCO2/kWh` : "N/A"}
            </strong>
          </div>
          <div className="carbon-track" aria-hidden="true">
            <div className="carbon-fill" style={{ width: `${carbonPct}%` }} />
            <div
              className="carbon-avg-marker"
              style={{ left: `${avgCarbonPct}%` }}
              title={`Rata-rata ASEAN: ${formatNum(aseanAvgCarbon, 0)} gCO2/kWh`}
            />
          </div>
          <div className="split-meter-sub mono">
            <span>0</span>
            <span>Rata-rata ASEAN: {formatNum(aseanAvgCarbon, 0)} g</span>
          </div>
        </div>

        <div className="quick-jump">
          <span className="quick-jump-label">Pilih cepat negara</span>
          <div className="quick-chip-grid">
            {QUICK_COUNTRIES.map((code) => (
              <button
                key={code}
                type="button"
                className={`quick-chip${selectedCountry === code ? " is-active" : ""}`}
                aria-pressed={selectedCountry === code}
                onClick={() => onSelectCountry(code)}
              >
                {countryLabel(code)}
              </button>
            ))}
          </div>
        </div>
      </aside>
    </section>
  );
}
