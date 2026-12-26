"use client";

import { PasswordInput } from "@/components/ui/password-input";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { isAxiosError } from "axios";
import { api } from "@/lib/api";
import { tokens, useAuth } from "@/stores/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const schema = z
  .object({
    name: z.string().trim().min(1, "Enter your name"),
    username: z.string().trim().min(3, "Use at least 3 characters"),
    email: z.string().email("Enter a valid email address"),
    password: z.string().min(8, "Use at least 8 characters"),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    path: ["confirm"],
    message: "Passwords do not match",
  });
type Values = z.infer<typeof schema>;

const fields = [
  { name: "name", label: "Full name", type: "text", auto: "name" },
  { name: "username", label: "Username", type: "text", auto: "username" },
  { name: "email", label: "Email", type: "email", auto: "email" },
  { name: "password", label: "Password", type: "password", auto: "new-password" },
  { name: "confirm", label: "Confirm password", type: "password", auto: "new-password" },
] as const;

export default function RegisterPage() {
  const router = useRouter();
  const setUser = useAuth((s) => s.setUser);
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  async function onSubmit({ name, username, email, password }: Values) {
    setServerError("");
    try {
      const res = await api.post("/auth/register", { name, username, email, password });
      const { user, accessToken, refreshToken } = res.data.data;
      tokens.set(accessToken, refreshToken);
      setUser(user);
      router.replace("/dashboard");
    } catch (error) {
      setServerError(
        (isAxiosError(error) && error.response?.data?.message) ||
          "Could not reach the server. Check that the backend is running."
      );
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Create your account</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {fields.map((f) => (
              <div key={f.name} className="space-y-2">
                <Label htmlFor={f.name}>{f.label}</Label>
                {f.type === "password" ? (
                  <PasswordInput id={f.name} autoComplete={f.auto} {...register(f.name)} />
                ) : (
                  <Input id={f.name} type={f.type} autoComplete={f.auto} {...register(f.name)} />
                )}
                {errors[f.name] && (
                  <p className="text-sm text-destructive">{errors[f.name]?.message}</p>
                )}
              </div>
            ))}
            {serverError && <p role="alert" className="text-sm text-destructive">{serverError}</p>}
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Creating account..." : "Create account"}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm">
            Already have an account?{" "}
            <Link href="/login" className="text-primary underline">Log in</Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
