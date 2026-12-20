export const DATA_URL = "/data/asean-energy-2015-2024.json";
export const GEO_URL = "/data/asean-geo.json";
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

export const QUICK_COUNTRIES = [
  "Indonesia",
  "Vietnam",
  "Laos",
  "Thailand",
  "Malaysia",
  "Singapore",
  "Philippines"
];

// Accurate visual centroids [lon, lat] for proportional bubbles, labels, and micro-state zoom
export const COUNTRY_ANCHORS = {
  Indonesia: { coords: [113.9, -2.4], zoom: 1.55 },
  Vietnam: { coords: [106.8, 16.1], zoom: 2.75 },
  Thailand: { coords: [101.0, 15.2], zoom: 2.85 },
  Malaysia: { coords: [109.5, 3.8], zoom: 2.6 },
  Philippines: { coords: [122.4, 12.6], zoom: 2.65 },
  Singapore: { coords: [103.82, 1.35], zoom: 4.8, micro: true, labelDx: -12, labelDy: 18, anchor: "end" },
  Cambodia: { coords: [104.9, 12.6], zoom: 3.7 },
  Laos: { coords: [102.6, 19.6], zoom: 3.1 },
  Myanmar: { coords: [96.6, 21.1], zoom: 2.45 },
  Brunei: { coords: [114.72, 4.53], zoom: 4.8, micro: true, labelDx: 0, labelDy: -13, anchor: "middle" }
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

// 5-stop blue-light choropleth ramp on pitch-black background
export const CHOROPLETH_STOPS = [
  "#0C1F3B",
  "#153D73",
  "#2363C7",
  "#429DF0",
  "#7EE0FF"
];

export function countryLabel(code) {
  return COUNTRY_LABELS[code] || code;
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
