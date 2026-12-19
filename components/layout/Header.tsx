"use client";

export default function Header({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <header className="bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white px-8 py-7">
      <h1 className="text-2xl md:text-3xl font-bold">{title}</h1>
      {subtitle && (
        <p className="text-blue-100 mt-1 text-sm md:text-base">{subtitle}</p>
      )}
    </header>
  );
}
