// Admin panel umumiy holati (asl pentester.js dagi global o'zgaruvchilar) — barcha bo'limlar shu yerdan o'qiydi
'use client';
import { createContext, useContext } from 'react';
import type { Category } from '@/lib/types';

export type Admin = {
  data: Category[];
  /** my_apps siz kategoriyalar (asl getCats) */
  cats: Category[];
  /** barcha statik resurslar + _catId/_catTitle (asl getAllStaticResources) */
  allStatic: any[];
  clicks: any[];
  clickCount: (name: string) => number;
  guideViews: Map<string, number>;
  siteStats: { today: number | null; total: number | null; online: number | null } | null;
  users: any[];
  sugg: any[];
  reports: any[];
  supaRes: any[];
  guideFb: any[];
  guideList: any[];
  missRows: any[];
  /** birinchi yuklash tugadi (asl renderOverview / renderResStats chaqirilgan) */
  ready: boolean;
  light: boolean;
  ct: () => { strong: string; label: string; grid: string; bg2: string };
  /** sessiyada "➕ Yangi kategoriya" orqali qo'shilganlar */
  customCats: { id: string; name: string }[];
  addCustomCat: (c: { id: string; name: string }) => void;
  setData: React.Dispatch<React.SetStateAction<Category[]>>;
  setClicks: React.Dispatch<React.SetStateAction<any[]>>;
  setUsers: React.Dispatch<React.SetStateAction<any[]>>;
  setSugg: React.Dispatch<React.SetStateAction<any[]>>;
  setReports: React.Dispatch<React.SetStateAction<any[]>>;
  setMissRows: React.Dispatch<React.SetStateAction<any[]>>;
  loadSupaResources: () => Promise<void>;
  loadClicks: () => Promise<void>;
  setSuggStatus: (id: any, status: string) => Promise<void>;
  openResModal: (data?: any) => void;
  switchTab: (id: string) => void;
  /** ulashilgan ro'yxatlar (shared_lists + kunlik) */
  ls: { lists: any[]; daily: any[]; error: string | null; loaded: number };
  loadSharedLists: (force?: boolean) => Promise<void>;
  /** "Yangilash" bosilganda oshadi */
  refreshKey: number;
};

export const AdminCtx = createContext<Admin>(null as any);
export const useAdmin = () => useContext(AdminCtx);
