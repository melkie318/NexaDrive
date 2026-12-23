import { isAxiosError } from "axios";

export const message = (e: unknown) => (isAxiosError(e) && e.response?.data?.message) || "Something went wrong";

export const list = (data: any, key: string): any[] => (Array.isArray(data) ? data : (data?.[key] ?? data?.items ?? []));
