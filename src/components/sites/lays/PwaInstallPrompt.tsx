"use client";

import { useEffect, useState } from "react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

export function PwaInstallPrompt() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
    setInstalled(standalone);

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

  if (installed) return null;

  return (
    <aside className="pwa-install" aria-label="Install Crunch Lab">
      {helpOpen && (
        <div className="pwa-install-help" id="pwa-install-help" role="status">
          <button
            className="pwa-install-close"
            type="button"
            onClick={() => setHelpOpen(false)}
            aria-label="Close install instructions"
          >
            ×
          </button>
          <strong>Take Crunch Lab with you</strong>
          <p>
            On iPhone or iPad, tap Share, then Add to Home Screen. On Android or desktop,
            use Install app in your browser menu. Open it once while online so it can save
            the app shell for offline use.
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
        <span aria-hidden="true">↓</span> Install app
      </button>
    </aside>
  );
}
