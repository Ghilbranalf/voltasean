"use client";

import { useEffect, useMemo, useRef } from "react";
import Chart from "chart.js/auto";
import { countryLabel, formatNum, safeVal } from "../lib/energyUtils";

export default function TrendLineChart({
  rows,
  selectedCountry,
  selectedYear,
  lineMode,
  onChangeMode
}) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);
  const label = countryLabel(selectedCountry);

  const series = useMemo(
    () => rows.filter((r) => r.country === selectedCountry).sort((a, b) => a.year - b.year),
    [rows, selectedCountry]
  );

  const first = series[0];
  const last = series[series.length - 1];

  const heading =
    lineMode === "generation"
      ? `Tren Pembangkitan Listrik ${label}: Fosil vs. Terbarukan (2015-2024)`
      : `Tren Intensitas Karbon Kelistrikan ${label} (2015-2024)`;

  const subtitle =
    lineMode === "generation"
      ? `Membandingkan perkembangan tahunan pembangkit listrik energi fosil dan energi terbarukan di ${label} dalam satuan Terawatt-hour (TWh).`
      : `Menunjukkan jumlah emisi gas rumah kaca per kilowatt-jam listrik yang dihasilkan di ${label} (semakin rendah semakin bersih).`;

  let insight = "";
  if (first && last) {
    if (lineMode === "generation") {
      const renDelta = safeVal(last.renewables_electricity) - safeVal(first.renewables_electricity);
      const fosDelta = safeVal(last.fossil_electricity) - safeVal(first.fossil_electricity);
      const renSign = renDelta >= 0 ? "+" : "";
      const fosSign = fosDelta >= 0 ? "+" : "";
      insight = `Ringkasan 2015-2024 (${label}): listrik terbarukan berubah ${renSign}${formatNum(renDelta, 2)} TWh (dari ${formatNum(first.renewables_electricity, 2)} ke ${formatNum(last.renewables_electricity, 2)} TWh), sementara listrik fosil berubah ${fosSign}${formatNum(fosDelta, 2)} TWh.`;
    } else {
      const ciDiff = safeVal(last.carbon_intensity_elec) - safeVal(first.carbon_intensity_elec);
      const trendWord = ciDiff < 0 ? "turun" : "naik";
      insight = `Ringkasan 2015-2024 (${label}): intensitas karbon ${trendWord} ${formatNum(Math.abs(ciDiff), 1)} gCO2/kWh, dari ${formatNum(first.carbon_intensity_elec, 1)} (2015) menjadi ${formatNum(last.carbon_intensity_elec, 1)} gCO2/kWh (2024).`;
    }
  }

  useEffect(() => {
    if (!canvasRef.current || series.length === 0) return;

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const labels = series.map((r) => String(r.year));
    const yTitle =
      lineMode === "generation" ? "Pembangkitan Listrik (TWh)" : "Intensitas Karbon (gCO2/kWh)";

    const datasets =
      lineMode === "generation"
        ? [
            {
              label: "Energi Fosil (TWh)",
              data: series.map((r) => r.fossil_electricity),
              borderColor: "#4C7CF0",
              backgroundColor: "rgba(76, 124, 240, 0.16)",
              borderWidth: 2.5,
              pointRadius: series.map((r) => (r.year === selectedYear ? 6 : 3.5)),
              pointBackgroundColor: series.map((r) =>
                r.year === selectedYear ? "#8BE0FF" : "#4C7CF0"
              ),
              pointBorderColor: "#070B12",
              pointBorderWidth: 1.5,
              tension: 0.22,
              fill: true
            },
            {
              label: "Energi Terbarukan (TWh)",
              data: series.map((r) => r.renewables_electricity),
              borderColor: "#5CD2FF",
              backgroundColor: "rgba(92, 210, 255, 0.18)",
              borderWidth: 2.5,
              pointRadius: series.map((r) => (r.year === selectedYear ? 6 : 3.5)),
              pointBackgroundColor: series.map((r) =>
                r.year === selectedYear ? "#8BE0FF" : "#5CD2FF"
              ),
              pointBorderColor: "#070B12",
              pointBorderWidth: 1.5,
              tension: 0.22,
              fill: true
            }
          ]
        : [
            {
              label: "Intensitas Karbon (gCO2/kWh)",
              data: series.map((r) => r.carbon_intensity_elec),
              borderColor: "#5CD2FF",
              backgroundColor: "rgba(92, 210, 255, 0.15)",
              borderWidth: 2.5,
              pointRadius: series.map((r) => (r.year === selectedYear ? 6 : 3.5)),
              pointBackgroundColor: "#5CD2FF",
              pointBorderColor: "#070B12",
              pointBorderWidth: 1.5,
              tension: 0.22,
              fill: true
            }
          ];

    chartRef.current = new Chart(canvasRef.current, {
      type: "line",
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: {
            position: "top",
            align: "start",
            labels: {
              color: "#F2F8FF",
              boxWidth: 14,
              boxHeight: 14,
              padding: 16
            }
          },
          tooltip: {
            backgroundColor: "#04070B",
            titleColor: "#F2F8FF",
            bodyColor: "#F2F8FF",
            borderColor: "#4C6E91",
            borderWidth: 1,
            padding: 12,
            callbacks: {
              label(ctx) {
                const suffix = lineMode === "generation" ? " TWh" : " gCO2/kWh";
                const dec = lineMode === "generation" ? 2 : 1;
                return `${ctx.dataset.label.split(" (")[0]}: ${formatNum(ctx.parsed.y, dec)}${suffix}`;
              }
            }
          }
        },
        scales: {
          x: {
            title: {
              display: true,
              text: "Tahun",
              color: "#A9C1D9",
              font: { weight: "600" }
            },
            grid: { color: "rgba(92, 210, 255, 0.1)" },
            ticks: { color: "#A9C1D9" }
          },
          y: {
            beginAtZero: lineMode === "generation",
            title: {
              display: true,
              text: yTitle,
              color: "#A9C1D9",
              font: { weight: "600" }
            },
            grid: { color: "rgba(92, 210, 255, 0.1)" },
            ticks: {
              color: "#A9C1D9"
            }
          }
        }
      }
    });

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [series, selectedYear, lineMode]);

  return (
    <section id="tren" className="panel panel-full" aria-labelledby="heading-line">
      <div className="panel-header">
        <div className="panel-heading-group">
          <h2 id="heading-line" className="panel-title">
            {heading}
          </h2>
          <p className="panel-subtitle">{subtitle}</p>
        </div>

        <div className="segmented-control" role="group" aria-label="Pilih metrik grafik garis">
          <button
            type="button"
            className={`seg-btn${lineMode === "generation" ? " is-active" : ""}`}
            aria-pressed={lineMode === "generation"}
            onClick={() => onChangeMode("generation")}
          >
            Fosil vs. Terbarukan (TWh)
          </button>
          <button
            type="button"
            className={`seg-btn${lineMode === "carbon" ? " is-active" : ""}`}
            aria-pressed={lineMode === "carbon"}
            onClick={() => onChangeMode("carbon")}
          >
            Intensitas Karbon (gCO2/kWh)
          </button>
        </div>
      </div>

      <div className="chart-stage chart-stage-wide">
        <canvas
          id="lineChart"
          ref={canvasRef}
          role="img"
          aria-label="Grafik garis tren pembangkitan listrik 2015 hingga 2024"
        />
      </div>

      <p className="chart-footnote">{insight || "-"}</p>
    </section>
  );
}
