"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { Chip, scatter } from "./Chip";
import { useLays } from "./store";

const CHIPS = scatter(46, 23);

/** After the story, a storm of chips crosses the screen, scrubbed by scroll. */
export function Storm() {
  const { ready } = useLays();
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!ready || !ref.current) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: 0.6 },
      });
      gsap.utils.toArray<HTMLElement>(".storm-chip").forEach((el, i) => {
        const c = CHIPS[i];
        tl.fromTo(
          el,
          { xPercent: 0, x: "-30vw", y: 0, rotate: 0 },
          {
            x: `${130 + c.speed * 60}vw`,
            y: `${(c.rot - 0.5) * 60}vh`,
            rotate: (c.rot - 0.5) * 1440,
            ease: "none",
            duration: 1,
          },
          c.x * 0.9,
        );
      });
      tl.fromTo(".storm-title span", { yPercent: 120 }, { yPercent: 0, stagger: 0.05, duration: 0.3, ease: "power3.out" }, 0.35);
      tl.to(".storm-title span", { yPercent: -120, stagger: 0.05, duration: 0.3, ease: "power3.in" }, 1.4);
    }, ref);
    return () => ctx.revert();
  }, [ready]);

  return (
    <section ref={ref} className="storm" data-theme-section="storm" aria-label="Chip storm">
      {/* the storm fades to cream at the bottom: switch the header to dark text there */}
      <div className="storm-light-tail" data-theme-section="storm-tail" aria-hidden="true" />
      <div className="storm-sticky">
        {CHIPS.map((c) => (
          <div key={c.i} className="storm-chip" style={{ top: `${c.y * 100}%` }} aria-hidden="true">
            <Chip size={40 + c.size * 110} variant={c.variant} />
          </div>
        ))}
        <h2 className="storm-title display-x">
          <span>NINE FLAVORS.</span>
          <span>ZERO SOGGY.</span>
        </h2>
        <p className="storm-sub mono">THE STORM — EVERY CHIP, STRAIGHT FROM THE BAG</p>
      </div>
    </section>
  );
}
