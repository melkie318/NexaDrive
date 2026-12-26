"use client";

import { onDataChanged } from "@/lib/realtime";

import { useRouter } from "next/navigation";
import { FilePreview, type PreviewFile } from "@/components/files/file-preview";

import Link from "next/link";

import { useEffect, useState, type KeyboardEvent } from "react";
import { api } from "@/lib/api";
import { list, message } from "@/lib/errors";
import { Button } from "@/components/ui/button";

export default function NotificationsPage() {
  const [items, setItems] = useState<any[] | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => onDataChanged(() => setVersion((v) => v + 1)), []);
  const [preview, setPreview] = useState<PreviewFile | null>(null);
  const router = useRouter();

  useEffect(() => {
    api
      .get("/notifications")
      .then((r) => setItems(list(r.data.data, "notifications")))
      .catch((e) => setError(message(e)));
  }, [version]);

  async function run(action: () => Promise<unknown>) {
    setError("");
    try {
      await action();
      setVersion((v) => v + 1);
      window.dispatchEvent(new Event("notifications-changed"));
    } catch (e) {
      setError(message(e));
    }
  }

  const read = (id: string) => run(() => api.patch(`/notifications/${id}/read`));
  const remove = (id: string) => run(() => api.delete(`/notifications/${id}`));

  // Open the shared file named in the message
  async function openItem(n: any) {
    if (!n.isRead) read(n.id);
    if (n.type === "INVITATION") return router.push("/invitations");
    if (n.type !== "SHARE") return;
    try {
      const data = (await api.get("/shares/with-me")).data.data;
      const share = list(data, "shares").find((s: any) => s.file && n.message.includes('"' + s.file.name + '"'));
      if (share) setPreview(share.file);
      else router.push("/shared");
    } catch (e) {
      setError(message(e));
    }
  }

  function onKey(e: KeyboardEvent, id: string) {
    if (e.target !== e.currentTarget) return;
    const found = items?.find((x) => x.id === id);
    if (e.key === "Enter" && found) openItem(found);
    if (e.key === "Delete") remove(id);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-2xl font-bold">Notifications</h1>
        <Button variant="outline" onClick={() => run(() => api.patch("/notifications/read-all"))}>Mark all read</Button>
        <Button variant="outline" onClick={() => run(() => api.delete("/notifications/read"))}>Delete read</Button>
      </div>
      <p className="text-sm text-muted-foreground">Select one, then press Enter to mark it read or Delete to remove it.</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {!items && !error && <p>Loading...</p>}
      {items?.length === 0 && <p>No notifications.</p>}
      {preview && <FilePreview key={preview.id} file={preview} onClose={() => setPreview(null)} />}
      {items?.map((n) => (
        <div key={n.id} tabIndex={0} onKeyDown={(e) => onKey(e, n.id)}
          className="flex items-center gap-3 rounded-xl border bg-white p-3 focus:ring-2 focus:ring-primary">
          <Link href={n.type === "INVITATION" ? "/invitations" : n.type === "SHARE" ? "/shared" : "/notifications"}
            onClick={(e) => { e.preventDefault(); openItem(n); }} className="min-w-0 flex-1 hover:underline">
            <p className={n.isRead ? "" : "font-bold"}>{n.title}</p>
            <p className="text-sm text-muted-foreground">{n.message} · {new Date(n.createdAt).toLocaleString()}</p>
          </Link>
          {!n.isRead && <Button size="sm" onClick={() => read(n.id)}>Mark read</Button>}
          <Button size="sm" variant="ghost" onClick={() => remove(n.id)}>Delete</Button>
        </div>
      ))}
    </div>
  );
}
