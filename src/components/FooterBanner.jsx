import { CSV_URL } from "../lib/energyUtils";

export default function FooterBanner() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-copy">
          <h2 className="footer-heading">VoltASEAN (2015-2024)</h2>
          <p className="footer-source">
            Data:{" "}
            <a
              href="https://github.com/owid/energy-data"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-link"
            >
              Our World in Data (Ember &amp; Energy Institute)
            </a>{" "}
            &amp;{" "}
            <a
              href="https://github.com/wri/global-power-plant-database"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-link"
            >
              WRI Power Plant Database
            </a>
          </p>
        </div>
        <a href={CSV_URL} download="asean-energy-2015-2024.csv" className="btn-primary">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path
              d="M7 2.25V9.25M7 9.25L4 6.25M7 9.25L10 6.25M2.5 11.75H11.5"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>Unduh Dataset CSV</span>
        </a>
      </div>
    </footer>
  );
}
