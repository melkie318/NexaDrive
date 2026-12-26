"use client";

import { useRef, useState } from "react";
import { Folder, FolderInput } from "lucide-react";
import { api } from "@/lib/api";
import { list, message } from "@/lib/errors";
import { Button } from "@/components/ui/button";

type Item = { id: string; name: string; parentId?: string | null };

export function MoveButton({ fileId, name, onMoved }: { fileId: string; name: string; onMoved: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [path, setPath] = useState<Item[]>([]);
  const [folders, setFolders] = useState<Item[]>([]);
  const [status, setStatus] = useState("");
  const current = path.at(-1)?.id ?? null;

  async function show(next: Item[]) {
    const id = next.at(-1)?.id ?? null;
    setPath(next);
    setFolders([]);
    setStatus("");
    try {
      const res = await api.get("/folders", { params: id ? { parentId: id } : {} });
      setFolders(list(res.data.data, "folders").filter((f) => (f.parentId ?? null) === id));
    } catch (e) {
      setStatus(message(e));
    }
  }

  async function moveHere() {
    try {
      await api.patch(`/files/${fileId}/move`, { folderId: current });
      dialog.current?.close();
      onMoved();
    } catch (e) {
      setStatus(message(e));
    }
  }

  return (
    <>
      <Button variant="ghost" size="icon" aria-label="Move" onClick={() => { dialog.current?.showModal(); show([]); }}>
        <FolderInput />
      </Button>
      <dialog ref={dialog} className="m-auto w-[min(24rem,95vw)] rounded-2xl border bg-white p-4 text-left text-foreground backdrop:bg-black/60">
        <h2 className="truncate font-semibold">Move “{name}”</h2>
        <div className="my-2 flex flex-wrap gap-1 text-sm">
          <button onClick={() => show([])} className="underline">My Drive</button>
          {path.map((f, i) => (
            <button key={f.id} onClick={() => show(path.slice(0, i + 1))} className="underline">/ {f.name}</button>
          ))}
        </div>
        <div className="max-h-60 space-y-1 overflow-auto">
          {folders.map((f) => (
            <button key={f.id} onClick={() => show([...path, f])} className="flex w-full items-center gap-2 rounded-lg border p-2">
              <Folder className="text-amber-500" /> {f.name}
            </button>
          ))}
        </div>
        {status && <p role="alert" className="text-sm text-destructive">{status}</p>}
        <div className="mt-3 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => dialog.current?.close()}>Cancel</Button>
          <Button onClick={moveHere}>Move here</Button>
        </div>
      </dialog>
    </>
  );
}
