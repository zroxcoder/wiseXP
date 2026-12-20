"use client";

export default function Header({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <header className="relative overflow-hidden bg-gradient-to-br from-[#0F172A] via-[#172554] to-[#1D4ED8] text-white px-6 lg:px-10 py-8 lg:py-10">
      <div className="absolute inset-0 opacity-10 pointer-events-none [background-image:radial-gradient(circle_at_20%_20%,white_1px,transparent_1px),radial-gradient(circle_at_80%_60%,white_1px,transparent_1px)] [background-size:36px_36px]" />
      <div className="relative max-w-[1440px] mx-auto">
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-blue-100/90 mt-1.5 text-sm md:text-base max-w-2xl">
            {subtitle}
          </p>
        )}
      </div>
    </header>
  );
}
