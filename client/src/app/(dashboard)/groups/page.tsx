"use client";

import { useEffect, useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { list, message } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function GroupsPage() {
  const [groups, setGroups] = useState<any[] | null>(null);
  const [selected, setSelected] = useState("");
  const [group, setGroup] = useState<any>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    api.get("/groups").then((r) => setGroups(list(r.data.data, "groups"))).catch((e) => setError(message(e)));
  }, [version]);

  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    api
      .get(`/groups/${selected}`)
      .then((r) => !cancelled && setGroup(r.data.data.group ?? r.data.data))
      .catch((e) => !cancelled && setError(message(e)));
    return () => {
      cancelled = true;
    };
  }, [selected, version]);

  async function run(action: () => Promise<unknown>) {
    setError("");
    try {
      await action();
      setVersion((v) => v + 1);
    } catch (e) {
      setError(message(e));
    }
  }

  function submit(e: FormEvent<HTMLFormElement>, send: (value: string) => Promise<unknown>) {
    e.preventDefault();
    const form = e.currentTarget;
    const value = String(new FormData(form).get("value")).trim();
    if (value) run(async () => { await send(value); form.reset(); });
  }

  // The backend may expect the membership ID or the user ID, so try both
  async function onMember(member: any, send: (id: string) => Promise<unknown>) {
    try {
      await send(member.id);
    } catch {
      await send(member.userId ?? member.user?.id);
    }
  }

  const current = group?.id === selected ? group : null;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Groups</h1>
      <form className="flex gap-2" onSubmit={(e) => submit(e, (name) => api.post("/groups", { name }))}>
        <Input name="value" required placeholder="New group name" aria-label="New group name" />
        <Button type="submit">Create group</Button>
      </form>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {groups?.length === 0 && <p>No groups yet.</p>}
      <div className="flex flex-wrap gap-2">
        {groups?.map((g) => (
          <Button key={g.id} variant={g.id === selected ? "default" : "outline"} onClick={() => setSelected(g.id)}>
            {g.name}
          </Button>
        ))}
      </div>

      {current && (
        <section className="space-y-3 rounded-xl border bg-white p-4">
          <div className="flex items-center gap-2">
            <h2 className="mr-auto font-semibold">{current.name}</h2>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => window.confirm("Delete this group?") && run(async () => { await api.delete(`/groups/${selected}`); setSelected(""); })}
            >
              Delete group
            </Button>
          </div>
          <form className="flex gap-2" onSubmit={(e) => submit(e, (email) => api.post(`/groups/${selected}/members`, { targetEmail: email }))}>
            <Input name="value" type="email" required placeholder="Member's email" aria-label="Member's email" />
            <Button type="submit">Add member</Button>
          </form>
          {current.members?.map((m: any) => (
            <div key={m.id ?? m.userId} className="flex items-center gap-2 border-t pt-2">
              <span className="min-w-0 flex-1 truncate">{m.user?.email ?? m.email ?? m.user?.name}</span>
              <select
                aria-label="Member role"
                className="rounded-lg border bg-white p-1 text-sm"
                value={m.role}
                onChange={(e) => {
                  const role = e.target.value;
                  run(() => onMember(m, (id) => api.patch(`/groups/${selected}/members/${id}/role`, { role })));
                }}
              >
                <option value="MEMBER">Member</option>
                <option value="ADMIN">Admin</option>
              </select>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => window.confirm("Remove this member?") && run(() => onMember(m, (id) => api.delete(`/groups/${selected}/members/${id}`)))}
              >
                Remove
              </Button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
