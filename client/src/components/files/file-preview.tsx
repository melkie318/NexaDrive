"use client";

import { useEffect, useRef, useState } from "react";
import { Download, X } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";

export type PreviewFile = {
  id: string;
  name: string;
  size: string;
  mimeType?: string;
  createdAt?: string;
  updatedAt?: string;
};

function kindOf(type: string) {
  if (type === "application/pdf") return "pdf";
  if (type.startsWith("image/")) return "image";
  if (type.startsWith("video/")) return "video";
  if (type.startsWith("audio/")) return "audio";
  if (type.startsWith("text/") || type === "application/json") return "text";
  return "other";
}

const date = (value?: string) => (value ? new Date(value).toLocaleString() : "Unknown");

export function FilePreview({ file, onClose }: { file: PreviewFile; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const type = file.mimeType ?? "";
  // Very large files are offered as a download only
  const limit = kindOf(type) === "text" ? 1024 ** 2 : 50 * 1024 ** 2;
  const kind = Number(file.size) > limit ? "other" : kindOf(type);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    let objectUrl = "";
    let cancelled = false;
    if (kind !== "other") {
      api
        .get(`/files/${file.id}/download`, { responseType: "blob" })
        .then(async (res) => {
          if (cancelled) return;
          if (kind === "text") return setText(await res.data.text());
          objectUrl = URL.createObjectURL(new Blob([res.data], { type }));
          setUrl(objectUrl);
        })
        .catch(() => !cancelled && setError("Could not load the preview"));
    }
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [file.id, kind, type]);

  async function download() {
    try {
      const res = await api.get(`/files/${file.id}/download`, { responseType: "blob" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(res.data);
      link.download = file.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch {
      setError("Could not download the file");
    }
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      className="m-auto w-[min(56rem,95vw)] rounded-2xl border bg-white p-4 text-foreground backdrop:bg-black/60"
    >
      <div className="mb-3 flex items-center gap-2">
        <h2 className="min-w-0 flex-1 truncate font-semibold">{file.name}</h2>
        <Button variant="outline" onClick={download}>
          <Download /> Download
        </Button>
        <Button variant="ghost" size="icon" aria-label="Close" onClick={() => dialog.current?.close()}>
          <X />
        </Button>
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {kind === "other" && <p className="p-8 text-center">No preview for this file. Download it to open it.</p>}
      {kind !== "other" && kind !== "text" && !url && !error && <p>Loading...</p>}
      {url && kind === "image" && <img src={url} alt={file.name} className="mx-auto max-h-[65vh]" />}
      {url && kind === "pdf" && <iframe src={url} title={file.name} className="h-[65vh] w-full" />}
      {url && kind === "video" && <video src={url} controls className="max-h-[65vh] w-full" />}
      {url && kind === "audio" && <audio src={url} controls className="w-full" />}
      {kind === "text" && <pre className="max-h-[65vh] overflow-auto whitespace-pre-wrap text-sm">{text}</pre>}

      <p className="mt-3 text-xs text-muted-foreground">
        {type || "Unknown type"} · {(Number(file.size) / 1024).toFixed(1)} KB · Created {date(file.createdAt)} ·
        Modified {date(file.updatedAt)}
      </p>
    </dialog>
  );
}
