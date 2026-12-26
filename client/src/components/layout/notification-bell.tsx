"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { api } from "@/lib/api";

export function NotificationBell() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const load = () =>
      api
        .get("/notifications/unread-count")
        .then((r) => {
          const d = r.data.data;
          setCount(Number(typeof d === "number" ? d : (d?.unreadCount ?? d?.count ?? 0)));
        })
        .catch(() => {});
    load();
    // Check again every 30 seconds, and right after something is read
    const timer = setInterval(load, Number(localStorage.getItem("bellSeconds") || 30) * 1000);
    window.addEventListener("notifications-changed", load);
    return () => {
      clearInterval(timer);
      window.removeEventListener("notifications-changed", load);
    };
  }, []);

  return (
    <Link href="/notifications" aria-label={`Notifications, ${count} unread`} className="relative rounded-lg p-2">
      <Bell size={20} />
      {count > 0 && localStorage.getItem("bellBadge") !== "off" && (
        <span className="absolute -right-1 -top-1 rounded-full bg-red-600 px-1.5 text-xs text-white">{count}</span>
      )}
    </Link>
  );
}
