"use client";

import { useEffect, useMemo, useRef } from "react";
import Chart from "chart.js/auto";
import { countryLabel, formatNum, safeVal } from "../lib/energyUtils";

export default function TrendLineChart({
  rows,
  selectedCountry,
  selectedYear,
  lineMode,
  compareAvg,
  onChangeMode,
  onToggleCompare,
  onSelectYear
}) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);
  const label = countryLabel(selectedCountry);

  const series = useMemo(
    () => rows.filter((r) => r.country === selectedCountry).sort((a, b) => a.year - b.year),
    [rows, selectedCountry]
  );

  const aseanAvgByYear = useMemo(() => {
    const map = new Map();
    const years = [...new Set(rows.map((r) => r.year))].sort((a, b) => a - b);
    years.forEach((y) => {
      const yr = rows.filter((r) => r.year === y);
      const avgRen = yr.reduce((acc, r) => acc + safeVal(r.renewables_electricity), 0) / (yr.length || 1);
      const avgCi = yr.reduce((acc, r) => acc + safeVal(r.carbon_intensity_elec), 0) / (yr.length || 1);
      map.set(y, { avgRen: Number(avgRen.toFixed(2)), avgCi: Number(avgCi.toFixed(1)) });
    });
    return map;
  }, [rows]);

  const first = series[0];
  const last = series[series.length - 1];

  const renDelta =
    first && last ? safeVal(last.renewables_electricity) - safeVal(first.renewables_electricity) : 0;
  const ciDelta =
    first && last ? safeVal(last.carbon_intensity_elec) - safeVal(first.carbon_intensity_elec) : 0;

  useEffect(() => {
    if (!canvasRef.current || series.length === 0) return;

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const labels = series.map((r) => String(r.year));
    const yTitle =
      lineMode === "generation" ? "Pembangkitan (TWh)" : "Intensitas Karbon (gCO2/kWh)";

    const datasets =
      lineMode === "generation"
        ? [
            {
              label: "Fosil (TWh)",
              data: series.map((r) => r.fossil_electricity),
              borderColor: "#4C7CF0",
              backgroundColor: "rgba(76, 124, 240, 0.16)",
              borderWidth: 2.5,
              pointRadius: series.map((r) => (r.year === selectedYear ? 7 : 3.5)),
              pointHoverRadius: 7,
              pointBackgroundColor: series.map((r) =>
                r.year === selectedYear ? "#FFFFFF" : "#4C7CF0"
              ),
              pointBorderColor: "#070B12",
              pointBorderWidth: 1.5,
              tension: 0.25,
              fill: true
            },
            {
              label: "Terbarukan (TWh)",
              data: series.map((r) => r.renewables_electricity),
              borderColor: "#5CD2FF",
              backgroundColor: "rgba(92, 210, 255, 0.2)",
              borderWidth: 2.5,
              pointRadius: series.map((r) => (r.year === selectedYear ? 7 : 3.5)),
              pointHoverRadius: 7,
              pointBackgroundColor: series.map((r) =>
                r.year === selectedYear ? "#FFFFFF" : "#5CD2FF"
              ),
              pointBorderColor: "#070B12",
              pointBorderWidth: 1.5,
              tension: 0.25,
              fill: true
            }
          ]
        : [
            {
              label: `${label} (gCO2/kWh)`,
              data: series.map((r) => r.carbon_intensity_elec),
              borderColor: "#5CD2FF",
              backgroundColor: "rgba(92, 210, 255, 0.16)",
              borderWidth: 2.5,
              pointRadius: series.map((r) => (r.year === selectedYear ? 7 : 3.5)),
              pointHoverRadius: 7,
              pointBackgroundColor: series.map((r) =>
                r.year === selectedYear ? "#FFFFFF" : "#5CD2FF"
              ),
              pointBorderColor: "#070B12",
              pointBorderWidth: 1.5,
              tension: 0.25,
              fill: true
            }
          ];

    if (compareAvg) {
      datasets.push({
        label:
          lineMode === "generation"
            ? "Rata-rata Terbarukan ASEAN (TWh)"
            : "Rata-rata Karbon ASEAN (gCO2/kWh)",
        data: series.map((r) => {
          const avg = aseanAvgByYear.get(r.year);
          return avg ? (lineMode === "generation" ? avg.avgRen : avg.avgCi) : null;
        }),
        borderColor: "#A9C1D9",
        backgroundColor: "transparent",
        borderWidth: 2,
        borderDash: [6, 5],
        pointRadius: 2.5,
        tension: 0.25,
        fill: false
      });
    }

    chartRef.current = new Chart(canvasRef.current, {
      type: "line",
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        onClick(_event, elements) {
          if (elements.length > 0) {
            const clickedYear = series[elements[0].index]?.year;
            if (clickedYear) onSelectYear(clickedYear);
          }
        },
        plugins: {
          legend: {
            position: "top",
            align: "start",
            labels: {
              color: "#F2F8FF",
              boxWidth: 12,
              boxHeight: 12,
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
            grid: { color: "rgba(92, 210, 255, 0.08)" },
            ticks: {
              color(ctx) {
                const yr = series[ctx.index]?.year;
                return yr === selectedYear ? "#5CD2FF" : "#A9C1D9";
              },
              font(ctx) {
                const yr = series[ctx.index]?.year;
                return { weight: yr === selectedYear ? "700" : "400" };
              }
            }
          },
          y: {
            beginAtZero: lineMode === "generation",
            title: {
              display: true,
              text: yTitle,
              color: "#A9C1D9",
              font: { weight: "600" }
            },
            grid: { color: "rgba(92, 210, 255, 0.08)" },
            ticks: { color: "#A9C1D9" }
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
  }, [series, aseanAvgByYear, selectedYear, lineMode, compareAvg, label, onSelectYear]);

  return (
    <section id="tren" className="panel panel-full" aria-labelledby="heading-line">
      <div className="panel-header">
        <div className="panel-heading-group">
          <h2 id="heading-line" className="panel-title">
            Tren 2015-2024: {label}
          </h2>
          <p className="panel-submeta mono">
            {lineMode === "generation" ? (
              <span className="text-clean">
                Terbarukan 10 thn: {renDelta >= 0 ? "+" : ""}
                {formatNum(renDelta, 1)} TWh
              </span>
            ) : (
              <span>
                Karbon 10 thn: {ciDelta >= 0 ? "+" : ""}
                {formatNum(ciDelta, 1)} gCO2/kWh
              </span>
            )}
          </p>
        </div>

        <div className="trend-controls">
          <div className="segmented-control" role="group" aria-label="Pilih metrik grafik garis">
            <button
              type="button"
              className={`seg-btn${lineMode === "generation" ? " is-active" : ""}`}
              aria-pressed={lineMode === "generation"}
              onClick={() => onChangeMode("generation")}
            >
              Fosil vs. Terbarukan
            </button>
            <button
              type="button"
              className={`seg-btn${lineMode === "carbon" ? " is-active" : ""}`}
              aria-pressed={lineMode === "carbon"}
              onClick={() => onChangeMode("carbon")}
            >
              Intensitas Karbon
            </button>
          </div>
          <button
            type="button"
            className={`toggle-text-btn${compareAvg ? " is-active" : ""}`}
            aria-pressed={compareAvg}
            onClick={onToggleCompare}
          >
            <span className="toggle-check" aria-hidden="true" />
            <span>vs. Rata-rata ASEAN</span>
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
    </section>
  );
}
