import React from 'react';
import { Sparkles } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  message: string;
  icon?: React.ReactNode;
  actionText?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ title, message, icon, actionText, onAction }) => (
  <div className="card relative mx-auto flex max-w-lg flex-col items-center justify-center overflow-hidden px-8 py-16 text-center">
    <div aria-hidden="true" className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-blue-50 to-transparent" />
    <div className="relative grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/30 [&>svg]:h-7 [&>svg]:w-7">
      {icon ?? <Sparkles />}
    </div>
    <h4 className="relative mt-6 font-heading text-lg font-semibold text-slate-900">{title}</h4>
    <p className="relative mx-auto mt-2 max-w-xs text-sm leading-relaxed text-slate-500">{message}</p>
    {actionText && onAction && (
      <button onClick={onAction} className="btn-primary relative mt-6">{actionText}</button>
    )}
  </div>
);

export default EmptyState;
