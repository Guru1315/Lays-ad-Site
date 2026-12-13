"use client";

import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  cancelMyOrder,
  claimGuestOrders,
  createProfile,
  deleteProfile,
  getMyOrders,
  passkeysSupported,
  signInWithPasskey,
  signOut,
  updateName,
  type OrderStatus,
  type TrackedOrder,
  type User,
} from "@/lib/crunchLabApi";
import { useLays } from "./store";

const STEPS: { status: Exclude<OrderStatus, "cancelled">; label: string }[] = [
  { status: "placed", label: "Placed" },
  { status: "packed", label: "Packed" },
  { status: "shipped", label: "Shipped" },
  { status: "delivered", label: "Delivered" },
];

const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;
const dateFmt = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const when = (iso: string) => dateFmt.format(new Date(iso));

/** Slide-in profile drawer: passkey sign-up / sign-in, then the buyer's orders with tracking. */
export function ProfilePanel() {
  const { profileOpen, closeProfile, user } = useLays();
  const titleId = useId();
  const panelRef = useRef<HTMLElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  // Focus management: move focus in on open, trap Tab, close on Esc, restore focus on close.
  useEffect(() => {
    if (!profileOpen) return;
    returnFocus.current = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    panel?.querySelector<HTMLElement>("[data-autofocus]")?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeProfile();
        return;
      }
      if (e.key !== "Tab" || !panel) return;
      const items = [...panel.querySelectorAll<HTMLElement>("button, input, a[href], [tabindex]:not([tabindex='-1'])")].filter(
        (el) => !el.hasAttribute("disabled") && el.offsetParent !== null,
      );
      if (items.length === 0) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      returnFocus.current?.focus?.();
    };
  }, [profileOpen, closeProfile]);

  if (!profileOpen) return null;

  return (
    <div className="pp-root">
      <div className="pp-backdrop" onClick={closeProfile} aria-hidden="true" />
      <aside ref={panelRef} className="pp-panel" role="dialog" aria-modal="true" aria-labelledby={titleId} data-lenis-prevent>
        <div className="pp-head">
          <h2 id={titleId} className="pp-title condensed">
            {user ? "YOUR PROFILE" : "PROFILE"}
          </h2>
          <button type="button" className="pp-close" onClick={closeProfile} aria-label="Close profile" data-autofocus>
            ×
          </button>
        </div>
        {user === undefined ? (
          <p className="pp-muted" role="status">
            Checking your session…
          </p>
        ) : user ? (
          <SignedIn user={user} />
        ) : (
          <SignedOut />
        )}
      </aside>
    </div>
  );
}

function SignedOut() {
  const { refreshUser, toast } = useLays();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState<"create" | "signin" | null>(null);
  const [error, setError] = useState("");
  const supported = passkeysSupported();

  async function finish() {
    const claimed = await claimGuestOrders();
    await refreshUser();
    if (claimed > 0) toast(`Added ${claimed} earlier order${claimed === 1 ? "" : "s"} from this device to your profile.`);
  }

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    setBusy("create");
    setError("");
    const res = await createProfile(name);
    if (res.ok) await finish();
    else setError(res.error.fields?.displayName ?? res.error.message);
    setBusy(null);
  }

  async function onSignIn() {
    setBusy("signin");
    setError("");
    const res = await signInWithPasskey();
    if (res.ok) await finish();
    else setError(res.error.message);
    setBusy(null);
  }

  if (!supported) {
    return (
      <div className="pp-body">
        <p>This browser doesn&apos;t support passkeys, so profiles aren&apos;t available here.</p>
        <p className="pp-muted">Try an up-to-date Chrome, Safari, Edge or Firefox on your phone or computer.</p>
      </div>
    );
  }

  return (
    <div className="pp-body">
      <p className="pp-lead">Track your 3-pack orders. Sign in with your fingerprint, face or screen lock: no password to remember.</p>

      <form className="pp-card" onSubmit={onCreate}>
        <h3 className="pp-sub mono">NEW HERE</h3>
        <label className="pp-label" htmlFor="pp-name">
          What should we call you? <span className="pp-muted">(optional)</span>
        </label>
        <input
          id="pp-name"
          className="pp-input"
          value={name}
          maxLength={40}
          autoComplete="nickname"
          placeholder="Crunch fan"
          onChange={(e) => setName(e.target.value)}
        />
        <button type="submit" className="pp-btn pp-btn-primary" disabled={busy !== null} aria-busy={busy === "create"}>
          {busy === "create" ? "Waiting for your passkey…" : "Create profile with a passkey"}
        </button>
      </form>

      <div className="pp-card">
        <h3 className="pp-sub mono">BEEN HERE BEFORE</h3>
        <button type="button" className="pp-btn" onClick={onSignIn} disabled={busy !== null} aria-busy={busy === "signin"}>
          {busy === "signin" ? "Waiting for your passkey…" : "Sign in with your passkey"}
        </button>
      </div>

      <p className="pp-error" role="alert">
        {error}
      </p>
      <p className="pp-muted pp-small">
        Your passkey stays on your device; we only keep its public key. Orders you placed on this device before signing
        in are added to your profile automatically.
      </p>
    </div>
  );
}

function SignedIn({ user }: { user: User }) {
  const { setUser, toast, closeProfile, scrollTo } = useLays();
  const [orders, setOrders] = useState<TrackedOrder[] | null>(null);
  const [ordersError, setOrdersError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const apply = useCallback((res: Awaited<ReturnType<typeof getMyOrders>>) => {
    if (res.ok) {
      setOrders(res.data.orders);
      setOrdersError("");
    } else if (res.error.code !== "aborted") {
      setOrdersError(res.erro