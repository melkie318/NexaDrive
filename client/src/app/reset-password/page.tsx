"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";

export default function ResetPasswordPage() {
  const tokenRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState("");
  const [done, setDone] = useState(false);

  // Fill the token from a link such as /reset-password?token=...
  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token");
    if (token && tokenRef.current) tokenRef.current.value = token;
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const newPassword = String(data.get("password"));
    if (newPassword !== data.get("confirm")) return setStatus("Passwords do not match");
    try {
      await api.post("/auth/reset-password", { token: data.get("token"), newPassword });
      setDone(true);
      setStatus("Password changed. You can now log in.");
    } catch (error) {
      setStatus((isAxiosError(error) && error.response?.data?.message) || "Something went wrong");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-bold">Set a new password</h1>
        <div className="space-y-2">
          <Label htmlFor="token">Reset token</Label>
          <Input id="token" name="token" ref={tokenRef} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">New password</Label>
          <PasswordInput id="password" name="password" minLength={8} autoComplete="new-password" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm">Confirm password</Label>
          <PasswordInput id="confirm" name="confirm" autoComplete="new-password" required />
        </div>
        {status && <p role="status" className="text-sm">{status}</p>}
        <Button type="submit" className="w-full" disabled={done}>Reset password</Button>
        <Link href="/login" className="block text-center text-sm text-primary underline">Back to login</Link>
      </form>
    </main>
  );
}
