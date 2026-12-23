"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { list, message } from "@/lib/errors";
import { Button } from "@/components/ui/button";

export default function InvitationsPage() {
  const [tab, setTab] = useState<"received" | "sent">("received");
  const [data, setData] = useState<{ tab: string; items: any[] } | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/invitations/${tab}`)
      .then((r) => !cancelled && setData({ tab, items: list(r.data.data, "invitations") }))
      .catch((e) => !cancelled && setError(message(e)));
    return () => {
      cancelled = true;
    };
  }, [tab, version]);

  async function act(id: string, action: string) {
    setError("");
    try {
      await api.post(`/invitations/${id}/${action}`);
      setVersion((v) => v + 1);
    } catch (e) {
      setError(message(e));
    }
  }

  const items = data?.tab === tab ? data.items : null;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Invitations</h1>
      <div className="flex gap-2">
        {(["received", "sent"] as const).map((t) => (
          <Button key={t} variant={t === tab ? "default" : "outline"} onClick={() => { setTab(t); setError(""); }}>
            {t === "received" ? "Received" : "Sent"}
          </Button>
        ))}
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {!items && !error && <p>Loading...</p>}
      {items?.length === 0 && <p>No invitations.</p>}
      {items?.map((i) => (
        <div key={i.id} className="flex flex-wrap items-center gap-2 rounded-xl border bg-white p-3">
          <div className="min-w-0 flex-1">
            <p className="truncate">{i.file?.name ?? i.folder?.name ?? "Item"}</p>
            <p className="text-sm text-muted-foreground">
              {tab === "received" ? `From ${i.invitedBy?.email ?? "someone"}` : `To ${i.inviteeEmail ?? i.invitee?.email}`} · {i.role} · {i.status}
            </p>
          </div>
          {i.status === "PENDING" && tab === "received" && (
            <>
              <Button size="sm" onClick={() => act(i.id, "accept")}>Accept</Button>
              <Button size="sm" variant="outline" onClick={() => act(i.id, "decline")}>Decline</Button>
            </>
          )}
          {i.status === "PENDING" && tab === "sent" && (
            <Button size="sm" variant="outline" onClick={() => act(i.id, "cancel")}>Cancel</Button>
          )}
        </div>
      ))}
    </div>
  );
}
