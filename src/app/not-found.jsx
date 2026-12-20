import Link from "next/link";

export default function NotFound() {
  return (
    <main className="not-found-shell">
      <div className="not-found-card">
        <span className="not-found-code mono">404</span>
        <h1>Halaman tidak ditemukan</h1>
        <p>
          Alamat yang Anda buka tidak tersedia pada aplikasi VoltASEAN. Kembali ke panggung peta
          interaktif untuk melanjutkan eksplorasi data kelistrikan ASEAN.
        </p>
        <Link href="/" className="btn-primary btn-island">
          <span>Kembali ke VoltASEAN</span>
          <span className="btn-icon-well" aria-hidden="true">
            <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
              <path
                d="M3 7H11M11 7L7.5 3.5M11 7L7.5 10.5"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </Link>
      </div>
    </main>
  );
}
