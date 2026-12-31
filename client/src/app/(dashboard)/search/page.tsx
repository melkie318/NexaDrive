"use client";

import { FileIcon } from "@/components/files/file-icon";

import { useSearch } from "@/stores/search-store";

import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { FileText, Folder } from "lucide-react";
import { api } from "@/lib/api";
import { FilePreview, type PreviewFile } from "@/components/files/file-preview";

type FolderItem = { id: string; name: string };
type Results = { files: PreviewFile[]; folders: FolderItem[] };

const toList = (value: any) => (Array.isArray(value) ? value : (value?.items ?? value?.data ?? []));

const types: Record<string, (mime: string) => boolean> = {
  all: () => true,
  images: (m) => m.startsWith("image/"),
  videos: (m) => m.startsWith("video/"),
  documents: (m) => m.startsWith("text/") || /pdf|word|sheet|presentation/.test(m),
};

export default function SearchPage() {
  const { query, submitted, instant } = useSearch();
  const [type, setType] = useState("all");
  const [sort, setSort] = useState("name");
  const [results, setResults] = useState<Results | null>(null);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<PreviewFile | null>(null);

  useEffect(() => {
    const q = query.trim();
    if (!q) return;
    let cancelled = false;
    // Wait until typing pauses before calling the server
    const timer = setTimeout(() => {
      if (instant) setResults(null);
      api
        .get("/search", { params: { query: q } })
        .then((res) => {
          if (cancelled) return;
          const found = new Map<string, any>();
          const collect = (value: any) => {
            if (!value || typeof value !== "object") return;
            if (value.id && value.name) found.set(value.id, value);
            else Object.values(value).forEach(collect);
          };
          collect(res.data);
          const all = [...found.values()];
          const isFile = (x: any) => x.mimeType !== undefined || x.size !== undefined;
          setResults({ files: all.filter(isFile), folders: all.filter((x) => !isFile(x)) });
          setError("");
        })
        .catch((e) => {
          if (!cancelled) setError((isAxiosError(e) && e.response?.data?.message) || "Search failed");
        });
    }, instant ? 0 : 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, submitted, instant]);

  const files = (results?.files ?? [])
    .filter((f) => types[type](f.mimeType ?? ""))
    .sort((a, b) => {
      if (sort === "size") return Number(b.size) - Number(a.size);
      if (sort === "date") return (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "");
      return a.name.localeCompare(b.name);
    });
  const folders = type === "all" ? (results?.folders ?? []) : [];
  const select = "rounded-lg border bg-white px-3 py-2 text-sm";

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{query.trim() && results ? `${files.length + folders.length} found for “${query.trim()}”` : "Search"}</h1>
      <div className="flex gap-2">
        <select aria-label="File type" className={select} value={type} onChange={(e) => setType(e.target.value)}>
          <option value="all">All types</option>
          <option value="documents">Documents</option>
          <option value="images">Images</option>
          <option value="videos">Videos</option>
        </select>
        <select aria-label="Sort by" className={select} value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="name">Name</option>
          <option value="date">Newest</option>
          <option value="size">Largest</option>
        </select>
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {query.trim() && !results && !error && <p>Searching...</p>}
      {results && !files.length && !folders.length && <p>No results found.</p>}

      {folders.map((folder) => (
        <div key={folder.id} className="flex items-center gap-3 rounded-xl border bg-white p-3">
          <Folder className="text-amber-500" /> {folder.name}
        </div>
      ))}
      {files.map((file) => (
        <button key={file.id} onClick={() => setPreview(file)} className="flex w-full items-center gap-3 rounded-xl border bg-white p-3 text-left">
          <FileIcon file={file} />
          <span className="truncate">{file.name}</span>
        </button>
      ))}
      {preview && <FilePreview key={preview.id} file={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}
