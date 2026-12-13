"use client";

import { useEffect, useRef, useState } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import gsap from "gsap";
import { Chip, scatter } from "./Chip";
import { FLAVORS, pad2 } from "./flavors";
import { StoryScene } from "./storyScene";
import { useLays } from "./store";

const STORY_FLAVOR = FLAVORS.find((f) => f.id === "sweet-southern-heat-bbq")!;

type Callout = { title: string; text: string };
type Chapter = { key: string; title: string[]; body: string; rail: string; callouts: Callout[] };

const CHAPTERS: Chapter[] = [
  {
    key: "THE BAG",
    title: ["BUILT TO", "PROTECT"],
    body: "A pillow of air cushions every chip, while a foil-lined film keeps out light and moisture until the moment you tear it open.",
    rail: "Air-cushioned pack",
    callouts: [
      { title: "HEAT-SEALED CRIMP", text: "Locks the freshness in" },
      { title: "FOIL-LINED FILM", text: "Blocks light & moisture" },
      { title: "AIR CUSHION", text: "Keeps every chip whole" },
    ],
  },
  {
    key: "THE POTATO",
    title: ["GROWN,", "NOT MADE"],
    body: "It starts in the field. Whole potatoes, picked for low sugar so they fry up golden instead of brown, washed and peeled within minutes of arriving.",
    rail: "Farm-grown potatoes",
    callouts: [
      { title: "REAL POTATOES", text: "Grown on partner farms" },
      { title: "LOW SUGAR", text: "Fries golden, not brown" },
      { title: "WASHED & PEELED", text: "Minutes after arrival" },
    ],
  },
  {
    key: "THE SLICE",
    title: ["THIN IS", "THE POINT"],
    body: "Sliced paper-thin and flash fried, so every chip shatters with a snap instead of bending. That sound is the whole idea.",
    rail: "Paper-thin slices",
    callouts: [
      { title: "PAPER-THIN", text: "Sliced in a blink" },
      { title: "FLASH FRIED", text: "Seconds, not minutes" },
      { title: "SNAP TEST", text: "Breaks, never bends" },
    ],
  },
  {
    key: "THE SEASONING",
    title: ["DUSTED,", "TUMBLED, DONE"],
    body: "Seasoning is tumbled on while the chips are still warm, so flavor clings to every ridge and corner, then the bag is sealed fast.",
    rail: "Warm-tumbled flavor",
    callouts: [
      { title: "WARM TUMBLE", text: "Flavor clings while hot" },
      { title: "EVEN COAT", text: "Every ridge, every corner" },
      { title: "SEALED FAST", text: "Straight into the bag" },
    ],
  },
];

const RAIL_ICONS = [
  "M8 3h8l1 3v14a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V6l1-3Zm2 7h4m-4 4h4",
  "M12 4c4 0 7 3 7 7.5S16 20 12 20s-7-4-7-8.5S8 4 12 4Zm-2 5h.01M14 13h.01M11 16h.01",
  "M4 12c3-5 13-5 16 0-3 5-13 5-16 0Zm4 0h8",
  "M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1m-8.6 8.6-2.1 2.1",
];

const LABEL_OFFSETS = [
  { dx: 70, dy: -14, left: false },
  { dx: -70, dy: -6, left: true },
  { dx: -70, dy: -10, left: true },
];

const FLOAT = scatter(14, 7);

export function Story() {
  const { assets, ready } = useLays();
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const calloutRefs = useRef<(HTMLDivElement | null)[]>([]);
  const lineRefs = useRef<(SVGLineElement | null)[]>([]);
  const barRef = useRef<HTMLSpanElement>(null);
  const [chapter, setChapter] = useState(0);
  const chapterRef = useRef(0);
  const [near, setNear] = useState(false);

  // Build the 3D scene after the page is revealed: in idle time shortly after,
  // or straight away if the visitor scrolls into the story first.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || !ready) return;
    const go = () => setNear(true);
    let idle = 0;
    const timer = window.setTimeout(() => {
      idle = typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(go, { timeout: 2000 }) : window.setTimeout(go, 0);
    }, 1500);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && go());
    io.observe(el);
    return () => {
      window.clearTimeout(timer);
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      io.disconnect();
    };
  }, [ready]);

  useEffect(() => {
    if (!near || !assets || !canvasRef.current || !sectionRef.current) return;
    const scene = new StoryScene(canvasRef.current, STORY_FLAVOR, assets.fonts, (pts, cf) => {
      const vis = Math.max(0, 1 - Math.abs(cf - Math.round(cf)) * 8);
      pts.forEach((p, i) => {
        const el = calloutRefs.current[i];
        const line = lineRefs.current[i];
        const o = LABEL_OFFSETS[i];
        if (el) {
          el.style.opacity = String(vis);
          el.style.transform = `translate(${p.x}px, ${p.y}px)`;
        }
        if (line) {
          line.setAttribute("x1", String(p.x));
          line.setAttribute("y1", String(p.y));
          line.setAttribute("x2", String(p.x + o.dx));
          line.setAttribute("y2", String(p.y + o.dy + 14));
          line.style.opacity = String(vis * 0.7);
        }
      });
      const c = Math.min(3, Math.round(cf));
      if (c !== chapterRef.current) {
        chapterRef.current = c;
        setChapter(c);
      }
    });
    const st = ScrollTrigger.create({
      trigger: sectionRef.current,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        scene.setProgress(self.progress);
        if (barRef.current) barRef.current.style.transform = `scaleX(${0.08 + self.progress * 0.92})`;
      },
      onToggle: (self) => scene.setRunning(self.isActive),
    });
    // run once if already inside
    scene.setRunning(st.isActive);

    // parallax chips
    const tweens = gsap.utils.toArray<HTMLElement>(".story-float").map((el, i) =>
      gsap.to(el, {
        y: () => -(200 + (i % 5) * 160),
        rotate: (i % 2 ? 1 : -1) * 120,
        ease: "none",
        scrollTrigger: { trigger: sectionRef.current, start: "top bottom", end: "bottom top", scrub: true },
      }),
    );
    return () => {
      st.kill();
      tweens.forEach((t) => {
        t.scrollTrigger?.kill();
        t.kill();
      });
      scene.dispose();
    };
  }, [near, assets]);

  const ch = CHAPTERS[chapter];

  return (
    <section id="inside" ref={sectionRef} className="story" data-nav="inside" data-theme-section="story">
      <div className="story-sticky">
        <div className="story-backdrop display-x" aria-hidden="true">
          {pad2(chapter + 1)}
        </div>
        {FLOAT.map((c) => (
          <div
            key={c.i}
            className="story-float"
            style={{ left: `${c.x * 100}%`, top: `${20 + c.y * 90}%`, transform: `rotate(${c.rot * 360}deg)` }}
            aria-hidden="true"
          >
            <Chip size={36 + c.size * 50} variant={c.variant} />
          </div>
        ))}
        <canvas ref={canvasRef} className="story-canvas" aria-hidden="true" />

        <svg className="story-lines" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <line key={i} ref={(el) => void (lineRefs.current[i] = el)} stroke="rgba(255,255,255,0.7)" strokeWidth="1" />
          ))}
        </svg>
        {ch.callouts.map((c, i) => (
          <div
            key={`${chapter}-${i}`}
            ref={(el) => void (calloutRefs.current[i] = el)}
            className={`story-callout ${LABEL_OFFSETS[i].left ? "is-left" : ""}`}
            style={{ ["--dx" as string]: `${LABEL_OFFSETS[i].dx}px`, ["--dy" as string]: `${LABEL_OFFSETS[i].dy}px` }}
          >
            <span className="story-dot" />
            <div className="story-label">
              <b className="mono">{c.title}</b>
              <span>{c.text}</span>
            </div>
          </div>
        ))}

        <div className="story-copy">
          <div className="story-progress mono">
            <span className="story-progress-num">{pad2(chapter + 1)}</span>
            <span className="story-progress-bar">
              <span ref={barRef} />
            </span>
            <span className="story-progress-total">04</span>
          </div>
          <p className="story-kicker mono">
            <i /> CHAPTER {pad2(chapter + 1)} — {ch.key}
          </p>
          <h2 className="story-title display-x" key={`t${chapter}`}>
            {ch.title.map((l) => (
              <span key={l}>{l}</span>
            ))}
          </h2>
          <p className="story-body" key={`b${chapter}`}>
            {ch.body}
          </p>
        </div>

        <ol className="story-rail" aria-label="Chapters">
          {CHAPTERS.map((c, i) => (
            <li key={c.key} className={i === chapter ? "is-active" : ""}>
              {i === chapter && (
                <span className="story-rail-label">
                  <b className="mono">
                    {pad2(i + 1)} {c.key}
                  </b>
                  <span>{c.rail}</span>
                </span>
              )}
              <span className="story-rail-icon">
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                  <path d={RAIL_ICONS[i]} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

