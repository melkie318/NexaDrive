"use client";

import { AvatarPicker } from "@/components/layout/avatar-picker";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { message } from "@/lib/errors";
import { tokens, useAuth } from "@/stores/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";

type Values = Record<string, string>;

function Section({ title, button, onSave, children }: { title: string; button: string; onSave: (v: Values) => Promise<string>; children: React.ReactNode }) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget)) as Values;
    setBusy(true);
    setStatus("");
    try {
      setStatus(await onSave(values));
    } catch (error) {
      setStatus(message(error));
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border bg-white p-5">
      <h2 className="font-semibold">{title}</h2>
      {children}
      {status && <p role="status" className="text-sm">{status}</p>}
      <Button type="submit" disabled={busy}>{button}</Button>
    </form>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const { user, setUser } = useAuth();
  if (!user) return null;

  function leave() {
    tokens.clear();
    setUser(null);
    router.replace("/login");
  }

  return (
    <div className="max-w-xl space-y-5">
      <h1 className="text-2xl font-bold">Profile</h1>

      <AvatarPicker />

      <Section title="Profile" button="Save profile" onSave={async ({ name, username }) => {
        await api.patch("/users/me", { name, username });
        setUser({ ...user, name, username });
        return "Profile saved";
      }}>
        <Input name="name" aria-label="Full name" defaultValue={user.name ?? ""} required />
        <Input name="username" aria-label="Username" defaultValue={user.username} required minLength={3} />
      </Section>

      <Section title="Email" button="Change email" onSave={async ({ newEmail, password }) => {
        await api.patch("/users/me/email", { newEmail, password });
        setUser({ ...user, email: newEmail });
        return "Email changed";
      }}>
        <Input name="newEmail" type="email" aria-label="New email" placeholder={user.email} required />
        <PasswordInput name="password" aria-label="Current password" placeholder="Current password" required />
      </Section>

      <Section title="Password" button="Change password" onSave={async ({ currentPassword, newPassword, confirm }) => {
        if (newPassword !== confirm) return "New passwords do not match";
        await api.post("/auth/change-password", { currentPassword, newPassword });
        window.alert("Password changed. Please log in again.");
        leave();
        return "";
      }}>
        <PasswordInput name="currentPassword" aria-label="Current password" placeholder="Current password" required />
        <PasswordInput name="newPassword" aria-label="New password" placeholder="New password (8+ characters)" required minLength={8} />
        <PasswordInput name="confirm" aria-label="Confirm new password" placeholder="Confirm new password" required />
      </Section>

      <Section title="Deactivate account" button="Deactivate" onSave={async ({ password }) => {
        if (!window.confirm("Deactivate your account? You will be logged out.")) return "";
        await api.post("/users/me/deactivate", { password });
        leave();
        return "";
      }}>
        <PasswordInput name="password" aria-label="Current password" placeholder="Current password" required />
      </Section>
    </div>
  );
}
