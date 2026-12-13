"use client";

import { useEffect, useRef, useState } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLays } from "./store";

const NAV = [
  { id: "flavors", label: "Flavors" },
  { id: "inside", label: "Inside" },
  { id: "shop", label: "Shop" },
  { id: "play-lab", label: "Lab" },
  { id: "range", label: "Range" },
  { id: "qa", label: "Q&A" },
  { id: "join", label: "Join" },
];

/** Which sections have a light background (header switches to dark ink). */
const LIGHT = new Set(["storm-tail", "shop-wall", "play-lab", "range", "qa"]);

export function LogoBadge({ size = 52 }: { size?: number }) {
  return (
    <span className="lays-logo" style={{ width: size, height: size }} aria-hidden="true">
      <span className="lays-logo-ribbon">Lay&apos;s</span>
    </span>
  );
}

export function Header() {
  const { basket, box, sound, toggleSound, scrollTo, ready, user, openProfile } = useLays();
  const [current, setCurrent] = useState("flavors");
  const [light, setLight] = useState(false);
  const pillRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState({ x: 0, w: 0 });

  // Track the active section and header theme.
  useEffect(() => {
    if (!ready) return;
    const triggers: ScrollTrigger[] = [];
    document.querySelectorAll<HTMLElement>("[data-nav]").forEach((el) => {
      triggers.push(
        ScrollTrigger.create({
          trigger: el,
          start: "top 45%",
          end: "bottom 45%",
          onToggle: (self) => {
            if (self.isActive) setCurrent(el.dataset.nav!);
          },
        }),
      );
    });
    document.querySelectorAll<HTMLElement>("[data-theme-section]").forEach((el) => {
      triggers.push(
        ScrollTrigger.create({
          trigger: el,
          start: "top 60px",
          end: "bottom 60px",
          onToggle: (self) => {
            if (self.isActive) setLight(LIGHT.has(el.dataset.themeSection!));
          },
        }),
      );
    });
    return () => triggers.forEach((t) => t.kill());
  }, [ready]);

  // Slide the white pill under the current link.
  useEffect(() => {
    const pill = pillRef.current;
    const link = pill?.querySelector<HTMLElement>(`[data-link="${current}"]`);
    if (!pill || !link) return;
    const update = () => setIndicator({ x: link.offsetLeft, w: link.offsetWidth });
    const ro = new ResizeObserver(update);
    ro.observe(pill);
    return () => ro.disconnect();
  }, [current]);

  return (
    <header className={`lays-header ${light ? "is-light" : ""}`}>
      <a
        href="#flavors"
        className="lh-brand"
        onClick={(e) => {
          e.preventDefault();
          scrollTo("#flavors");
        }}
      >
        <LogoBadge />
        <span className="lh-brand-text">CRUNCH LAB</span>
      </a>

      <nav className="lh-nav" aria-label="Sections">
        <div className="lh-pill" ref={pillRef}>
          <span className="lh-indicator" style={{ transform: `translateX(${indicator.x}px)`, width: indicator.w }} />
          {NAV.map((n) => (
            <a
              key={n.id}
              href={`#${n.id}`}
              data-link={n.id}
              className={current === n.id ? "is-current" : ""}
              aria-current={current === n.id ? "true" : undefined}
              onClick={(e) => {
                e.preventDefault();
                scrollTo(`#${n.id}`);
              }}
            >
              {n.label}
            </a>
          ))}
        </div>
      </nav>

      <div className="lh-actions">
        <button
          type="button"
          className={`lh-chip-btn lh-sound ${sound ? "is-on" : ""}`}
          onClick={toggleSound}
          aria-pressed={sound}
          aria-label={sound ? "Turn crunch sound off" : "Turn crunch sound on"}
        >
          <span className="lh-eq" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          {sound ? "ON" : "OFF"}
        </button>
        <button
          type="button"
          className={`lh-chip-btn lh-profile ${user ? "is-signed-in" : ""}`}
          onClick={openProfile}
          aria-haspopup="dialog"
          aria-label={user ? `Your profile and orders${user.displayName ? `, signed in as ${user.displayName}` : ""}` : "Sign in to track your orders"}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path
              d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="lh-profile-label">{user ? "Orders" : "Sign in"}</span>
        </button>
        <button
          type="button"
          className="lh-chip-btn lh-basket"
          onClick={() => scrollTo("#build-box")}
          aria-label={`Basket: ${basket} bags, box ${box.length} of 3`}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path
              d="M4 9h16l-1.6 9.2a2 2 0 0 1-2 1.8H7.6a2 2 0 0 1-2-1.8L4 9Zm4 0 3-5m5 5-3-5M9 13v3m3-3v3m3-3v3"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="lh-dots" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <i key={i} className={i < box.length ? "is-full" : ""} />
            ))}
          </span>
          {basket > 0 && <span className="lh-count">{basket}</span>}
        </button>
        <button type="button" className="lh-cta" onClick={() => scrollTo("#join")}>
          First dibs
        </button>
      </div>
    </header>
  );
}

