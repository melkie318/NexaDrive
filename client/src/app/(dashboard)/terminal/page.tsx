"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { api } from "@/lib/api";
import { message } from "@/lib/errors";
import { downloadZip } from "@/lib/zip";

export default function TerminalPage() {
  const [lines, setLines] = useState<string[]>(['Type "help" to see the commands.']);
  const [input, setInput] = useState("");
  const [cwd, setCwd] = useState("/");
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [position, setPosition] = useState(0);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [lines]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const command = input.trim();
    if (!command || busy) return;
    setInput("");
    setPosition(history.length + 1);
    setHistory((h) => [...h, command]);
    if (command === "clear") return setLines([]);
    setLines((l) => [...l, `${cwd} $ ${command}`]);
    setBusy(true);
    try {
      const data = (await api.post("/cli/exec", { command, cwd })).data.data;
      if (data.cwd) setCwd(data.cwd);
      if (data.output) setLines((l) => [...l, data.output]);
      if (data.download) await downloadZip(data.download.url, data.download.body, data.download.name);
    } catch (error) {
      setLines((l) => [...l, `Error: ${message(error)}`]);
    }
    setBusy(false);
  }

  // Up and Down recall earlier commands, Esc clears the line
  function onKey(e: KeyboardEvent) {
    if (e.key === "Escape") return setInput("");
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault();
    const next = Math.max(0, Math.min(history.length, position + (e.key === "ArrowUp" ? -1 : 1)));
    setPosition(next);
    setInput(history[next] ?? "");
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Terminal</h1>
      <div className="h-[60vh] overflow-auto rounded-xl bg-[#0b1026] p-4 font-mono text-sm text-green-300">
        {lines.map((line, i) => (
          <p key={i} className="whitespace-pre-wrap">{line}</p>
        ))}
        <form onSubmit={submit} className="flex gap-2">
          <span>{cwd} $</span>
          <input autoFocus aria-label="Command" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={onKey}
            className="min-w-0 flex-1 bg-transparent outline-none" spellCheck={false} />
        </form>
        {busy && <p>Working...</p>}
        <div ref={end} />
      </div>
    </div>
  );
}
