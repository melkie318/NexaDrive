import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-6xl font-bold text-[#111c44]">404</p>
      <p>This page does not exist.</p>
      <Link href="/" className="rounded-lg bg-[#3457e6] px-5 py-2 text-white">Back to home</Link>
    </main>
  );
}
