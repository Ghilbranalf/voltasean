"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { geoMercator, geoPath, geoGraticule } from "d3-geo";
import {
  CHOROPLETH_STOPS,
  COUNTRY_ANCHORS,
  METRIC_CONFIG,
  QUICK_COUNTRIES,
  countryLabel,
  formatNum,
  getChoroplethColor,
  safeVal
} from "../lib/energyUtils";

const MAP_WIDTH = 1200;
const MAP_HEIGHT = 640;

const MIN_ZOOM = 1;
const MAX_ZOOM = 6;

export default function AseanGeoMap({
  geoData,
  rows,
  selectedCountry,
  selectedYear,
  minYear,
  maxYear,
  isPlaying,
  activeMetric,
  onChangeMetric,
  onSelectCountry,
  onSelectYear,
  onTogglePlay,
  onResetAll
}) {
  const stageRef = useRef(null);
  const dragRef = useRef(null);

  const [hoveredCountry, setHoveredCountry] = useState(null);
  const [showBubbles, setShowBubbles] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Camera state: translate (x, y) in SVG coords + scale k
  const [camera, setCamera] = useState({ x: 0, y: 0, k: 1 });
  const [focusedView, setFocusedView] = useState(false);

  const yearMap = useMemo(() => {
    const m = new Map();
    rows.forEach((r) => {
      if (r.year === selectedYear) m.set(r.country, r);
    });
    return m;
  }, [rows, selectedYear]);

  const { minVal, maxVal, maxGen, aseanAvgCarbon } = useMemo(() => {
    const yearRows = [...yearMap.values()];
    const vals = yearRows.map((r) => r[activeMetric]).filter((v) => v !== null && v !== undefined);
    const gens = yearRows
      .map((r) => r.electricity_generation)
      .filter((v) => v !== null && v !== undefined);
    const ciVals = yearRows
      .map((r) => r.carbon_intensity_elec)
      .filter((v) => v !== null && v !== undefined);
    return {
      minVal: vals.length ? Math.min(...vals) : 0,
      maxVal: vals.length ? Math.max(...vals) : 100,
      maxGen: gens.length ? Math.max(...gens) : 400,
      aseanAvgCarbon: ciVals.length
        ? ciVals.reduce((acc, v) => acc + v, 0) / ciVals.length
        : 0
    };
  }, [yearMap, activeMetric]);

  const { projection, pathGen, graticulePath } = useMemo(() => {
    if (!geoData) return { projection: null, pathGen: null, graticulePath: "" };
    // Fit ASEAN cleanly into the left-center ~74% of the wide canvas so right telemetry card never covers countries
    const proj = geoMercator().fitExtent(
      [
        [44, 72],
        [MAP_WIDTH - 340, MAP_HEIGHT - 86]
      ],
      geoData
    );
    const gen = geoPath(proj);
    const grat = geoGraticule().step([8, 8])();
    return {
      projection: proj,
      pathGen: gen,
      graticulePath: gen(grat) || ""
    };
  }, [geoData]);

  // Smooth zoom-to-country calculator
  const zoomToCountry = useCallback(
    (code) => {
      if (!geoData || !projection || !pathGen) return;
      const anchor = COUNTRY_ANCHORS[code];
      const feature = geoData.features.find((f) => f.properties.country === code);

      // Focus target center shifted slightly left of center on desktop so right telemetry card stays clear
      const targetCenterX = MAP_WIDTH * 0.41;
      const targetCenterY = MAP_HEIGHT * 0.5;

      let cx = targetCenterX;
      let cy = targetCenterY;
      let k = anchor?.zoom || 2.5;

      if (anchor?.micro) {
        const pt = projection(anchor.coords);
        if (pt) {
          cx = pt[0];
          cy = pt[1];
        }
      } else if (feature) {
        const [[x0, y0], [x1, y1]] = pathGen.bounds(feature);
        const bw = Math.max(1, x1 - x0);
        const bh = Math.max(1, y1 - y0);
        cx = (x0 + x1) / 2;
        cy = (y0 + y1) / 2;
        const fitK = Math.min((MAP_WIDTH * 0.52) / bw, (MAP_HEIGHT * 0.62) / bh);
        k = Math.max(1.45, Math.min(4.6, fitK));
      }

      const x = targetCenterX - cx * k;
      const y = targetCenterY - cy * k;
      setCamera({ x, y, k });
      setFocusedView(true);
    },
    [geoData, projection, pathGen]
  );

  const resetCamera = useCallback(() => {
    setCamera({ x: 0, y: 0, k: 1 });
    setFocusedView(false);
  }, []);

  const handleCountryClick = useCallback(
    (code) => {
      onSelectCountry(code);
      zoomToCountry(code);
    },
    [onSelectCountry, zoomToCountry]
  );

  const stepZoom = useCallback((factor) => {
    setCamera((prev) => {
      const nextK = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((prev.k * factor).toFixed(2))));
      if (nextK <= 1.02) {
        setFocusedView(false);
        return { x: 0, y: 0, k: 1 };
      }
      const centerX = MAP_WIDTH * 0.44;
      const centerY = MAP_HEIGHT * 0.5;
      const ratio = nextK / prev.k;
      setFocusedView(true);
      return {
        k: nextK,
        x: centerX - (centerX - prev.x) * ratio,
        y: centerY - (centerY - prev.y) * ratio
      };
    });
  }, []);

  // Pointer drag-to-pan when zoomed in
  const handlePointerDown = (e) => {
    if (e.target.closest("button, input, select")) return;
    if (camera.k <= 1.01) return;
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: camera.x,
      origY: camera.y,
      moved: false
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const scaleX = MAP_WIDTH / Math.max(1, rect.width);
    const scaleY = MAP_HEIGHT / Math.max(1, rect.height);
    const dx = (e.clientX - dragRef.current.startX) * scaleX;
    const dy = (e.clientY - dragRef.current.startY) * scaleY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      dragRef.current.moved = true;
    }
    setCamera((prev) => ({
      ...prev,
      x: dragRef.current.origX + dx,
      y: dragRef.current.origY + dy
    }));
  };

  const handlePointerUp = () => {
    dragRef.current = null;
    setIsDragging(false);
  };

  // Fullscreen API + Escape fallback
  const toggleFullscreen = useCallback(async () => {
    const el = stageRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        } else {
          setIsFullscreen((prev) => !prev);
        }
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    const onKey = (e) => {
      if (e.key === "Escape" && isFullscreen && !document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      document.removeEventListener("keydown", onKey);
    };
  }, [isFullscreen]);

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
  const renPct = activeData ? Math.min(100, Math.max(0, safeVal(activeData.renewables_share_elec))) : 0;
  const fosPct = activeData ? Math.min(100, Math.max(0, safeVal(activeData.fossil_share_elec))) : 0;
  const hoveredRow = hoveredCountry ? yearMap.get(hoveredCountry) : null;

  return (
    <section
      id="peta"
      ref={stageRef}
      className={`geo-hero-stage${isFullscreen ? " is-fullscreen" : ""}`}
      aria-labelledby="heading-geo"
    >
      {/* Top Overlay Bar: Title, 6 Layer Pills, Bubble Overlay, Camera Controls */}
      <div className="geo-top-bar">
        <div className="geo-top-left">
          <div className="geo-title-wrap">
            <h1 id="heading-geo" className="geo-main-title">
              Peta Energi ASEAN
            </h1>
            <span className="geo-year-pill mono">{selectedYear}</span>
          </div>

          <div className="geo-layer-strip" role="group" aria-label="Pilih lapisan data peta">
            {Object.entries(METRIC_CONFIG).map(([key, cfg]) => (
              <button
                key={key}
                type="button"
                className={`layer-pill${activeMetric === key ? " is-active" : ""}`}
                aria-pressed={activeMetric === key}
                onClick={() => onChangeMetric(key)}
              >
                {cfg.shortLabel}
              </button>
            ))}

            <button
              type="button"
              id="btn-toggle-bubbles"
              className={`layer-pill layer-pill-toggle${showBubbles ? " is-active" : ""}`}
              aria-pressed={showBubbles}
              onClick={() => setShowBubbles((prev) => !prev)}
            >
              Gelembung TWh
            </button>
          </div>
        </div>

        <div className="geo-camera-controls" role="group" aria-label="Kontrol zoom dan layar penuh peta">
          <button
            type="button"
            id="btn-zoom-in"
            className="cam-btn"
            aria-label="Perbesar peta"
            title="Perbesar peta"
            onClick={() => stepZoom(1.45)}
          >
            +
          </button>
          <button
            type="button"
            id="btn-zoom-out"
            className="cam-btn"
            aria-label="Perkecil peta"
            title="Perkecil peta"
            onClick={() => stepZoom(1 / 1.45)}
          >
            -
          </button>
          <button
            type="button"
            id="btn-reset-zoom"
            className={`cam-btn cam-btn-text${focusedView ? " is-highlighted" : ""}`}
            onClick={resetCamera}
          >
            ASEAN Full
          </button>
          <button
            type="button"
            id="btn-fullscreen-map"
            className="cam-btn cam-btn-text"
            aria-pressed={isFullscreen}
            onClick={toggleFullscreen}
          >
            {isFullscreen ? "Keluar" : "Layar Penuh"}
          </button>
        </div>
      </div>

      {/* Main Full-Bleed Vector Map Canvas */}
      <div
        className={`geo-canvas-wrap${camera.k > 1.02 ? " is-pannable" : ""}${isDragging ? " is-dragging" : ""}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        {!geoData || !pathGen ? (
          <div className="geo-placeholder">Memuat peta vektor 1:50m ASEAN...</div>
        ) : (
          <svg
            viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
            preserveAspectRatio="xMidYMid slice"
            className="geo-svg"
            role="img"
            aria-label={`Peta interaktif ${metricInfo.title} 10 negara ASEAN tahun ${selectedYear}`}
          >
            <g
              className={`geo-camera-layer${isDragging ? " no-transition" : ""}`}
              style={{
                transform: `translate(${camera.x}px, ${camera.y}px) scale(${camera.k})`
              }}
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
                    style={{
                      strokeWidth: (isSelected ? 2.2 : isHovered ? 1.7 : 0.85) / Math.sqrt(camera.k)
                    }}
                    tabIndex={0}
                    role="button"
                    aria-label={`${countryLabel(code)}: ${formatNum(val, metricInfo.decimals)}${metricInfo.unit}`}
                    aria-pressed={isSelected}
                    onMouseEnter={() => setHoveredCountry(code)}
                    onMouseLeave={() => setHoveredCountry(null)}
                    onFocus={() => setHoveredCountry(code)}
                    onBlur={() => setHoveredCountry(null)}
                    onClick={() => {
                      if (!dragRef.current?.moved) handleCountryClick(code);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleCountryClick(code);
                      }
                    }}
                  />
                );
              })}

              {/* Proportional TWh Capacity Bubbles Overlay */}
              {showBubbles &&
                projection &&
                Object.entries(COUNTRY_ANCHORS).map(([code, anchor]) => {
                  const pt = projection(anchor.coords);
                  const row = yearMap.get(code);
                  if (!pt || !row || !row.electricity_generation) return null;
                  const [cx, cy] = pt;
                  const r =
                    (6 + Math.sqrt(row.electricity_generation / Math.max(1, maxGen)) * 28) /
                    Math.sqrt(camera.k);
                  const isSelected = code === selectedCountry;

                  return (
                    <circle
                      key={`bubble-${code}`}
                      cx={cx}
                      cy={cy}
                      r={r}
                      className={`geo-bubble${isSelected ? " is-selected" : ""}`}
                      style={{ strokeWidth: (isSelected ? 2 : 1.1) / Math.sqrt(camera.k) }}
                      onClick={() => handleCountryClick(code)}
                      onMouseEnter={() => setHoveredCountry(code)}
                      onMouseLeave={() => setHoveredCountry(null)}
                    />
                  );
                })}

              {/* Micro-state ring markers + crisp country labels */}
              {projection &&
                Object.entries(COUNTRY_ANCHORS).map(([code, anchor]) => {
                  const pt = projection(anchor.coords);
                  if (!pt) return null;
                  const [cx, cy] = pt;
                  const row = yearMap.get(code);
                  const val = row ? row[activeMetric] : null;
                  const isSelected = code === selectedCountry;

                  if (anchor.micro) {
                    return (
                      <g
                        key={`marker-${code}`}
                        className={`geo-marker${isSelected ? " is-selected" : ""}`}
                        tabIndex={0}
                        role="button"
                        aria-label={`${countryLabel(code)}: ${formatNum(val, metricInfo.decimals)}${metricInfo.unit}`}
                        onMouseEnter={() => setHoveredCountry(code)}
                        onMouseLeave={() => setHoveredCountry(null)}
                        onClick={() => handleCountryClick(code)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            handleCountryClick(code);
                          }
                        }}
                      >
                        <circle cx={cx} cy={cy} r={12 / Math.sqrt(camera.k)} className="geo-marker-hit" />
                        <circle
                          cx={cx}
                          cy={cy}
                          r={(isSelected ? 6.5 : 4.5) / Math.sqrt(camera.k)}
                          fill={getChoroplethColor(val, minVal, maxVal)}
                          className="geo-marker-dot"
                          style={{ strokeWidth: (isSelected ? 2.2 : 1.5) / Math.sqrt(camera.k) }}
                        />
                        <text
                          x={cx + (anchor.labelDx || 0) / Math.sqrt(camera.k)}
                          y={cy + (anchor.labelDy || -10) / Math.sqrt(camera.k)}
                          textAnchor={anchor.anchor || "middle"}
                          className="geo-map-label"
                          style={{ fontSize: `${11 / Math.sqrt(camera.k)}px` }}
                        >
                          {countryLabel(code)}
                        </text>
                      </g>
                    );
                  }

                  return (
                    <text
                      key={`label-${code}`}
                      x={cx}
                      y={cy}
                      textAnchor="middle"
                      className={`geo-map-label${isSelected ? " is-selected" : ""}`}
                      style={{ fontSize: `${(isSelected ? 12.5 : 10.5) / Math.sqrt(camera.k)}px` }}
                    >
                      {countryLabel(code)}
                    </text>
                  );
                })}
            </g>
          </svg>
        )}

        {/* Instant Hover Tooltip Badge */}
        {hoveredRow && (
          <div className="geo-hover-pill" aria-live="polite">
            <strong>{countryLabel(hoveredCountry)}</strong>
            <span className="mono text-clean">
              {formatNum(hoveredRow[activeMetric], metricInfo.decimals)}
              {metricInfo.unit}
            </span>
            <span className="mono">{formatNum(hoveredRow.electricity_generation, 1)} TWh</span>
          </div>
        )}
      </div>

      {/* Right Floating Live Country Telemetry Dock */}
      <aside className="geo-telemetry-dock" aria-label="Telemetri negara terpilih">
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
        </div>

        <div className="mini-kpi-grid mono">
          <div className="mini-kpi">
            <span className="mini-kpi-label">Per Kapita</span>
            <strong>
              {activeData ? `${formatNum(activeData.per_capita_electricity, 0)} kWh` : "-"}
            </strong>
          </div>
          <div className="mini-kpi">
            <span className="mini-kpi-label">Emisi GRK</span>
            <strong>
              {activeData ? `${formatNum(activeData.greenhouse_gas_emissions, 1)} Mt` : "-"}
            </strong>
          </div>
          <div className="mini-kpi">
            <span className="mini-kpi-label">Karbon</span>
            <strong>
              {activeData ? `${formatNum(activeData.carbon_intensity_elec, 0)} g` : "-"}
            </strong>
          </div>
          <div className="mini-kpi">
            <span className="mini-kpi-label">Batu Bara</span>
            <strong>{activeData ? `${formatNum(activeData.coal_share_elec, 1)}%` : "-"}</strong>
          </div>
        </div>

        <div className="quick-chip-grid">
          {QUICK_COUNTRIES.map((code) => (
            <button
              key={code}
              type="button"
              className={`quick-chip${selectedCountry === code ? " is-active" : ""}`}
              aria-pressed={selectedCountry === code}
              onClick={() => handleCountryClick(code)}
            >
              {countryLabel(code)}
            </button>
          ))}
        </div>

        <div className="dock-footer-row">
          <span className="mono dock-avg">Rata-rata ASEAN: {formatNum(aseanAvgCarbon, 0)} g/kWh</span>
          <button
            type="button"
            id="btn-reset-filter"
            className="dock-reset-btn"
            onClick={() => {
              resetCamera();
              onResetAll();
            }}
          >
            Reset
          </button>
        </div>
      </aside>

      {/* Bottom-Left Floating Timeline Player + Color Scale Legend */}
      <div className="geo-bottom-bar">
        <div className="timeline-box">
          <button
            type="button"
            id="btn-play-timeline"
            className={`play-btn${isPlaying ? " is-playing" : ""}`}
            aria-pressed={isPlaying}
            aria-label={isPlaying ? "Jeda animasi tahun" : "Putar animasi 2015 hingga 2024"}
            onClick={onTogglePlay}
          >
            {isPlaying ? (
              <svg width="13" height="13" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
                <rect x="2" y="2" width="3.5" height="10" rx="1" />
                <rect x="8.5" y="2" width="3.5" height="10" rx="1" />
              </svg>
            ) : (
              <svg width="13" height="13" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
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
              onChange={(e) => onSelectYear(Number(e.target.value))}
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
    </section>
  );
}
