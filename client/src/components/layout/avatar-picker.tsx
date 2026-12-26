"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { message } from "@/lib/errors";
import { useAuth } from "@/stores/auth-store";
import { Avatar } from "@/components/layout/avatar";

export function AvatarPicker() {
  const { user, setUser } = useAuth();
  const [status, setStatus] = useState("");

  async function upload(file?: File) {
    if (!file || !user) return;
    const form = new FormData();
    form.append("avatar", file);
    setStatus("Uploading...");
    try {
      const res = await api.post("/avatars", form);
      setUser({ ...user, avatar: res.data.data.avatar });
      setStatus("Picture saved");
    } catch (e) {
      setStatus(message(e));
    }
  }

  return (
    <div className="flex items-center gap-4 rounded-xl border bg-white p-5">
      <Avatar className="size-20 text-3xl" />
      <div className="space-y-2">
        <h2 className="font-semibold">Profile picture</h2>
        <input type="file" accept="image/png,image/jpeg,image/webp" aria-label="Profile picture" className="text-sm"
          onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
        {status && <p role="status" className="text-sm">{status}</p>}
      </div>
    </div>
  );
}
