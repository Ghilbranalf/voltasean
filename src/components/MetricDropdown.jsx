"use client";

import { useEffect, useRef, useState } from "react";
import { METRIC_CONFIG } from "../lib/energyUtils";

const OPTIONS = Object.entries(METRIC_CONFIG).map(([key, cfg]) => ({
  key,
  title: cfg.title,
  unit: cfg.unit.trim()
}));

export default function MetricDropdown({ id, value, onChange, ariaLabel = "Pilih metrik" }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);

  const active = OPTIONS.find((o) => o.key === value) || OPTIONS[0];

  useEffect(() => {
    if (!open) return;

    const handleOutside = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };

    const handleKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const curIdx = OPTIONS.findIndex((o) => o.key === value);
        const step = e.key === "ArrowDown" ? 1 : -1;
        const nextIdx = (curIdx + step + OPTIONS.length) % OPTIONS.length;
        onChange(OPTIONS[nextIdx].key);
      }
    };

    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open, value, onChange]);

  return (
    <div className="metric-dropdown" ref={rootRef}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className={`metric-trigger${open ? " is-open" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="metric-trigger-label">{active.title}</span>
        <span className="metric-trigger-unit mono">{active.unit}</span>
        <svg
          width="14"
          height="14"
          viewBox="0 0 14 14"
          fill="none"
          className="metric-chevron"
          aria-hidden="true"
        >
          <path
            d="M3.25 5.25L7 9L10.75 5.25"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open && (
        <ul className="metric-menu" role="listbox" aria-label={ariaLabel}>
          {OPTIONS.map((opt) => {
            const isSelected = opt.key === value;
            return (
              <li key={opt.key} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  className={`metric-option${isSelected ? " is-selected" : ""}`}
                  onClick={() => {
                    onChange(opt.key);
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                >
                  <span className="metric-option-left">
                    <span className="metric-check" aria-hidden="true">
                      {isSelected && (
                        <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                          <path
                            d="M2.75 7.25L5.75 10.25L11.25 3.75"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                    </span>
                    <span className="metric-option-title">{opt.title}</span>
                  </span>
                  <span className="metric-option-unit mono">{opt.unit}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
