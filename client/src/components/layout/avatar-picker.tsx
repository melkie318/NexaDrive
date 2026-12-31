"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, ImageIcon } from "lucide-react";
import { api } from "@/lib/api";
import { message } from "@/lib/errors";
import { useAuth } from "@/stores/auth-store";
import { Avatar } from "@/components/layout/avatar";
import { Button } from "@/components/ui/button";

export function AvatarPicker() {
  const { user, setUser } = useAuth();
  const [status, setStatus] = useState("");
  const [menu, setMenu] = useState(false);
  const gallery = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);

  function stop() {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }
  useEffect(() => stop, []); // turn the camera off when leaving the page

  async function upload(file?: Blob) {
    if (!file || !user) return;
    if (file.size > 10 * 1024 * 1024) return setStatus("The picture must be under 10 MB");
    const form = new FormData();
    form.append("avatar", await shrink(file).catch(() => file), "photo.jpg");
    setStatus("Uploading...");
    try {
      const res = await api.post("/avatars", form);
      setUser({ ...user, avatar: res.data.data.avatar });
      setStatus("Picture saved");
    } catch (e) {
      setStatus(message(e));
    }
  }

  async function openCamera() {
    setStatus("");
    try {
      const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
      stream.current = media;
      dialog.current?.showModal();
      if (video.current) video.current.srcObject = media;
    } catch {
      setStatus("Camera not available. Allow camera access, or choose from the gallery.");
    }
  }

  function capture() {
    const v = video.current;
    if (!v?.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    canvas.getContext("2d")?.drawImage(v, 0, 0);
    canvas.toBlob((blob) => upload(blob ?? undefined), "image/jpeg", 0.92);
    dialog.current?.close();
  }

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl border bg-white p-5">
      <div className="relative" onKeyDown={(e) => e.key === "Escape" && setMenu(false)}>
        <button type="button" onClick={() => setMenu(!menu)} aria-label="Change profile picture" aria-expanded={menu} className="relative block rounded-full">
          <Avatar className="size-24 text-3xl" />
          <span className="absolute bottom-0 right-0 rounded-full border bg-white p-1.5 shadow"><Camera size={16} /></span>
        </button>
        {menu && (
          <>
            <div className="fixed inset-0 z-20" onClick={() => setMenu(false)} />
            <div className="absolute left-0 top-full z-30 mt-2 w-52 rounded-xl border bg-white p-1 shadow-xl">
              <button type="button" autoFocus className="flex w-full items-center gap-2 rounded-lg p-2 text-sm hover:bg-primary/10"
                onClick={() => { setMenu(false); openCamera(); }}>
                <Camera size={16} /> Take photo
              </button>
              <button type="button" className="flex w-full items-center gap-2 rounded-lg p-2 text-sm hover:bg-primary/10"
                onClick={() => { setMenu(false); gallery.current?.click(); }}>
                <ImageIcon size={16} /> Choose from gallery
              </button>
            </div>
          </>
        )}
      </div>
      <div className="space-y-2">
        <h2 className="font-semibold">Profile picture</h2>
        <p className="text-xs text-muted-foreground">PNG, JPG or WEBP, up to 10 MB</p>
        {status && <p role="status" className="text-sm">{status}</p>}
      </div>
      <input ref={gallery} type="file" accept="image/png,image/jpeg,image/webp" className="hidden"
        onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
      <dialog ref={dialog} onClose={stop} className="m-auto w-[min(30rem,95vw)] rounded-2xl border bg-white p-4 text-foreground backdrop:bg-black/70">
        <video ref={video} autoPlay playsInline muted className="w-full -scale-x-100 rounded-xl bg-black" />
        <div className="mt-3 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => dialog.current?.close()}>Cancel</Button>
          <Button type="button" autoFocus onClick={capture}>Capture</Button>
        </div>
      </dialog>
    </div>
  );
}

// Crop to a square and resize to 384 pixels
async function shrink(file: Blob): Promise<Blob> {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 384;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "white";
  context.fillRect(0, 0, 384, 384);
  context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 384, 384);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject()), "image/jpeg", 0.85));
}
