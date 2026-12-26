"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useSearch } from "@/stores/search-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function HeaderSearch() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const { query, setQuery, submit } = useSearch();
  const open = () => window.location.pathname !== "/search" && router.push("/search");

  // The "/" key jumps to the search box
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      if (e.key !== "/" || target.closest("input, textarea, select, dialog")) return;
      e.preventDefault();
      input.current?.focus();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <form role="search" className="mr-auto flex w-full max-w-md gap-2"
      onSubmit={(e) => { e.preventDefault(); if (query.trim()) { submit(); open(); } }}>
      <Input ref={input} aria-label="Search files and folders" placeholder="Search...  ( / )" value={query}
        onChange={(e) => { setQuery(e.target.value); open(); }}
        onKeyDown={(e) => { if (e.key === "Escape") setQuery(""); }} />
      <Button type="submit" variant="outline" size="icon" aria-label="Search">
        <Search />
      </Button>
    </form>
  );
}
