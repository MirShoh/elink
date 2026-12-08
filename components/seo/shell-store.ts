'use client';
// Statik sahifalar qobig'ining umumiy holati: chap menyu (mobil), "Resurs taklif qilish" oynasi, toast, tekshiruv rejimi
import { create } from 'zustand';

type ShellState = {
  sbOpen: boolean;
  sgOpen: boolean;
  toast: string | null;
  /** ?qoralama=1 — "Qanday qilinadi?" havolalari qoralamalarni ko'rsatadi */
  qoralama: boolean;
  setSb: (v: boolean) => void;
  setSg: (v: boolean) => void;
  showToast: (msg: string, ms: number) => void;
  setQoralama: (v: boolean) => void;
};

let toastTimer: ReturnType<typeof setTimeout> | null = null;

export const useShell = create<ShellState>(set => ({
  sbOpen: false,
  sgOpen: false,
  toast: null,
  qoralama: false,
  setSb: v => set({ sbOpen: v }),
  setSg: v => set(v ? { sgOpen: true, sbOpen: false } : { sgOpen: false }),
  showToast: (msg, ms) => {
    if (toastTimer) clearTimeout(toastTimer);
    set({ toast: msg });
    toastTimer = setTimeout(() => set({ toast: null }), ms);
  },
  setQoralama: v => set({ qoralama: v }),
}));
