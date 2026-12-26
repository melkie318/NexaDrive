import Link from "next/link";
import { Cloud } from "lucide-react";

const columns = [
  { title: "Product", links: [["/#features", "Features"], ["/#pricing", "Pricing"], ["/#faq", "FAQ"]] },
  { title: "Account", links: [["/login", "Log in"], ["/register", "Register"], ["/forgot-password", "Forgot password"]] },
];

export function SiteFooter() {
  return (
    <footer className="bg-[#111c44] text-blue-100">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-[2fr_1fr_1fr]">
        <div>
          <p className="flex items-center gap-2 text-lg font-bold text-white">
            <Cloud className="text-[#7da2ff]" /> NexaDrive
          </p>
          <p className="mt-2 max-w-xs text-sm">Store, organise and share your files from your browser.</p>
        </div>
        {columns.map((c) => (
          <nav key={c.title} aria-label={c.title} className="flex flex-col gap-2 text-sm">
            <p className="font-semibold text-white">{c.title}</p>
            {c.links.map(([href, label]) => (
              <Link key={href} href={href} className="hover:text-white">{label}</Link>
            ))}
          </nav>
        ))}
      </div>
      <p className="border-t border-white/10 py-4 text-center text-sm">© 2026 NexaDrive. All rights reserved.</p>
    </footer>
  );
}
