"use client";

import { useRef, useState, type FormEvent } from "react";
import { Share2 } from "lucide-react";
import { api } from "@/lib/api";
import { list, message } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ShareButton({ fileId, folderId, name }: { fileId?: string; folderId?: string; name: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [groups, setGroups] = useState<any[]>([]);
  const [groupId, setGroupId] = useState("");

  function open() {
    setStatus("");
    dialog.current?.showModal();
    api.get("/groups").then((r) => setGroups(list(r.data.data, "groups"))).catch(() => {});
  }

  async function share(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const email = data.get("email");
    const role = data.get("role");
    setBusy(true);
    setStatus("");
    try {
      if (groupId) await api.post("/shares/group", { fileId, folderId, targetGroupId: groupId, role });
      else if (data.get("invite")) await api.post("/invitations", { fileId, folderId, inviteeEmail: email, role });
      else await api.post("/shares/direct", { fileId, folderId, targetEmail: email, role });
      setStatus("Done");
    } catch (error) {
      setStatus(message(error));
    }
    setBusy(false);
  }

  const select = "w-full rounded-lg border bg-white p-2 text-sm";

  return (
    <>
      <Button variant="ghost" size="icon" aria-label="Share" onClick={open}>
        <Share2 />
      </Button>
      <dialog ref={dialog} className="m-auto w-[min(26rem,95vw)] rounded-2xl border bg-white p-5 text-left text-foreground backdrop:bg-black/60">
        <form onSubmit={share} className="space-y-3">
          <h2 className="truncate font-semibold">Share “{name}”</h2>
          <select aria-label="Share with" className={select} value={groupId} onChange={(e) => setGroupId(e.target.value)}>
            <option value="">A person (by email)</option>
            {groups.map((g) => <option key={g.id} value={g.id}>Group: {g.name}</option>)}
          </select>
          {!groupId && (
            <>
              <Input name="email" type="email" required placeholder="Their email" aria-label="Email" />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="invite" /> Send as invitation (they must accept)
              </label>
            </>
          )}
          <select name="role" aria-label="Role" className={select}>
            <option value="VIEWER">Viewer</option>
            <option value="CONTRIBUTOR">Contributor</option>
            <option value="EDITOR">Editor</option>
            <option value="MANAGER">Manager</option>
          </select>
          {status && <p role="status" className="text-sm">{status}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => dialog.current?.close()}>Close</Button>
            <Button type="submit" disabled={busy}>{busy ? "Sharing..." : "Share"}</Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
