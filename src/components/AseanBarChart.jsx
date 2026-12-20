"use client";

import { useEffect, useMemo, useRef } from "react";
import Chart from "chart.js/auto";
import { countryLabel, formatNum } from "../lib/energyUtils";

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

  const metricMeta = useMemo(() => {
    const focusName = countryLabel(selectedCountry);
    const map = {
      renewables_share_elec: {
        title: `Porsi Energi Terbarukan Negara ASEAN (${selectedYear})`,
        subtitle: `Membandingkan persentase listrik dari energi terbarukan di 10 negara ASEAN. ${focusName} ditandai dengan warna biru terang.`,
        axis: "Porsi Energi Terbarukan (%)",
        unit: "%",
        decimals: 2,
        baseColor: "#3B6CE8"
      },
      electricity_generation: {
        title: `Total Pembangkitan Listrik Negara ASEAN (${selectedYear})`,
        subtitle: `Membandingkan skala total produksi listrik nasional di 10 negara ASEAN dalam Terawatt-hour (TWh). ${focusName} ditandai dengan warna biru terang.`,
        axis: "Total Pembangkitan Listrik (TWh)",
        unit: " TWh",
        decimals: 2,
        baseColor: "#3B6CE8"
      },
      carbon_intensity_elec: {
        title: `Intensitas Karbon Listrik Negara ASEAN (${selectedYear})`,
        subtitle: `Membandingkan rata-rata emisi karbon per kWh listrik di 10 negara ASEAN (nilai lebih rendah menunjukkan sistem listrik lebih bersih).`,
        axis: "Intensitas Karbon (gCO2/kWh)",
        unit: " gCO2/kWh",
        decimals: 1,
        baseColor: "#3B6CE8"
      }
    };
    return map[barMetric];
  }, [barMetric, selectedCountry, selectedYear]);

  const yearRows = useMemo(
    () =>
      rows
        .filter((r) => r.year === selectedYear && r[barMetric] !== null)
        .sort((a, b) => b[barMetric] - a[barMetric]),
    [rows, selectedYear, barMetric]
  );

  const top = yearRows[0];
  const bottom = yearRows[yearRows.length - 1];
  const focus = yearRows.find((r) => r.country === selectedCountry);
  const focusRank = yearRows.findIndex((r) => r.country === selectedCountry) + 1;

  const insight =
    top && bottom && focus
      ? `Tertinggi: ${countryLabel(top.country)} (${formatNum(top[barMetric], metricMeta.decimals)}${metricMeta.unit}). Terendah: ${countryLabel(bottom.country)} (${formatNum(bottom[barMetric], metricMeta.decimals)}${metricMeta.unit}). ${countryLabel(focus.country)} di peringkat #${focusRank} (${formatNum(focus[barMetric], metricMeta.decimals)}${metricMeta.unit}).`
      : "-";

  useEffect(() => {
    if (!canvasRef.current || yearRows.length === 0) return;

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const labels = yearRows.map((r) => countryLabel(r.country));
    const values = yearRows.map((r) => r[barMetric]);
    const colors = yearRows.map((r) =>
      r.country === selectedCountry ? "#5CD2FF" : metricMeta.baseColor
    );

    chartRef.current = new Chart(canvasRef.current, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: metricMeta.axis,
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
                return `${formatNum(ctx.parsed.x, metricMeta.decimals)}${metricMeta.unit}`;
              }
            }
          }
        },
        scales: {
          x: {
            beginAtZero: true,
            title: {
              display: true,
              text: metricMeta.axis,
              color: "#A9C1D9",
              font: { weight: "600" }
            },
            grid: { color: "rgba(92, 210, 255, 0.1)" },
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
  }, [yearRows, selectedCountry, barMetric, metricMeta, onSelectCountry]);

  return (
    <section id="perbandingan" className="panel" aria-labelledby="heading-bar">
      <div className="panel-header panel-header-stack">
        <div className="panel-heading-group">
          <h2 id="heading-bar" className="panel-title">
            {metricMeta.title}
          </h2>
          <p className="panel-subtitle">{metricMeta.subtitle}</p>
        </div>

        <div className="segmented-control" role="group" aria-label="Pilih metrik grafik batang">
          <button
            type="button"
            className={`seg-btn${barMetric === "renewables_share_elec" ? " is-active" : ""}`}
            aria-pressed={barMetric === "renewables_share_elec"}
            onClick={() => onChangeMetric("renewables_share_elec")}
          >
            Terbarukan (%)
          </button>
          <button
            type="button"
            className={`seg-btn${barMetric === "electricity_generation" ? " is-active" : ""}`}
            aria-pressed={barMetric === "electricity_generation"}
            onClick={() => onChangeMetric("electricity_generation")}
          >
            Total (TWh)
          </button>
          <button
            type="button"
            className={`seg-btn${barMetric === "carbon_intensity_elec" ? " is-active" : ""}`}
            aria-pressed={barMetric === "carbon_intensity_elec"}
            onClick={() => onChangeMetric("carbon_intensity_elec")}
          >
            Karbon (gCO2/kWh)
          </button>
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

      <p className="chart-footnote">{insight}</p>
    </section>
  );
}
