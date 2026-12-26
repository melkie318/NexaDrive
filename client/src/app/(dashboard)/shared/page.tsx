"use client";

import { FileIcon } from "@/components/files/file-icon";

import { onDataChanged } from "@/lib/realtime";

import { SharedFolder } from "@/components/sharing/shared-folder";

import { RoleActions } from "@/components/sharing/role-actions";

import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { FileText, Folder } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { FilePreview, type PreviewFile } from "@/components/files/file-preview";

type Person = { name?: string; email?: string };
type Share = {
  id: string;
  role: string;
  file?: PreviewFile | null;
  folder?: { id: string; name: string } | null;
  createdBy?: Person;
  sharedWith?: Person | null;
};

const message = (e: unknown) => (isAxiosError(e) && e.response?.data?.message) || "Something went wrong";

export default function SharedPage() {
  const [tab, setTab] = useState<"with-me" | "my">("with-me");
  const [shares, setShares] = useState<Share[] | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => onDataChanged(() => setVersion((v) => v + 1)), []);
  const [opened, setOpened] = useState<{ id: string; name: string } | null>(null);
  const [preview, setPreview] = useState<PreviewFile | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/shares/${tab}`)
      .then((res) => {
        const data = res.data.data;
        if (!cancelled) setShares(Array.isArray(data) ? data : (data.shares ?? data.items ?? []));
      })
      .catch((e) => !cancelled && setError(message(e)));
    return () => {
      cancelled = true;
    };
  }, [tab, version]);

  function show(next: "with-me" | "my") {
    if (next === tab) return;
    setShares(null);
    setError("");
    setTab(next);
  }

  async function revoke(share: Share) {
    if (!window.confirm("Remove this person's access?")) return;
    try {
      await api.delete(`/shares/${share.id}`);
      setVersion((v) => v + 1);
    } catch (e) {
      setError(message(e));
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Shared</h1>
      <div className="flex gap-2">
        <Button variant={tab === "with-me" ? "default" : "outline"} onClick={() => show("with-me")}>Shared with me</Button>
        <Button variant={tab === "my" ? "default" : "outline"} onClick={() => show("my")}>Shared by me</Button>
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {!shares && !error && <p>Loading...</p>}
      {shares?.length === 0 && <p>Nothing here yet.</p>}

      {shares?.map((share) => {
        const person = tab === "my" ? share.sharedWith : share.createdBy;
        return (
          <div key={share.id} className="flex items-center gap-3 rounded-xl border bg-white p-3">
            {share.folder ? <Folder className="text-amber-500" /> : <FileIcon file={share.file ?? { name: "" }} />}
            <div className="min-w-0 flex-1">
              {share.file ? (
                <button className="block max-w-full truncate hover:underline" onClick={() => setPreview(share.file!)}>
                  {share.file.name}
                </button>
              ) : (
                <button className="block max-w-full truncate hover:underline" onClick={() => share.folder && setOpened(share.folder)}>
                  {share.folder?.name ?? "Item"}
                </button>
              )}
              <p className="truncate text-sm text-muted-foreground">
                {tab === "my" ? "To" : "From"} {person?.name ?? person?.email ?? "a group"} · {share.role}
              </p>
            </div>
            {tab === "with-me" && share.file && (
              <RoleActions file={share.file} onChanged={() => setVersion((v) => v + 1)} />
            )}
            {tab === "my" && (
              <Button variant="outline" size="sm" onClick={() => revoke(share)}>Remove access</Button>
            )}
          </div>
        );
      })}
      {opened && <SharedFolder key={opened.id} root={opened} onClose={() => setOpened(null)} />}
      {preview && <FilePreview key={preview.id} file={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}
