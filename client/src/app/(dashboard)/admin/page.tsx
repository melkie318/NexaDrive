"use client";

import { useEffect, useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { list, message } from "@/lib/errors";
import { useAuth } from "@/stores/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const tabs = ["Overview", "Users", "Activity", "Payments"] as const;
const gb = (b: string | number) => (Number(b) / 1024 ** 3).toFixed(2);
const row = "flex flex-wrap items-center gap-2 rounded-xl border bg-white p-3";

export default function AdminPage() {
  const me = useAuth((s) => s.user);
  const [tab, setTab] = useState<(typeof tabs)[number]>("Overview");
  const [data, setData] = useState<{ tab: string; value: any } | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState("");
  const isAdmin = me?.role === "ADMIN";

  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;
    const request =
      tab === "Overview" ? api.get("/admin/stats/system")
      : tab === "Users" ? api.get("/admin/users", { params: { page, ...(search && { search }) } })
      : tab === "Activity" ? api.get("/admin/activities")
      : api.get("/payments/stats");
    request
      .then((r) => !cancelled && setData({ tab, value: r.data.data }))
      .catch((e) => !cancelled && setError(message(e)));
    return () => {
      cancelled = true;
    };
  }, [tab, page, search, version, isAdmin]);

  if (!isAdmin) return <p>This page is for administrators.</p>;

  async function change(question: string, action: () => Promise<unknown>) {
    if (!window.confirm(question)) return;
    setError("");
    try {
      await action();
      setVersion((v) => v + 1);
    } catch (e) {
      setError(message(e));
    }
  }

  function setQuota(u: any) {
    const answer = window.prompt(`Storage limit for ${u.email} in GB`, gb(u.storageQuota));
    const quotaGB = Number(answer);
    if (answer && quotaGB > 0) change(`Set the limit to ${quotaGB} GB?`, () => api.put(`/admin/users/${u.id}/quota`, { quotaGB }));
  }

  function find(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPage(1);
    setSearch(String(new FormData(e.currentTarget).get("search")).trim());
  }

  const value = data?.tab === tab ? data.value : null;
  const stats = (items: [string, unknown][]) => (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map(([label, n]) => (
        <div key={label} className="rounded-xl border bg-white p-4">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold">{String(n)}</p>
        </div>
      ))}
    </div>
  );

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Admin</h1>
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Button key={t} variant={t === tab ? "default" : "outline"} onClick={() => { setTab(t); setError(""); }}>{t}</Button>
        ))}
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {!value && !error && <p>Loading...</p>}

      {value && tab === "Overview" && stats([
        ["Users", value.users.total], ["Active users", value.users.active], ["Suspended", value.users.inactive], ["Admins", value.users.admins],
        ["Files", value.content.files], ["Folders", value.content.folders], ["Groups", value.collaboration.groups],
        ["Storage used (GB)", value.storage.totalUsedGB.toFixed(2)],
      ])}

      {tab === "Users" && (
        <form onSubmit={find} className="flex gap-2">
          <Input name="search" defaultValue={search} placeholder="Name, email or username (press Enter)" aria-label="Search users" />
          <Button type="submit">Search</Button>
        </form>
      )}
      {value && tab === "Users" && (
        <>
          {value.users.map((u: any) => (
            <div key={u.id} className={row}>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{u.email}</p>
                <p className="text-sm text-muted-foreground">
                  {u.role} · {u.isActive ? "Active" : "Suspended"} · {gb(u.usedStorage)} of {gb(u.storageQuota)} GB
                </p>
              </div>
              <Button size="sm" variant="outline" onClick={() => setQuota(u)}>Limit</Button>
              {u.id !== me?.id && (
                <>
                  <Button size="sm" variant="outline"
                    onClick={() => change(`Change the role of ${u.email}?`, () => api.put(`/admin/users/${u.id}/role`, { role: u.role === "ADMIN" ? "USER" : "ADMIN" }))}>
                    {u.role === "ADMIN" ? "Remove admin" : "Make admin"}
                  </Button>
                  <Button size="sm" variant={u.isActive ? "destructive" : "default"}
                    onClick={() => change(`${u.isActive ? "Suspend" : "Activate"} ${u.email}?`, () => api.put(`/admin/users/${u.id}/status`, { isActive: !u.isActive }))}>
                    {u.isActive ? "Suspend" : "Activate"}
                  </Button>
                </>
              )}
            </div>
          ))}
          <div className="flex items-center gap-2">
            <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
            <span className="text-sm">Page {page} of {Math.max(1, value.pagination.totalPages)}</span>
            <Button variant="outline" disabled={page >= value.pagination.totalPages} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        </>
      )}

      {value && tab === "Activity" && list(value, "activities").map((a) => (
        <div key={a.id} className={row}>
          <span className="flex-1">{a.user?.email} · {String(a.action).toLowerCase().replaceAll("_", " ")}</span>
          <span className="text-sm text-muted-foreground">{new Date(a.createdAt).toLocaleString()}</span>
        </div>
      ))}

      {value && tab === "Payments" && stats([
        ["All payments", value.total], ["Successful", value.successful], ["Pending", value.pending],
        ["Failed", value.failed], ["Revenue (ETB)", value.revenue.total],
      ])}
    </div>
  );
}
