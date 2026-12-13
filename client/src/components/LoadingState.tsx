import React from 'react';
import { BrandMark } from './Brand';

interface LoadingStateProps {
  message?: string;
  fullPage?: boolean;
}

export const LoadingState: React.FC<LoadingStateProps> = ({ message = 'Loading…', fullPage = false }) => (
  <div role="status" className={fullPage
    ? 'flex h-screen w-screen flex-col items-center justify-center bg-[#070b18] text-white'
    : 'flex min-h-[400px] flex-col items-center justify-center p-8'}>
    <div className="relative">
      <span className="absolute -inset-3 animate-ping rounded-3xl bg-gold/20 [animation-duration:1.8s]" />
      <BrandMark size={52} />
    </div>
    <span className={`mt-6 text-sm font-medium ${fullPage ? 'text-slate-400' : 'text-slate-500'}`}>{message}</span>
  </div>
);

export default LoadingState;
