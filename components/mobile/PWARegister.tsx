"use client";
import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { useLang } from "@/lib/i18n/LanguageContext";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export default function PWARegister() {
  const { lang } = useLang();
  const isNe = lang === "ne";

  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    // Register service worker (only in production or on localhost)
    if ("serviceWorker" in navigator) {
      const isLocalhost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
      const canRegister = process.env.NODE_ENV === "production" || isLocalhost;

      if (canRegister) {
        window.addEventListener("load", () => {
          navigator.serviceWorker
            .register("/sw.js", { scope: "/" })
            .catch(() => {});
        });
      }
    }

    // Check if already installed (standalone mode)
    if (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) {
      setInstalled(true);
    }

    // Capture the install prompt
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      // Only show after slight delay so it doesn't pop up instantly
      setTimeout(() => setVisible(true), 2500);
    };
    window.addEventListener("beforeinstallprompt", handler);

    // Hide when installed
    const onInstalled = () => {
      setInstalled(true);
      setVisible(false);
      setDeferred(null);
    };
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (!deferred) return;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    if (choice.outcome === "accepted") {
      setVisible(false);
    }
    setDeferred(null);
  }

  if (installed || !visible || !deferred) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:w-80 z-50 bg-[#0F172A] text-white rounded-2xl shadow-xl p-4 border border-white/10">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#2563EB] flex items-center justify-center flex-shrink-0">
          <Download size={18} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold">
            {isNe ? "wiseXP एप इन्स्टल गर्नुहोस्" : "Install wiseXP app"}
          </p>
          <p className="text-[11px] text-blue-200 mt-0.5 leading-snug">
            {isNe
              ? "होम स्क्रिनमा थप्नुहोस् — छिटो खुल्छ, अफलाइन पनि।"
              : "Add to home screen — faster, works offline."}
          </p>
          <div className="flex gap-2 mt-2.5">
            <button
              onClick={install}
              className="bg-white text-[#0F172A] text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-blue-50"
            >
              {isNe ? "इन्स्टल" : "Install"}
            </button>
            <button
              onClick={() => setVisible(false)}
              className="text-xs text-blue-200 hover:text-white px-2 py-1.5"
            >
              {isNe ? "पछि" : "Later"}
            </button>
          </div>
        </div>
        <button
          onClick={() => setVisible(false)}
          className="text-blue-300 hover:text-white flex-shrink-0"
          aria-label="Close"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
