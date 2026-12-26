import { isAxiosError } from "axios";

export const message = (e: unknown): string => {
  if (!isAxiosError(e)) return "Something went wrong";
  const data: any = e.response?.data;
  const text = data?.message ?? data?.error?.message ?? data?.error;
  if (typeof text === "string") return text;
  if (e.response?.status === 409) return "This file is identical to the current version";
  return "Something went wrong (" + (e.response?.status ?? "no response") + ")";
};

export const list = (data: any, key: string): any[] => (Array.isArray(data) ? data : (data?.[key] ?? data?.items ?? []));
