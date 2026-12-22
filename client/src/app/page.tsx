import Link from "next/link";
import { FolderTree, Share2, ShieldCheck } from "lucide-react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";

const features = [
  { icon: FolderTree, title: "Organise", text: "Keep your work in folders that make sense." },
  { icon: Share2, title: "Share", text: "Choose who can view or edit." },
  { icon: ShieldCheck, title: "Protect", text: "Your files sit behind your own account." },
];
const steps = ["Create your account", "Add folders and files", "Share with your team"];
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

        <section id="features" className="mx-auto grid max-w-5xl scroll-mt-20 gap-4 px-4 py-16 sm:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border bg-white p-6 shadow-sm">
              <Icon className="text-[#3457e6]" />
              <h2 className="mt-3 font-semibold">{title}</h2>
              <p className="mt-1 text-sm text-slate-600">{text}</p>
            </div>
          ))}
        </section>

        <section id="how" className="mx-auto max-w-5xl scroll-mt-20 px-4 pb-20 text-center">
          <h2 className="text-3xl font-bold text-[#111c44]">How it works</h2>
          <ol className="my-8 grid gap-4 sm:grid-cols-3">
            {steps.map((step, i) => (
              <li key={step} className="rounded-2xl border bg-white p-6">
                <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-[#111c44] font-bold text-white">
                  {i + 1}
                </span>
                <p className="mt-3 font-medium">{step}</p>
              </li>
            ))}
          </ol>
          <Link href="/register" className={button}>Create your account</Link>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
