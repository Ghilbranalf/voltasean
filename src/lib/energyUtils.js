export const DATA_URL = "/data/asean-energy-2015-2024.json";
export const GEO_URL = "/data/asean-geo.json";
export const ADMIN1_URL = "/data/asean-admin1.json";
export const CITIES_URL = "/data/asean-cities.json";
export const PLANTS_URL = "/data/asean-power-plants.json";
export const CSV_URL = "/data/asean-energy-2015-2024.csv";
export const DEFAULT_COUNTRY = "Indonesia";
export const DEFAULT_YEAR = 2024;

export const COUNTRY_LABELS = {
  Brunei: "Brunei Darussalam",
  Cambodia: "Kamboja",
  Indonesia: "Indonesia",
  Laos: "Laos",
  Malaysia: "Malaysia",
  Myanmar: "Myanmar",
  Philippines: "Filipina",
  Singapore: "Singapura",
  Thailand: "Thailand",
  Vietnam: "Vietnam"
};

export const FUEL_LABELS = {
  Coal: "Batu Bara",
  Gas: "Gas Alam",
  Oil: "Minyak",
  Hydro: "Hidro (PLTA)",
  Geothermal: "Panas Bumi (PLTP)",
  Solar: "Surya (PLTS)",
  Wind: "Angin (PLTB)",
  Biomass: "Bioenergi",
  Waste: "Sampah / Bio",
  Other: "Lainnya"
};

export const QUICK_COUNTRIES = [
  "Indonesia",
  "Vietnam",
  "Laos",
  "Thailand",
  "Malaysia",
  "Singapore",
  "Philippines"
];

export const COUNTRY_ANCHORS = {
  Indonesia: { coords: [113.9, -2.4], zoom: 1.85 },
  Vietnam: { coords: [106.8, 16.1], zoom: 3.1 },
  Thailand: { coords: [101.0, 15.2], zoom: 3.15 },
  Malaysia: { coords: [109.5, 3.8], zoom: 2.8 },
  Philippines: { coords: [122.4, 12.6], zoom: 3.0 },
  Singapore: { coords: [103.82, 1.35], zoom: 7.5, micro: true, labelDx: -12, labelDy: 18, anchor: "end" },
  Cambodia: { coords: [104.9, 12.6], zoom: 4.3 },
  Laos: { coords: [102.6, 19.6], zoom: 3.5 },
  Myanmar: { coords: [96.6, 21.1], zoom: 2.8 },
  Brunei: { coords: [114.72, 4.53], zoom: 7.2, micro: true, labelDx: 0, labelDy: -13, anchor: "middle" }
};

export const METRIC_CONFIG = {
  renewables_share_elec: {
    shortLabel: "Terbarukan %",
    title: "Porsi Energi Terbarukan",
    axis: "Porsi Terbarukan (%)",
    unit: "%",
    decimals: 1
  },
  electricity_generation: {
    shortLabel: "Total TWh",
    title: "Total Pembangkitan Listrik",
    axis: "Total Listrik (TWh)",
    unit: " TWh",
    decimals: 1
  },
  per_capita_electricity: {
    shortLabel: "Per Kapita",
    title: "Listrik per Kapita",
    axis: "Listrik per Kapita (kWh/orang)",
    unit: " kWh",
    decimals: 0
  },
  coal_share_elec: {
    shortLabel: "Batu Bara %",
    title: "Ketergantungan Batu Bara",
    axis: "Porsi Batu Bara (%)",
    unit: "%",
    decimals: 1
  },
  greenhouse_gas_emissions: {
    shortLabel: "Emisi MtCO2",
    title: "Emisi GRK Sektor Listrik",
    axis: "Emisi GRK (MtCO2e)",
    unit: " Mt",
    decimals: 1
  },
  carbon_intensity_elec: {
    shortLabel: "Karbon g/kWh",
    title: "Intensitas Karbon Listrik",
    axis: "Intensitas Karbon (gCO2/kWh)",
    unit: " gCO2/kWh",
    decimals: 0
  }
};

export const SOURCE_SPECS = [
  { key: "coal_electricity", label: "Batu Bara", color: "#4C7CF0" },
  { key: "gas_electricity", label: "Gas Alam", color: "#5CD2FF" },
  { key: "oil_electricity", label: "Minyak", color: "#94A8C4" },
  { key: "hydro_electricity", label: "Hidro", color: "#7CE8EE" },
  { key: "biofuel_electricity", label: "Bioenergi", color: "#8DA4FF" },
  { key: "other_renewable_exc_biofuel_electricity", label: "Panas Bumi & Lainnya", color: "#3A9AD9" },
  { key: "solar_wind", label: "Surya & Angin", color: "#C8EEFF" }
];

export const CHOROPLETH_STOPS = [
  "#0C1F3B",
  "#153D73",
  "#2363C7",
  "#429DF0",
  "#7EE0FF"
];

// Real ASEAN Power Grid (APG) cross-border transmission corridors grounded in OWID surplus/deficit & APG links
export const ASEAN_GRID_CORRIDORS = [
  {
    id: "lao-tha",
    name: "Koridor APG: Laos ke Thailand",
    tag: "Ekspor Hidro Utama",
    from: "Laos",
    to: "Thailand",
    fromCoords: [102.6, 18.0],
    toCoords: [100.8, 14.2],
    curveOffset: -26,
    weight: 3.2
  },
  {
    id: "lao-vnm",
    name: "Koridor APG: Laos ke Vietnam",
    tag: "Interkoneksi Indochina",
    from: "Laos",
    to: "Vietnam",
    fromCoords: [104.2, 18.2],
    toCoords: [106.8, 17.5],
    curveOffset: -22,
    weight: 2.2
  },
  {
    id: "lao-khm",
    name: "Koridor APG: Laos ke Kamboja",
    tag: "Suplai Lintas Batas",
    from: "Laos",
    to: "Cambodia",
    fromCoords: [105.8, 15.1],
    toCoords: [105.0, 12.2],
    curveOffset: 18,
    weight: 2.2
  },
  {
    id: "tha-mys",
    name: "Koridor LTMS-PIP: Thailand ke Malaysia",
    tag: "Jalur Multilateral APG",
    from: "Thailand",
    to: "Malaysia",
    fromCoords: [100.5, 9.2],
    toCoords: [101.7, 3.3],
    curveOffset: -22,
    weight: 2.1
  },
  {
    id: "mys-sgp",
    name: "Koridor LTMS-PIP: Malaysia ke Singapura",
    tag: "Interkoneksi Selat Johor",
    from: "Malaysia",
    to: "Singapore",
    fromCoords: [102.3, 2.7],
    toCoords: [103.82, 1.35],
    curveOffset: 14,
    weight: 2.1
  },
  {
    id: "mys-idn",
    name: "Koridor Borneo: Sarawak ke Kalimantan Barat",
    tag: "Interkoneksi 275 kV",
    from: "Malaysia",
    to: "Indonesia",
    fromCoords: [111.5, 1.8],
    toCoords: [110.2, -0.3],
    curveOffset: -18,
    weight: 2.0
  }
];

// Build a clean nearest-neighbor Minimum Spanning Tree (Prim's) linking top SUTET power hubs inside a country
export function buildBackboneLinks(plants, maxNodes = 14) {
  const hubs = plants.slice(0, maxNodes);
  if (hubs.length < 2) return [];
  const visited = new Set([0]);
  const edges = [];

  while (visited.size < hubs.length) {
    let bestU = -1;
    let bestV = -1;
    let bestDist = Infinity;

    for (const u of visited) {
      for (let v = 0; v < hubs.length; v++) {
        if (visited.has(v)) continue;
        const dLon = hubs[u].lon - hubs[v].lon;
        const dLat = hubs[u].lat - hubs[v].lat;
        const d2 = dLon * dLon + dLat * dLat;
        if (d2 < bestDist) {
          bestDist = d2;
          bestU = u;
          bestV = v;
        }
      }
    }

    if (bestV === -1) break;
    visited.add(bestV);
    // Keep realistic regional/archipelago links (avoid giant 2500km empty ocean spans)
    if (Math.sqrt(bestDist) <= 9.5) {
      edges.push({ from: hubs[bestU], to: hubs[bestV] });
    }
  }
  return edges;
}

// Andrew's monotone chain convex hull for GIS Zone Polygon enclosing real power plant points
export function computeConvexHull(points) {
  if (!points || points.length < 3) return [];
  const sorted = [...points].sort((a, b) => (a.x === b.x ? a.y - b.y : a.x - b.x));
  const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

  const lower = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }

  const upper = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }

  upper.pop();
  lower.pop();
  return lower.concat(upper);
}

// Approximate geodesic area (km2) of a lat/lon polygon using equirectangular shoelace formula
export function estimateHullAreaKm2(hull) {
  if (!hull || hull.length < 3) return 0;
  const meanLatRad =
    (hull.reduce((acc, p) => acc + p.lat, 0) / hull.length) * (Math.PI / 180);
  const kmPerDegLat = 111.32;
  const kmPerDegLon = 111.32 * Math.cos(meanLatRad);

  let area = 0;
  for (let i = 0; i < hull.length; i++) {
    const p1 = hull[i];
    const p2 = hull[(i + 1) % hull.length];
    const x1 = p1.lon * kmPerDegLon;
    const y1 = p1.lat * kmPerDegLat;
    const x2 = p2.lon * kmPerDegLon;
    const y2 = p2.lat * kmPerDegLat;
    area += x1 * y2 - x2 * y1;
  }
  return Math.abs(area) / 2;
}

export function countryLabel(code) {
  return COUNTRY_LABELS[code] || code;
}

export function fuelLabel(fuel) {
  return FUEL_LABELS[fuel] || fuel;
}

export function safeVal(val) {
  return typeof val === "number" && !Number.isNaN(val) ? val : 0;
}

export function formatNum(value, decimals = 2) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "N/A";
  }
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  }).format(value);
}

export function formatCoord(val, posDir, negDir, decimals = 3) {
  if (val === null || val === undefined || Number.isNaN(val)) return "-";
  const dir = val >= 0 ? posDir : negDir;
  return `${Math.abs(val).toFixed(decimals)}° ${dir}`;
}

export function getChoroplethColor(value, min, max) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "#091526";
  }
  const span = max - min || 1;
  const ratio = Math.max(0, Math.min(1, (value - min) / span));
  const idx = Math.min(
    CHOROPLETH_STOPS.length - 1,
    Math.floor(ratio * CHOROPLETH_STOPS.length)
  );
  return CHOROPLETH_STOPS[idx];
}

export function computeMixSlices(row) {
  if (!row) return [];
  return SOURCE_SPECS.map((spec) => {
    const raw =
      spec.key === "solar_wind"
        ? safeVal(row.solar_electricity) + safeVal(row.wind_electricity)
        : safeVal(row[spec.key]);
    return {
      label: spec.label,
      color: spec.color,
      value: Number(raw.toFixed(2))
    };
  })
    .filter((s) => s.value > 0)
    .sort((a, b) => b.value - a.value);
}
