"use client";

import { useEffect } from "react";
import { Moon, Sun } from "lucide-react";

// Applies the saved theme and text size on every page
function apply() {
  const theme = localStorage.getItem("theme");
  const dark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.fontSize = localStorage.getItem("textSize") ?? "";
}

export function ThemeToggle() {
  useEffect(() => {
    apply();
    const system = window.matchMedia("(prefers-color-scheme: dark)");
    system.addEventListener("change", apply);
    window.addEventListener("settings-changed", apply);
    return () => {
      system.removeEventListener("change", apply);
      window.removeEventListener("settings-changed", apply);
    };
  }, []);

  function toggle() {
    const dark = document.documentElement.classList.contains("dark");
    localStorage.setItem("theme", dark ? "light" : "dark");
    apply();
  }

  return (
    <button onClick={toggle} aria-label="Toggle dark mode" className="fixed bottom-4 right-4 z-20 rounded-full border bg-white p-3 shadow-lg">
      <Moon size={18} className="dark:hidden" />
      <Sun size={18} className="hidden dark:block" />
    </button>
  );
}
