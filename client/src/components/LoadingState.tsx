import React from 'react';
import { RefreshCw } from 'lucide-react';

interface LoadingStateProps {
  message?: string;
  fullPage?: boolean;
}

export const LoadingState: React.FC<LoadingStateProps> = ({ 
  message = 'Loading...',
  fullPage = false
}) => {
  const containerClass = fullPage 
    ? 'h-screen w-screen bg-[#F8FAFC] flex flex-col items-center justify-center'
    : 'min-h-[400px] flex flex-col items-center justify-center p-8';

  return (
    <div className={containerClass}>
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center shadow-lg shadow-blue-500/20">
          <RefreshCw className="w-6 h-6 text-white animate-spin" />
        </div>
        <span className="text-sm font-medium text-slate-500 tracking-wide">
          {message}
        </span>
      </div>
    </div>
  );
};

export default LoadingState;
