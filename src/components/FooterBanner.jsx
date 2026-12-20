import { CSV_URL } from "../lib/energyUtils";

export default function FooterBanner() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-card">
          <h2 className="footer-heading">Eksplorasi data kelistrikan ASEAN secara lengkap</h2>
          <p className="footer-source">
            Sumber data:{" "}
            <a
              href="https://github.com/owid/energy-data"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-link"
            >
              Our World in Data Energy Dataset
            </a>{" "}
            (Ember Yearly Electricity Data &amp; Energy Institute Statistical Review, 10 negara ASEAN
            2015-2024).
          </p>
          <div className="footer-actions">
            <a href={CSV_URL} download="asean-energy-2015-2024.csv" className="btn-primary">
              Unduh Dataset CSV (2015-2024)
            </a>
          </div>
          <p className="footer-meta">
            VoltASEAN: Dibangun dengan React, Next.js, dan Chart.js 4 untuk Tugas Individu
            Visualisasi Data.
          </p>
        </div>
      </div>
    </footer>
  );
}
