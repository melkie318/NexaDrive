import Link from "next/link";
import { Archive, Eye, FolderTree, History, Search, Share2, Terminal, Trash2, Users } from "lucide-react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Pricing } from "@/components/layout/pricing";

const features = [
  { icon: FolderTree, title: "Folders", text: "Organise files in folders and move them by dragging." },
  { icon: Eye, title: "Preview", text: "View images, PDFs, videos and text in the browser." },
  { icon: Share2, title: "Sharing", text: "Share by email and choose what each person may do." },
  { icon: Users, title: "Groups", text: "Share with a whole team at once." },
  { icon: History, title: "Versions", text: "Upload new versions and restore earlier ones." },
  { icon: Trash2, title: "Trash", text: "Restore items you deleted by mistake." },
  { icon: Archive, title: "ZIP", text: "Compress files for download and extract archives." },
  { icon: Search, title: "Search", text: "Find files and folders by name." },
  { icon: Terminal, title: "Terminal", text: "Manage files by typing commands." },
];
const steps = ["Create your account", "Add folders and files", "Share with your team"];
const questions = [
  ["How much space do I get for free?", "Free accounts get 10 GB. You can upgrade whenever you need more."],
  ["How do I pay?", "Paid plans are paid through Chapa."],
  ["Do shared files use my storage?", "No. A shared file counts against its owner's storage."],
  ["Can I get back a deleted file?", "Yes, from Trash, unless it has been permanently deleted."],
];
const section = "mx-auto max-w-6xl scroll-mt-20 px-4 py-16 text-center";
const heading = "mb-8 text-3xl font-bold text-[#111c44]";
const button = "inline-block rounded-xl bg-[#3457e6] px-8 py-3 font-semibold text-white shadow-lg hover:bg-[#4a6bf0]";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="bg-[#111c44] px-4 py-24 text-center text-white">
          <h1 className="text-4xl font-bold sm:text-6xl">All your files, one safe place.</h1>
          <p className="mx-auto mb-8 mt-5 max-w-xl text-lg text-blue-100/80">
            Store, organise and share your documents, photos and videos.
          </p>
          <Link href="/register" className={button}>Get started</Link>
        </section>

        <section id="features" className={section}>
          <h2 className={heading}>Features</h2>
          <div className="grid gap-4 text-left sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl border bg-white p-6 shadow-sm">
                <Icon className="text-[#3457e6]" />
                <h3 className="mt-3 font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="how" className={section}>
          <h2 className={heading}>How it works</h2>
          <ol className="grid gap-4 sm:grid-cols-3">
            {steps.map((step, i) => (
              <li key={step} className="rounded-2xl border bg-white p-6">
                <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-[#3457e6] font-bold text-white">{i + 1}</span>
                <p className="mt-3 font-medium">{step}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="pricing" className={section}>
          <h2 className={heading}>Pricing</h2>
          <Pricing />
        </section>

        <section id="faq" className={section}>
          <h2 className={heading}>Common questions</h2>
          <div className="mx-auto max-w-3xl space-y-3 text-left">
            {questions.map(([q, a]) => (
              <details key={q} className="rounded-xl border bg-white p-4">
                <summary className="cursor-pointer font-medium">{q}</summary>
                <p className="mt-2 text-sm text-muted-foreground">{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
