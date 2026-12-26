import { create } from "zustand";

export type User = {
  id: string;
  name: string | null;
  email: string;
  avatar?: string | null;
  username: string;
  role: "USER" | "ADMIN";
  storageQuota: string;
  usedStorage: string;
};

const KEY = "nexadrive.refreshToken";

export const tokens = {
  access: null as string | null,
  getRefresh: () => localStorage.getItem(KEY),
  set(access: string, refresh?: string) {
    this.access = access;
    if (refresh) localStorage.setItem(KEY, refresh);
  },
  clear() {
    this.access = null;
    localStorage.removeItem(KEY);
  },
};

export const useAuth = create<{
  user: User | null;
  setUser: (user: User | null) => void;
}>((set) => ({
  user: null,
  setUser: (user) => set({ user }),
}));
