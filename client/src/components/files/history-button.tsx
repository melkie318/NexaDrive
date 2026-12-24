"use client";

import { useRef, useState, type FormEvent } from "react";
import { History } from "lucide-react";
import { api } from "@/lib/api";
import { list, message } from "@/lib/errors";
import { Button } from "@/components/ui/button";

export function HistoryButton({ fileId, name, onChanged }: { fileId: string; name: string; onChanged: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [versions, setVersions] = useState<any[] | null>(null);
  const [current, setCurrent] = useState<number>();
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const base = `/files/${fileId}/history`;

  async function load() {
    const data = (await api.get(base)).data.data;
    setVersions(list(data, "versions"));
    setCurrent(data.currentVer ?? data.file?.currentVer);
  }

  function open() {
    setStatus("");
    setVersions(null);
    dialog.current?.showModal();
    load().catch((e) => setStatus(message(e)));
  }

  async function change(action: () => Promise<unknown>) {
    setBusy(true);
    setStatus("");
    try {
      await action();
      await load();
      onChanged();
    } catch (e) {
      setStatus(message(e));
    }
    setBusy(false);
  }

  function upload(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    change(async () => {
      const body = new FormData(form);
      form.reset();
      await api.post(base, body);
    });
  }

  async function download(v: any) {
    try {
      const res = await api.get(`${base}/${v.id}/download`, { responseType: "blob" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(res.data);
      link.download = `v${v.versionNum}-${name}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch {
      setStatus("Could not download that version");
    }
  }

  return (
    <>
      <Button variant="ghost" size="icon" aria-label="Version history" onClick={open}>
        <History />
      </Button>
      <dialog ref={dialog} className="m-auto w-[min(32rem,95vw)] rounded-2xl border bg-white p-5 text-left text-foreground backdrop:bg-black/60">
        <div className="space-y-3">
          <h2 className="truncate font-semibold">History of “{name}”</h2>
          <form onSubmit={upload} className="flex flex-wrap gap-2 rounded-lg border-2 border-dashed p-3"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const dropped = e.dataTransfer.files[0];
              if (!dropped || busy) return;
              const body = new FormData();
              body.append("file", dropped);
              change(() => api.post(base, body));
            }}>
            <p className="w-full text-sm">Drag the changed file here, or choose it:</p>
            <input type="file" name="file" required aria-label="New version" onChange={(e) => e.target.form?.requestSubmit()} className="min-w-0 flex-1 text-sm" />
            {busy && <span className="text-sm">Working...</span>}
          </form>
          {status && <p role="alert" className="text-sm text-destructive">{status}</p>}
          {!versions && !status && <p>Loading...</p>}
          {versions?.map((v) => {
            const isCurrent = v.isCurrent ?? v.versionNum === current;
            return (
              <div key={v.id} className="flex items-center gap-2 border-t pt-2 text-sm">
                <span className="flex-1">
                  Version {v.versionNum}{isCurrent && " (current)"} · {new Date(v.createdAt).toLocaleString()}
                </span>
                <Button variant="ghost" size="sm" onClick={() => download(v)}>Download</Button>
                {!isCurrent && (
                  <Button variant="outline" size="sm" disabled={busy}
                    onClick={() => window.confirm(`Restore version ${v.versionNum}?`) && change(() => api.post(`${base}/${v.id}/restore`))}>
                    Restore
                  </Button>
                )}
              </div>
            );
          })}
          <div className="text-right">
            <Button variant="ghost" onClick={() => dialog.current?.close()}>Close</Button>
          </div>
        </div>
      </dialog>
    </>
  );
}
