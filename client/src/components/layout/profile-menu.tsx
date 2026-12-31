"use client";

import { Avatar } from "@/components/layout/avatar";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useAuth } from "@/stores/auth-store";

const size = (b: number) => (b >= 1024 ** 3 ? `${(b / 1024 ** 3).toFixed(2)} GB` : `${(b / 1024 ** 2).toFixed(1)} MB`);
const item = "block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-primary/10 focus:bg-primary/10";
const links = [
  { href: "/profile", label: "Profile" },
  { href: "/settings", label: "Settings" },
];

export function ProfileMenu({ onLogout }: { onLogout: () => void }) {
  const user = useAuth((s) => s.user);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  // Close when clicking anywhere else
  useEffect(() => {
    const outside = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, []);

  if (!user) return null;

  // Esc closes, Up and Down move through the menu
  function onKey(e: KeyboardEvent) {
    if (e.key === "Escape") {
      setOpen(false);
      box.current?.querySelector("button")?.focus();
      return;
    }
    if (!open || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
    e.preventDefault();
    const items = Array.from(box.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? []);
    const at = items.indexOf(document.activeElement as HTMLElement);
    const step = e.key === "ArrowDown" ? 1 : -1;
    items[at < 0 ? 0 : (at + step + items.length) % items.length]?.focus();
  }

  return (
    <div ref={box} onKeyDown={onKey} className="relative shrink-0">
      <button onClick={() => setOpen(!open)} aria-label="Profile menu" aria-expanded={open}
        className="rounded-full">
        <Avatar />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-30 mt-2 w-64 rounded-xl border bg-white p-2 shadow-xl">
          <div className="border-b px-3 pb-2">
            <p className="truncate font-semibold">{user.name ?? user.username}</p>
            <p className="truncate text-sm text-muted-foreground">@{user.username}</p>
            <p className="truncate text-sm text-muted-foreground">{user.email}</p>
            <p className="mt-1 text-xs">{size(Number(user.usedStorage))} of {size(Number(user.storageQuota))} used</p>
          </div>
          {links.map((l) => (
            <Link key={l.href} href={l.href} role="menuitem" className={item} onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
          <button role="menuitem" className={item + " border-t text-destructive"} onClick={onLogout}>Log out</button>
        </div>
      )}
    </div>
  );
}
