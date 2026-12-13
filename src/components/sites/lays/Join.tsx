"use client";

import { useState, type FormEvent } from "react";
import { joinList } from "@/lib/crunchLabApi";
import { Chip, scatter } from "./Chip";
import { LogoBadge } from "./Header";
import { useLays } from "./store";

const CHIPS = scatter(10, 41);

export function Join() {
  const { toast, scrollTo } = useLays();
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState(""); // honeypot: hidden from people, bots fill it
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    setError("");
    const res = await joinList(email, consent, website);
    setSending(false);
    if (res.ok) {
      setDone(true);
      toast("You're on the list. We'll save you a bag.");
    } else {
      setError(res.error.fields?.email ?? res.error.fields?.consent ?? res.error.message);
    }
  }

  return (
    <section id="join" className="join" data-nav="join" data-theme-section="join">
      {CHIPS.map((c) => (
        <div
          key={c.i}
          className="join-chip"
          style={{ left: `${c.x * 100}%`, top: `${c.y * 100}%`, transform: `rotate(${c.rot * 360}deg)` }}
          aria-hidden="true"
        >
          <Chip size={40 + c.size * 60} variant={c.variant} />
        </div>
      ))}
      <div className="join-inner">
        <p className="kicker mono">JOIN — FIRST DIBS</p>
        <h2 className="join-title display-x">
          <span>FIRST DIBS ON</span>
          <span>THE NEXT CRUNCH</span>
        </h2>
        <p className="join-body">New flavors drop here first. Leave an email and we&apos;ll save you a bag.</p>
        {done ? (
          <p className="join-done" role="status">
            You&apos;re on the list. We&apos;ll only email you about new flavors.
          </p>
        ) : (
          <form className="join-wrap" onSubmit={onSubmit} aria-describedby="join-error">
            <div className="join-form">
              <label htmlFor="join-email" className="sr-only">
                Email address
              </label>
              <input
                id="join-email"
                type="email"
                required
                maxLength={254}
                placeholder="you@crunch.lab"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                aria-invalid={error ? true : undefined}
              />
              <button type="submit" disabled={sending} aria-busy={sending}>
                {sending ? "Joining…" : "Get first dibs"}
              </button>
            </div>

            <div className="join-hp" aria-hidden="true">
              <label htmlFor="join-website">Leave this empty</label>
              <input
                id="join-website"
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>

            <label className="join-consent">
              <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>
                Email me when new flavors drop. This is a fan project, not Lay&apos;s. Your email is stored
                encrypted and never shared.
              </span>
            </label>

            <p id="join-error" className="join-error" role="alert">
              {error}
            </p>
          </form>
        )}
      </div>
      <footer className="join-foot">
        <button type="button" className="join-top" onClick={() => scrollTo("#flavors")}>
          <LogoBadge size={40} />
          <span className="mono">CRUNCH LAB</span>
        </button>
        <p className="mono">
          FAN CONCEPT · NOT AFFILIATED WITH LAY&apos;S OR PEPSICO · PACK DESIGNS &amp; LOGO BELONG TO THEIR OWNERS
        </p>
        <p className="mono">BUILT WITH NEXT.JS · THREE.JS · GSAP · LENIS</p>
      </footer>
    </section>
  );
}
