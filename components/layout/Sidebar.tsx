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
  LineChart,
  Sparkles,
  BookOpen,
} from "lucide-react";

export default function Sidebar() {
  const { t, lang, setLang } = useLang();
  const pathname = usePathname();

  const links = [
    { href: "/", label: t.nav.home, icon: Home },
    { href: "/calculator", label: t.nav.calculator, icon: Calculator },
    { href: "/tracker", label: t.nav.tracker, icon: History },
    { href: "/freelancer", label: t.nav.freelancer, icon: Briefcase },
    { href: "/converter", label: t.nav.converter, icon: Repeat },
    { href: "/rate-history", label: t.nav.rateHistory, icon: LineChart },
    { href: "/ai", label: t.nav.ai, icon: Sparkles },
    { href: "/learn", label: t.nav.learn, icon: BookOpen },
  ];

  return (
    <aside className="w-64 min-h-screen bg-white border-r border-slate-200 flex flex-col justify-between p-4">
      <div>
        <div className="flex items-center gap-2 px-2 py-3 mb-4">
          <img src="/logo.svg" alt="wiseXP" className="h-9" />
        </div>

        <div className="mb-4 px-2">
          <div className="flex rounded-lg border border-slate-200 overflow-hidden text-sm">
            <button
              onClick={() => setLang("en")}
              className={`flex-1 py-1.5 font-medium ${
                lang === "en"
                  ? "bg-[#2563EB] text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              EN
            </button>
            <button
              onClick={() => setLang("ne")}
              className={`flex-1 py-1.5 font-medium ${
                lang === "ne"
                  ? "bg-[#2563EB] text-white"
                  : "text-slate-600 hover:bg-slate-50"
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
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  active
                    ? "bg-[#EFF6FF] text-[#2563EB]"
                    : "text-slate-600 hover:bg-slate-50 hover:text-[#0F172A]"
                }`}
              >
                <Icon size={18} />
                {label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="rounded-xl bg-[#EFF6FF] p-3 text-xs text-slate-600">
        <p className="font-semibold text-[#0F172A] mb-1">wiseXP</p>
        <p>{t.tagline}</p>
      </div>
    </aside>
  );
}
