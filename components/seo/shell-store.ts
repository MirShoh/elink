'use client';
// Statik sahifalar qobig'ining umumiy holati: chap menyu (mobil), "Resurs taklif qilish" oynasi, toast, tekshiruv rejimi
import { create } from 'zustand';

type ShellState = {
  sbOpen: boolean;
  sgOpen: boolean;
  /** Katalogda bor resursni homiy qilish (resurs sahifasidagi tugma) — oyna darrov tarif tanlovidan */
  sgSponsor: { name: string; url: string } | null;
  toast: string | null;
  /** ?qoralama=1 — "Qanday qilinadi?" havolalari qoralamalarni ko'rsatadi */
  qoralama: boolean;
  setSb: (v: boolean) => void;
  setSg: (v: boolean, sponsor?: { name: string; url: string } | null) => void;
  showToast: (msg: string, ms: number) => void;
  setQoralama: (v: boolean) => void;
};

let toastTimer: ReturnType<typeof setTimeout> | null = null;

export const useShell = create<ShellState>(set => ({
  sbOpen: false,
  sgOpen: false,
  sgSponsor: null,
  toast: null,
  qoralama: false,
  setSb: v => set({ sbOpen: v }),
  setSg: (v, sponsor = null) => set(v ? { sgOpen: true, sbOpen: false, sgSponsor: sponsor } : { sgOpen: false }),
  showToast: (msg, ms) => {
    if (toastTimer) clearTimeout(toastTimer);
    set({ toast: msg });
    toastTimer = setTimeout(() => set({ toast: null }), ms);
  },
  setQoralama: v => set({ qoralama: v }),
}));
