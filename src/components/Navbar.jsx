"use client";

import { useEffect, useRef, useState } from "react";
import { CSV_URL } from "../lib/energyUtils";

const NAV_ITEMS = [
  { href: "#ringkasan", label: "Ringkasan" },
  { href: "#tren", label: "Tren 10 Tahun" },
  { href: "#perbandingan", label: "Peringkat ASEAN" },
  { href: "#komposisi", label: "Bauran Sumber" },
  { href: "#data-tabel", label: "Tabel Data" }
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const toggleRef = useRef(null);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === "Escape" && menuOpen) {
        setMenuOpen(false);
        toggleRef.current?.focus();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  return (
    <header className="topbar" id="atas">
      <div className="container">
        <div className="topbar-pill">
          <div className="brand-group">
            <a href="#atas" className="brand-title">
              VoltASEAN
            </a>
            <span className="brand-period">2015-2024</span>
          </div>

          <button
            ref={toggleRef}
            type="button"
            className="menu-toggle"
            id="menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="nav-utama"
            aria-label="Buka menu navigasi"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path
                d="M3 5.5H17M3 10H17M3 14.5H17"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="square"
              />
            </svg>
            <span>Menu</span>
          </button>

          <nav
            className={`main-nav${menuOpen ? " is-open" : ""}`}
            id="nav-utama"
            aria-label="Navigasi bagian dashboard"
          >
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="nav-link"
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <a href={CSV_URL} download="asean-energy-2015-2024.csv" className="btn-primary nav-cta">
            Unduh CSV
          </a>
        </div>
      </div>
    </header>
  );
}
