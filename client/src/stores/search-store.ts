import { create } from "zustand";

export const useSearch = create<{
  query: string;
  submitted: number;
  instant: boolean;
  setQuery: (query: string) => void;
  submit: () => void;
}>((set) => ({
  query: "",
  submitted: 0,
  instant: false,
  setQuery: (query) => set({ query, instant: false }),
  submit: () => set((s) => ({ submitted: s.submitted + 1, instant: true })),
}));
