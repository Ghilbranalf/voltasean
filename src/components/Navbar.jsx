"use client";

import { useEffect, useRef, useState } from "react";
import { CSV_URL } from "../lib/energyUtils";

const NAV_ITEMS = [
  { id: "peta", href: "#peta", label: "Peta" },
  { id: "tren", href: "#tren", label: "Tren" },
  { id: "perbandingan", href: "#perbandingan", label: "Peringkat" },
  { id: "komposisi", href: "#komposisi", label: "Bauran" },
  { id: "data-tabel", href: "#data-tabel", label: "Data" }
];

export default function Navbar({ ready = false }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeId, setActiveId] = useState("peta");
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

  // Active section scroll-spy using IntersectionObserver once dashboard sections mount
  useEffect(() => {
    if (!ready || typeof IntersectionObserver === "undefined") return;
    const sections = NAV_ITEMS.map((item) => document.getElementById(item.id)).filter(Boolean);
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { threshold: [0.15, 0.35, 0.6], rootMargin: "-90px 0px -35% 0px" }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, [ready]);

  return (
    <header className="topbar" id="atas">
      <div className="container">
        <div className="topbar-pill">
          <div className="brand-group">
            <a href="#peta" className="brand-title" onClick={() => setActiveId("peta")}>
              VoltASEAN
            </a>
            <span className="brand-period">2015-2024</span>
          </div>

          <button
            ref={toggleRef}
            type="button"
            className={`menu-toggle${menuOpen ? " is-open" : ""}`}
            id="menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="nav-utama"
            aria-label={menuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <span className="hamburger-box" aria-hidden="true">
              <span className="hamburger-line line-top" />
              <span className="hamburger-line line-mid" />
              <span className="hamburger-line line-bot" />
            </span>
            <span>{menuOpen ? "Tutup" : "Menu"}</span>
          </button>

          <nav
            className={`main-nav${menuOpen ? " is-open" : ""}`}
            id="nav-utama"
            aria-label="Navigasi bagian dashboard"
          >
            {NAV_ITEMS.map((item, idx) => (
              <a
                key={item.href}
                href={item.href}
                className={`nav-link${activeId === item.id ? " is-current" : ""}`}
                aria-current={activeId === item.id ? "location" : undefined}
                style={menuOpen ? { transitionDelay: `${idx * 40}ms` } : undefined}
                onClick={() => {
                  setActiveId(item.id);
                  setMenuOpen(false);
                }}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <a
            href={CSV_URL}
            download="asean-energy-2015-2024.csv"
            className="btn-primary btn-island nav-cta"
          >
            <span>Unduh CSV</span>
            <span className="btn-icon-well" aria-hidden="true">
              <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                <path
                  d="M7 2.25V9.25M7 9.25L4 6.25M7 9.25L10 6.25M2.5 11.75H11.5"
                  stroke="currentColor"
                  strokeWidth="1.65"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </a>
        </div>
      </div>
    </header>
  );
}
