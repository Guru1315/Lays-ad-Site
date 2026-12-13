"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { FLAVORS, pad2 } from "./flavors";
import { HeroScene } from "./heroScene";
import { crunch } from "./sound";
import { useLays } from "./store";

const AUTOPLAY_MS = 5000;

function ringBackground(color: string, deep: string, glow: string) {
  return [
    `radial-gradient(circle at 50% 46%, ${glow}55 0, transparent 22%)`,
    `repeating-radial-gradient(circle at 50% 46%, ${color} 0 70px, color-mix(in srgb, ${color} 82%, ${deep}) 70px 140px)`,
    `radial-gradient(circle at 50% 46%, transparent 30%, ${deep}cc 100%)`,
  ].join(",");
}

export function Hero() {
  const { assets, ready, active, setActive } = useLays();
  const stageRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<HeroScene | null>(null);
  const baseRingRef = useRef<HTMLDivElement>(null);
  const nextRingRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const prevActive = useRef(active);
  const [playing, setPlaying] = useState(true);
  const [zoomed, setZoomed] = useState(false);
  const [tick, setTick] = useState(0); // bump to restart autoplay timer
  const activeRef = useRef(active);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  // Build the 3D scene once the pack fonts are known.
  useEffect(() => {
    if (!assets || !stageRef.current) return;
    const scene = new HeroScene(stageRef.current, assets.fonts, activeRef.current, {
      onSelect: (i) => {
        setActive(i);
        crunch(0.5);
      },
      onZoom: (z) => setZoomed(z),
      onInteract: () => setTick((t) => t + 1),
    });
    sceneRef.current = scene;
    const io = new IntersectionObserver(([e]) => scene.setRunning(e.isIntersecting), { threshold: 0 });
    io.observe(sectionRef.current!);
    return () => {
      io.disconnect();
      scene.dispose();
      sceneRef.current = null;
    };
  }, [assets, setActive]);

  // Active flavor changed: move carousel, sweep the rings, animate title.
  useEffect(() => {
    sceneRef.current?.goTo(active);
    const prev = FLAVORS[prevActive.current];
    const f = FLAVORS[active];
    prevActive.current = active;
    const base = baseRingRef.current;
    const next = nextRingRef.current;
    if (base && next) {
      base.style.background = ringBackground(prev.color, prev.deep, prev.glow);
      next.style.background = ringBackground(f.color, f.deep, f.glow);
      gsap.fromTo(next, { "--rr": "0%" }, { "--rr": "160%", duration: 1.1, ease: "power2.inOut" });
    }
    if (titleRef.current) {
      gsap.fromTo(
        titleRef.current.querySelectorAll(".hero-line > span"),
        { yPercent: 110, rotate: 4 },
        { yPercent: 0, rotate: 0, duration: 0.8, ease: "expo.out", stagger: 0.07 },
      );
    }
  }, [active]);

  // Autoplay, paused while zoomed or offscreen.
  useEffect(() => {
    if (!playing || zoomed || !ready) return;
    const id = window.setInterval(() => {
      const r = sectionRef.current?.getBoundingClientRect();
      if (r && r.bottom > 0 && r.top < window.innerHeight * 0.5) setActive(activeRef.current + 1);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [playing, zoomed, ready, tick, setActive]);

  // Hero intro once the preloader has gone.
  useEffect(() => {
    if (!ready) return;
    gsap.fromTo(
      ".hero-ui-in",
      { opacity: 0, y: 24 },
      { opacity: 1, y: 0, duration: 0.9, stagger: 0.08, ease: "power3.out", delay: 0.1 },
    );
  }, [ready]);

  const step = (d: number) => {
    setActive(active + d);
    setTick((t) => t + 1);
    crunch(0.5);
  };

  // Keyboard arrows browse when the hero is on screen.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const r = sectionRef.current?.getBoundingClientRect();
      if (!r || r.bottom < window.innerHeight * 0.5) return;
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "Escape") sceneRef.current?.setZoom(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const f = FLAVORS[active];

  return (
    <section
      id="flavors"
      ref={sectionRef}
      className={`hero ${zoomed ? "is-zoomed" : ""}`}
      data-nav="flavors"
      data-theme-section="hero"
    >
      <div className="hero-rings" ref={baseRingRef} />
      <div className="hero-rings hero-rings-next" ref={nextRingRef} />
      <div ref={stageRef} className="hero-stage" role="img" aria-label={`3D carousel of Lay's bags, showing ${f.name}`} />
      <div className="hero-shadow" />

      <p className="hero-hint mono hero-ui-in">
        DRAG TO BROWSE <b>•</b> CLICK TO ZOOM <b>•</b> SCROLL TO EXPLORE
      </p>

      <div className="hero-arrows hero-ui-in">
        <button type="button" className="round-btn" onClick={() => step(-1)} aria-label="Previous flavor">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="m14 6-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
        <button type="button" className="round-btn" onClick={() => step(1)} aria-label="Next flavor">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="m10 6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <h1 className="hero-title display-x hero-ui-in" ref={titleRef} aria-live="polite">
        {f.lines.map((l) => (
          <span className="hero-line" key={`${f.id}-${l}`}>
            <span>{l}</span>
          </span>
        ))}
      </h1>

      <div className="hero-num display-x" aria-hidden="true">
        {pad2(active + 1)}
      </div>

      <div className="hero-autoplay hero-ui-in">
        <button
          type="button"
          className="round-btn sm"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? "Pause autoplay" : "Play autoplay"}
          aria-pressed={!playing}
        >
          {playing ? (
            <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
              <path d="M8 5v14M16 5v14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
              <path d="M7 5l12 7-12 7z" fill="currentColor" />
            </svg>
          )}
        </button>
        <span className="mono">AUTOPLAY</span>
      </div>

      {zoomed && (
        <button type="button" className="hero-unzoom mono" onClick={() => sceneRef.current?.setZoom(false)}>
          DRAG TO SPIN · CLICK OR ESC TO CLOSE
        </button>
      )}
    </section>
  );
}

