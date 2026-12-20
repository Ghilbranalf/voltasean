(() => {
  "use strict";

  const DATA_URL = "data/asean-energy-2015-2024.json";
  const DEFAULT_COUNTRY = "Indonesia";
  const DEFAULT_YEAR = 2024;

  const COUNTRY_LABELS = {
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

  // Pie chart source definitions: black-and-blue spectrum, all verified >= 5.0:1 contrast against #0D121D panel
  const SOURCE_SPECS = [
    { key: "coal_electricity", label: "Batu Bara", color: "#4D7CFE" },
    { key: "gas_electricity", label: "Gas Alam", color: "#67C6FF" },
    { key: "oil_electricity", label: "Minyak", color: "#94A8C4" },
    { key: "hydro_electricity", label: "Hidro", color: "#6CE5E8" },
    { key: "biofuel_electricity", label: "Bioenergi", color: "#96A8FF" },
    { key: "other_renewable_exc_biofuel_electricity", label: "Panas Bumi & Lainnya", color: "#4CA6D8" },
    { key: "solar_wind", label: "Surya & Angin", color: "#C2EAFF" }
  ];

  const state = {
    rows: [],
    countries: [],
    years: [],
    selectedCountry: DEFAULT_COUNTRY,
    selectedYear: DEFAULT_YEAR,
    lineMode: "generation",
    barMetric: "renewables_share_elec",
    searchQuery: "",
    sortKey: "electricity_generation",
    sortDir: "desc"
  };

  const charts = {
    line: null,
    bar: null,
    pie: null
  };

  const dom = {
    menuToggle: document.getElementById("menu-toggle"),
    mainNav: document.getElementById("nav-utama"),
    selectCountry: document.getElementById("select-country"),
    selectYear: document.getElementById("select-year"),
    btnReset: document.getElementById("btn-reset-filter"),
    stateLoading: document.getElementById("state-loading"),
    stateError: document.getElementById("state-error"),
    errorMessage: document.getElementById("error-message"),
    btnRetry: document.getElementById("btn-retry-load"),
    dashboardBody: document.getElementById("dashboard-body"),

    heroKicker: document.getElementById("hero-kicker"),
    metricTotalGen: document.getElementById("metric-total-gen"),
    metricYoy: document.getElementById("metric-yoy"),
    metricNarrative: document.getElementById("metric-narrative"),
    metricRenShare: document.getElementById("metric-ren-share"),
    metricRenTwh: document.getElementById("metric-ren-twh"),
    metricFossilShare: document.getElementById("metric-fossil-share"),
    metricFossilTwh: document.getElementById("metric-fossil-twh"),
    metricCarbon: document.getElementById("metric-carbon"),
    metricRankAsean: document.getElementById("metric-rank-asean"),

    headingLine: document.getElementById("heading-line"),
    lineSubtitle: document.getElementById("line-subtitle"),
    lineInsight: document.getElementById("line-insight"),
    lineCanvas: document.getElementById("lineChart"),

    headingBar: document.getElementById("heading-bar"),
    barSubtitle: document.getElementById("bar-subtitle"),
    barInsight: document.getElementById("bar-insight"),
    barCanvas: document.getElementById("barChart"),

    headingPie: document.getElementById("heading-pie"),
    pieSubtitle: document.getElementById("pie-subtitle"),
    pieInsight: document.getElementById("pie-insight"),
    pieCanvas: document.getElementById("pieChart"),
    pieBreakdown: document.getElementById("pie-breakdown"),
    pieEmpty: document.getElementById("pie-empty"),

    tableYearLabel: document.getElementById("table-year-label"),
    tableSearch: document.getElementById("table-search"),
    tableBody: document.getElementById("asean-table-body"),
    tableEmpty: document.getElementById("table-empty"),
    tableEmptyText: document.getElementById("table-empty-text"),
    btnClearSearch: document.getElementById("btn-clear-search")
  };

  function countryLabel(code) {
    return COUNTRY_LABELS[code] || code;
  }

  function formatNum(value, decimals = 2) {
    if (value === null || value === undefined || Number.isNaN(value)) {
      return "N/A";
    }
    return new Intl.NumberFormat("id-ID", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    }).format(value);
  }

  function safeVal(val) {
    return typeof val === "number" && !Number.isNaN(val) ? val : 0;
  }

  function configureChartDefaults() {
    Chart.defaults.color = "#A2B4CC";
    Chart.defaults.borderColor = "#1E2A3D";
    Chart.defaults.font.family = '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
    Chart.defaults.font.size = 12;
  }

  async function loadDataset() {
    dom.stateLoading.hidden = false;
    dom.stateError.hidden = true;
    dom.dashboardBody.hidden = true;

    try {
      const response = await fetch(DATA_URL, { cache: "no-cache" });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} saat mengambil ${DATA_URL}`);
      }
      const data = await response.json();
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error("Dataset kosong atau format JSON tidak sesuai.");
      }

      state.rows = data;
      state.countries = [...new Set(data.map((r) => r.country))].sort((a, b) =>
        countryLabel(a).localeCompare(countryLabel(b), "id")
      );
      state.years = [...new Set(data.map((r) => r.year))].sort((a, b) => b - a);

      populateSelectors();
      dom.stateLoading.hidden = true;
      dom.dashboardBody.hidden = false;
      renderAll();
    } catch (err) {
      dom.stateLoading.hidden = true;
      dom.stateError.hidden = false;
      dom.errorMessage.textContent = `Gagal memuat dataset (${err.message}). Coba muat ulang halaman atau jalankan melalui server lokal.`;
    }
  }

  function populateSelectors() {
    dom.selectCountry.innerHTML = state.countries
      .map((c) => `<option value="${c}">${countryLabel(c)}</option>`)
      .join("");
    dom.selectCountry.value = state.selectedCountry;

    dom.selectYear.innerHTML = state.years
      .map((y) => `<option value="${y}">${y}</option>`)
      .join("");
    dom.selectYear.value = String(state.selectedYear);
  }

  function getRow(country, year) {
    return state.rows.find((r) => r.country === country && r.year === year) || null;
  }

  function renderSummary() {
    const current = getRow(state.selectedCountry, state.selectedYear);
    const prev = getRow(state.selectedCountry, state.selectedYear - 1);
    const label = countryLabel(state.selectedCountry);
    const year = state.selectedYear;

    dom.heroKicker.textContent = `Total Pembangkitan Listrik: ${label} (${year})`;

    if (!current) {
      dom.metricTotalGen.textContent = "N/A";
      dom.metricYoy.textContent = "Data tidak tersedia untuk tahun terpilih.";
      dom.metricNarrative.textContent = "";
      return;
    }

    dom.metricTotalGen.textContent = formatNum(current.electricity_generation, 2);

    if (prev && prev.electricity_generation > 0) {
      const diff = current.electricity_generation - prev.electricity_generation;
      const pct = (diff / prev.electricity_generation) * 100;
      const sign = diff >= 0 ? "+" : "";
      dom.metricYoy.textContent = `${sign}${formatNum(pct, 2)}% (${sign}${formatNum(diff, 2)} TWh) dibanding ${year - 1}`;
    } else {
      dom.metricYoy.textContent = `Awal periode observasi (${year})`;
    }

    // Rank in ASEAN for total generation and renewables share
    const yearRows = state.rows.filter((r) => r.year === year && r.electricity_generation !== null);
    const byGen = [...yearRows].sort((a, b) => b.electricity_generation - a.electricity_generation);
    const genRank = byGen.findIndex((r) => r.country === state.selectedCountry) + 1;

    const byRen = [...yearRows].sort((a, b) => safeVal(b.renewables_share_elec) - safeVal(a.renewables_share_elec));
    const renRank = byRen.findIndex((r) => r.country === state.selectedCountry) + 1;

    dom.metricNarrative.textContent =
      `${label} menempati peringkat #${genRank} terbesar dari ${yearRows.length} negara ASEAN dalam total produksi listrik tahun ${year}, dan peringkat #${renRank} dalam porsi energi terbarukan.`;

    dom.metricRenShare.textContent = `${formatNum(current.renewables_share_elec, 2)}%`;
    dom.metricRenTwh.textContent = `${formatNum(current.renewables_electricity, 2)} TWh`;

    dom.metricFossilShare.textContent = `${formatNum(current.fossil_share_elec, 2)}%`;
    dom.metricFossilTwh.textContent = `${formatNum(current.fossil_electricity, 2)} TWh`;

    dom.metricCarbon.textContent = `${formatNum(current.carbon_intensity_elec, 1)} gCO2/kWh`;
    dom.metricRankAsean.textContent = `Peringkat terbarukan #${renRank} di ASEAN`;
  }

  function renderLineChart() {
    const label = countryLabel(state.selectedCountry);
    const series = state.rows
      .filter((r) => r.country === state.selectedCountry)
      .sort((a, b) => a.year - b.year);

    const labels = series.map((r) => String(r.year));
    const first = series[0];
    const last = series[series.length - 1];

    let datasets = [];
    let yTitle = "";

    if (state.lineMode === "generation") {
      dom.headingLine.textContent = `Tren Pembangkitan Listrik ${label}: Fosil vs. Terbarukan (2015-2024)`;
      dom.lineSubtitle.textContent = `Membandingkan perkembangan tahunan pembangkit listrik energi fosil dan energi terbarukan di ${label} dalam satuan Terawatt-hour (TWh).`;
      yTitle = "Pembangkitan Listrik (TWh)";

      datasets = [
        {
          label: "Energi Fosil (TWh)",
          data: series.map((r) => r.fossil_electricity),
          borderColor: "#4D7CFE",
          backgroundColor: "rgba(77, 124, 254, 0.16)",
          borderWidth: 2.5,
          pointRadius: series.map((r) => (r.year === state.selectedYear ? 6 : 3.5)),
          pointBackgroundColor: series.map((r) => (r.year === state.selectedYear ? "#BAE6FD" : "#4D7CFE")),
          pointBorderColor: "#0D121D",
          pointBorderWidth: 1.5,
          tension: 0.22,
          fill: true
        },
        {
          label: "Energi Terbarukan (TWh)",
          data: series.map((r) => r.renewables_electricity),
          borderColor: "#67D4FF",
          backgroundColor: "rgba(103, 212, 255, 0.16)",
          borderWidth: 2.5,
          pointRadius: series.map((r) => (r.year === state.selectedYear ? 6 : 3.5)),
          pointBackgroundColor: series.map((r) => (r.year === state.selectedYear ? "#BAE6FD" : "#67D4FF")),
          pointBorderColor: "#0D121D",
          pointBorderWidth: 1.5,
          tension: 0.22,
          fill: true
        }
      ];

      if (first && last) {
        const renDelta = safeVal(last.renewables_electricity) - safeVal(first.renewables_electricity);
        const fosDelta = safeVal(last.fossil_electricity) - safeVal(first.fossil_electricity);
        const renSign = renDelta >= 0 ? "+" : "";
        const fosSign = fosDelta >= 0 ? "+" : "";
        dom.lineInsight.textContent =
          `Ringkasan 2015-2024 (${label}): listrik terbarukan berubah ${renSign}${formatNum(renDelta, 2)} TWh (dari ${formatNum(first.renewables_electricity, 2)} ke ${formatNum(last.renewables_electricity, 2)} TWh), sementara listrik fosil berubah ${fosSign}${formatNum(fosDelta, 2)} TWh.`;
      }
    } else {
      dom.headingLine.textContent = `Tren Intensitas Karbon Kelistrikan ${label} (2015-2024)`;
      dom.lineSubtitle.textContent = `Menunjukkan jumlah emisi gas rumah kaca per kilowatt-jam listrik yang dihasilkan di ${label} (semakin rendah semakin bersih).`;
      yTitle = "Intensitas Karbon (gCO2/kWh)";

      datasets = [
        {
          label: "Intensitas Karbon (gCO2/kWh)",
          data: series.map((r) => r.carbon_intensity_elec),
          borderColor: "#7DD3FC",
          backgroundColor: "rgba(125, 211, 252, 0.14)",
          borderWidth: 2.5,
          pointRadius: series.map((r) => (r.year === state.selectedYear ? 6 : 3.5)),
          pointBackgroundColor: "#7DD3FC",
          pointBorderColor: "#0D121D",
          pointBorderWidth: 1.5,
          tension: 0.22,
          fill: true
        }
      ];

      if (first && last) {
        const ciDiff = safeVal(last.carbon_intensity_elec) - safeVal(first.carbon_intensity_elec);
        const trendWord = ciDiff < 0 ? "turun" : "naik";
        dom.lineInsight.textContent =
          `Ringkasan 2015-2024 (${label}): intensitas karbon ${trendWord} ${formatNum(Math.abs(ciDiff), 1)} gCO2/kWh, dari ${formatNum(first.carbon_intensity_elec, 1)} (2015) menjadi ${formatNum(last.carbon_intensity_elec, 1)} gCO2/kWh (2024).`;
      }
    }

    if (charts.line) {
      charts.line.destroy();
    }

    charts.line = new Chart(dom.lineCanvas, {
      type: "line",
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: "index",
          intersect: false
        },
        plugins: {
          legend: {
            position: "top",
            align: "start",
            labels: {
              color: "#F0F6FF",
              boxWidth: 14,
              boxHeight: 14,
              padding: 16
            }
          },
          tooltip: {
            backgroundColor: "#060910",
            titleColor: "#F0F6FF",
            bodyColor: "#F0F6FF",
            borderColor: "#5E7394",
            borderWidth: 1,
            padding: 12,
            callbacks: {
              label(ctx) {
                const suffix = state.lineMode === "generation" ? " TWh" : " gCO2/kWh";
                const dec = state.lineMode === "generation" ? 2 : 1;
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
              color: "#A2B4CC",
              font: { weight: "600" }
            },
            grid: { color: "rgba(30, 42, 61, 0.65)" },
            ticks: { color: "#A2B4CC" }
          },
          y: {
            beginAtZero: state.lineMode === "generation",
            title: {
              display: true,
              text: yTitle,
              color: "#A2B4CC",
              font: { weight: "600" }
            },
            grid: { color: "rgba(30, 42, 61, 0.65)" },
            ticks: {
              color: "#A2B4CC",
              font: { family: '"IBM Plex Mono", monospace' }
            }
          }
        }
      }
    });
  }

  function renderBarChart() {
    const year = state.selectedYear;
    const metric = state.barMetric;
    const metricMeta = {
      renewables_share_elec: {
        title: `Porsi Energi Terbarukan Negara ASEAN (${year})`,
        subtitle: `Membandingkan persentase listrik dari energi terbarukan di 10 negara ASEAN. ${countryLabel(state.selectedCountry)} ditandai dengan warna biru terang.`,
        axis: "Porsi Energi Terbarukan (%)",
        unit: "%",
        decimals: 2,
        baseColor: "#3B6CE8"
      },
      electricity_generation: {
        title: `Total Pembangkitan Listrik Negara ASEAN (${year})`,
        subtitle: `Membandingkan skala total produksi listrik nasional di 10 negara ASEAN dalam Terawatt-hour (TWh). ${countryLabel(state.selectedCountry)} ditandai dengan warna biru terang.`,
        axis: "Total Pembangkitan Listrik (TWh)",
        unit: " TWh",
        decimals: 2,
        baseColor: "#3B6CE8"
      },
      carbon_intensity_elec: {
        title: `Intensitas Karbon Listrik Negara ASEAN (${year})`,
        subtitle: `Membandingkan rata-rata emisi karbon per kWh listrik di 10 negara ASEAN (nilai lebih rendah menunjukkan sistem listrik lebih bersih).`,
        axis: "Intensitas Karbon (gCO2/kWh)",
        unit: " gCO2/kWh",
        decimals: 1,
        baseColor: "#3B6CE8"
      }
    }[metric];

    dom.headingBar.textContent = metricMeta.title;
    dom.barSubtitle.textContent = metricMeta.subtitle;

    const yearRows = state.rows
      .filter((r) => r.year === year && r[metric] !== null)
      .sort((a, b) => b[metric] - a[metric]);

    const labels = yearRows.map((r) => countryLabel(r.country));
    const values = yearRows.map((r) => r[metric]);
    const colors = yearRows.map((r) =>
      r.country === state.selectedCountry ? "#7DD3FC" : metricMeta.baseColor
    );

    const top = yearRows[0];
    const bottom = yearRows[yearRows.length - 1];
    const focus = yearRows.find((r) => r.country === state.selectedCountry);
    const focusRank = yearRows.findIndex((r) => r.country === state.selectedCountry) + 1;

    if (top && bottom && focus) {
      dom.barInsight.textContent =
        `Tertinggi: ${countryLabel(top.country)} (${formatNum(top[metric], metricMeta.decimals)}${metricMeta.unit}). Terendah: ${countryLabel(bottom.country)} (${formatNum(bottom[metric], metricMeta.decimals)}${metricMeta.unit}). ${countryLabel(focus.country)} di peringkat #${focusRank} (${formatNum(focus[metric], metricMeta.decimals)}${metricMeta.unit}).`;
    }

    if (charts.bar) {
      charts.bar.destroy();
    }

    charts.bar = new Chart(dom.barCanvas, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: metricMeta.axis,
            data: values,
            backgroundColor: colors,
            borderColor: "#0D121D",
            borderWidth: 1,
            borderRadius: 3
          }
        ]
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        onClick(_event, elements) {
          if (elements.length > 0) {
            const clickedRow = yearRows[elements[0].index];
            if (clickedRow && clickedRow.country !== state.selectedCountry) {
              state.selectedCountry = clickedRow.country;
              dom.selectCountry.value = state.selectedCountry;
              renderAll();
            }
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "#060910",
            titleColor: "#F0F6FF",
            bodyColor: "#F0F6FF",
            borderColor: "#5E7394",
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
              color: "#A2B4CC",
              font: { weight: "600" }
            },
            grid: { color: "rgba(30, 42, 61, 0.65)" },
            ticks: {
              color: "#A2B4CC",
              font: { family: '"IBM Plex Mono", monospace' }
            }
          },
          y: {
            grid: { display: false },
            ticks: {
              color(ctx) {
                const row = yearRows[ctx.index];
                return row && row.country === state.selectedCountry ? "#7DD3FC" : "#F0F6FF";
              },
              font(ctx) {
                const row = yearRows[ctx.index];
                return {
                  weight: row && row.country === state.selectedCountry ? "700" : "500"
                };
              }
            }
          }
        }
      }
    });
  }

  function renderPieChart() {
    const label = countryLabel(state.selectedCountry);
    const year = state.selectedYear;
    const row = getRow(state.selectedCountry, year);

    dom.headingPie.textContent = `Komposisi Bauran Listrik: ${label} (${year})`;
    dom.pieSubtitle.textContent = `Proporsi sumber pembangkit listrik di ${label} pada tahun ${year} dalam satuan TWh dan persentase terhadap total produksi.`;

    if (!row) {
      dom.pieEmpty.hidden = false;
      dom.pieBreakdown.innerHTML = "";
      dom.pieInsight.textContent = "Tidak ada data bauran sumber untuk kombinasi filter ini.";
      return;
    }

    const slices = SOURCE_SPECS.map((spec) => {
      let val = 0;
      if (spec.key === "solar_wind") {
        val = safeVal(row.solar_electricity) + safeVal(row.wind_electricity);
      } else {
        val = safeVal(row[spec.key]);
      }
      return {
        label: spec.label,
        color: spec.color,
        value: Number(val.toFixed(2))
      };
    })
      .filter((s) => s.value > 0)
      .sort((a, b) => b.value - a.value);

    const total = slices.reduce((acc, s) => acc + s.value, 0);

    if (total <= 0) {
      dom.pieEmpty.hidden = false;
      dom.pieBreakdown.innerHTML = "";
      if (charts.pie) {
        charts.pie.destroy();
        charts.pie = null;
      }
      dom.pieInsight.textContent = `Belum ada rincian pembangkitan positif untuk ${label} pada tahun ${year}.`;
      return;
    }

    dom.pieEmpty.hidden = true;

    if (charts.pie) {
      charts.pie.destroy();
    }

    charts.pie = new Chart(dom.pieCanvas, {
      type: "pie",
      data: {
        labels: slices.map((s) => s.label),
        datasets: [
          {
            data: slices.map((s) => s.value),
            backgroundColor: slices.map((s) => s.color),
            borderColor: "#0D121D",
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
            backgroundColor: "#060910",
            titleColor: "#F0F6FF",
            bodyColor: "#F0F6FF",
            borderColor: "#5E7394",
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

    dom.pieBreakdown.innerHTML = slices
      .map((s) => {
        const pct = (s.value / total) * 100;
        return `
          <li class="source-item">
            <span class="source-name-wrap">
              <span class="source-swatch" style="background-color: ${s.color};" aria-hidden="true"></span>
              <span class="source-name">${s.label}</span>
            </span>
            <span class="source-vals mono">
              <span class="source-twh">${formatNum(s.value, 2)} TWh</span>
              <span class="source-pct">${formatNum(pct, 1)}%</span>
            </span>
          </li>
        `;
      })
      .join("");

    const dominant = slices[0];
    const dominantPct = (dominant.value / total) * 100;
    dom.pieInsight.textContent =
      `Sumber dominan di ${label} (${year}) adalah ${dominant.label} sebesar ${formatNum(dominant.value, 2)} TWh (${formatNum(dominantPct, 1)}% dari total ${formatNum(total, 2)} TWh).`;
  }

  function renderTable() {
    dom.tableYearLabel.textContent = String(state.selectedYear);

    const query = state.searchQuery.trim().toLowerCase();
    let rows = state.rows.filter((r) => r.year === state.selectedYear);

    if (query) {
      rows = rows.filter((r) => {
        const idName = countryLabel(r.country).toLowerCase();
        const enName = r.country.toLowerCase();
        return idName.includes(query) || enName.includes(query);
      });
    }

    rows.sort((a, b) => {
      const dir = state.sortDir === "asc" ? 1 : -1;
      if (state.sortKey === "country") {
        return countryLabel(a.country).localeCompare(countryLabel(b.country), "id") * dir;
      }
      return (safeVal(a[state.sortKey]) - safeVal(b[state.sortKey])) * dir;
    });

    document.querySelectorAll(".sort-btn").forEach((btn) => {
      const key = btn.dataset.sortKey;
      const isSorted = key === state.sortKey;
      btn.classList.toggle("is-sorted", isSorted);
      const baseText = btn.textContent.replace(/ [▲▼]$/, "");
      btn.textContent = isSorted ? `${baseText} ${state.sortDir === "asc" ? "▲" : "▼"}` : baseText;
    });

    if (rows.length === 0) {
      dom.tableBody.innerHTML = "";
      dom.tableEmpty.hidden = false;
      dom.tableEmptyText.textContent = `Tidak ada negara ASEAN yang cocok dengan kata kunci "${state.searchQuery}".`;
      return;
    }

    dom.tableEmpty.hidden = true;
    dom.tableBody.innerHTML = rows
      .map((r) => {
        const isSelected = r.country === state.selectedCountry;
        return `
          <tr class="${isSelected ? "is-selected" : ""}" data-country="${r.country}">
            <td>
              <button type="button" class="country-btn" data-select-country="${r.country}">
                ${countryLabel(r.country)}
              </button>
            </td>
            <td class="num-col mono">${formatNum(r.electricity_generation, 2)}</td>
            <td class="num-col mono">${formatNum(r.fossil_electricity, 2)}</td>
            <td class="num-col mono">${formatNum(r.renewables_electricity, 2)}</td>
            <td class="num-col mono text-clean">${formatNum(r.renewables_share_elec, 2)}%</td>
            <td class="num-col mono">${formatNum(r.carbon_intensity_elec, 1)}</td>
          </tr>
        `;
      })
      .join("");
  }

  function renderAll() {
    renderSummary();
    renderLineChart();
    renderBarChart();
    renderPieChart();
    renderTable();
  }

  function bindEvents() {
    // Mobile menu toggle + Escape close
    dom.menuToggle.addEventListener("click", () => {
      const open = dom.mainNav.classList.toggle("is-open");
      dom.menuToggle.setAttribute("aria-expanded", String(open));
    });

    dom.mainNav.querySelectorAll(".nav-link").forEach((link) => {
      link.addEventListener("click", () => {
        dom.mainNav.classList.remove("is-open");
        dom.menuToggle.setAttribute("aria-expanded", "false");
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && dom.mainNav.classList.contains("is-open")) {
        dom.mainNav.classList.remove("is-open");
        dom.menuToggle.setAttribute("aria-expanded", "false");
        dom.menuToggle.focus();
      }
    });

    // Country & year selectors
    dom.selectCountry.addEventListener("change", (e) => {
      state.selectedCountry = e.target.value;
      renderAll();
    });

    dom.selectYear.addEventListener("change", (e) => {
      state.selectedYear = Number(e.target.value);
      renderAll();
    });

    dom.btnReset.addEventListener("click", () => {
      state.selectedCountry = DEFAULT_COUNTRY;
      state.selectedYear = DEFAULT_YEAR;
      state.lineMode = "generation";
      state.barMetric = "renewables_share_elec";
      state.searchQuery = "";
      state.sortKey = "electricity_generation";
      state.sortDir = "desc";

      dom.selectCountry.value = state.selectedCountry;
      dom.selectYear.value = String(state.selectedYear);
      dom.tableSearch.value = "";
      syncToggleButtons();
      renderAll();
    });

    dom.btnRetry.addEventListener("click", () => {
      loadDataset();
    });

    // Line mode switcher
    document.querySelectorAll("[data-line-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.lineMode = btn.dataset.lineMode;
        syncToggleButtons();
        renderLineChart();
      });
    });

    // Bar metric switcher
    document.querySelectorAll("[data-bar-metric]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.barMetric = btn.dataset.barMetric;
        syncToggleButtons();
        renderBarChart();
      });
    });

    // Table search & clear
    dom.tableSearch.addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      renderTable();
    });

    dom.btnClearSearch.addEventListener("click", () => {
      state.searchQuery = "";
      dom.tableSearch.value = "";
      renderTable();
      dom.tableSearch.focus();
    });

    // Table sorting
    document.querySelectorAll(".sort-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.sortKey;
        if (state.sortKey === key) {
          state.sortDir = state.sortDir === "desc" ? "asc" : "desc";
        } else {
          state.sortKey = key;
          state.sortDir = key === "country" ? "asc" : "desc";
        }
        renderTable();
      });
    });

    // Table row selection focuses country across charts
    dom.tableBody.addEventListener("click", (e) => {
      const rowEl = e.target.closest("tr[data-country]");
      if (!rowEl) return;
      const country = rowEl.dataset.country;
      if (country && country !== state.selectedCountry) {
        state.selectedCountry = country;
        dom.selectCountry.value = country;
        renderAll();
      }
    });
  }

  function syncToggleButtons() {
    document.querySelectorAll("[data-line-mode]").forEach((btn) => {
      const active = btn.dataset.lineMode === state.lineMode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    document.querySelectorAll("[data-bar-metric]").forEach((btn) => {
      const active = btn.dataset.barMetric === state.barMetric;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  configureChartDefaults();
  bindEvents();
  loadDataset();
})();
