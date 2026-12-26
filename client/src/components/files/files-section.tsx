"use client";

import { MoveButton } from "@/components/files/move-button";

import { onDataChanged } from "@/lib/realtime";

import { downloadZip } from "@/lib/zip";

import { HistoryButton } from "@/components/files/history-button";

import { ShareButton } from "@/components/sharing/share-button";

import { FilePreview, type PreviewFile } from "@/components/files/file-preview";

import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import {
  Copy,
  Download,
  FileText,
  Pencil,
  Trash2,
  Upload,
  Video,
  Image as ImageIcon,
} from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";

type FileItem = { id: string; name: string; size: string; folderId: string | null };

const message = (error: unknown) =>
  (isAxiosError(error) && error.response?.data?.message) || "Something went wrong";

const size = (bytes: number) =>
  bytes < 1024 ** 2 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 ** 2).toFixed(1)} MB`;
const imageExtensions = [
  "jpg", "jpeg", "png", "gif", "webp",
  "svg", "bmp", "heic", "heif",
  "tiff", "tif", "avif", "ico",
];

const videoExtensions = [
  "mp4", "mov", "avi", "mkv",
  "webm", "m4v", "mpeg", "mpg", "3gp",
];

function getFileIcon(filename: string) {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";

  if (videoExtensions.includes(ext)) return Video;
  if (imageExtensions.includes(ext)) return ImageIcon;

  return FileText;
}
export function FilesSection({ folderId, onExtracted }: { folderId: string | null; onExtracted: () => void }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [files, setFiles] = useState<FileItem[] | null>(null);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<PreviewFile | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  useEffect(() => onDataChanged(() => setVersion((v) => v + 1)), []);

  useEffect(() => {
    let cancelled = false;
    api
      .get("/files", { params: folderId ? { folderId } : {} })
      .then((res) => {
        const data = res.data.data;
        const list: FileItem[] = Array.isArray(data) ? data : (data.files ?? data.items ?? []);
        if (!cancelled) setFiles(list.filter((f) => (f.folderId ?? null) === folderId));
      })
      .catch((e) => !cancelled && setError(message(e)));
    return () => {
      cancelled = true;
    };
  }, [folderId, version]);

  async function run(action: () => Promise<unknown>) {
    setError("");
    try {
      await action();
    } catch (e) {
      setError(message(e));
    }
    setVersion((v) => v + 1);
  }

  function upload(list: FileList | null) {
    const selected = Array.from(list ?? []);
    if (!selected.length || progress) return;
    run(async () => {
      try {
        for (const file of selected) {
          const form = new FormData();
          if (folderId) form.append("folderId", folderId);
          form.append("file", file);
          setProgress(`${file.name}: 0%`);
          await api.post("/files/upload", form, {
            onUploadProgress: (e) =>
              setProgress(`${file.name}: ${Math.round((e.progress ?? 0) * 100)}%`),
          });
        }
      } finally {
        setProgress(null);
      }
    });
  }

  async function download(file: FileItem) {
    setError("");
    try {
      const res = await api.get(`/files/${file.id}/download`, { responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError(`Could not download ${file.name}`);
    }
  }

  function rename(file: FileItem) {
    const name = window.prompt("New name", file.name)?.trim();
    if (name && name !== file.name) run(() => api.patch(`/files/${file.id}`, { name }));
  }

  function remove(file: FileItem) {
    if (window.confirm(`Move "${file.name}" to trash?`)) run(() => api.delete(`/files/${file.id}`));
  }

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Files</h2>

      <label
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          upload(e.dataTransfer.files);
        }}
        className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed bg-white p-6 text-sm"
      >
        <Upload className="text-primary" />
        {progress ?? "Drag files here, or click to browse"}
        <input
          type="file"
          multiple
          className="sr-only"
          onChange={(e) => {
            upload(e.target.files);
            e.target.value = "";
          }}
        />
      </label>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {selected.length > 0 && (
        <Button variant="outline" onClick={() => downloadZip("/zip/files", { fileIds: selected }, "files")}>
          Download {selected.length} as ZIP
        </Button>
      )}
      {files?.length === 0 && <p className="text-sm text-muted-foreground">No files here yet.</p>}

      {files?.map((file) => (
        <div key={file.id} draggable onDragStart={(e) => e.dataTransfer.setData("fileId", file.id)} className="mobile-row flex items-center gap-2 rounded-xl border bg-white p-3">
          <input type="checkbox" aria-label={"Select " + file.name} checked={selected.includes(file.id)}
            onChange={(e) => setSelected((list) => (e.target.checked ? [...list, file.id] : list.filter((id) => id !== file.id)))} />
          {(() => {
  const FileIcon = getFileIcon(file.name);
  return <FileIcon size={20} className="shrink-0 text-primary" />;
})()}
          <button onClick={() => setPreview(file)} className="min-w-0 flex-1 truncate text-left hover:underline">{file.name}</button>
          {file.name.toLowerCase().endsWith(".zip") && (
            <Button variant="outline" size="sm" onClick={async () => {
              await run(() => api.post("/zip/extract", { fileId: file.id, ...(folderId && { targetFolderId: folderId }) }));
              onExtracted();
            }}>
              Extract
            </Button>
          )}
          <span className="hidden text-sm text-muted-foreground sm:block">{size(Number(file.size))}</span>
          <Button variant="ghost" size="icon" aria-label="Download" onClick={() => download(file)}>
            <Download />
          </Button>
          <ShareButton fileId={file.id} name={file.name} />
            <HistoryButton fileId={file.id} name={file.name} onChanged={() => setVersion((v) => v + 1)} />
          <MoveButton fileId={file.id} name={file.name} onMoved={() => setVersion((v) => v + 1)} />
          <Button variant="ghost" size="icon" aria-label="Rename" onClick={() => rename(file)}>
            <Pencil />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Copy" onClick={() => run(() => api.post(`/files/${file.id}/copy`, folderId ? { folderId } : {}))}>
            <Copy />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Delete" onClick={() => remove(file)}>
            <Trash2 />
          </Button>
        </div>
      ))}
      {preview && <FilePreview key={preview.id} file={preview} onClose={() => setPreview(null)} />}
    </section>
  );
}
