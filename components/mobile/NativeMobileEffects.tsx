"use client";
import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";
import { useLang } from "@/lib/i18n/LanguageContext";

export default function NativeMobileEffects() {
  const { lang } = useLang();
  const isNe = lang === "ne";
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);

    // Native back button handling (Capacitor)
    let removeBack: (() => void) | null = null;
    (async () => {
      try {
        const { App } = await import("@capacitor/app");
        const listener = await App.addListener("backButton", ({ canGoBack }) => {
          if (window.location.pathname !== "/" && canGoBack) {
            window.history.back();
          } else {
            App.exitApp();
          }
        });
        removeBack = () => listener.remove();
      } catch {
        // not running in Capacitor native — ignore
      }
    })();

    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
      if (removeBack) removeBack();
    };
  }, []);

  if (!offline) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-[#0F172A] text-white text-xs font-medium px-4 py-2 rounded-full shadow-lg flex items-center gap-2">
      <WifiOff size={14} />
      {isNe ? "इन्टरनेट छैन — पछि प्रयास गर्नुहोस्" : "You're offline — try again soon"}
    </div>
  );
}
