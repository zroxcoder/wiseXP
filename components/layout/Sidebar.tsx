"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang } from "@/lib/i18n/LanguageContext";
import {
  Home,
  Calculator,
  History,
  Briefcase,
  Repeat,
  Sparkles,
  BookOpen,
} from "lucide-react";

export default function Sidebar() {
  const { t, lang, setLang } = useLang();
  const pathname = usePathname();
  const isNe = lang === "ne";

  const links = [
    { href: "/", label: t.nav.home, icon: Home },
    { href: "/calculator", label: t.nav.calculator, icon: Calculator },
    { href: "/tracker", label: t.nav.tracker, icon: History },
    { href: "/freelancer", label: t.nav.freelancer, icon: Briefcase },
    {
      href: "/converter",
      label: isNe ? "मुद्रा परिवर्तक र दर इतिहास" : "Converter & Rate History",
      icon: Repeat,
    },
    { href: "/ai", label: t.nav.ai, icon: Sparkles },
    { href: "/learn", label: t.nav.learn, icon: BookOpen },
  ];

  return (
    <aside className="w-64 flex-shrink-0 sticky top-0 h-screen bg-white border-r border-slate-200 flex flex-col justify-between p-4 overflow-y-auto">
      <div>
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 px-2 py-3 mb-4">
          <img src="/logo.svg" alt="wiseXP" className="h-9" />
        </Link>

        {/* Language Switcher */}
        <div className="mb-4 px-1">
          <div className="relative flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            <button
              onClick={() => setLang("en")}
              className={`flex-1 py-1.5 rounded-lg transition ${
                lang === "en"
                  ? "bg-white text-[#2563EB] shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              EN
            </button>
            <button
              onClick={() => setLang("ne")}
              className={`flex-1 py-1.5 rounded-lg transition ${
                lang === "ne"
                  ? "bg-white text-[#2563EB] shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              नेपाली
            </button>
          </div>
        </div>

        <nav className="space-y-1">
          {links.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  active
                    ? "bg-[#EFF6FF] text-[#2563EB]"
                    : "text-slate-600 hover:bg-slate-50 hover:text-[#0F172A]"
                }`}
              >
                {active && (
                  <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r bg-[#2563EB]" />
                )}
                <Icon
                  size={18}
                  className={`flex-shrink-0 transition ${
                    active ? "text-[#2563EB]" : "text-slate-400 group-hover:text-slate-600"
                  }`}
                />
                <span className="truncate">{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-6 rounded-2xl bg-gradient-to-br from-[#EFF6FF] to-white border border-blue-100 p-3.5">
        <p className="text-[11px] uppercase tracking-wide font-bold text-[#2563EB] mb-1">
          wiseXP
        </p>
        <p className="text-xs text-slate-600 leading-snug">
          {isNe
            ? "हरेक ट्रान्सफरलाई सार्थक बनाउनुहोस्।"
            : "Make every transfer count."}
        </p>
              <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5 px-1">
          <Link href="/about" className="block text-[11px] text-slate-500 hover:text-[#2563EB]">
            {isNe ? "हाम्रोबारे" : "About"}
          </Link>
          <Link href="/privacy" className="block text-[11px] text-slate-500 hover:text-[#2563EB]">
            {isNe ? "गोपनीयता नीति" : "Privacy Policy"}
          </Link>
          <Link href="/terms" className="block text-[11px] text-slate-500 hover:text-[#2563EB]">
            {isNe ? "सर्तहरू" : "Terms & Conditions"}
          </Link>
          <Link href="/disclaimer" className="block text-[11px] text-slate-500 hover:text-[#2563EB]">
            {isNe ? "अस्वीकरण" : "Disclaimer"}
          </Link>
        </div>
      </div>
    </aside>
  );
}

