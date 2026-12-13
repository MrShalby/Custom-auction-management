import React from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon?: React.ReactNode;
  description?: string;
  trend?: { value: string; type: 'positive' | 'negative' | 'neutral' };
  gradient?: 'blue' | 'purple' | 'green' | 'red' | 'gold' | 'indigo';
}

const TONES: Record<NonNullable<StatCardProps['gradient']>, { tile: string; bar: string }> = {
  blue: { tile: 'from-blue-500 to-blue-600 shadow-blue-500/30', bar: 'from-blue-500/70' },
  purple: { tile: 'from-violet-500 to-purple-600 shadow-violet-500/30', bar: 'from-violet-500/70' },
  green: { tile: 'from-emerald-500 to-teal-600 shadow-emerald-500/30', bar: 'from-emerald-500/70' },
  red: { tile: 'from-rose-500 to-red-600 shadow-rose-500/30', bar: 'from-rose-500/70' },
  gold: { tile: 'from-amber-400 to-orange-500 shadow-amber-500/30', bar: 'from-amber-400/80' },
  indigo: { tile: 'from-indigo-500 to-indigo-600 shadow-indigo-500/30', bar: 'from-indigo-500/70' },
};

export const StatCard: React.FC<StatCardProps> = ({ title, value, icon, description, trend, gradient = 'blue' }) => {
  const tone = TONES[gradient];
  return (
    <div className="card card-hover relative min-w-0 overflow-hidden p-5 sm:p-6">
      <div className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${tone.bar} to-transparent`} />
      <div className="flex items-start justify-between gap-3">
        <span className="text-sm font-medium text-slate-500">{title}</span>
        {icon && <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white shadow-lg ${tone.tile}`}>{icon}</span>}
      </div>
      <p className="auction-amount mt-3 break-words text-[32px] font-bold leading-none text-slate-900 tabular-nums">{value}</p>
      {description && <p className="mt-3 text-xs leading-5 text-slate-500">{description}</p>}
      {trend && <p className="mt-2 text-xs text-slate-500">{trend.value}</p>}
    </div>
  );
};
export default StatCard;
