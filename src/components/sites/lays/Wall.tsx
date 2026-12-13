"use client";

import { useRef } from "react";
import gsap from "gsap";
import { BagImage } from "./BagImage";
import { FLAVORS, type Flavor } from "./flavors";
import { crunch } from "./sound";
import { useLays } from "./store";

function WallCard({ f, index }: { f: Flavor; index: number }) {
  const { addToBox, box } = useLays();
  const cardRef = useRef<HTMLDivElement>(null);
  const bagRef = useRef<HTMLButtonElement>(null);
  const count = box.filter((id) => id === f.id).length;

  const onMove = (e: React.PointerEvent) => {
    const el = cardRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--rx", `${-py * 14}deg`);
    el.style.setProperty("--ry", `${px * 16}deg`);
    el.style.setProperty("--gx", `${(px + 0.5) * 100}%`);
    el.style.setProperty("--gy", `${(py + 0.5) * 100}%`);
  };
  const onLeave = () => {
    const el = cardRef.current;
    el?.style.setProperty("--rx", "0deg");
    el?.style.setProperty("--ry", "0deg");
  };
  const poke = () => {
    crunch(0.7);
    if (bagRef.current)
      gsap.fromTo(
        bagRef.current,
        { scaleX: 1.12, scaleY: 0.88 },
        { scaleX: 1, scaleY: 1, duration: 0.8, ease: "elastic.out(1.2, 0.35)" },
      );
  };
  const add = () => {
    if (addToBox(f.id) && bagRef.current) {
      gsap.fromTo(bagRef.current, { y: 0 }, { y: -40, duration: 0.18, yoyo: true, repeat: 1, ease: "power2.out" });
    }
  };

  return (
    <div
      ref={cardRef}
      className="wall-card"
      style={{ ["--c" as string]: f.color, ["--d" as string]: f.deep, ["--ink-c" as string]: f.ink }}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      <div className="wall-card-inner">
        <h3 className="wall-name condensed">
          {f.lines.map((l) => (
            <span key={l}>{l}</span>
          ))}
        </h3>
        <div className="wall-stage">
          <BagImage id={f.id} kind="ingredient" className="wall-ingredient" />
          <button
            ref={bagRef}
            type="button"
            className="wall-bag"
            onClick={poke}
            aria-label={`Poke the ${f.name} bag`}
          >
            <BagImage id={f.id} label={`${f.name} bag`} />
          </button>
          <span className="wall-shadow" />
        </div>
        <span className="wall-index mono">{String(index + 1).padStart(2, "0")}</span>
        {count > 0 && <span className="wall-count mono">×{count} in box</span>}
        <button type="button" className="add-btn" onClick={add} aria-label={`Add ${f.name} to your box`}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}

export function Wall() {
  return (
    <section id="shop" className="wall" data-nav="shop" data-theme-section="shop-wall">
      <div className="wall-head">
        <div>
          <p className="kicker mono">THE WALL — PICK A BAG, ANY BAG</p>
          <h2 className="wall-title display-x">
            <span>GRAB</span>
            <span>A BAG</span>
          </h2>
        </div>
        <p className="wall-help">
          Tilt a card, press it, poke the bag. Hit{" "}
          <span className="inline-plus" aria-hidden="true">
            +
          </span>{" "}
          to drop a flavor into your box.
        </p>
      </div>
      <div className="wall-grid">
        {FLAVORS.map((f, i) => (
          <WallCard key={f.id} f={f} index={i} />
        ))}
      </div>
    </section>
  );
}
