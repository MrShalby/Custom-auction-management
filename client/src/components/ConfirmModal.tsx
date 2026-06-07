import React from 'react';
import { X, AlertTriangle } from 'lucide-react';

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

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  type = 'warning'
}) => {
  if (!isOpen) return null;

  const getTheme = () => {
    switch (type) {
      case 'danger':
        return {
          bg: 'bg-red-50 border-red-100 text-red-500',
          btn: 'btn-gradient-red text-white',
          accent: 'text-red-500'
        };
      case 'info':
        return {
          bg: 'bg-blue-50 border-blue-100 text-primary',
          btn: 'btn-gradient-blue text-white',
          accent: 'text-primary'
        };
      case 'warning':
      default:
        return {
          bg: 'bg-amber-50 border-amber-100 text-amber-700',
          btn: 'btn-gradient-gold text-slate-900 font-extrabold',
          accent: 'text-amber-750'
        };
    }
  };

  const theme = getTheme();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-sm bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-premium flex flex-col animate-in zoom-in-95 duration-300">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <AlertTriangle className={`w-5 h-5 ${theme.accent}`} />
            <span className="text-[10px] font-black text-slate-800 tracking-widest uppercase">{title}</span>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          <p className="text-xs text-slate-600 leading-relaxed font-semibold">
            {message}
          </p>
        </div>

        {/* Actions */}
        <div className="px-6 py-4 bg-slate-50/40 border-t border-slate-150 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-250 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-colors"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`px-4.5 py-2 rounded-xl text-xs font-bold shadow-md hover:shadow-lg transition-all ${theme.btn}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
