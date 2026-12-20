"use client";

import { countryLabel, formatNum, safeVal } from "../lib/energyUtils";

export default function SummaryBand({ rows, selectedCountry, selectedYear }) {
  const current = rows.find((r) => r.country === selectedCountry && r.year === selectedYear);
  const prev = rows.find((r) => r.country === selectedCountry && r.year === selectedYear - 1);
  const label = countryLabel(selectedCountry);

  const yearRows = rows.filter((r) => r.year === selectedYear && r.electricity_generation !== null);
  const byGen = [...yearRows].sort((a, b) => b.electricity_generation - a.electricity_generation);
  const genRank = byGen.findIndex((r) => r.country === selectedCountry) + 1;

  const byRen = [...yearRows].sort(
    (a, b) => safeVal(b.renewables_share_elec) - safeVal(a.renewables_share_elec)
  );
  const renRank = byRen.findIndex((r) => r.country === selectedCountry) + 1;

  let yoyText = `Awal periode observasi (${selectedYear})`;
  if (current && prev && prev.electricity_generation > 0) {
    const diff = current.electricity_generation - prev.electricity_generation;
    const pct = (diff / prev.electricity_generation) * 100;
    const sign = diff >= 0 ? "+" : "";
    yoyText = `${sign}${formatNum(pct, 2)}% (${sign}${formatNum(diff, 2)} TWh) dibanding ${selectedYear - 1}`;
  }

  return (
    <section id="ringkasan" className="summary-band" aria-labelledby="heading-ringkasan">
      <h2 id="heading-ringkasan" className="sr-only">
        Ringkasan Metrik Utama
      </h2>

      <div className="hero-metric">
        <p className="metric-kicker">
          Total Pembangkitan Listrik: {label} ({selectedYear})
        </p>
        <div className="hero-value-row">
          <span className="hero-number mono">
            {current ? formatNum(current.electricity_generation, 2) : "N/A"}
          </span>
          <span className="hero-unit">TWh</span>
        </div>
        <p className="metric-delta">{current ? yoyText : "Data tidak tersedia untuk tahun terpilih."}</p>
        {current && (
          <p className="hero-narrative">
            {label} menempati peringkat #{genRank} terbesar dari {yearRows.length} negara ASEAN dalam
            total produksi listrik tahun {selectedYear}, dan peringkat #{renRank} dalam porsi energi
            terbarukan.
          </p>
        )}
      </div>

      <dl className="metric-ledger">
        <div className="ledger-item">
          <dt className="ledger-label">Porsi Energi Terbarukan</dt>
          <dd className="ledger-data">
            <span className="ledger-value mono text-clean">
              {current ? `${formatNum(current.renewables_share_elec, 2)}%` : "N/A"}
            </span>
            <span className="ledger-sub mono">
              {current ? `${formatNum(current.renewables_electricity, 2)} TWh` : "-"}
            </span>
          </dd>
        </div>
        <div className="ledger-item">
          <dt className="ledger-label">Porsi Energi Fosil</dt>
          <dd className="ledger-data">
            <span className="ledger-value mono text-fossil">
              {current ? `${formatNum(current.fossil_share_elec, 2)}%` : "N/A"}
            </span>
            <span className="ledger-sub mono">
              {current ? `${formatNum(current.fossil_electricity, 2)} TWh` : "-"}
            </span>
          </dd>
        </div>
        <div className="ledger-item">
          <dt className="ledger-label">Intensitas Karbon Listrik</dt>
          <dd className="ledger-data">
            <span className="ledger-value mono">
              {current ? `${formatNum(current.carbon_intensity_elec, 1)} gCO2/kWh` : "N/A"}
            </span>
            <span className="ledger-sub">
              {current ? `Peringkat terbarukan #${renRank} di ASEAN` : "-"}
            </span>
          </dd>
        </div>
      </dl>
    </section>
  );
}
