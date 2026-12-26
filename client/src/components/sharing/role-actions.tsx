"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { message } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { ShareButton } from "@/components/sharing/share-button";

// Shows only what the backend says this user may do with the file
export function RoleActions({ file, onChanged }: { file: { id: string; name: string }; onChanged: () => void }) {
  const [can, setCan] = useState<Record<string, boolean>>({});

  useEffect(() => {
    api
      .get(`/permissions/file/${file.id}/me`)
      .then((r) => setCan(r.data.data.permissions ?? r.data.data))
      .catch(() => {});
  }, [file.id]);

  async function rename() {
    const name = window.prompt("New name", file.name)?.trim();
    if (!name || name === file.name) return;
    try {
      await api.patch(`/files/${file.id}`, { name });
      onChanged();
    } catch (e) {
      window.alert(message(e));
    }
  }

  return (
    <>
      {can.canRename && <Button variant="outline" size="sm" onClick={rename}>Rename</Button>}
      {can.canShare && <ShareButton fileId={file.id} name={file.name} />}
    </>
  );
}
