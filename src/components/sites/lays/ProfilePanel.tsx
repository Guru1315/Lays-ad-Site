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
import { readEngagement, subscribeEngagement, type Engagement } from "./engagement";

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
  const [engagement, setEngagement] = useState<Engagement>(() => readEngagement());

  useEffect(() => subscribeEngagement(() => setEngagement(readEngagement())), []);

  const apply = useCallback((res: Awaited<ReturnType<typeof getMyOrders>>) => {
    if (res.ok) {
      setOrders(res.data.orders);
      setOrdersError("");
    } else if (res.error.code !== "aborted") {
      setOrdersError(res.error.message);
    }
  }, []);

  /** Manual refresh (button, retry, after cancelling). */
  const load = useCallback(async () => {
    setOrdersError("");
    apply(await getMyOrders());
  }, [apply]);

  // First load when the panel opens; state only changes once the response arrives.
  useEffect(() => {
    const ctrl = new AbortController();
    getMyOrders(ctrl.signal).then(apply);
    return () => ctrl.abort();
  }, [apply]);

  async function onSignOut() {
    setBusy(true);
    await signOut();
    setBusy(false);
    setUser(null);
    toast("Signed out.");
  }

  async function onDelete() {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setBusy(true);
    const res = await deleteProfile();
    setBusy(false);
    if (res.ok) {
      setUser(null);
      toast("Profile deleted.");
    } else {
      toast(res.error.message);
    }
  }

  return (
    <div className="pp-body">
      <NameEditor user={user} />

      <section className="pp-card pp-collectibles" aria-labelledby="pp-badges-h">
        <div className="pp-row">
          <h3 id="pp-badges-h" className="pp-sub mono">YOUR CRUNCH BADGES</h3>
          <span className="pp-muted pp-small">{[engagement.quizCompletions > 0, engagement.customBagsSaved > 0, engagement.votesCast > 0, engagement.bestCrunchRun >= 10].filter(Boolean).length}/4</span>
        </div>
        <div className="pp-collectible-grid">
          <Collectible unlocked={engagement.quizCompletions > 0} icon="✦" name="Taste Scout" />
          <Collectible unlocked={engagement.customBagsSaved > 0} icon="◈" name="Bag Designer" />
          <Collectible unlocked={engagement.votesCast > 0} icon="◉" name="Flavor Voice" />
          <Collectible unlocked={engagement.bestCrunchRun >= 10} icon="✹" name="Crunch Master" />
        </div>
        <p className="pp-muted pp-small">Your badges and custom bag saves are stored on this device.</p>
      </section>

      <div className="pp-orders" role="region" aria-labelledby="pp-orders-h">
        <div className="pp-row">
          <h3 id="pp-orders-h" className="pp-sub mono">
            YOUR ORDERS
          </h3>
          <button type="button" className="pp-link" onClick={() => load()} disabled={orders === null && !ordersError}>
            Refresh
          </button>
        </div>

        {ordersError ? (
          <div className="pp-card" role="alert">
            <p>{ordersError}</p>
            <button type="button" className="pp-btn" onClick={() => load()}>
              Try again
            </button>
          </div>
        ) : orders === null ? (
          <ul className="pp-list" aria-busy="true" aria-label="Loading orders">
            {[0, 1].map((i) => (
              <li key={i} className="pp-card pp-skeleton" />
            ))}
          </ul>
        ) : orders.length === 0 ? (
          <div className="pp-card pp-empty">
            <p>No orders yet.</p>
            <button
              type="button"
              className="pp-btn pp-btn-primary"
              onClick={() => {
                closeProfile();
                scrollTo("#build-box");
              }}
            >
              Build a 3-pack
            </button>
          </div>
        ) : (
          <ul className="pp-list">
            {orders.map((o) => (
              <OrderCard key={o.id} order={o} onChanged={() => load()} />
            ))}
          </ul>
        )}
        <p className="pp-muted pp-small">Demo store: nothing is charged or shipped. Status updates come from the store owner.</p>
      </div>

      <div className="pp-foot">
        <button type="button" className="pp-btn" onClick={onSignOut} disabled={busy}>
          Sign out
        </button>
        <button type="button" className="pp-link pp-danger" onClick={onDelete} disabled={busy}>
          {confirmDelete ? "Tap again to delete your profile for good" : "Delete profile"}
        </button>
      </div>
    </div>
  );
}

function Collectible({ unlocked, icon, name }: { unlocked: boolean; icon: string; name: string }) {
  return (
    <div className={`pp-collectible ${unlocked ? "is-unlocked" : ""}`} aria-label={`${name}: ${unlocked ? "unlocked" : "locked"}`}>
      <span aria-hidden="true">{unlocked ? icon : "•"}</span>
      <small>{name}</small>
    </div>
  );
}

function NameEditor({ user }: { user: User }) {
  const { setUser } = useLays();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(user.displayName ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function onSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const res = await updateName(value.trim() ? value.trim() : null);
    setSaving(false);
    if (res.ok) {
      setUser(res.data.user);
      setEditing(false);
    } else {
      setError(res.error.fields?.displayName ?? res.error.message);
    }
  }

  if (!editing) {
    return (
      <div className="pp-hello">
        <p className="pp-greet">
          Hi, <strong>{user.displayName ?? "crunch fan"}</strong>
        </p>
        <p className="pp-muted pp-small">Member since {new Date(user.createdAt).toLocaleDateString()}</p>
        <button
          type="button"
          className="pp-link"
          onClick={() => {
            setValue(user.displayName ?? "");
            setEditing(true);
          }}
        >
          Edit name
        </button>
      </div>
    );
  }

  return (
    <form className="pp-card" onSubmit={onSave}>
      <label className="pp-label" htmlFor="pp-edit-name">
        Display name
      </label>
      <input
        id="pp-edit-name"
        className="pp-input"
        value={value}
        maxLength={40}
        autoFocus
        onChange={(e) => setValue(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby="pp-edit-error"
      />
      <p id="pp-edit-error" className="pp-error" role="alert">
        {error}
      </p>
      <div className="pp-row">
        <button type="submit" className="pp-btn pp-btn-primary" disabled={saving}>
          {saving ? "Saving…" : "Save"}
        </button>
        <button type="button" className="pp-link" onClick={() => setEditing(false)}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function OrderCard({ order, onChanged }: { order: TrackedOrder; onChanged: () => void }) {
  const { toast } = useLays();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const cancelled = order.status === "cancelled";
  const reached = new Map(order.events.map((e) => [e.status, e.at]));
  const currentIndex = STEPS.findIndex((s) => s.status === order.status);

  async function onCancel() {
    if (!confirm) {
      setConfirm(true);
      return;
    }
    setBusy(true);
    const res = await cancelMyOrder(order.id);
    setBusy(false);
    setConfirm(false);
    toast(res.ok ? "Order cancelled." : res.error.message);
    onChanged();
  }

  return (
    <li className={`pp-card pp-order ${cancelled ? "is-cancelled" : ""}`}>
      <div className="pp-row">
        <span className="mono pp-small">#{order.id.slice(0, 8).toUpperCase()}</span>
        <span className={`pp-badge pp-badge-${order.status}`}>{cancelled ? "Cancelled" : STEPS[currentIndex]?.label}</span>
      </div>
      <p className="pp-items">{order.items.map((i) => i.name).join(" · ")}</p>
      <div className="pp-row pp-small">
        <span className="pp-muted">{when(order.createdAt)}</span>
        <span>
          {order.discountCents > 0 && <s className="pp-muted">{money(order.subtotalCents)}</s>} <b>{money(order.totalCents)}</b>
        </span>
      </div>

      {cancelled ? (
        <p className="pp-muted pp-small">Cancelled {reached.get("cancelled") ? when(reached.get("cancelled")!) : ""}</p>
      ) : (
        <ol className="pp-track" aria-label="Order progress">
          {STEPS.map((s, i) => {
            const done = i <= currentIndex;
            return (
              <li key={s.status} className={done ? "is-done" : ""} aria-current={i === currentIndex ? "step" : undefined}>
                <span className="pp-dot" aria-hidden="true" />
                <span className="pp-step">{s.label}</span>
                {reached.get(s.status) && <span className="pp-step-time">{when(reached.get(s.status)!)}</span>}
              </li>
            );
          })}
        </ol>
      )}

      {order.status === "placed" && (
        <button type="button" className="pp-link pp-danger" onClick={onCancel} disabled={busy}>
          {busy ? "Cancelling…" : confirm ? "Tap again to cancel this order" : "Cancel order"}
        </button>
      )}
    </li>
  );
}

