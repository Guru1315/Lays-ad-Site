"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Chip, scatter } from "./Chip";

const STORM = scatter(36, 11);
/** Shortest time the loader stays up, so it never just flickers. */
const MIN_MS = 450;
const SEEN_KEY = "crunch-lab:intro-seen";

/** Full intro once per browser session; a quick fade after that, or when reduced motion is on. */
function wantsShortReveal() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
  try {
    const seen = sessionStorage.getItem(SEEN_KEY) === "1";
    sessionStorage.setItem(SEEN_KEY, "1");
    return seen;
  } catch {
    return false;
  }
}

type Props = { progress: number; loaded: boolean; onDone: () => void };

/** Chip-storm loader: real progress, then the hero chip is seasoned, bursts and reveals the page. */
export function Preloader({ progress, loaded, onDone }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const chipRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(0);
  const startRef = useRef(0);
  const finished = useRef(false);

  // ease the displayed percentage toward real progress
  useEffect(() => {
    if (!startRef.current) startRef.current = performance.now();
    let raf = 0;
    const loop = () => {
      const elapsed = performance.now() - startRef.current;
      const timeCap = Math.min(1, elapsed / MIN_MS);
      const target = Math.min(progress, timeCap);
      // Ease toward real progress, but never crawl. Once everything is loaded,
      // finish within a few frames instead of making people wait on the counter.
      const rate = loaded ? 0.4 : 0.15;
      const floor = loaded ? 0.08 : 0.02;
      setShown((s) => (s >= target ? target : Math.min(target, s + Math.max(floor, (target - s) * rate))));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [progress, loaded]);

  useEffect(() => {
    if (finished.current || !loaded || shown < 0.995) return;
    finished.current = true;
    const tl = gsap.timeline({ onComplete: onDone });
    if (wantsShortReveal()) {
      tl.to(rootRef.current, { opacity: 0, duration: 0.25, ease: "power1.out" });
      return;
    }
    // quick reveal (~0.85s): season + spin (0.3s) → burst (0.25s) → wipe (0.4s, overlapping)
    tl.to(".lp-seasoning", { opacity: 1, scale: 1, stagger: 0.005, duration: 0.2, ease: "back.out(2)" })
      .to(chipRef.current, { rotate: 360, scale: 1.3, duration: 0.3, ease: "power3.in" }, "<")
      .to(chipRef.current, { scale: 9, opacity: 0, duration: 0.25, ease: "power2.out" })
      .to(".lp-storm .lp-chip", { scale: 0, opacity: 0, duration: 0.2, stagger: 0.002 }, "<")
      .to(rootRef.current, { clipPath: "circle(0% at 50% 50%)", duration: 0.4, ease: "power3.inOut" }, "-=0.15");
  }, [loaded, shown, onDone]);

  const pct = Math.round(shown * 100);

  return (
    <div ref={rootRef} className="lays-preloader" style={{ clipPath: "circle(150% at 50% 50%)" }} aria-label="Loading">
      <div className="lp-storm" aria-hidden="true">
        {STORM.map((c) => (
          <div
            key={c.i}
            className="lp-chip"
            style={{
              left: `${c.x * 100}%`,
              animationDuration: `${2.4 + c.speed * 3}s`,
              animationDelay: `${-c.y * 5}s`,
              ["--r" as string]: `${c.rot * 720 - 360}deg`,
            }}
          >
            <Chip size={30 + c.size * 50} variant={c.variant} />
          </div>
        ))}
      </div>
      <div className="lp-center">
        <div ref={chipRef} className="lp-hero-chip">
          <Chip size={180} variant={2} />
          {Array.from({ length: 22 }, (_, i) => (
            <span
              key={i}
              className="lp-seasoning"
              style={{ left: `${20 + ((i * 37) % 60)}%`, top: `${22 + ((i * 53) % 56)}%` }}
            />
          ))}
        </div>
        <div className="lp-brand">CRUNCH LAB</div>
        <div className="lp-pct">
          {String(pct).padStart(3, "0")}
          <span>%</span>
        </div>
        <div className="lp-bar">
          <i style={{ transform: `scaleX(${shown})` }} />
        </div>
        <div className="lp-note">Seasoning the chips…</div>
      </div>
    </div>
  );
}
