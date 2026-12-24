"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, X } from "lucide-react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export default function InstallPrompt() {
  const [installEvent, setInstallEvent] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [installed, setInstalled] = useState(false);

  const needsIosHint = useSyncExternalStore(
    () => () => {},
    () => {
      const isIos =
        /iPad|iPhone|iPod/.test(navigator.userAgent) && !("MSStream" in window);
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true;
      return isIos && !standalone;
    },
    () => false,
  );

  useEffect(() => {
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => setInstalled(true);

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled, { once: true });

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  if (installed || dismissed) return null;
  if (!installEvent && !needsIosHint) return null;

  async function install() {
    if (!installEvent) return;
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === "accepted") setInstalled(true);
    setInstallEvent(null);
  }

  return (
    <div
      role="dialog"
      aria-label="Pasang aplikasi"
      className="fixed inset-x-4 bottom-20 z-30 mx-auto max-w-2xl rounded-xl border border-line bg-surface p-4 shadow-lg md:bottom-6"
    >
      <div className="flex items-start gap-3">
        <Download className="mt-0.5 h-5 w-5 shrink-0 text-brand-strong" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink">
            Pasang E-Cash di perangkatmu
          </p>
          <p className="mt-1 text-xs text-muted">
            {needsIosHint
              ? "Di iPhone/iPad: buka menu Share, lalu pilih \"Add to Home Screen\"."
              : "Akses lebih cepat dan tampil seperti aplikasi, tanpa browser."}
          </p>
          {installEvent && (
            <button
              type="button"
              onClick={install}
              className="mt-3 rounded-lg bg-brand-strong px-3 py-1.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-brand"
            >
              Pasang sekarang
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Tutup"
          className="rounded-lg p-1 text-muted transition-colors duration-150 hover:bg-brand-soft/50 hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
