"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { list } from "@/lib/errors";

export function Pricing() {
  const [plans, setPlans] = useState<any[] | null>(null);

  useEffect(() => {
    api
      .get("/plans")
      .then((r) => setPlans(list(r.data.data, "plans").sort((a, b) => a.priceETB - b.priceETB)))
      .catch(() => setPlans([]));
  }, []);

  if (!plans) return <p>Loading plans...</p>;
  if (!plans.length) return <p>Plans are not available right now.</p>;

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {plans.map((p) => (
        <div key={p.id} className="flex flex-col gap-2 rounded-2xl border bg-white p-6">
          <h3 className="font-semibold">{p.name}</h3>
          <p className="text-4xl font-bold">{Math.round(Number(p.quotaBytes) / 1024 ** 3)} GB</p>
          <p>{p.priceETB > 0 ? `${p.priceETB} ETB per month` : "Free"}</p>
          <Link href="/register" className="mt-3 rounded-lg bg-[#3457e6] py-2 text-white">Get started</Link>
        </div>
      ))}
    </div>
  );
}
