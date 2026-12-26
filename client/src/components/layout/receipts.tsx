"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

export function Receipts({ payments, confirmed }: { payments: any[]; confirmed: string }) {
  const [picked, setOpen] = useState<any>(null);
  const [dismissed, setDismissed] = useState(false);
  // After a payment, show its receipt until it is closed
  const open = picked ?? (dismissed ? null : payments.find((p) => p.txRef === confirmed));
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
  }, [open]);

  return (
    <>
      {payments.map((p) => (
        <button key={p.id} onClick={() => setOpen(p)} className="flex w-full justify-between rounded-xl border bg-white p-3 text-left hover:shadow">
          <span>{new Date(p.createdAt).toLocaleDateString()}</span>
          <span>{p.amount} {p.currency} · {p.status}</span>
        </button>
      ))}
      {open && (
        <dialog id="receipt" ref={dialog} onClose={() => { setOpen(null); setDismissed(true); }} className="m-auto w-[min(26rem,95vw)] rounded-2xl border bg-white p-6 text-foreground backdrop:bg-black/60">
          <style>{"@media print { body * { visibility: hidden } #receipt, #receipt * { visibility: visible } #receipt button { display: none } }"}</style>
          <h2 className="text-xl font-bold">NexaDrive receipt</h2>
          <dl className="my-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt>Reference</dt><dd className="break-all">{open.txRef}</dd>
            <dt>Date</dt><dd>{new Date(open.createdAt).toLocaleString()}</dd>
            <dt>Plan</dt><dd>{open.subscription?.planName ?? "-"}</dd>
            <dt>Amount</dt><dd>{open.amount} {open.currency}</dd>
            <dt>Paid with</dt><dd>{open.provider}</dd>
            <dt>Status</dt><dd>{open.status}</dd>
          </dl>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => window.print()}>Print / Save PDF</Button>
            <Button onClick={() => dialog.current?.close()}>Close</Button>
          </div>
        </dialog>
      )}
    </>
  );
}
