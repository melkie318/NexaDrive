"use client";

import { FileIcon } from "@/components/files/file-icon";

import { useEffect, useState } from "react";
import { Clock, FileText, Image as ImageIcon, Video } from "lucide-react";
import { api } from "@/lib/api";
import { list, message } from "@/lib/errors";
import { useAuth } from "@/stores/auth-store";
import { FilePreview, type PreviewFile } from "@/components/files/file-preview";

const size = (b: number) =>
  b >= 1024 ** 3 ? `${(b / 1024 ** 3).toFixed(2)} GB` : b >= 1024 ** 2 ? `${(b / 1024 ** 2).toFixed(1)} MB` : `${(b / 1024).toFixed(1)} KB`;

const views = [
  { key: "recent", label: "Recent", icon: Clock, urls: ["/search/recent"] },
  { key: "documents", label: "Documents", icon: FileText, urls: ["/search/type/documents", "/search/type/document"] },
  { key: "images", label: "Images", icon: ImageIcon, urls: ["/search/type/images", "/search/type/image"] },
  { key: "videos", label: "Videos", icon: Video, urls: ["/search/type/videos", "/search/type/video"] },
];

// Finds the files wherever they are in the response
function collect(value: any, found = new Map<string, PreviewFile>()) {
  if (value && typeof value === "object") {
    if (value.id && value.name && value.size !== undefined) found.set(value.id, value);
    else Object.values(value).forEach((v) => collect(v, found));
  }
  return found;
}

export default function DashboardPage() {
  const user = useAuth((s) => s.user);
  const [view, setView] = useState(views[0]);
  const [result, setResult] = useState<{ key: string; files: PreviewFile[] } | null>(null);
  const [quota, setQuota] = useState<any>(null);
  const [shared, setShared] = useState(0);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<PreviewFile | null>(null);

  useEffect(() => {
    api.get("/storage/quota").then((r) => setQuota(r.data.data.quota ?? r.data.data)).catch((e) => setError(message(e)));
    api.get("/shares/with-me").then((r) => setShared(list(r.data.data, "shares").length)).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    api
      .get(view.urls[0])
      .catch((e) => (view.urls[1] ? api.get(view.urls[1]) : Promise.reject(e)))
      .then((r) => !cancelled && setResult({ key: view.key, files: [...collect(r.data.data).values()] }))
      .catch((e) => !cancelled && setError(message(e)));
    return () => {
      cancelled = true;
    };
  }, [view]);

  if (!user) return null;
  const used = Number(quota?.usedStorage ?? user.usedStorage);
  const total = Number(quota?.storageQuota ?? user.storageQuota);
  const files = result?.key === view.key ? result.files : null;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-[#111c44]">Welcome, {user.name ?? user.username}</h1>
      <section className="rounded-2xl bg-gradient-to-br from-[#3457e6] to-[#111c44] p-6 text-white shadow-lg">
        <p className="text-blue-100">Your storage used</p>
        <p className="mt-1 text-4xl font-bold">{size(used)} <span className="text-lg font-normal">of {size(total)}</span></p>
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/20">
          <div className="h-full bg-[#38d9c4]" style={{ width: `${total ? Math.min(100, (used / total) * 100) : 0}%` }} />
        </div>
        <p className="mt-3 text-sm text-blue-100">
          {quota?.fileCount ?? "–"} files · {quota?.folderCount ?? "–"} folders · {shared} shared with you
        </p>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {views.map((v) => (
          <button key={v.key} aria-pressed={v.key === view.key} onClick={() => { setError(""); setView(v); }}
            className={"flex items-center gap-2 rounded-xl border p-3 text-sm font-semibold sm:gap-3 sm:p-4 sm:text-base " + (v.key === view.key ? "bg-[#3457e6] text-white" : "bg-white hover:shadow-md")}>
            <v.icon size={20} /> {v.label}
          </button>
        ))}
      </div>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">{view.label} files</h2>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {!files && !error && <p>Loading...</p>}
        {files?.length === 0 && <p>No files here yet.</p>}
        {files?.slice(0, 20).map((f) => (
          <button key={f.id} onClick={() => setPreview(f)} className="flex w-full items-center gap-3 rounded-xl border bg-white p-3 text-left">
            <FileIcon file={f} />
            <span className="min-w-0 flex-1 truncate">{f.name}</span>
            <span className="text-sm text-muted-foreground">{size(Number(f.size))}</span>
          </button>
        ))}
      </section>
      {preview && <FilePreview key={preview.id} file={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}
