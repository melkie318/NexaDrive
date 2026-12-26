"use client";

import { useEffect } from "react";
import { io } from "socket.io-client";
import { api } from "@/lib/api";
import { tokens } from "@/stores/auth-store";

export function Realtime() {
  useEffect(() => {
    const socket = io(new URL(process.env.NEXT_PUBLIC_API_URL!).origin, {
      auth: (send) => send({ token: tokens.access }),
    });
    let retry: ReturnType<typeof setTimeout>;

    // Any event means something changed, so reload what is on screen
    socket.onAny(() => {
      window.dispatchEvent(new Event("data-changed"));
      window.dispatchEvent(new Event("notifications-changed"));
    });

    // The server refused: the token may have expired, so refresh it and try again
    socket.on("connect_error", (error) => {
      console.warn("Live updates:", error.message);
      if (socket.active) return;
      retry = setTimeout(() => api.get("/users/me").then(() => socket.connect()).catch(() => {}), 5000);
    });
    socket.on("disconnect", (reason) => {
      if (reason === "io server disconnect") retry = setTimeout(() => socket.connect(), 5000);
    });

    return () => {
      clearTimeout(retry);
      socket.disconnect();
    };
  }, []);

  return null;
}
