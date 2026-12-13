"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { prepareBagAssets, renderCutouts, type BagAssets, type Cutouts } from "./bag3d";
import { DEFAULT_FLAVOR, FLAVORS } from "./flavors";
import { crunch, setSoundEnabled } from "./sound";
import { getMe, placeBoxOrder, rememberGuestOrder, type User } from "@/lib/crunchLabApi";
import { ProfilePanel } from "./ProfilePanel";
import { LaysContext, type LaysState } from "./store";
import { Preloader } from "./Preloader";
import { Header } from "./Header";
import { Hero } from "./Hero";
import { Story } from "./Story";
import { Storm } from "./Storm";
import { Wall } from "./Wall";
import { BuildBox } from "./BuildBox";
import { PlayLab } from "./PlayLab";
import { Rack } from "./Rack";
import { Faq } from "./Faq";
import { Join } from "./Join";
import "./lays.css";

gsap.registerPlugin(ScrollTrigger);

export function LaysExperience() {
  const rootRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const [assets, setAssets] = useState<BagAssets | null>(null);
  const [cutouts, setCutouts] = useState<Cutouts>({ images: {}, ingredients: {} });
  const addCutout = useCallback((id: string, image: HTMLCanvasElement, ingredient: HTMLCanvasElement) => {
    setCutouts((c) => ({ images: { ...c.images, [id]: image }, ingredients: { ...c.ingredients, [id]: ingredient } }));
  }, []);
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [active, setActiveState] = useState(DEFAULT_FLAVOR);
  const [box, setBox] = useState<string[]>([]);
  const [basket, setBasket] = useState(0);
  const [checkingOut, setCheckingOut] = useState(false);
  const [sound, setSound] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  // Smooth scroll, stopped until the preloader finishes.
  useEffect(() => {
    const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
    lenisRef.current = lenis;
    lenis.stop();
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    // Ignore mobile URL-bar resizes so pinned timelines don't jump.
    ScrollTrigger.config({ ignoreMobileResize: true });
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Only fonts + one warm-up render block the page; the other cut-outs follow once it shows.
  useEffect(() => {
    let alive = true;
    prepareBagAssets(
      (p) => alive && setProgress(p),
      () => !alive,
      (id, image, ingredient) => alive && addCutout(id, image, ingredient),
    ).then((a) => {
      if (alive && a) setAssets(a);
    });
    return () => {
      alive = false;
    };
  }, [addCutout]);

  // Fill in the shop, wall and rack images in idle time after the reveal.
  useEffect(() => {
    if (!ready || !assets) return;
    let alive = true;
    renderCutouts(assets.fonts, new Set([FLAVORS[0].id]) /* rendered during warm-up */, addCutout, () => !alive);
    return () => {
      alive = false;
    };
  }, [ready, assets, addCutout]);

  const onPreloaderDone = useCallback(() => {
    setReady(true);
    lenisRef.current?.start();
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }, []);

  // Retheme the page from the active flavor.
  useEffect(() => {
    const f = FLAVORS[active];
    const el = rootRef.current;
    if (!el) return;
    el.style.setProperty("--flavor", f.color);
    el.style.setProperty("--deep", f.deep);
    el.style.setProperty("--glow", f.glow);
    el.style.setProperty("--ink", f.ink);
  }, [active]);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 2600);
  }, []);

  const setActive = useCallback((i: number) => {
    const n = FLAVORS.length;
    setActiveState(((i % n) + n) % n);
  }, []);

  const addToBox = useCallback(
    (id: string) => {
      if (box.length >= 3) {
        toast("Your box is full — remove a bag or add the 3-pack to your basket.");
        return false;
      }
      setBox([...box, id]);
      crunch(0.8);
      const f = FLAVORS.find((x) => x.id === id);
      toast(`${f?.name ?? "Bag"} dropped into your box (${box.length + 1}/3)`);
      return true;
    },
    [box, toast],
  );

  const removeFromBox = useCallback((slot: number) => {
    setBox((b) => b.filter((_, i) => i !== slot));
  }, []);

  const checkout = useCallback(async () => {
    if (box.length < 3 || checkingOut) return;
    setCheckingOut(true);
    const res = await placeBoxOrder(box);
    setCheckingOut(false);
    if (!res.ok) {
      toast(res.error.message);
      return;
    }
    setBasket((n) => n + 3);
    setBox([]);
    crunch(1.2);
    const total = (res.data.order.totalCents / 100).toFixed(2);
    if (res.data.tracked) {
      toast(`3-pack saved: $${total}. Track it in your profile.`);
    } else {
      // Kept on this device so it can be claimed after creating a profile.
      rememberGuestOrder(res.data.order.id);
      toast(`3-pack saved: $${total}. Create a profile to track it.`);
    }
  }, [box, checkingOut, toast]);

  // ----- account -----
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [profileOpen, setProfileOpen] = useState(false);

  const refreshUser = useCallback(async () => {
    const res = await getMe();
    if (res.ok) setUser(res.data.user);
    else setUser((u) => (u === undefined ? null : u)); // network error: keep what we had
  }, []);

  useEffect(() => {
    let alive = true;
    getMe().then((res) => {
      if (alive) setUser(res.ok ? res.data.user : null);
    });
    return () => {
      alive = false;
    };
  }, []);

  const openProfile = useCallback(() => {
    setProfileOpen(true);
    lenisRef.current?.stop();
  }, []);
  const closeProfile = useCallback(() => {
    setProfileOpen(false);
    if (ready) lenisRef.current?.start();
  }, [ready]);

  const toggleSound = useCallback(() => {
    setSound((s) => {
      setSoundEnabled(!s);
      return !s;
    });
    // first crunch to confirm sound is on
    window.setTimeout(() => crunch(0.7), 30);
  }, []);

  const scrollTo = useCallback((target: string) => {
    const lenis = lenisRef.current;
    if (lenis) lenis.scrollTo(target, { duration: 1.4 });
    else document.querySelector(target)?.scrollIntoView({ behavior: "smooth" });
  }, []);

  const value = useMemo<LaysState>(
    () => ({
      assets,
      cutouts,
      ready,
      active,
      setActive,
      box,
      addToBox,
      removeFromBox,
      checkout,
      checkingOut,
      basket,
      sound,
      toggleSound,
      toast,
      scrollTo,
      user,
      refreshUser,
      setUser,
      profileOpen,
      openProfile,
      closeProfile,
    }),
    [
      assets, cutouts, ready, active, setActive, box, addToBox, removeFromBox, checkout, checkingOut, basket,
      sound, toggleSound, toast, scrollTo, user, refreshUser, profileOpen, openProfile, closeProfile,
    ],
  );

  return (
    <LaysContext.Provider value={value}>
      <div ref={rootRef} className="lays" data-ready={ready ? "1" : "0"}>
        {!ready && <Preloader progress={progress} loaded={!!assets} onDone={onPreloaderDone} />}
        <Header />
        <ProfilePanel />
        <main>
          <Hero />
          <Story />
          <Storm />
          <Wall />
          <BuildBox />
          <PlayLab />
          <Rack />
          <Faq />
          <Join />
        </main>
        <div className={`lays-toast ${toastMsg ? "is-on" : ""}`} role="status" aria-live="polite">
          {toastMsg}
        </div>
      </div>
    </LaysContext.Provider>
  );
}

