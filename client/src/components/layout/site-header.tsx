"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Cloud, Menu, X } from "lucide-react";

const links = [["features", "Features"], ["how", "How it works"], ["pricing", "Pricing"], ["faq", "FAQ"]];
const login = "items-center whitespace-nowrap rounded-lg px-4 py-2 hover:bg-white/10";

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#111c44] text-white">
      {/* Same width and side padding as the page sections and footer */}
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:grid md:h-20 md:grid-cols-[1fr_auto_1fr]">
        <Link href="/" className="flex items-center gap-2 text-xl font-bold leading-none">
          <Cloud size={26} className="text-[#7da2ff]" /> NexaDrive
        </Link>
        <nav className="hidden items-center gap-6 text-sm font-medium text-blue-100 md:flex lg:gap-10">
          {links.map(([id, label]) => (
            <Link key={id} href={`/#${id}`} className="whitespace-nowrap hover:text-white">{label}</Link>
          ))}
        </nav>
        <div className="flex items-center justify-end gap-2 text-sm font-semibold">
          <Link href="/login" className={"hidden sm:flex " + login}>Log in</Link>
          <Link href="/register" className="whitespace-nowrap rounded-lg bg-[#3457e6] px-4 py-2 hover:bg-[#4a6bf0]">Register</Link>
          <button type="button" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open} className="rounded-lg p-2 md:hidden">
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="flex flex-col border-t border-white/10 px-4 py-2 md:hidden">
          {links.map(([id, label]) => (
            <Link key={id} href={`/#${id}`} onClick={() => setOpen(false)} className="rounded-lg px-2 py-3 hover:bg-white/10">{label}</Link>
          ))}
          <Link href="/login" className="rounded-lg px-2 py-3 hover:bg-white/10 sm:hidden">Log in</Link>
        </nav>
      )}
    </header>
  );
}
