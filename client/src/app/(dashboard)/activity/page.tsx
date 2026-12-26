"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { list, message } from "@/lib/errors";

// details is stored as a JSON string
function subject(details: unknown): string {
  try {
    const d: any = typeof details === "string" ? JSON.parse(details) : details;
    return d?.name ?? d?.fileName ?? d?.folderName ?? "";
  } catch {
    return String(details ?? "");
  }
}

export default function ActivityPage() {
  const [items, setItems] = useState<any[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/activities")
      .then((r) => setItems(list(r.data.data, "activities")))
      .catch((e) => setError(message(e)));
  }, []);

  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">Activity</h1>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {!items && !error && <p>Loading...</p>}
      {items?.length === 0 && <p>No activity yet.</p>}
      {items?.map((a) => (
        <div key={a.id} className="flex flex-wrap justify-between gap-2 rounded-xl border bg-white p-3">
          <p>
            <span className="font-semibold capitalize">{String(a.action).toLowerCase().replaceAll("_", " ")}</span>{" "}
            {subject(a.details)}
          </p>
          <p className="text-sm text-muted-foreground">{new Date(a.createdAt).toLocaleString()}</p>
        </div>
      ))}
    </div>
  );
}
