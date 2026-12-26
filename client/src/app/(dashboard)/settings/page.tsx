"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { list, message } from "@/lib/errors";
import { tokens, useAuth } from "@/stores/auth-store";
import { Button } from "@/components/ui/button";

type Choice = { key: string; title: string; fallback: string; options: [string, string][] };

const sections: { title: string; choices: Choice[] }[] = [
  { title: "Appearance", choices: [
    { key: "theme", title: "Theme", fallback: "light", options: [["light", "Light"], ["dark", "Dark"], ["system", "System"]] },
    { key: "textSize", title: "Text size", fallback: "100%", options: [["100%", "Normal"], ["112.5%", "Large"]] },
  ] },
  { title: "Notifications", choices: [
    { key: "bellBadge", title: "Unread number on the bell", fallback: "on", options: [["on", "Show"], ["off", "Hide"]] },
    { key: "bellSeconds", title: "Check for new ones every (after reload)", fallback: "30", options: [["30", "30 sec"], ["60", "1 min"], ["300", "5 min"]] },
  ] },
];
const shortcuts = [
  ["/", "Jump to search"],
  ["Enter", "Search, submit a form or restore from Trash"],
  ["Esc", "Close a window or menu"],
  ["Delete", "Remove a selected notification or trash item"],
  ["↑ ↓", "Move through menus, trash and terminal history"],
];
const card = "space-y-3 rounded-xl border bg-white p-5";

export default function SettingsPage() {
  const router = useRouter();
  const { user, setUser } = useAuth();
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(sections.flatMap((s) => s.choices).map((c) =>
      [c.key, (typeof window !== "undefined" && localStorage.getItem(c.key)) || c.fallback])));
  const [providers, setProviders] = useState<string[]>([]);
  const [status, setStatus] = useState("");

  useEffect(() => {
    api.get("/users/me/providers")
      .then((r) => setProviders(list(r.data.data, "providers").map((p: any) => p.provider ?? p)))
      .catch(() => {});
  }, []);

  function choose(key: string, value: string) {
    localStorage.setItem(key, value);
    setValues((v) => ({ ...v, [key]: value }));
    window.dispatchEvent(new Event("settings-changed"));
  }

  async function act(action: () => Promise<unknown>, done: string) {
    setStatus("");
    try {
      await action();
      setStatus(done);
    } catch (e) {
      setStatus(message(e));
    }
  }

  async function logout() {
    try {
      await api.post("/auth/logout", { refreshToken: tokens.getRefresh() });
    } finally {
      tokens.clear();
      setUser(null);
      router.replace("/login");
    }
  }

  return (
    <div className="max-w-2xl space-y-5">
      <h1 className="text-2xl font-bold">Settings</h1>
      {status && <p role="status" className={card}>{status}</p>}

      {sections.map((s) => (
        <section key={s.title} className={card}>
          <h2 className="font-semibold">{s.title}</h2>
          {s.choices.map((c) => (
            <div key={c.key} className="flex flex-wrap items-center gap-2">
              <span className="mr-auto text-sm">{c.title}</span>
              {c.options.map(([value, label]) => (
                <Button key={value} size="sm" variant={values[c.key] === value ? "default" : "outline"}
                  aria-pressed={values[c.key] === value} onClick={() => choose(c.key, value)}>
                  {label}
                </Button>
              ))}
            </div>
          ))}
        </section>
      ))}

      <section className={card}>
        <h2 className="font-semibold">Storage</h2>
        {user && <p className="text-sm">{(Number(user.usedStorage) / 1024 ** 2).toFixed(1)} MB of {Math.round(Number(user.storageQuota) / 1024 ** 3)} GB used</p>}
        <div className="flex flex-wrap gap-2">
          <Link href="/plans" className="rounded-lg border px-3 py-1.5 text-sm">Manage plan</Link>
          <Button size="sm" variant="destructive"
            onClick={() => window.confirm("Delete everything in Trash for good?") && act(() => api.delete("/trash/empty/all"), "Trash emptied")}>
            Empty trash
          </Button>
        </div>
      </section>

      <section className={card}>
        <h2 className="font-semibold">Security and privacy</h2>
        {providers.map((p) => (
          <div key={p} className="flex items-center gap-2 text-sm">
            <span className="mr-auto">Connected account: {p}</span>
            <Button size="sm" variant="outline" onClick={() => window.confirm(`Disconnect ${p}?`) && act(async () => {
              await api.delete(`/users/me/providers/${p}`);
              setProviders((all) => all.filter((x) => x !== p));
            }, "Account disconnected")}>Disconnect</Button>
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <Link href="/profile" className="rounded-lg border px-3 py-1.5 text-sm">Change password or email</Link>
          <Link href="/activity" className="rounded-lg border px-3 py-1.5 text-sm">Review account activity</Link>
          <Button size="sm" variant="outline" onClick={logout}>Log out</Button>
        </div>
      </section>

      <section className={card}>
        <h2 className="font-semibold">Keyboard shortcuts</h2>
        {shortcuts.map(([key, text]) => (
          <p key={key} className="flex gap-3 text-sm"><kbd className="w-16 shrink-0 font-mono">{key}</kbd>{text}</p>
        ))}
      </section>
      <p className="text-sm text-muted-foreground">Display choices are saved in this browser.</p>
    </div>
  );
}
