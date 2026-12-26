import Link from "next/link";
import { Cloud } from "lucide-react";

const links = [["features", "Features"], ["how", "How it works"], ["pricing", "Pricing"], ["faq", "FAQ"]];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-10 border-b border-white/10 bg-[#111c44] text-white">
      <div className="mx-auto grid h-20 max-w-6xl grid-cols-[1fr_auto] items-center gap-6 px-6 md:grid-cols-[1fr_auto_1fr]">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold">
          <Cloud className="text-[#7da2ff]" /> NexaDrive
        </Link>
        <nav className="hidden gap-10 text-sm text-blue-100 md:flex">
          {links.map(([id, label]) => (
            <Link key={id} href={`/#${id}`} className="hover:text-white">{label}</Link>
          ))}
        </nav>
        <div className="flex items-center justify-end gap-2 text-sm font-medium">
          <Link href="/login" className="rounded-lg px-4 py-2 hover:bg-white/10">Log in</Link>
          <Link href="/register" className="rounded-lg bg-[#3457e6] px-4 py-2 hover:bg-[#4a6bf0]">Register</Link>
        </div>
      </div>
    </header>
  );
}
