import Link from "next/link";
import { ArrowLeft, Cloud } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative grid min-h-screen lg:grid-cols-2">
      <Link
        href="/"
        className="absolute left-6 top-6 flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm font-medium text-[#111c44] shadow-sm"
      >
        <ArrowLeft size={16} /> Back to home
      </Link>
      <section className="hidden flex-col justify-center gap-6 bg-[#111c44] p-12 text-white lg:flex">
        <p className="flex items-center gap-2 text-xl font-bold">
          <Cloud className="text-[#7da2ff]" /> NexaDrive
        </p>
        <h1 className="max-w-md text-5xl font-bold leading-tight">All your files, one safe place.</h1>
        <p className="max-w-sm text-blue-100/80">Upload, organise and share from any device.</p>
      </section>
      <div className="pt-16 lg:pt-0">{children}</div>
    </div>
  );
}
