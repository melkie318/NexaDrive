import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t bg-white">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-slate-600 sm:flex-row">
        <p>© 2026 NexaDrive. All rights reserved.</p>
        <nav className="flex gap-5">
          <Link href="/#features">Features</Link>
          <Link href="/login">Log in</Link>
          <Link href="/register">Register</Link>
        </nav>
      </div>
    </footer>
  );
}
