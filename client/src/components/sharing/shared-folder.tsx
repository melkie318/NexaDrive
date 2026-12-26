"use client";

import { FileIcon } from "@/components/files/file-icon";

import { useEffect, useState } from "react";
import { FileText, Folder } from "lucide-react";
import { api } from "@/lib/api";
import { message } from "@/lib/errors";
import { downloadZip } from "@/lib/zip";
import { Button } from "@/components/ui/button";
import { FilePreview, type PreviewFile } from "@/components/files/file-preview";

type Item = { id: string; name: string };

export function SharedFolder({ root, onClose }: { root: Item; onClose: () => void }) {
  const [path, setPath] = useState<Item[]>([root]);
  const [data, setData] = useState<{ id: string; folders: Item[]; files: PreviewFile[] } | null>(null);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<PreviewFile | null>(null);
  const current = path[path.length - 1];

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/shares/folder/${current.id}`)
      .then((r) => !cancelled && setData({ id: current.id, ...r.data.data }))
      .catch((e) => !cancelled && setError(message(e)));
    return () => {
      cancelled = true;
    };
  }, [current.id]);

  const shown = data?.id === current.id ? data : null;
  const row = "flex w-full items-center gap-3 rounded-lg border p-3 text-left hover:shadow";

  return (
    <section className="space-y-2 rounded-xl border bg-white p-4">
      <div className="flex flex-wrap items-center gap-1">
        {path.map((f, i) => (
          <button key={f.id} className="font-semibold hover:underline" onClick={() => { setError(""); setPath(path.slice(0, i + 1)); }}>
            {i > 0 && "/ "}{f.name}
          </button>
        ))}
        <Button className="ml-auto" variant="outline" size="sm" onClick={() => downloadZip("/zip/folder", { folderId: current.id }, current.name)}>
          Download ZIP
        </Button>
        <Button variant="ghost" size="sm" onClick={onClose}>Close</Button>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {!shown && !error && <p>Loading...</p>}
      {shown && !shown.folders.length && !shown.files.length && <p>This folder is empty.</p>}
      {shown?.folders.map((f) => (
        <button key={f.id} className={row} onClick={() => { setError(""); setPath([...path, f]); }}>
          <Folder className="text-amber-500" /> {f.name}
        </button>
      ))}
      {shown?.files.map((f) => (
        <button key={f.id} className={row} onClick={() => setPreview(f)}>
          <FileIcon file={f} /> {f.name}
        </button>
      ))}
      {preview && <FilePreview key={preview.id} file={preview} onClose={() => setPreview(null)} />}
    </section>
  );
}
