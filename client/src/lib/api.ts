import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { tokens } from "@/stores/auth-store";

const baseURL = process.env.NEXT_PUBLIC_API_URL;

export const api = axios.create({ baseURL });

api.interceptors.request.use(async (config) => {
  if (!tokens.access && tokens.getRefresh() && !config.url?.startsWith("/auth/")) {
    refreshing ??= refresh().finally(() => (refreshing = null));
    await refreshing.catch(() => {});
  }
  if (tokens.access) config.headers.Authorization = `Bearer ${tokens.access}`;
  return config;
});

// Shared so that several failed requests trigger only one refresh
let refreshing: Promise<void> | null = null;

async function refresh() {
  const refreshToken = tokens.getRefresh();
  if (!refreshToken) throw new Error("Not logged in");
  try {
    const res = await axios.post(`${baseURL}/auth/refresh`, { refreshToken });
    tokens.set(res.data.data.accessToken, res.data.data.refreshToken);
  } catch (error) {
    const status = (error as AxiosError).response?.status;
    if (status === 400 || status === 401 || status === 403) tokens.clear();
    throw error;
  }
}

api.interceptors.response.use(undefined, async (error: AxiosError) => {
  const config = error.config as
    | (InternalAxiosRequestConfig & { retried?: boolean })
    | undefined;

  if (
    error.response?.status !== 401 ||
    !config ||
    config.retried ||
    config.url === "/auth/login"
  ) {
    throw error;
  }

  config.retried = true;
  refreshing ??= refresh().finally(() => (refreshing = null));
  await refreshing;
  return api(config);
});
