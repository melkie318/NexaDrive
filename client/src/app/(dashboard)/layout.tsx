"use client";

import { HeaderSearch } from "@/components/layout/header-search";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Cloud, HardDrive, LayoutDashboard, LogOut, Share2, Trash2, Users } from "lucide-react";
import { api } from "@/lib/api";
import { tokens, useAuth } from "@/stores/auth-store";
import { Button } from "@/components/ui/button";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, setUser } = useAuth();
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/users/me")
      .then((res) => setUser(res.data.data.user ?? res.data.data))
      .catch(() => {
        if (!tokens.getRefresh()) router.replace("/login");
        else setError("Could not load your account. Check the backend and reload.");
      });
  }, [router, setUser]);

  async function logout() {
    try {
      await api.post("/auth/logout", { refreshToken: tokens.getRefresh() });
    } finally {
      tokens.clear();
      setUser(null);
      router.replace("/login");
    }
  }

  if (!user) return <main className="p-8">{error || "Loading..."}</main>;

  return (
    <div className="min-h-screen md:flex">
      <aside className="flex items-center gap-1 overflow-x-auto bg-[#111c44] p-4 text-blue-100 md:w-60 md:flex-col md:items-stretch">
        <p className="mr-4 flex items-center gap-2 text-lg font-bold text-white md:mb-6">
          <Cloud className="text-[#7da2ff]" /> NexaDrive
        </p>
        <Link href="/dashboard" className={"flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 " + (pathname === "/dashboard" ? "bg-[#3457e6] text-white" : "hover:bg-white/10")}>
          <LayoutDashboard size={18} /> Dashboard
        </Link>
        <Link href="/drive" className={"flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 " + (pathname === "/drive" ? "bg-[#3457e6] text-white" : "hover:bg-white/10")}>
          <HardDrive size={18} /> My Drive
        </Link>
        <Link href="/trash" className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-white/10">
          <Trash2 size={18} /> Trash
        </Link>
        <Link href="/shared" className="flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 hover:bg-white/10">
          <Share2 size={18} /> Shared
        </Link>
        <Link href="/groups" className="flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 hover:bg-white/10">
          <Users size={18} /> Groups
        </Link>
        <Link href="/invitations" className="flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 hover:bg-white/10">
          <Users size={18} /> Invitations
        </Link>
        <Link href="/terminal" className="flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 hover:bg-white/10">
          <span className="font-mono">&gt;_</span> Terminal
        </Link>
      </aside>
      <div className="flex-1">
        <header className="flex items-center justify-end gap-3 border-b bg-white px-6 py-3">
          <HeaderSearch />
          <span className="flex size-9 items-center justify-center rounded-full bg-primary font-semibold text-white">
            {(user.name ?? user.username).charAt(0).toUpperCase()}
          </span>
          <span className="text-sm">{user.email}</span>
          <Button variant="ghost" size="sm" onClick={logout}>
            <LogOut /> Log out
          </Button>
        </header>
        <main className="mx-auto max-w-5xl p-6">{children}</main>
      </div>
    </div>
  );
}
