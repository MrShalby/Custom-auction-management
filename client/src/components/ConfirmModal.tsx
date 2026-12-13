import { createPortal } from 'react-dom';
import React, { useEffect } from 'react';
import { AlertTriangle, Info, X } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'danger' | 'warning' | 'info';
}

const THEMES = {
  danger: { icon: 'bg-red-50 text-red-600 ring-red-100', btn: 'btn-gradient-red', Icon: AlertTriangle },
  warning: { icon: 'bg-amber-50 text-amber-600 ring-amber-100', btn: 'btn-gold', Icon: AlertTriangle },
  info: { icon: 'bg-blue-50 text-blue-600 ring-blue-100', btn: 'btn-primary', Icon: Info },
};

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen, onClose, onConfirm, title, message, confirmText = 'Confirm', cancelText = 'Cancel', type = 'warning'
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;
  const theme = THEMES[type];

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b18]/60 p-4 backdrop-blur-sm" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" className="relative w-full max-w-md animate-scale-in overflow-hidden rounded-3xl bg-white p-7 shadow-premium">
        <button onClick={onClose} aria-label="Close" className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"><X className="h-4 w-4" /></button>
        <span className={`grid h-12 w-12 place-items-center rounded-2xl ring-8 ${theme.icon}`}><theme.Icon className="h-6 w-6" /></span>
        <h3 id="confirm-title" className="mt-6 text-xl font-bold text-slate-900">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">{message}</p>
        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="btn-secondary">{cancelText}</button>
          <button type="button" onClick={() => { onConfirm(); onClose(); }} className={theme.btn}>{confirmText}</button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ConfirmModal;
