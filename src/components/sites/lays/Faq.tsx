"use client";

import { useState } from "react";

const QA = [
  {
    q: "Is this the official Lay's website?",
    a: "No. Crunch Lab is a fan-made concept built as a portfolio piece. The Lay's name and pack designs belong to their owners, and the bag artwork here is generated in the browser.",
  },
  {
    q: "Can I actually buy a Build-a-Box?",
    a: "Not here. The 3-pack builder and basket are a concept store: nothing is charged, nothing ships, and no payment details are ever asked for.",
  },
  {
    q: "Are the bags real 3D?",
    a: "Yes. Every bag is a pillow-shaped Three.js mesh with crimped seals. The shop and rack images are rendered straight from those same 3D bags, so every section matches.",
  },
  {
    q: "Why do the colors change in the hero?",
    a: "Each flavor carries its own palette. When you switch bags, the rings behind them blend from the old colors to the new ones, sweeping outward from the center.",
  },
  {
    q: "Does the crunch sound need files?",
    a: "No. Turn sound on in the header and every crunch is synthesized on the fly from filtered noise bursts. It stays off until you ask for it.",
  },
];

export function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section id="qa" className="faq" data-nav="qa" data-theme-section="qa">
      <div className="faq-head">
        <p className="kicker mono">Q&amp;A — THE FINE PRINT</p>
        <h2 className="faq-title display-x">
          <span>ASK THE</span>
          <span>CRUNCH LAB</span>
        </h2>
      </div>
      <div className="faq-list">
        {QA.map((item, i) => {
          const isOpen = open === i;
          return (
            <div key={item.q} className={`faq-item ${isOpen ? "is-open" : ""}`}>
              <h3>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`faq-a-${i}`}
                  id={`faq-q-${i}`}
                  onClick={() => setOpen(isOpen ? -1 : i)}
                >
                  <span className="mono faq-n">{String(i + 1).padStart(2, "0")}</span>
                  <span className="faq-q">{item.q}</span>
                  <span className="faq-icon" aria-hidden="true" />
                </button>
              </h3>
              <div id={`faq-a-${i}`} role="region" aria-labelledby={`faq-q-${i}`} className="faq-a">
                <div>
                  <p>{item.a}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
