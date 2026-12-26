"use client";

import { Receipts } from "@/components/layout/receipts";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { list, message } from "@/lib/errors";
import { useAuth } from "@/stores/auth-store";
import { Button } from "@/components/ui/button";

const KEY = "nexadrive.txRef";
const gb = (bytes: string | number) => Math.round(Number(bytes) / 1024 ** 3);

export default function PlansPage() {
  const user = useAuth((s) => s.user);
  const [plans, setPlans] = useState<any[] | null>(null);
  const [current, setCurrent] = useState<any>(null);
  const [payments, setPayments] = useState<any[]>([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState("");

  useEffect(() => {
    async function load() {
      // Back from Chapa: ask our server to confirm the payment
      const txRef = localStorage.getItem(KEY);
      if (txRef) {
        try {
          const r = await api.get("/payments/verify", { params: { txRef, tx_ref: txRef } });
          if (r.data.data.status === "SUCCESS") {
            localStorage.removeItem(KEY);
            setConfirmed(txRef);
            setStatus("Payment confirmed. Your plan is active.");
          } else setStatus("Payment not confirmed yet. Reload to check again.");
        } catch (e) {
          setStatus(message(e));
        }
      }
      setPlans(list((await api.get("/plans")).data.data, "plans"));
      const sub = await api.get("/subscriptions/current").then((r) => r.data.data).catch(() => null);
      setCurrent(sub?.subscription ?? sub);
      setPayments(list((await api.get("/payments")).data.data, "payments"));
    }
    load().catch((e) => setStatus(message(e)));
  }, []);

  async function buy(planId: string) {
    if (!user) return;
    setBusy(true);
    setStatus("");
    try {
      const [firstName, ...rest] = (user.name ?? user.username).split(" ");
      const r = await api.post("/payments/initialize", {
        planId,
        durationMonths: 1,
        email: user.email,
        firstName,
        lastName: rest.join(" ") || firstName,
        returnUrl: `${window.location.origin}/plans`,
      });
      localStorage.setItem(KEY, r.data.data.txRef);
      window.location.assign(r.data.data.checkoutUrl);
    } catch (e) {
      setStatus(message(e));
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Storage plans</h1>
      {status && <p role="status" className="rounded-lg border bg-white p-3">{status}</p>}
      {current?.plan && <p>Current plan: <b>{current.plan.name}</b></p>}
      {plans?.length === 0 && <p>No plans yet. An admin needs to add them.</p>}
      <div className="grid gap-4 sm:grid-cols-3">
        {plans?.map((p) => (
          <div key={p.id} className="space-y-2 rounded-2xl border bg-white p-5">
            <h2 className="font-semibold">{p.name}</h2>
            <p className="text-3xl font-bold">{gb(p.quotaBytes)} GB</p>
            <p>{p.priceETB} ETB per month</p>
            {p.priceETB > 0 && (
              <Button className="w-full" disabled={busy} onClick={() => buy(p.id)}>Pay with Chapa</Button>
            )}
          </div>
        ))}
      </div>
      <h2 className="text-lg font-semibold">Payment history</h2>
      {payments.length === 0 && <p>No payments yet.</p>}
      <Receipts payments={payments} confirmed={confirmed} />
    </div>
  );
}
