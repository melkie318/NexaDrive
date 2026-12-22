"use client";

import { FileText, Image as ImageIcon, Video } from "lucide-react";
import { useAuth } from "@/stores/auth-store";

const gb = (bytes: number) => (bytes / 1024 ** 3).toFixed(2);

const types = [
  { label: "Documents", icon: FileText, color: "bg-blue-100 text-blue-700" },
  { label: "Images", icon: ImageIcon, color: "bg-teal-100 text-teal-700" },
  { label: "Videos", icon: Video, color: "bg-amber-100 text-amber-700" },
];

export default function DashboardPage() {
  const user = useAuth((s) => s.user);
  if (!user) return null;

  const used = Number(user.usedStorage);
  const quota = Number(user.storageQuota);
  const percent = quota ? Math.min(100, (used / quota) * 100) : 0;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-[#111c44]">Welcome, {user.name ?? user.username}</h1>

      <section className="rounded-2xl bg-gradient-to-br from-[#3457e6] to-[#111c44] p-6 text-white shadow-lg">
        <p className="text-blue-100">Storage used</p>
        <p className="mt-1 text-4xl font-bold">
          {gb(used)} GB <span className="text-lg font-normal text-blue-200">of {gb(quota)} GB</span>
        </p>
        <div className="mt-5 h-3 overflow-hidden rounded-full bg-white/20">
          <div className="h-full rounded-full bg-[#38d9c4]" style={{ width: `${percent}%` }} />
        </div>
        <p className="mt-2 text-sm text-blue-200">{gb(quota - used)} GB free</p>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {types.map(({ label, icon: Icon, color }) => (
          <div key={label} className="flex items-center gap-3 rounded-xl border bg-white p-4">
            <span className={`rounded-lg p-3 ${color}`}>
              <Icon size={22} />
            </span>
            <p className="font-semibold">{label}</p>
          </div>
        ))}
      </section>

      <section className="rounded-xl border border-dashed bg-white p-10 text-center text-muted-foreground">
        Your recent files will appear here once uploading is added.
      </section>
    </div>
  );
}
