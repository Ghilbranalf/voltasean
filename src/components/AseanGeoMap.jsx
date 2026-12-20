"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { geoMercator, geoPath, geoGraticule } from "d3-geo";
import {
  ASEAN_GRID_CORRIDORS,
  CHOROPLETH_STOPS,
  COUNTRY_ANCHORS,
  METRIC_CONFIG,
  QUICK_COUNTRIES,
  buildBackboneLinks,
  computeConvexHull,
  countryLabel,
  estimateHullAreaKm2,
  formatCoord,
  formatNum,
  fuelLabel,
  getChoroplethColor,
  safeVal
} from "../lib/energyUtils";
import MetricDropdown from "./MetricDropdown";

const MAP_WIDTH = 1200;
const MAP_HEIGHT = 640;

const MIN_ZOOM = 1;
const MAX_ZOOM = 28;

export default function AseanGeoMap({
  geoData,
  admin1Data,
  cities = [],
  plants,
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
  const svgRef = useRef(null);
  const dragRef = useRef(null);
  const layerMenuRef = useRef(null);

  const [hoveredCountry, setHoveredCountry] = useState(null);
  const [hoveredRegion, setHoveredRegion] = useState(null);
  const [showCountryPolygons, setShowCountryPolygons] = useState(true);
  const [showAdmin1, setShowAdmin1] = useState(true);
  const [showZonePolygon, setShowZonePolygon] = useState(true);
  const [showBubbles, setShowBubbles] = useState(false);
  const [showTowers, setShowTowers] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [showTowerLabels, setShowTowerLabels] = useState(true);
  const [layerMenuOpen, setLayerMenuOpen] = useState(false);
  const [plantFilter, setPlantFilter] = useState("all");
  const [selectedPlant, setSelectedPlant] = useState(null);
  const [activeCorridor, setActiveCorridor] = useState(null);
  const [zoneSelected, setZoneSelected] = useState(false);
  const [cursorCoords, setCursorCoords] = useState({ lat: -2.4, lon: 113.9 });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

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

  const { projection, pathGen, graticules } = useMemo(() => {
    if (!geoData) {
      return {
        projection: null,
        pathGen: null,
        graticules: { deg10: "", deg5: "", deg2: "", deg1: "" }
      };
    }
    const proj = geoMercator().fitExtent(
      [
        [56, 76],
        [MAP_WIDTH - 348, MAP_HEIGHT - 92]
      ],
      geoData
    );
    const gen = geoPath(proj);
    // Bounded Southeast Asia extent for fine 1-degree and 2-degree graticules so SVG stays super fast
    const extent = [
      [90, -14],
      [146, 30]
    ];
    return {
      projection: proj,
      pathGen: gen,
      graticules: {
        deg10: gen(geoGraticule().step([10, 10])()) || "",
        deg5: gen(geoGraticule().extent(extent).step([5, 5])()) || "",
        deg2: gen(geoGraticule().extent(extent).step([2, 2])()) || "",
        deg1: gen(geoGraticule().extent(extent).step([1, 1])()) || ""
      }
    };
  }, [geoData]);

  // Precompute ADM1 province/state polygon paths & label anchor points once per projection
  const admin1Features = useMemo(() => {
    if (!admin1Data?.features || !pathGen || !projection) return [];
    return admin1Data.features
      .map((f, idx) => {
        const d = pathGen(f);
        if (!d) return null;
        const pt =
          f.properties.lon !== null && f.properties.lat !== null
            ? projection([f.properties.lon, f.properties.lat])
            : pathGen.centroid(f);
        if (!pt || Number.isNaN(pt[0]) || Number.isNaN(pt[1])) return null;
        return {
          id: `${f.properties.country}-${f.properties.name}-${idx}`,
          name: f.properties.name,
          country: f.properties.country,
          area: f.properties.area || 0,
          d,
          cx: pt[0],
          cy: pt[1],
          feature: f
        };
      })
      .filter(Boolean);
  }, [admin1Data, pathGen, projection]);

  // Visible ADM1 regions when zoomed in (Google-Maps-style progressive detail)
  const visibleAdmin1 = useMemo(() => {
    if (!showAdmin1 || camera.k < 1.45) return [];
    if (focusedView) {
      return admin1Features.filter((r) => r.country === selectedCountry);
    }
    return admin1Features;
  }, [showAdmin1, camera.k, focusedView, admin1Features, selectedCountry]);

  // Progressive city labels as user zooms deeper (capitals -> major -> regional towns)
  const visibleCities = useMemo(() => {
    if (!showAdmin1 || !projection || camera.k < 2.4 || cities.length === 0) return [];
    const pool = focusedView ? cities.filter((c) => c.country === selectedCountry) : cities;
    return pool
      .filter((c) => {
        if (camera.k >= 7.5) return true;
        if (camera.k >= 4.5) return c.isCapital || c.pop >= 250000;
        return c.isCapital || c.pop >= 700000;
      })
      .map((c) => {
        const pt = projection([c.lon, c.lat]);
        if (!pt) return null;
        return { ...c, x: pt[0], y: pt[1] };
      })
      .filter(Boolean);
  }, [showAdmin1, projection, camera.k, cities, focusedView, selectedCountry]);

  // Zoom smoothly into a clicked province/region polygon
  const zoomToRegion = useCallback(
    (region) => {
      if (!pathGen || !region?.feature) return;
      const [[x0, y0], [x1, y1]] = pathGen.bounds(region.feature);
      const bw = Math.max(2, x1 - x0);
      const bh = Math.max(2, y1 - y0);
      const cx = (x0 + x1) / 2;
      const cy = (y0 + y1) / 2;
      const targetCenterX = MAP_WIDTH * 0.4;
      const targetCenterY = MAP_HEIGHT * 0.5;
      const fitK = Math.min((MAP_WIDTH * 0.44) / bw, (MAP_HEIGHT * 0.56) / bh);
      const k = Math.max(3.6, Math.min(14, fitK));
      setCamera({
        k,
        x: targetCenterX - cx * k,
        y: targetCenterY - cy * k
      });
      setFocusedView(true);
    },
    [pathGen]
  );

  // Choose adaptive graticule resolution based on zoom level
  const activeGraticule = useMemo(() => {
    if (camera.k >= 6.5) return graticules.deg1;
    if (camera.k >= 3.2) return graticules.deg2;
    if (camera.k >= 1.5) return graticules.deg5;
    return graticules.deg10;
  }, [camera.k, graticules]);

  const countryPlants = useMemo(() => {
    return plants
      .filter((p) => p.country === selectedCountry)
      .filter((p) => {
        if (plantFilter === "renewable") return p.isRenewable;
        if (plantFilter === "fossil") return !p.isRenewable;
        return true;
      })
      .sort((a, b) => b.capacity_mw - a.capacity_mw);
  }, [plants, selectedCountry, plantFilter]);

  const visibleTowers = useMemo(() => {
    if (!showTowers) return [];
    if (focusedView) {
      return countryPlants;
    }
    const grouped = new Map();
    plants.forEach((p) => {
      if (plantFilter === "renewable" && !p.isRenewable) return;
      if (plantFilter === "fossil" && p.isRenewable) return;
      const arr = grouped.get(p.country) || [];
      if (arr.length < (p.country === selectedCountry ? 12 : 4)) {
        arr.push(p);
        grouped.set(p.country, arr);
      }
    });
    return [...grouped.values()].flat();
  }, [showTowers, focusedView, countryPlants, plants, plantFilter, selectedCountry]);

  // Projected curved ASEAN Power Grid cross-border corridor paths
  const gridArcs = useMemo(() => {
    if (!projection || !showGrid) return [];
    return ASEAN_GRID_CORRIDORS.map((c) => {
      const p1 = projection(c.fromCoords);
      const p2 = projection(c.toCoords);
      if (!p1 || !p2) return null;
      const mx = (p1[0] + p2[0]) / 2;
      const my = (p1[1] + p2[1]) / 2;
      const dx = p2[0] - p1[0];
      const dy = p2[1] - p1[1];
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const cx = mx + nx * c.curveOffset;
      const cy = my + ny * c.curveOffset;

      const fromRow = yearMap.get(c.from);
      const toRow = yearMap.get(c.to);
      const fromNet = fromRow
        ? Number((safeVal(fromRow.electricity_generation) - safeVal(fromRow.electricity_demand)).toFixed(2))
        : 0;
      const toNet = toRow
        ? Number((safeVal(toRow.electricity_generation) - safeVal(toRow.electricity_demand)).toFixed(2))
        : 0;

      return {
        ...c,
        d: `M ${p1[0].toFixed(1)} ${p1[1].toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`,
        fromNet,
        toNet
      };
    }).filter(Boolean);
  }, [projection, showGrid, yearMap]);

  // Intra-country high-voltage SUTET backbone connecting real top power hubs when zoomed in
  const domesticBackbone = useMemo(() => {
    if (!projection || !showGrid || !focusedView) return [];
    const links = buildBackboneLinks(countryPlants, 16);
    return links
      .map((edge, idx) => {
        const p1 = projection([edge.from.lon, edge.from.lat]);
        const p2 = projection([edge.to.lon, edge.to.lat]);
        if (!p1 || !p2) return null;
        return {
          id: `${selectedCountry}-bb-${idx}`,
          x1: p1[0],
          y1: p1[1],
          x2: p2[0],
          y2: p2[1]
        };
      })
      .filter(Boolean);
  }, [projection, showGrid, focusedView, countryPlants, selectedCountry]);

  // Convex Hull GIS Zone Polygon enclosing the selected country's active power-plant points
  const zonePolygon = useMemo(() => {
    if (!projection || !showZonePolygon || countryPlants.length < 3) return null;
    const projectedPts = countryPlants
      .map((p) => {
        const pt = projection([p.lon, p.lat]);
        return pt ? { x: pt[0], y: pt[1], lon: p.lon, lat: p.lat } : null;
      })
      .filter(Boolean);
    const hull = computeConvexHull(projectedPts);
    if (hull.length < 3) return null;
    const pointsAttr = hull.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    const totalMw = countryPlants.reduce((acc, p) => acc + safeVal(p.capacity_mw), 0);
    return {
      hull,
      pointsAttr,
      areaKm2: estimateHullAreaKm2(hull),
      count: countryPlants.length,
      totalMw
    };
  }, [projection, showZonePolygon, countryPlants]);

  // Convert screen clientX/clientY to SVG viewBox coords
  const screenToSvg = useCallback((clientX, clientY) => {
    if (!svgRef.current) return null;
    const rect = svgRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const scale = Math.max(rect.width / MAP_WIDTH, rect.height / MAP_HEIGHT);
    const renderedW = MAP_WIDTH * scale;
    const renderedH = MAP_HEIGHT * scale;
    const offsetX = (rect.width - renderedW) / 2;
    const offsetY = (rect.height - renderedH) / 2;
    return {
      svgX: (clientX - rect.left - offsetX) / scale,
      svgY: (clientY - rect.top - offsetY) / scale,
      scale
    };
  }, []);

  // Zoom toward a specific SVG pivot point
  const zoomAtPoint = useCallback((factor, pivotX, pivotY) => {
    setCamera((prev) => {
      const nextK = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((prev.k * factor).toFixed(2))));
      if (nextK <= 1.02) {
        setFocusedView(false);
        return { x: 0, y: 0, k: 1 };
      }
      const ratio = nextK / prev.k;
      setFocusedView(true);
      return {
        k: nextK,
        x: pivotX - (pivotX - prev.x) * ratio,
        y: pivotY - (pivotY - prev.y) * ratio
      };
    });
  }, []);

  const stepZoom = useCallback(
    (factor) => {
      zoomAtPoint(factor, MAP_WIDTH * 0.41, MAP_HEIGHT * 0.5);
    },
    [zoomAtPoint]
  );

  // Smooth tight zoom-to-country
  const zoomToCountry = useCallback(
    (code) => {
      if (!geoData || !projection || !pathGen) return;
      const anchor = COUNTRY_ANCHORS[code];
      const feature = geoData.features.find((f) => f.properties.country === code);

      const targetCenterX = MAP_WIDTH * 0.4;
      const targetCenterY = MAP_HEIGHT * 0.5;

      let cx = targetCenterX;
      let cy = targetCenterY;
      let k = anchor?.zoom || 3.2;

      if (anchor?.micro) {
        const pt = projection(anchor.coords);
        if (pt) {
          cx = pt[0];
          cy = pt[1];
        }
        k = 10.5;
      } else if (feature) {
        const [[x0, y0], [x1, y1]] = pathGen.bounds(feature);
        const bw = Math.max(1, x1 - x0);
        const bh = Math.max(1, y1 - y0);
        cx = (x0 + x1) / 2;
        cy = (y0 + y1) / 2;
        const fitK = Math.min((MAP_WIDTH * 0.58) / bw, (MAP_HEIGHT * 0.7) / bh);
        k = Math.max(2.0, Math.min(8.5, fitK));
      }

      setCamera({
        k,
        x: targetCenterX - cx * k,
        y: targetCenterY - cy * k
      });
      setFocusedView(true);
      setShowTowers(true);
      if (anchor?.coords) {
        setCursorCoords({ lon: anchor.coords[0], lat: anchor.coords[1] });
      }
    },
    [geoData, projection, pathGen]
  );

  // Deep close-up zoom directly onto a specific power tower (7.5x minimum so neighbors separate cleanly!)
  const focusPlant = useCallback(
    (plant) => {
      if (!projection || !plant) return;
      const pt = projection([plant.lon, plant.lat]);
      if (!pt) return;
      const targetCenterX = MAP_WIDTH * 0.4;
      const targetCenterY = MAP_HEIGHT * 0.5;
      const k = Math.max(camera.k, 7.5);
      setCamera({
        k,
        x: targetCenterX - pt[0] * k,
        y: targetCenterY - pt[1] * k
      });
      setFocusedView(true);
      setShowTowers(true);
      setSelectedPlant(plant);
      setCursorCoords({ lat: plant.lat, lon: plant.lon });
    },
    [projection, camera.k]
  );

  const resetCamera = useCallback(() => {
    setCamera({ x: 0, y: 0, k: 1 });
    setFocusedView(false);
    setSelectedPlant(null);
    setActiveCorridor(null);
    setZoneSelected(false);
  }, []);

  const handleCountryClick = useCallback(
    (code) => {
      onSelectCountry(code);
      setSelectedPlant(null);
      setActiveCorridor(null);
      setZoneSelected(false);
      zoomToCountry(code);
    },
    [onSelectCountry, zoomToCountry]
  );

  const updateCursorLatLon = useCallback(
    (clientX, clientY) => {
      if (!projection?.invert) return;
      const pos = screenToSvg(clientX, clientY);
      if (!pos) return;
      const mapX = (pos.svgX - camera.x) / camera.k;
      const mapY = (pos.svgY - camera.y) / camera.k;
      const inverted = projection.invert([mapX, mapY]);
      if (inverted && !Number.isNaN(inverted[0]) && !Number.isNaN(inverted[1])) {
        setCursorCoords({
          lon: Number(inverted[0].toFixed(4)),
          lat: Number(inverted[1].toFixed(4))
        });
      }
    },
    [projection, screenToSvg, camera]
  );

  // Wheel zoom toward cursor when zoomed in, in fullscreen, or holding Ctrl
  const handleWheel = useCallback(
    (e) => {
      if (!focusedView && !isFullscreen && !e.ctrlKey) return;
      e.preventDefault();
      const pos = screenToSvg(e.clientX, e.clientY);
      if (!pos) return;
      const factor = e.deltaY < 0 ? 1.28 : 1 / 1.28;
      zoomAtPoint(factor, pos.svgX, pos.svgY);
    },
    [focusedView, isFullscreen, screenToSvg, zoomAtPoint]
  );

  // Double-click anywhere on the map zooms 2x right into that spot
  const handleDoubleClick = useCallback(
    (e) => {
      if (e.target.closest("button, input, select")) return;
      const pos = screenToSvg(e.clientX, e.clientY);
      if (!pos) return;
      zoomAtPoint(2.0, pos.svgX, pos.svgY);
    },
    [screenToSvg, zoomAtPoint]
  );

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
    updateCursorLatLon(e.clientX, e.clientY);
    if (!dragRef.current || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const scale = Math.max(rect.width / MAP_WIDTH, rect.height / MAP_HEIGHT);
    const dx = (e.clientX - dragRef.current.startX) / scale;
    const dy = (e.clientY - dragRef.current.startY) / scale;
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
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    const onKey = (e) => {
      if (e.key === "Escape") {
        if (layerMenuOpen) setLayerMenuOpen(false);
        else if (selectedPlant) setSelectedPlant(null);
        else if (activeCorridor) setActiveCorridor(null);
        else if (zoneSelected) setZoneSelected(false);
        else if (isFullscreen && !document.fullscreenElement) setIsFullscreen(false);
      }
    };
    const onPointerOutside = (e) => {
      if (layerMenuOpen && layerMenuRef.current && !layerMenuRef.current.contains(e.target)) {
        setLayerMenuOpen(false);
      }
    };
    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerOutside);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerOutside);
    };
  }, [isFullscreen, selectedPlant, activeCorridor, zoneSelected, layerMenuOpen]);

  // Adaptive Lat/Lon degree tick labels matching current zoom step
  const { lonLabels, latLabels } = useMemo(() => {
    if (!projection) return { lonLabels: [], latLabels: [] };
    const step = camera.k >= 6.5 ? 1 : camera.k >= 3.2 ? 2 : camera.k >= 1.5 ? 5 : 10;

    const lons = [];
    for (let lon = 90; lon <= 145; lon += step) {
      const pt = projection([lon, 0]);
      if (!pt) continue;
      const sx = pt[0] * camera.k + camera.x;
      if (sx < 46 || sx > MAP_WIDTH - 344) continue;
      lons.push({ lon, x: sx, text: `${lon}°E` });
    }

    const lats = [];
    for (let lat = -14; lat <= 28; lat += step) {
      const pt = projection([105, lat]);
      if (!pt) continue;
      const sy = pt[1] * camera.k + camera.y;
      if (sy < 100 || sy > MAP_HEIGHT - 96) continue;
      const text = lat === 0 ? "0°" : lat > 0 ? `${lat}°N` : `${Math.abs(lat)}°S`;
      lats.push({ lat, y: sy, text });
    }

    return { lonLabels: lons, latLabels: lats };
  }, [projection, camera]);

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

  const selectedPlantPt = useMemo(() => {
    if (!selectedPlant || !projection) return null;
    return projection([selectedPlant.lon, selectedPlant.lat]);
  }, [selectedPlant, projection]);

  // Progressive label threshold: more individual tower names appear as you zoom deeper
  const shouldShowLabel = (plant, isSelectedPlant) => {
    if (isSelectedPlant) return true;
    if (!showTowerLabels || !focusedView) return false;
    if (camera.k >= 6.5) return true;
    if (camera.k >= 4.0) return plant.capacity_mw >= 150;
    if (camera.k >= 2.2) return plant.capacity_mw >= 450;
    return false;
  };

  // True inverse scale so pins physically separate cleanly as you zoom in up to 28x!
  const pinInv = 1 / Math.pow(camera.k, 0.88);
  const strokeInv = 1 / Math.pow(camera.k, 0.82);

  const activeLayerCount = [
    showCountryPolygons,
    showAdmin1,
    showZonePolygon,
    showTowers,
    showGrid,
    showTowerLabels,
    showBubbles
  ].filter(Boolean).length;

  return (
    <section
      id="peta"
      ref={stageRef}
      className={`geo-hero-stage${isFullscreen ? " is-fullscreen" : ""}`}
      aria-labelledby="heading-geo"
    >
      {/* Top Overlay Bar: Clean Single-Row Compact Controls */}
      <div className="geo-top-bar">
        <div className="geo-top-left">
          <div className="geo-title-wrap">
            <h1 id="heading-geo" className="geo-main-title">
              Peta Energi ASEAN
            </h1>
            <span className="geo-year-text mono">{selectedYear}</span>
            <span className="meta-sep" aria-hidden="true">
              /
            </span>
            <span
              className="geo-coord-live mono"
              id="live-lat-lon"
              aria-label="Koordinat garis lintang dan bujur"
            >
              LAT {formatCoord(cursorCoords.lat, "N", "S", 3)} · LON{" "}
              {formatCoord(cursorCoords.lon, "E", "W", 3)}
            </span>
          </div>

          <div className="geo-compact-controls">
            <MetricDropdown
              id="select-map-metric"
              value={activeMetric}
              onChange={onChangeMetric}
              ariaLabel="Pilih metrik peta ASEAN"
            />

            <div className="layer-popover-wrap" ref={layerMenuRef}>
              <button
                type="button"
                id="btn-layer-menu"
                className={`layer-trigger${layerMenuOpen ? " is-open" : ""}`}
                aria-expanded={layerMenuOpen}
                aria-controls="layer-popover-panel"
                onClick={() => setLayerMenuOpen((prev) => !prev)}
              >
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path
                    d="M8 2L14 5.2L8 8.4L2 5.2L8 2ZM2 8.4L8 11.6L14 8.4M2 11.2L8 14.4L14 11.2"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>Layer ({activeLayerCount})</span>
              </button>

              {layerMenuOpen && (
                <div
                  id="layer-popover-panel"
                  className="layer-popover"
                  role="dialog"
                  aria-label="Pengaturan layer peta"
                >
                  <button
                    type="button"
                    id="btn-toggle-polygons"
                    className={`layer-option${showCountryPolygons ? " is-on" : ""}`}
                    aria-pressed={showCountryPolygons}
                    onClick={() => setShowCountryPolygons((prev) => !prev)}
                  >
                    <span>Poligon Negara (Choropleth)</span>
                    <span className="layer-switch" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    id="btn-toggle-admin1"
                    className={`layer-option${showAdmin1 ? " is-on" : ""}`}
                    aria-pressed={showAdmin1}
                    onClick={() => setShowAdmin1((prev) => !prev)}
                  >
                    <span>Batas &amp; Nama Daerah</span>
                    <span className="layer-switch" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    id="btn-toggle-zone"
                    className={`layer-option${showZonePolygon ? " is-on" : ""}`}
                    aria-pressed={showZonePolygon}
                    onClick={() => setShowZonePolygon((prev) => !prev)}
                  >
                    <span>Poligon Zona Pembangkit</span>
                    <span className="layer-switch" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    id="btn-toggle-towers"
                    className={`layer-option${showTowers ? " is-on" : ""}`}
                    aria-pressed={showTowers}
                    onClick={() => setShowTowers((prev) => !prev)}
                  >
                    <span>Point Pembangkit ({visibleTowers.length})</span>
                    <span className="layer-switch" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    id="btn-toggle-grid"
                    className={`layer-option${showGrid ? " is-on" : ""}`}
                    aria-pressed={showGrid}
                    onClick={() => setShowGrid((prev) => !prev)}
                  >
                    <span>Jaringan Grid APG</span>
                    <span className="layer-switch" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    id="btn-toggle-labels"
                    className={`layer-option${showTowerLabels ? " is-on" : ""}`}
                    aria-pressed={showTowerLabels}
                    onClick={() => setShowTowerLabels((prev) => !prev)}
                  >
                    <span>Label Nama Point</span>
                    <span className="layer-switch" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    id="btn-toggle-bubbles"
                    className={`layer-option${showBubbles ? " is-on" : ""}`}
                    aria-pressed={showBubbles}
                    onClick={() => setShowBubbles((prev) => !prev)}
                  >
                    <span>Gelembung Kapasitas TWh</span>
                    <span className="layer-switch" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="geo-camera-controls" role="group" aria-label="Kontrol zoom dan layar penuh peta">
          <span className="zoom-readout mono" id="zoom-level-readout" aria-label="Level perbesaran peta">
            {camera.k.toFixed(1)}x
          </span>
          <button
            type="button"
            id="btn-zoom-in"
            className="cam-btn"
            aria-label="Perbesar peta"
            title="Perbesar peta (hingga 28x)"
            onClick={() => stepZoom(1.6)}
          >
            +
          </button>
          <button
            type="button"
            id="btn-zoom-out"
            className="cam-btn"
            aria-label="Perkecil peta"
            title="Perkecil peta"
            onClick={() => stepZoom(1 / 1.6)}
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
        onWheel={handleWheel}
        onDoubleClick={handleDoubleClick}
      >
        {!geoData || !pathGen ? (
          <div className="geo-placeholder">Memuat peta vektor 1:50m &amp; menara listrik ASEAN...</div>
        ) : (
          <svg
            ref={svgRef}
            viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
            preserveAspectRatio="xMidYMid slice"
            className="geo-svg"
            role="img"
            aria-label={`Peta interaktif ${metricInfo.title} dan titik pembangkit listrik 10 negara ASEAN tahun ${selectedYear}`}
          >
            <g
              className={`geo-camera-layer${isDragging ? " no-transition" : ""}`}
              style={{
                transform: `translate(${camera.x}px, ${camera.y}px) scale(${camera.k})`
              }}
            >
              {/* Adaptive 10° / 5° / 2° / 1° Latitude-Longitude Graticule */}
              <path
                d={activeGraticule}
                className="geo-graticule"
                style={{ strokeWidth: 0.75 * strokeInv }}
              />

              {/* 10 ASEAN Country Polygons */}
              {geoData.features.map((feature) => {
                const code = feature.properties.country;
                const row = yearMap.get(code);
                const val = row ? row[activeMetric] : null;
                const fill = showCountryPolygons
                  ? getChoroplethColor(val, minVal, maxVal)
                  : "rgba(9, 21, 38, 0.35)";
                const isSelected = code === selectedCountry;
                const isHovered = code === hoveredCountry;
                const isDimmed = focusedView && !isSelected;

                return (
                  <path
                    key={code}
                    d={pathGen(feature) || ""}
                    fill={fill}
                    className={`geo-country${isSelected ? " is-selected" : ""}${isHovered ? " is-hovered" : ""}${isDimmed ? " is-dimmed" : ""}`}
                    style={{
                      strokeWidth: (isSelected ? 2.2 : isHovered ? 1.6 : 0.85) * strokeInv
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

              {/* Progressive Admin-1 Province/Region Boundary Polygons (Google-Maps style on zoom) */}
              {visibleAdmin1.length > 0 && (
                <g className="admin1-layer">
                  {visibleAdmin1.map((reg) => {
                    const isHov = hoveredRegion?.id === reg.id;
                    return (
                      <path
                        key={reg.id}
                        d={reg.d}
                        className={`geo-admin1${isHov ? " is-hovered" : ""}`}
                        style={{
                          strokeWidth: (isHov ? 1.5 : 0.85) * strokeInv,
                          strokeDasharray:
                            camera.k < 3.5 ? `${2.5 * strokeInv} ${1.8 * strokeInv}` : "none"
                        }}
                        onMouseEnter={() => {
                          setHoveredRegion(reg);
                          setHoveredCountry(reg.country);
                        }}
                        onMouseLeave={() => setHoveredRegion(null)}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (dragRef.current?.moved) return;
                          if (reg.country !== selectedCountry) {
                            onSelectCountry(reg.country);
                          }
                          zoomToRegion(reg);
                        }}
                      />
                    );
                  })}
                </g>
              )}

              {/* GIS Convex Hull Zone Polygon enclosing active country's power plant points */}
              {zonePolygon && (
                <g
                  className={`zone-polygon-group${zoneSelected ? " is-active" : ""}`}
                  tabIndex={0}
                  role="button"
                  aria-label={`Poligon zona pembangkit ${countryLabel(selectedCountry)}, ${zonePolygon.count} point, luas ${formatNum(zonePolygon.areaKm2, 0)} km persegi`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedPlant(null);
                    setActiveCorridor(null);
                    setZoneSelected((prev) => !prev);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedPlant(null);
                      setActiveCorridor(null);
                      setZoneSelected((prev) => !prev);
                    }
                  }}
                >
                  <polygon
                    points={zonePolygon.pointsAttr}
                    className="zone-polygon-shape"
                    style={{
                      strokeWidth: (zoneSelected ? 2.2 : 1.5) * strokeInv,
                      strokeDasharray: `${5 * strokeInv} ${4 * strokeInv}`
                    }}
                  />
                  {zonePolygon.hull.map((v, idx) => (
                    <circle
                      key={`hull-v-${idx}`}
                      cx={v.x}
                      cy={v.y}
                      r={2.8 * pinInv}
                      className="zone-polygon-vertex"
                      pointerEvents="none"
                    />
                  ))}
                </g>
              )}

              {/* Optional Proportional TWh Bubbles */}
              {showBubbles &&
                projection &&
                Object.entries(COUNTRY_ANCHORS).map(([code, anchor]) => {
                  const pt = projection(anchor.coords);
                  const row = yearMap.get(code);
                  if (!pt || !row || !row.electricity_generation) return null;
                  const [cx, cy] = pt;
                  const r =
                    (6 + Math.sqrt(row.electricity_generation / Math.max(1, maxGen)) * 28) *
                    strokeInv;
                  const isSelected = code === selectedCountry;

                  return (
                    <circle
                      key={`bubble-${code}`}
                      cx={cx}
                      cy={cy}
                      r={r}
                      className={`geo-bubble${isSelected ? " is-selected" : ""}`}
                      style={{ strokeWidth: (isSelected ? 2 : 1.1) * strokeInv }}
                      onClick={() => handleCountryClick(code)}
                      onMouseEnter={() => setHoveredCountry(code)}
                      onMouseLeave={() => setHoveredCountry(null)}
                    />
                  );
                })}

              {/* Cross-Border ASEAN Power Grid (APG) Animated Transmission Corridors */}
              {showGrid && (
                <g className="apg-grid-layer">
                  {gridArcs.map((arc) => {
                    const isActiveArc = activeCorridor?.id === arc.id;
                    const involvesSelected =
                      arc.from === selectedCountry || arc.to === selectedCountry;
                    return (
                      <g
                        key={arc.id}
                        className={`apg-corridor${isActiveArc ? " is-active" : ""}${involvesSelected ? " is-related" : ""}`}
                        tabIndex={0}
                        role="button"
                        aria-label={`${arc.name}: ${arc.tag}`}
                        onMouseEnter={() => setActiveCorridor(arc)}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedPlant(null);
                          setActiveCorridor(arc);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedPlant(null);
                            setActiveCorridor(arc);
                          }
                        }}
                      >
                        <path
                          d={arc.d}
                          className="apg-hit"
                          style={{ strokeWidth: 14 * strokeInv }}
                        />
                        <path
                          d={arc.d}
                          className="apg-base-line"
                          style={{ strokeWidth: (isActiveArc ? arc.weight + 1 : arc.weight) * strokeInv }}
                        />
                        <path
                          d={arc.d}
                          className="apg-flow-line"
                          style={{
                            strokeWidth: (isActiveArc ? 2.8 : 2.0) * strokeInv,
                            strokeDasharray: `${6 * strokeInv} ${9 * strokeInv}`
                          }}
                        />
                      </g>
                    );
                  })}

                  {/* Domestic High-Voltage SUTET Backbone between top hubs when zoomed into 1 country */}
                  {domesticBackbone.map((seg) => (
                    <g key={seg.id} className="domestic-backbone" pointerEvents="none">
                      <line
                        x1={seg.x1}
                        y1={seg.y1}
                        x2={seg.x2}
                        y2={seg.y2}
                        className="backbone-base"
                        style={{ strokeWidth: 2.0 * strokeInv }}
                      />
                      <line
                        x1={seg.x1}
                        y1={seg.y1}
                        x2={seg.x2}
                        y2={seg.y2}
                        className="backbone-flow"
                        style={{
                          strokeWidth: 1.5 * strokeInv,
                          strokeDasharray: `${5 * strokeInv} ${7 * strokeInv}`
                        }}
                      />
                    </g>
                  ))}
                </g>
              )}

              {/* Crosshair Lines for Selected Power Tower */}
              {selectedPlantPt && (
                <g className="tower-crosshair" pointerEvents="none">
                  <line
                    x1={0}
                    y1={selectedPlantPt[1]}
                    x2={MAP_WIDTH}
                    y2={selectedPlantPt[1]}
                    style={{ strokeWidth: 0.9 * strokeInv }}
                  />
                  <line
                    x1={selectedPlantPt[0]}
                    y1={0}
                    x2={selectedPlantPt[0]}
                    y2={MAP_HEIGHT}
                    style={{ strokeWidth: 0.9 * strokeInv }}
                  />
                </g>
              )}

              {/* Real WRI Power Plant & Transmission Tower Points (cleanly separated at high zoom!) */}
              {showTowers &&
                projection &&
                visibleTowers.map((plant) => {
                  const pt = projection([plant.lon, plant.lat]);
                  if (!pt) return null;
                  const [px, py] = pt;
                  const isSelectedPlant =
                    selectedPlant &&
                    selectedPlant.name === plant.name &&
                    selectedPlant.lat === plant.lat;
                  const sizeScale =
                    (0.75 + Math.min(0.55, Math.sqrt(plant.capacity_mw / 2200))) * pinInv;
                  const showLbl = shouldShowLabel(plant, isSelectedPlant);

                  return (
                    <g
                      key={`${plant.country}-${plant.name}-${plant.lat}`}
                      className={`power-tower-pin${plant.isRenewable ? " is-clean" : " is-fossil"}${isSelectedPlant ? " is-active" : ""}`}
                      transform={`translate(${px}, ${py})`}
                      tabIndex={0}
                      role="button"
                      aria-label={`Pembangkit ${plant.name}, ${fuelLabel(plant.fuel)}, ${formatNum(plant.capacity_mw, 0)} MW, koordinat ${formatCoord(plant.lat, "N", "S", 2)}, ${formatCoord(plant.lon, "E", "W", 2)}`}
                      onMouseEnter={() => {
                        setSelectedPlant(plant);
                        setCursorCoords({ lat: plant.lat, lon: plant.lon });
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (plant.country !== selectedCountry) {
                          onSelectCountry(plant.country);
                        }
                        focusPlant(plant);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          focusPlant(plant);
                        }
                      }}
                    >
                      <circle r={11 * pinInv} className="tower-hit" />
                      <g transform={`scale(${sizeScale})`}>
                        <circle cx={0} cy={-2} r={isSelectedPlant ? 9.5 : 8.2} className="tower-badge" />
                        <path
                          d="M0 -8.2 L-3.6 3.2 M0 -8.2 L3.6 3.2 M-4.5 -3.6 L4.5 -3.6 M-3.0 -0.2 L3.0 -0.2 M-2.0 -6.0 L2.0 -6.0 M-2.4 2.2 L2.4 2.2"
                          className="tower-glyph"
                        />
                      </g>

                      {showLbl && (
                        <g
                          transform={`scale(${pinInv})`}
                          className={`tower-label-group${isSelectedPlant ? " is-active" : ""}`}
                          pointerEvents="none"
                        >
                          <text x={8} y={-2} className="tower-pin-name">
                            {plant.name}
                          </text>
                          <text x={8} y={9} className="tower-pin-sub mono">
                            {formatNum(plant.capacity_mw, 0)} MW
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}

              {/* Progressive Province / Region Names & Major Cities (appear cleanly as zoom increases) */}
              {visibleAdmin1.length > 0 && camera.k >= 1.55 && (
                <g className="admin1-labels" pointerEvents="none">
                  {visibleAdmin1
                    .filter((reg) => {
                      if (camera.k >= 3.2) return true;
                      if (camera.k >= 2.2) return reg.area >= 0.45;
                      return reg.area >= 1.8;
                    })
                    .map((reg) => (
                      <text
                        key={`reg-lbl-${reg.id}`}
                        x={reg.cx}
                        y={reg.cy}
                        textAnchor="middle"
                        className={`geo-region-label${hoveredRegion?.id === reg.id ? " is-hovered" : ""}`}
                        style={{
                          fontSize: `${(camera.k >= 4.5 ? 9.5 : 8.5) * strokeInv}px`,
                          strokeWidth: `${2.6 * strokeInv}px`
                        }}
                      >
                        {reg.name}
                      </text>
                    ))}
                </g>
              )}

              {visibleCities.length > 0 && (
                <g className="city-labels" pointerEvents="none">
                  {visibleCities.map((city, idx) => (
                    <g key={`city-${city.country}-${city.name}-${idx}`}>
                      <circle
                        cx={city.x}
                        cy={city.y}
                        r={(city.isCapital ? 2.4 : 1.7) * pinInv}
                        className={`geo-city-dot${city.isCapital ? " is-capital" : ""}`}
                      />
                      <text
                        x={city.x + 4.2 * pinInv}
                        y={city.y + 3 * pinInv}
                        className={`geo-city-label${city.isCapital ? " is-capital" : ""}`}
                        style={{
                          fontSize: `${(city.isCapital ? 9.2 : 8.2) * pinInv}px`,
                          strokeWidth: `${2.4 * pinInv}px`
                        }}
                      >
                        {city.name}
                      </text>
                    </g>
                  ))}
                </g>
              )}

              {/* Country names (hide large country name when deeply zoomed in so province/city/tower labels stay unobstructed) */}
              {projection &&
                camera.k < 3.6 &&
                Object.entries(COUNTRY_ANCHORS).map(([code, anchor]) => {
                  const pt = projection(anchor.coords);
                  if (!pt) return null;
                  const [cx, cy] = pt;
                  const isSelected = code === selectedCountry;
                  const isDimmed = focusedView && !isSelected;

                  if (anchor.micro) {
                    return (
                      <g
                        key={`marker-${code}`}
                        className={`geo-marker${isSelected ? " is-selected" : ""}${isDimmed ? " is-dimmed" : ""}`}
                        onClick={() => handleCountryClick(code)}
                      >
                        <circle cx={cx} cy={cy} r={10 * strokeInv} className="geo-marker-hit" />
                        <text
                          x={cx + (anchor.labelDx || 0) * strokeInv}
                          y={cy + (anchor.labelDy || -10) * strokeInv}
                          textAnchor={anchor.anchor || "middle"}
                          className="geo-map-label"
                          style={{ fontSize: `${10.5 * strokeInv}px` }}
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
                      className={`geo-map-label${isSelected ? " is-selected" : ""}${isDimmed ? " is-dimmed" : ""}`}
                      style={{ fontSize: `${(isSelected ? 12 : 10.5) * strokeInv}px` }}
                    >
                      {countryLabel(code)}
                    </text>
                  );
                })}
            </g>

            {/* Fixed Screen-Edge Adaptive Latitude & Longitude Degree Axis Labels */}
            <g className="geo-axis-labels" pointerEvents="none">
              {lonLabels.map((item) => (
                <text
                  key={`lon-${item.lon}`}
                  x={item.x}
                  y={MAP_HEIGHT - 12}
                  textAnchor="middle"
                  className="geo-degree-text mono"
                >
                  {item.text}
                </text>
              ))}
              {latLabels.map((item) => (
                <text
                  key={`lat-${item.lat}`}
                  x={10}
                  y={item.y + 3}
                  textAnchor="start"
                  className="geo-degree-text mono"
                >
                  {item.text}
                </text>
              ))}
            </g>
          </svg>
        )}

        {/* Active Power Plant OR Grid Corridor Inspector Floating Card */}
        {selectedPlant ? (
          <div className="plant-inspector" id="plant-inspector" aria-live="polite">
            <div className="plant-inspector-head">
              <div>
                <span
                  className={`plant-type-tag${selectedPlant.isRenewable ? " is-clean" : " is-fossil"}`}
                >
                  {fuelLabel(selectedPlant.fuel)}
                </span>
                <strong className="plant-name">{selectedPlant.name}</strong>
              </div>
              <button
                type="button"
                className="plant-close-btn"
                aria-label="Tutup info pembangkit"
                onClick={() => setSelectedPlant(null)}
              >
                x
              </button>
            </div>
            <div className="plant-inspector-meta mono">
              <span>{formatNum(selectedPlant.capacity_mw, 1)} MW</span>
              <span>{countryLabel(selectedPlant.country)}</span>
            </div>
            <div className="plant-inspector-coords mono">
              LAT {formatCoord(selectedPlant.lat, "N", "S", 4)} | LON{" "}
              {formatCoord(selectedPlant.lon, "E", "W", 4)}
            </div>
            <div className="plant-inspector-actions">
              <button
                type="button"
                className="inspector-zoom-btn"
                onClick={() => focusPlant(selectedPlant)}
              >
                Zoom Dekat ({Math.max(camera.k, 7.5).toFixed(0)}x)
              </button>
            </div>
          </div>
        ) : activeCorridor ? (
          <div className="plant-inspector" id="corridor-inspector" aria-live="polite">
            <div className="plant-inspector-head">
              <div>
                <span className="plant-type-tag is-clean">{activeCorridor.tag}</span>
                <strong className="plant-name">{activeCorridor.name}</strong>
              </div>
              <button
                type="button"
                className="plant-close-btn"
                aria-label="Tutup info koridor grid"
                onClick={() => setActiveCorridor(null)}
              >
                x
              </button>
            </div>
            <div className="plant-inspector-meta mono">
              <span>
                {countryLabel(activeCorridor.from)}: {activeCorridor.fromNet >= 0 ? "+" : ""}
                {formatNum(activeCorridor.fromNet, 1)} TWh
              </span>
              <span>
                {countryLabel(activeCorridor.to)}: {activeCorridor.toNet >= 0 ? "+" : ""}
                {formatNum(activeCorridor.toNet, 1)} TWh
              </span>
            </div>
            <div className="plant-inspector-coords mono">
              Neraca Produksi vs. Permintaan ({selectedYear})
            </div>
          </div>
        ) : zoneSelected && zonePolygon ? (
          <div className="plant-inspector" id="zone-inspector" aria-live="polite">
            <div className="plant-inspector-head">
              <div>
                <span className="plant-type-tag is-clean">Poligon Zona GIS</span>
                <strong className="plant-name">
                  Klaster Pembangkit {countryLabel(selectedCountry)}
                </strong>
              </div>
              <button
                type="button"
                className="plant-close-btn"
                aria-label="Tutup info poligon zona"
                onClick={() => setZoneSelected(false)}
              >
                x
              </button>
            </div>
            <div className="plant-inspector-meta mono">
              <span>{zonePolygon.count} Point</span>
              <span>{formatNum(zonePolygon.totalMw, 0)} MW</span>
            </div>
            <div className="plant-inspector-coords mono">
              Luas Poligon: ~{formatNum(zonePolygon.areaKm2, 0)} km² ({zonePolygon.hull.length} titik sudut)
            </div>
          </div>
        ) : (
          hoveredRow && (
            <div className="geo-hover-pill" aria-live="polite">
              <strong>
                {hoveredRegion ? `${hoveredRegion.name}, ` : ""}
                {countryLabel(hoveredCountry)}
              </strong>
              <span className="mono text-clean">
                {formatNum(hoveredRow[activeMetric], metricInfo.decimals)}
                {metricInfo.unit}
              </span>
              <span className="mono">{formatNum(hoveredRow.electricity_generation, 1)} TWh</span>
            </div>
          )
        )}
      </div>

      {/* Right Floating Live Country Telemetry & Full Scrollable Power Tower Directory */}
      <aside className="geo-telemetry-dock" aria-label="Telemetri dan menara pembangkit negara">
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

          <p className="rank-inline mono">
            <span>#{genRank} Skala</span>
            <span className="meta-sep" aria-hidden="true">
              /
            </span>
            <span className="text-clean">#{renRank} Hijau</span>
          </p>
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
            <span className="mini-kpi-label">Neraca Grid</span>
            <strong className="text-clean">
              {activeData
                ? `${activeData.electricity_generation - activeData.electricity_demand >= 0 ? "+" : ""}${formatNum(activeData.electricity_generation - activeData.electricity_demand, 1)} TWh`
                : "-"}
            </strong>
          </div>
        </div>

        {/* Full Scrollable Power Tower Directory */}
        <div className="tower-section">
          <div className="tower-section-head">
            <span className="tower-section-title">
              Titik Pembangkit ({countryPlants.length})
            </span>
            <div className="tower-filter-group" role="group" aria-label="Filter jenis pembangkit">
              {[
                { key: "all", label: "Semua" },
                { key: "renewable", label: "Hijau" },
                { key: "fossil", label: "Fosil" }
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  className={`mini-tab${plantFilter === opt.key ? " is-active" : ""}`}
                  aria-pressed={plantFilter === opt.key}
                  onClick={() => setPlantFilter(opt.key)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <ul className="tower-list" aria-label="Daftar seluruh pembangkit negara terpilih">
            {countryPlants.map((p) => {
              const isAct =
                selectedPlant && selectedPlant.name === p.name && selectedPlant.lat === p.lat;
              return (
                <li key={`${p.name}-${p.lat}-${p.lon}`}>
                  <button
                    type="button"
                    className={`tower-list-btn${isAct ? " is-active" : ""}`}
                    onClick={() => focusPlant(p)}
                  >
                    <span
                      className={`tower-dot${p.isRenewable ? " is-clean" : " is-fossil"}`}
                      aria-hidden="true"
                    />
                    <span className="tower-list-info">
                      <span className="tower-list-name">{p.name}</span>
                      <span className="tower-list-coord mono">
                        {formatCoord(p.lat, "N", "S", 2)}, {formatCoord(p.lon, "E", "W", 2)}
                      </span>
                    </span>
                    <span className="tower-list-mw mono">{formatNum(p.capacity_mw, 0)} MW</span>
                  </button>
                </li>
              );
            })}
          </ul>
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
          <span className="mono dock-avg">ASEAN: {formatNum(aseanAvgCarbon, 0)} g/kWh</span>
          <button
            type="button"
            id="btn-reset-filter"
            className="dock-reset-btn"
            onClick={() => {
              resetCamera();
              setPlantFilter("all");
              onResetAll();
            }}
          >
            Reset
          </button>
        </div>
      </aside>

      {/* Bottom-Left Floating Timeline Player + Legend */}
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
          <div className="geo-gis-legend">
            <span className="gis-key">
              <span className="gis-swatch gis-swatch-poly" aria-hidden="true" />
              Poligon
            </span>
            <span className="gis-key">
              <span className="gis-swatch gis-swatch-zone" aria-hidden="true" />
              Zona
            </span>
            <span className="gis-key">
              <span className="gis-swatch gis-swatch-point" aria-hidden="true" />
              Point
            </span>
          </div>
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
