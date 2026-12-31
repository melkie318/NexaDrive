"use client";

export default function DashboardError({ reset }: { reset: () => void }) {
  return (
    <div role="alert" className="space-y-3 rounded-xl border bg-white p-8 text-center">
      <p className="font-semibold">Something went wrong on this page.</p>
      <button autoFocus onClick={reset} className="rounded-lg bg-primary px-4 py-2 text-white">Try again</button>
    </div>
  );
}
