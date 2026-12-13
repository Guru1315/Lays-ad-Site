"use client";

import { useEffect, useRef, useState } from "react";
import { BagImage } from "./BagImage";
import { FLAVORS, pad2 } from "./flavors";
import { crunch } from "./sound";
import { useLays } from "./store";

const N = FLAVORS.length;
const START = 2;
const RULER_STEP = 240;

type Phys = { a: number; w: number; spin: number; spinT: number };

export function Rack() {
  const { setActive, scrollTo, ready } = useLays();
  const viewRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const rulerRef = useRef<HTMLDivElement>(null);
  const bagRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [current, setCurrent] = useState(START);
  const state = useRef({
    offset: 0,
    target: 0,
    step: 340,
    dragging: false,
    pending: false,
    downX: 0,
    lastX: 0,
    vel: 0,
    mouseX: -9999,
    mouseVX: 0,
    current: START,
    phys: FLAVORS.map<Phys>(() => ({ a: 0, w: 0, spin: 0, spinT: 0 })),
  });

  useEffect(() => {
    const s = state.current;
    const view = viewRef.current;
    if (!view || !ready) return;
    let raf = 0;
    let last = performance.now();
    let visible = false;

    const measure = () => {
      s.step = view.clientWidth < 700 ? 230 : 340;
      if (!s.offset) s.offset = s.target = START * s.step;
    };
    measure();

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible) return;
      const max = (N - 1) * s.step;
      if (!s.dragging) {
        s.target += s.vel;
        s.vel *= 0.9;
        if (Math.abs(s.vel) < 0.5) {
          s.vel = 0;
          s.target += (Math.round(s.target / s.step) * s.step - s.target) * 0.12;
        }
      }
      s.target = Math.max(-s.step * 0.4, Math.min(max + s.step * 0.4, s.target));
      if (!s.dragging && s.vel === 0) s.target = Math.max(0, Math.min(max, s.target));
      s.offset += (s.target - s.offset) * (1 - Math.pow(0.0005, dt));

      const center = view.clientWidth / 2;
      if (railRef.current) railRef.current.style.transform = `translate3d(${center - s.step / 2 - s.offset}px,0,0)`;
      const ruler = rulerRef.current;
      if (ruler) {
        const rulerCenter = (ruler.parentElement?.clientWidth ?? view.clientWidth) / 2;
        ruler.style.transform = `translate3d(${rulerCenter - (s.offset / s.step) * RULER_STEP}px,0,0)`;
      }

      const idx = Math.max(0, Math.min(N - 1, Math.round(s.offset / s.step)));
      if (idx !== s.current) {
        s.current = idx;
        setCurrent(idx);
      }

      // swing physics: cursor running through the bags pushes them
      const railX = center - s.step / 2 - s.offset;
      s.phys.forEach((p, i) => {
        const bx = railX + i * s.step + s.step / 2;
        const near = Math.max(0, 1 - Math.abs(s.mouseX - bx) / 140);
        p.w += s.mouseVX * near * 0.0009;
        p.w += (-p.a * 40 - p.w * 2.6) * dt;
        p.a += p.w * dt;
        p.spin += (p.spinT - p.spin) * (1 - Math.pow(0.004, dt));
        const el = bagRefs.current[i];
        if (el) el.style.transform = `rotateZ(${p.a}rad) rotateY(${p.spin}deg)`;
      });
      s.mouseVX *= 0.8;
    };
    raf = requestAnimationFrame(loop);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(view);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [ready]);

  const bindDrag = (scale: number) => ({
    onPointerDown: (e: React.PointerEvent) => {
      const s = state.current;
      s.pending = true;
      s.downX = e.clientX;
      s.lastX = e.clientX;
      s.vel = 0;
    },
    onPointerMove: (e: React.PointerEvent) => {
      const s = state.current;
      const r = viewRef.current!.getBoundingClientRect();
      s.mouseVX = e.clientX - (s.mouseX + r.left);
      s.mouseX = e.clientX - r.left;
      // start dragging only after real movement, so taps still reach the buttons
      if (s.pending && Math.abs(e.clientX - s.downX) > 6) {
        s.pending = false;
        s.dragging = true;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }
      if (!s.dragging) return;
      const dx = (e.clientX - s.lastX) * scale;
      s.lastX = e.clientX;
      s.target -= dx;
      s.vel = -dx * 0.6;
    },
    onPointerUp: () => {
      state.current.dragging = false;
      state.current.pending = false;
    },
    onPointerCancel: () => {
      state.current.dragging = false;
      state.current.pending = false;
    },
    onPointerLeave: () => {
      state.current.mouseX = -9999;
    },
  });

  const goTo = (i: number) => {
    const s = state.current;
    s.vel = 0;
    s.target = Math.max(0, Math.min(N - 1, i)) * s.step;
  };

  const spin = (i: number) => {
    state.current.phys[i].spinT += 360;
    crunch(0.5);
  };

  return (
    <section id="range" className="rack" data-nav="range" data-theme-section="range">
      <div className="rack-bgword display-x" aria-hidden="true">
        RACK
      </div>
      <div className="rack-head">
        <div>
          <p className="kicker mono">THE RACK — {pad2(N)} FLAVORS</p>
          <h2 className="rack-title display-x">
            <span>PICK YOUR</span>
            <span>CRUNCH</span>
          </h2>
        </div>
        <p className="rack-help">Drag the rail to browse. Run your cursor through the bags. Tap one to spin it on its hook.</p>
      </div>

      <div
        className="rack-view"
        ref={viewRef}
        {...bindDrag(1)}
        tabIndex={0}
        role="listbox"
        aria-label="Flavor rail"
        aria-activedescendant={`rack-item-${current}`}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") goTo(current + 1);
          if (e.key === "ArrowLeft") goTo(current - 1);
        }}
      >
        <div className="rack-bar" aria-hidden="true" />
        <div className="rack-rail" ref={railRef}>
          {FLAVORS.map((f, i) => (
            <div
              key={f.id}
              id={`rack-item-${i}`}
              role="option"
              aria-selected={i === current}
              className={`rack-item ${i === current ? "is-current" : ""}`}
              style={{ ["--c" as string]: f.color }}
            >
              <div className="rack-hang" ref={(el) => void (bagRefs.current[i] = el)}>
                <span className="rack-hook" aria-hidden="true" />
                <button
                  type="button"
                  className="rack-bag"
                  onClick={() => {
                    if (i !== current) goTo(i);
                    spin(i);
                  }}
                  aria-label={`Spin the ${f.name} bag`}
                >
                  <BagImage id={f.id} />
                </button>
                <span className="rack-tag mono">
                  {pad2(i + 1)}
                  <i />
                </span>
              </div>
              <div className="rack-info">
                <span className="mono rack-of">
                  {pad2(i + 1)} / {pad2(N)}
                </span>
                <span className="rack-name display-x">
                  {f.lines.map((l) => (
                    <span key={l}>{l}</span>
                  ))}
                </span>
                <button
                  type="button"
                  className="rack-taste mono"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => {
                    setActive(i);
                    scrollTo("#flavors");
                  }}
                >
                  TASTE IT →
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rack-wheel" {...bindDrag(340 / RULER_STEP)}>
        <span className="rack-counter mono">
          {pad2(current + 1)} / {pad2(N)}
        </span>
        <div className="rack-ruler-mask" aria-hidden="true">
        <div className="rack-ruler" ref={rulerRef}>
          {FLAVORS.map((f, i) => (
            <div key={f.id} className="rack-major" style={{ left: i * RULER_STEP }}>
              <span className="mono">{pad2(i + 1)}</span>
              {i < N - 1 &&
                [1, 2, 3, 4, 5].map((m) => <i key={m} className="rack-minor" style={{ left: (m * RULER_STEP) / 6 }} />)}
            </div>
          ))}
        </div>
        </div>
        <span className="rack-needle" aria-hidden="true" />
        <span className="rack-drag mono">DRAG THE WHEEL</span>
      </div>
    </section>
  );
}

