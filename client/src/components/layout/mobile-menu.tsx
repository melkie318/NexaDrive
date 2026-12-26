"use client";

import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";

export function MobileMenu() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.body.classList.toggle("nav-open", open);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    // Close after choosing a page
    const onClick = (e: MouseEvent) => (e.target as HTMLElement).closest(".app-aside a") && setOpen(false);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
      document.body.classList.remove("nav-open");
    };
  }, [open]);

  return (
    <>
      <button type="button" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open} className="rounded-lg p-2 md:hidden">
        {open ? <X /> : <Menu />}
      </button>
      {open && <div onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-black/50 md:hidden" />}
    </>
  );
}
