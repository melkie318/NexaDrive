"use client";

import { useAuth } from "@/stores/auth-store";

export function Avatar({ className = "size-9" }: { className?: string }) {
  const user = useAuth((s) => s.user);
  if (!user) return null;
  return user.avatar ? (
    <img src={user.avatar} alt="Profile picture" className={"aspect-square shrink-0 rounded-full object-cover " + className} />
  ) : (
    <span className={"flex items-center justify-center rounded-full bg-primary font-semibold text-white " + className}>
      {(user.name ?? user.username).charAt(0).toUpperCase()}
    </span>
  );
}
