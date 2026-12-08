'use client';
// O'chirishni tasdiqlash oynasi (asl #deleteConfirmModal: deleteCustomApp va deleteUserCollection)
import { useEffect, useState } from 'react';
import { useT } from '@/lib/catalog/store';

export function DeleteConfirm({ title, name, suffix, onConfirm, onGone }: {
  title: string; name: string; suffix: string;
  /** "O'chirish" bosildi (oyna yopilgach, 200 ms dan keyin) */
  onConfirm: () => void;
  /** oyna DOM dan olib tashlandi */
  onGone: () => void;
}) {
  const t = useT();
  const [shown, setShown] = useState(false);
  useEffect(() => { const tm = setTimeout(() => setShown(true), 10); return () => clearTimeout(tm); }, []);
  const close = () => { setShown(false); setTimeout(onGone, 180); };
  return (
    <div id="deleteConfirmModal" className="fixed inset-0 z-[600] flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" id="deleteModalBg" onClick={close} />
      <div className={`relative bg-white dark:bg-slate-800 rounded-3xl shadow-2xl w-full max-w-xs p-6 border border-slate-200 dark:border-slate-700 transform transition-all duration-200 ${shown ? 'scale-100 opacity-100' : 'scale-95 opacity-0'}`} id="deleteModalBox">
        <div className="flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-2xl bg-red-100 dark:bg-red-500/15 flex items-center justify-center mb-4" aria-hidden="true">
            <i className="fa-solid fa-trash-can text-red-500 text-2xl" aria-hidden="true" />
          </div>
          <h3 className="text-base font-black text-slate-900 dark:text-white mb-1">{t(title)}</h3>
          <p className="text-[12px] text-slate-400 leading-relaxed mb-5">
            <span className="font-bold text-slate-600 dark:text-slate-300">&quot;{name}&quot;</span>{t(suffix)}
          </p>
          <div className="flex gap-2.5 w-full">
            <button id="deleteCancelBtn" onClick={close} className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
              {t('Bekor qilish')}
            </button>
            <button id="deleteConfirmBtn" onClick={() => { close(); setTimeout(onConfirm, 200); }} className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-bold transition-colors shadow-lg shadow-red-500/25 active:scale-[0.97]">
              <i className="fa-solid fa-trash-can mr-1.5 text-xs" aria-hidden="true" />{t(" O'chirish")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
