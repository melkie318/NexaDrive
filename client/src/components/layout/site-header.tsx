import Link from "next/link";
import { Cloud } from "lucide-react";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-10 border-b border-white/10 bg-[#111c44] text-white">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold">
          <Cloud className="text-[#7da2ff]" /> NexaDrive
        </Link>
        <nav className="hidden gap-6 text-sm text-blue-100 sm:flex">
          <Link href="/#features" className="hover:text-white">Features</Link>
          <Link href="/#how" className="hover:text-white">How it works</Link>
        </nav>
        <div className="flex items-center gap-2 text-sm font-medium">
          <Link href="/login" className="rounded-lg px-4 py-2 hover:bg-white/10">Log in</Link>
          <Link href="/register" className="rounded-lg bg-[#3457e6] px-4 py-2 hover:bg-[#4a6bf0]">Register</Link>
        </div>
      </div>
    </header>
  );
}
