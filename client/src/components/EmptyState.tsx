import React from 'react';
import { AlertCircle } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  message: string;
  icon?: React.ReactNode;
  actionText?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  message,
  icon,
  actionText,
  onAction
}) => {
  return (
    <div className="flex flex-col items-center justify-center text-center p-10 card rounded-2xl max-w-lg mx-auto space-y-4 py-16">
      {icon ? (
        <div className="p-4 bg-blue-50 border border-blue-100 rounded-2xl text-primary">
          {icon}
        </div>
      ) : (
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-slate-400">
          <AlertCircle className="w-8 h-8" />
        </div>
      )}
      <div className="space-y-1.5">
        <h4 className="text-base font-heading font-bold text-slate-800">{title}</h4>
        <p className="text-sm text-slate-500 max-w-xs mx-auto leading-relaxed">{message}</p>
      </div>
      {actionText && onAction && (
        <button
          onClick={onAction}
          className="btn-gradient-blue px-6 py-2.5 text-sm"
        >
          {actionText}
        </button>
      )}
    </div>
  );
};

export default EmptyState;
