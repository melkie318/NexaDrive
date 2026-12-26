"use client";

import { FileIcon } from "@/components/files/file-icon";

import { onDataChanged } from "@/lib/realtime";

import { useEffect, useState, type KeyboardEvent } from "react";
import { isAxiosError } from "axios";
import { FileText, Folder, RotateCcw, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";

type Item = { id: string; name: string; folder: boolean; deletedAt?: string };

const message = (e: unknown) => (isAxiosError(e) && e.response?.data?.message) || "Something went wrong";

function collect(value: any, found: Item[] = []): Item[] {
  if (!value || typeof value !== "object") return found;
  if (value.id && (value.deletedAt || value.originalPath)) {
    found.push({
      id: value.id,
      name: value.file?.name ?? value.folder?.name ?? value.name ?? value.originalPath?.split("/").pop() ?? "Unnamed",
      folder: Boolean(value.folder || value.folderId),
      deletedAt: value.deletedAt,
    });
  } else Object.values(value).forEach((v) => collect(v, found));
  return found;
}

export default function TrashPage() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);
  useEffect(() => onDataChanged(() => setVersion((v) => v + 1)), []);

  useEffect(() => {
    let cancelled = false;
    api
      .get("/trash")
      .then((res) => !cancelled && setItems(collect(res.data.data)))
      .catch((e) => !cancelled && setError(message(e)));
    return () => {
      cancelled = true;
    };
  }, [version]);

  async function run(action: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(message(e));
    }
    setBusy(false);
    setVersion((v) => v + 1);
  }

  const restore = (item: Item) => run(() => api.post(`/trash/${item.id}/restore`));

  function destroy(item: Item) {
    if (window.confirm(`Permanently delete "${item.name}"? This cannot be undone.`)) {
      run(() => api.delete(`/trash/${item.id}`));
    }
  }

  function empty() {
    if (window.confirm("Empty the trash? Everything in it is deleted for good.")) {
      run(() => api.delete("/trash/empty/all"));
    }
  }

  // Up and Down move between rows, Enter restores, Delete removes for good
  function onKey(e: KeyboardEvent<HTMLDivElement>, item: Item) {
    if (e.target !== e.currentTarget) return;
    const row = e.currentTarget;
    if (e.key === "Enter") restore(item);
    else if (e.key === "Delete") destroy(item);
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = e.key === "ArrowDown" ? row.nextElementSibling : row.previousElementSibling;
      (next as HTMLElement | null)?.focus();
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <h1 className="mr-auto text-2xl font-bold">Trash</h1>
        <Button variant="destructive" disabled={!items?.length || busy} onClick={empty}>
          <Trash2 /> Empty trash
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        Select a row, then press Enter to restore or Delete to remove it for good.
      </p>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {!items && !error && <p>Loading...</p>}
      {items?.length === 0 && (
        <p className="rounded-xl border border-dashed bg-white p-10 text-center">Trash is empty.</p>
      )}

      <div className="space-y-2">
        {items?.map((item) => (
          <div
            key={item.id}
            tabIndex={0}
            onKeyDown={(e) => onKey(e, item)}
            className="mobile-row flex items-center gap-3 rounded-xl border bg-white p-3 focus:ring-2 focus:ring-primary"
          >
            {item.folder ? <Folder className="text-amber-500" /> : <FileIcon file={item} />}
            <span className="min-w-0 flex-1 truncate">{item.name}</span>
            <span className="hidden text-sm text-muted-foreground sm:block">
              {item.deletedAt && new Date(item.deletedAt).toLocaleDateString()}
            </span>
            <Button variant="outline" size="sm" disabled={busy} onClick={() => restore(item)}>
              <RotateCcw /> Restore
            </Button>
            <Button variant="ghost" size="icon" aria-label="Delete forever" disabled={busy} onClick={() => destroy(item)}>
              <Trash2 />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
