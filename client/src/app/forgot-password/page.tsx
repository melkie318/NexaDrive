"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ForgotPasswordPage() {
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = new FormData(e.currentTarget).get("email");
    setSending(true);
    setStatus("");
    try {
      await api.post("/auth/forgot-password", { email });
      setStatus("If that email has an account, reset instructions have been sent.");
    } catch (error) {
      setStatus((isAxiosError(error) && error.response?.data?.message) || "Something went wrong");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-bold">Forgot your password?</h1>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" required />
        </div>
        {status && <p role="status" className="text-sm">{status}</p>}
        <Button type="submit" className="w-full" disabled={sending}>
          {sending ? "Sending..." : "Send reset link"}
        </Button>
        <p className="flex justify-between text-sm text-primary underline">
          <Link href="/login">Back to login</Link>
          <Link href="/reset-password">I have a reset token</Link>
        </p>
      </form>
    </main>
  );
}
