"use client";

import { useEffect, useState } from "react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

const DISMISS_KEY = "crunch-lab:pwa-banner-dismissed:v1";

export function PwaInstallPrompt() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
    setInstalled(standalone);
    try {
      setDismissed(window.localStorage.getItem(DISMISS_KEY) === "1");
    } catch {
      // The banner can still be dismissed for this page view if storage is unavailable.
    }

    // App shell and static code are cached; account and community APIs stay network-only.
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        // The site remains usable if this browser blocks service workers.
      });
    }

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setHelpOpen(false);
      setInstallPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (!installPrompt) {
      setHelpOpen((open) => !open);
      return;
    }
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    setInstallPrompt(null);
    if (choice.outcome === "accepted") setInstalled(true);
  }

  function dismiss() {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Dismissal still applies until this page is refreshed.
    }
  }

  if (installed || dismissed) return null;

  return (
    <aside className="pwa-install-banner" aria-label="Install Crunch Lab">
      <div className="pwa-install-copy">
        <span className="pwa-install-spark" aria-hidden="true">✦</span>
        <div>
          <strong>Install our app</strong>
          <p>Keep Crunch Lab on your device and open it from your home screen.</p>
        </div>
      </div>
      <div className="pwa-install-actions">
        {helpOpen && (
          <div className="pwa-install-help" id="pwa-install-help" role="status">
            <strong>Install Crunch Lab</strong>
            <p>
              On iPhone or iPad, tap Share, then Add to Home Screen. On Android or desktop,
              choose Install app in your browser menu. Open it once while online to cache
              the app for offline use.
            </p>
          </div>
        )}
        <button
          className="pwa-install-button"
          type="button"
          aria-expanded={helpOpen}
          aria-controls="pwa-install-help"
          onClick={install}
        >
          Install
        </button>
        <button
          className="pwa-install-close"
          type="button"
          onClick={dismiss}
          aria-label="Dismiss install suggestion"
        >
          ×
        </button>
      </div>
    </aside>
  );
}
