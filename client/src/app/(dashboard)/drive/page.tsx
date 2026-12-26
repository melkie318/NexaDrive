"use client";

import { onDataChanged } from "@/lib/realtime";

import { downloadZip } from "@/lib/zip";

import { ShareButton } from "@/components/sharing/share-button";

import { FilesSection } from "@/components/files/files-section";

import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { ChevronRight, Folder, FolderInput, FolderPlus, LayoutGrid, List, Pencil, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";

type FolderItem = { id: string; name: string; parentId: string | null };

const message = (error: unknown) =>
  (isAxiosError(error) && error.response?.data?.message) || "Something went wrong";

export default function DrivePage() {
  const [path, setPath] = useState<FolderItem[]>([]);
  const [folders, setFolders] = useState<FolderItem[] | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => onDataChanged(() => setVersion((v) => v + 1)), []);
  const [grid, setGrid] = useState(() => typeof window === "undefined" || localStorage.getItem("driveView") !== "list");
  const [ascending, setAscending] = useState(() => typeof window === "undefined" || localStorage.getItem("driveSort") !== "za");
  const [moving, setMoving] = useState<FolderItem | null>(null);
  const [filesVersion, setFilesVersion] = useState(0);
  const current = path.at(-1)?.id ?? null;

  useEffect(() => {
    let cancelled = false;
    api
      .get("/folders", { params: current ? { parentId: current } : {} })
      .then((res) => {
        const data = res.data.data;
        const list: FolderItem[] = Array.isArray(data) ? data : (data.folders ?? data.items ?? []);
        if (!cancelled) setFolders(list.filter((f) => (f.parentId ?? null) === current));
      })
      .catch((e) => !cancelled && setError(message(e)));
    return () => {
      cancelled = true;
    };
  }, [current, version]);

  function go(next: FolderItem[]) {
    if ((next.at(-1)?.id ?? null) === current) return;
    setFolders(null);
    setError("");
    setPath(next);
  }

  async function run(action: () => Promise<unknown>) {
    setError("");
    try {
      await action();
      setVersion((v) => v + 1);
    } catch (e) {
      setError(message(e));
    }
  }

  function create() {
    const name = window.prompt("Folder name")?.trim();
    if (name) run(() => api.post("/folders", { name, ...(current && { parentId: current }) }));
  }

  function rename(folder: FolderItem) {
    const name = window.prompt("New name", folder.name)?.trim();
    if (name && name !== folder.name) run(() => api.patch(`/folders/${folder.id}`, { name }));
  }

  function remove(folder: FolderItem) {
    if (window.confirm(`Move "${folder.name}" to trash?`)) {
      run(() => api.delete(`/folders/${folder.id}`));
    }
  }

  async function dropOnFolder(e: React.DragEvent, folderId: string | null) {
    e.preventDefault();
    const fileId = e.dataTransfer.getData("fileId");
    const dropped = Array.from(e.dataTransfer.files);
    await run(async () => {
      if (fileId) await api.patch("/files/" + fileId + "/move", { folderId });
      for (const file of dropped) {
        const form = new FormData();
        if (folderId) form.append("folderId", folderId);
        form.append("file", file);
        await api.post("/files/upload", form);
      }
    });
    setFilesVersion((v) => v + 1);
  }

  function moveHere() {
    const folder = moving!;
    run(async () => {
      await api.patch(`/folders/${folder.id}/move`, { parentId: current });
      setMoving(null);
    });
  }

  // A folder cannot go into itself, its own subfolders, or where it already is
  const blocked =
    !!moving && (path.some((f) => f.id === moving.id) || (moving.parentId ?? null) === current);
  const sorted = folders && [...folders].sort((a, b) => (ascending ? 1 : -1) * a.name.localeCompare(b.name));

  return (
    <div className="space-y-5">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm">
        <button onDragOver={(e) => e.preventDefault()} onDrop={(e) => dropOnFolder(e, null)} onClick={() => go([])} className="font-semibold hover:underline">My Drive</button>
        {path.map((folder, i) => (
          <span key={folder.id} className="flex items-center gap-1">
            <ChevronRight size={14} />
            <button onDragOver={(e) => e.preventDefault()} onDrop={(e) => dropOnFolder(e, folder.id)} onClick={() => go(path.slice(0, i + 1))} className="hover:underline">{folder.name}</button>
          </span>
        ))}
      </nav>

      <div className="flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-2xl font-bold">{path.at(-1)?.name ?? "My Drive"}</h1>
        <Button variant="outline" onClick={() => setAscending(!ascending)}>
          {ascending ? "A to Z" : "Z to A"}
        </Button>
        <Button variant="outline" size="icon" aria-label="Change view" onClick={() => setGrid(!grid)}>
          {grid ? <List /> : <LayoutGrid />}
        </Button>
        <Button onClick={create}>
          <FolderPlus /> New folder
        </Button>
      </div>

      {moving && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-white p-3 text-sm">
          <span className="mr-auto">Moving “{moving.name}”. Open the destination folder.</span>
          <Button size="sm" disabled={blocked} onClick={moveHere}>Move here</Button>
          <Button size="sm" variant="ghost" onClick={() => setMoving(null)}>Cancel</Button>
        </div>
      )}

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {!sorted && !error && <p>Loading...</p>}
      {sorted?.length === 0 && (
        <p className="rounded-xl border border-dashed bg-white p-10 text-center text-muted-foreground">
          No folders here yet.
        </p>
      )}

      <div className={grid ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-3" : "space-y-2"}>
        {sorted?.map((folder) => (
          <div key={folder.id} onDragOver={(e) => e.preventDefault()} onDrop={(e) => dropOnFolder(e, folder.id)} className="mobile-row flex items-center rounded-xl border bg-white p-2 hover:shadow-md">
            <button onClick={() => go([...path, folder])} className="flex min-w-0 flex-1 items-center gap-3 p-2">
              <Folder className="shrink-0 fill-amber-300 text-amber-500" />
              <span className="truncate font-medium">{folder.name}</span>
            </button>
            <ShareButton folderId={folder.id} name={folder.name} />
            <Button variant="outline" size="sm" onClick={() => downloadZip("/zip/folder", { folderId: folder.id }, folder.name)}>
              ZIP
            </Button>
            <Button variant="ghost" size="icon" aria-label="Rename" onClick={() => rename(folder)}>
              <Pencil />
            </Button>
            <Button variant="ghost" size="icon" aria-label="Move" onClick={() => setMoving(folder)}>
              <FolderInput />
            </Button>
            <Button variant="ghost" size="icon" aria-label="Delete" onClick={() => remove(folder)}>
              <Trash2 />
            </Button>
          </div>
        ))}
      </div>

      <FilesSection onExtracted={() => setVersion((v) => v + 1)} key={(current ?? "root") + filesVersion} folderId={current} />
    </div>
  );
}
