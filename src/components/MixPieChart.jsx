"use client";

import { useEffect, useMemo, useRef } from "react";
import Chart from "chart.js/auto";
import { computeMixSlices, countryLabel, formatNum } from "../lib/energyUtils";

export default function MixPieChart({ rows, selectedCountry, selectedYear }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);
  const label = countryLabel(selectedCountry);

  const row = useMemo(
    () => rows.find((r) => r.country === selectedCountry && r.year === selectedYear) || null,
    [rows, selectedCountry, selectedYear]
  );

  const slices = useMemo(() => computeMixSlices(row), [row]);
  const total = useMemo(() => slices.reduce((acc, s) => acc + s.value, 0), [slices]);

  const dominant = slices[0];
  const insight =
    dominant && total > 0
      ? `Sumber dominan di ${label} (${selectedYear}) adalah ${dominant.label} sebesar ${formatNum(dominant.value, 2)} TWh (${formatNum((dominant.value / total) * 100, 1)}% dari total ${formatNum(total, 2)} TWh).`
      : `Belum ada rincian pembangkitan positif untuk ${label} pada tahun ${selectedYear}.`;

  useEffect(() => {
    if (!canvasRef.current) return;

    if (chartRef.current) {
      chartRef.current.destroy();
      chartRef.current = null;
    }

    if (slices.length === 0 || total <= 0) return;

    chartRef.current = new Chart(canvasRef.current, {
      type: "pie",
      data: {
        labels: slices.map((s) => s.label),
        datasets: [
          {
            data: slices.map((s) => s.value),
            backgroundColor: slices.map((s) => s.color),
            borderColor: "#070B12",
            borderWidth: 2,
            hoverOffset: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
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
                const v = ctx.parsed;
                const pct = (v / total) * 100;
                return `${ctx.label}: ${formatNum(v, 2)} TWh (${formatNum(pct, 1)}%)`;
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
  }, [slices, total]);

  return (
    <section id="komposisi" className="panel" aria-labelledby="heading-pie">
      <div className="panel-header panel-header-stack">
        <div className="panel-heading-group">
          <h2 id="heading-pie" className="panel-title">
            Komposisi Bauran Listrik: {label} ({selectedYear})
          </h2>
          <p className="panel-subtitle">
            Proporsi sumber pembangkit listrik di {label} pada tahun {selectedYear} dalam satuan TWh
            dan persentase terhadap total produksi.
          </p>
        </div>
      </div>

      <div className="pie-layout">
        <div className="chart-stage chart-stage-pie">
          <canvas
            id="pieChart"
            ref={canvasRef}
            role="img"
            aria-label="Grafik lingkaran proporsi sumber pembangkit listrik"
          />
        </div>

        {total <= 0 ? (
          <div id="pie-empty" className="inline-empty">
            <p>Data rincian sumber energi untuk negara dan tahun ini belum tersedia di dataset sumber.</p>
          </div>
        ) : (
          <ul
            className="source-breakdown"
            id="pie-breakdown"
            aria-label="Rincian angka bauran pembangkit listrik"
          >
            {slices.map((s) => {
              const pct = (s.value / total) * 100;
              return (
                <li key={s.label} className="source-item">
                  <span className="source-name-wrap">
                    <span
                      className="source-swatch"
                      style={{ backgroundColor: s.color }}
                      aria-hidden="true"
                    />
                    <span className="source-name">{s.label}</span>
                  </span>
                  <span className="source-vals mono">
                    <span className="source-twh">{formatNum(s.value, 2)} TWh</span>
                    <span className="source-pct">{formatNum(pct, 1)}%</span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <p className="chart-footnote">{insight}</p>
    </section>
  );
}
