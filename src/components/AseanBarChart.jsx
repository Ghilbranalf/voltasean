"use client";

import { useEffect, useMemo, useRef } from "react";
import Chart from "chart.js/auto";
import { METRIC_CONFIG, countryLabel, formatNum } from "../lib/energyUtils";

export default function AseanBarChart({
  rows,
  selectedCountry,
  selectedYear,
  barMetric,
  onChangeMetric,
  onSelectCountry
}) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);
  const metricInfo = METRIC_CONFIG[barMetric];

  const yearRows = useMemo(
    () =>
      rows
        .filter((r) => r.year === selectedYear && r[barMetric] !== null)
        .sort((a, b) => b[barMetric] - a[barMetric]),
    [rows, selectedYear, barMetric]
  );

  const top = yearRows[0];
  const focus = yearRows.find((r) => r.country === selectedCountry);
  const focusRank = yearRows.findIndex((r) => r.country === selectedCountry) + 1;

  useEffect(() => {
    if (!canvasRef.current || yearRows.length === 0) return;

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const labels = yearRows.map((r) => countryLabel(r.country));
    const values = yearRows.map((r) => r[barMetric]);
    const colors = yearRows.map((r) => (r.country === selectedCountry ? "#5CD2FF" : "#2D5BD6"));

    chartRef.current = new Chart(canvasRef.current, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: metricInfo.axis,
            data: values,
            backgroundColor: colors,
            borderColor: "#070B12",
            borderWidth: 1,
            borderRadius: 6
          }
        ]
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        onClick(_event, elements) {
          if (elements.length > 0) {
            const clicked = yearRows[elements[0].index];
            if (clicked && clicked.country !== selectedCountry) {
              onSelectCountry(clicked.country);
            }
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "#04070B",
            titleColor: "#F2F8FF",
            bodyColor: "#F2F8FF",
            borderColor: "#4C6E91",
            borderWidth: 1,
            padding: 12,
            callbacks: {
              label(ctx) {
                return `${formatNum(ctx.parsed.x, metricInfo.decimals)}${metricInfo.unit}`;
              }
            }
          }
        },
        scales: {
          x: {
            beginAtZero: true,
            title: {
              display: true,
              text: metricInfo.axis,
              color: "#A9C1D9",
              font: { weight: "600" }
            },
            grid: { color: "rgba(92, 210, 255, 0.08)" },
            ticks: { color: "#A9C1D9" }
          },
          y: {
            grid: { display: false },
            ticks: {
              color(ctx) {
                const row = yearRows[ctx.index];
                return row && row.country === selectedCountry ? "#5CD2FF" : "#F2F8FF";
              },
              font(ctx) {
                const row = yearRows[ctx.index];
                return { weight: row && row.country === selectedCountry ? "700" : "500" };
              }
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
  }, [yearRows, selectedCountry, barMetric, metricInfo, onSelectCountry]);

  return (
    <section id="perbandingan" className="panel" aria-labelledby="heading-bar">
      <div className="panel-header">
        <div className="panel-heading-group">
          <h2 id="heading-bar" className="panel-title">
            Peringkat ASEAN ({selectedYear})
          </h2>
          {top && focus && (
            <div className="compact-stats mono">
              <span className="stat-pill">
                #1 {countryLabel(top.country)}: {formatNum(top[barMetric], metricInfo.decimals)}
                {metricInfo.unit}
              </span>
              <span className="stat-pill text-clean">
                #{focusRank} {countryLabel(focus.country)}:{" "}
                {formatNum(focus[barMetric], metricInfo.decimals)}
                {metricInfo.unit}
              </span>
            </div>
          )}
        </div>

        <div className="bar-metric-select-wrap">
          <label htmlFor="select-bar-metric" className="sr-only">
            Pilih metrik grafik batang
          </label>
          <select
            id="select-bar-metric"
            className="geo-metric-select"
            value={barMetric}
            onChange={(e) => onChangeMetric(e.target.value)}
          >
            {Object.entries(METRIC_CONFIG).map(([key, cfg]) => (
              <option key={key} value={key}>
                {cfg.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="chart-stage chart-stage-tall">
        <canvas
          id="barChart"
          ref={canvasRef}
          role="img"
          aria-label="Grafik batang perbandingan energi listrik 10 negara ASEAN"
        />
      </div>
    </section>
  );
}
