import { CSV_URL } from "../lib/energyUtils";

export default function FooterBanner() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-card">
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
              | React, Next.js, Chart.js &amp; D3-Geo
            </p>
          </div>
          <a href={CSV_URL} download="asean-energy-2015-2024.csv" className="btn-primary">
            Unduh Dataset CSV
          </a>
        </div>
      </div>
    </footer>
  );
}
