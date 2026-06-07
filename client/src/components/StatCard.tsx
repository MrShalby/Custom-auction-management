import React from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon?: React.ReactNode;
  description?: string;
  trend?: {
    value: string;
    type: 'positive' | 'negative' | 'neutral';
  };
  gradient?: 'blue' | 'purple' | 'green' | 'red' | 'gold' | 'indigo';
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  icon,
  description,
  trend,
  gradient
}) => {
  // If gradient is specified, use colorful card style
  if (gradient) {
    const gradientClass = {
      blue: 'stat-card-blue',
      purple: 'stat-card-purple',
      green: 'stat-card-green',
      red: 'stat-card-red',
      gold: 'stat-card-gold',
      indigo: 'stat-card-indigo',
    }[gradient];

    return (
      <div className={`${gradientClass} rounded-2xl p-5 text-white relative overflow-hidden group card-hover hover:-translate-y-1 hover:shadow-lg cursor-default`}>
        {/* Decorative circle */}
        <div className="absolute -top-4 -right-4 w-20 h-20 bg-white/10 rounded-full" />
        <div className="absolute -bottom-6 -right-6 w-24 h-24 bg-white/5 rounded-full" />

        <div className="relative z-10 flex items-start justify-between">
          <div className="space-y-2">
            <span className="text-[11px] font-semibold text-white/80 uppercase tracking-wider block">
              {title}
            </span>
            <div className="text-3xl font-heading font-bold tracking-tight">
              {value}
            </div>
            {description && (
              <p className="text-[11px] text-white/70 font-medium">{description}</p>
            )}
          </div>
          {icon && (
            <div className="p-2.5 bg-white/15 rounded-xl backdrop-blur-sm text-white">
              {React.isValidElement(icon)
                ? React.cloneElement(icon as React.ReactElement, { className: `${(icon.props as any).className || ''} !text-white`.trim() })
                : icon}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Default white card style
  return (
    <div className="card card-hover rounded-2xl p-5 flex items-start justify-between relative overflow-hidden group">
      <div className="space-y-1.5 relative z-10">
        <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
          {title}
        </span>
        <div className="text-2xl font-heading font-bold tracking-tight text-slate-900">
          {value}
        </div>
        {description && <p className="text-[11px] text-slate-500 font-medium">{description}</p>}
        {trend && (
          <div className="flex items-center gap-1 text-[11px]">
            <span className={`font-semibold ${
              trend.type === 'positive' ? 'text-emerald-600' :
              trend.type === 'negative' ? 'text-red-600' : 'text-slate-400'
            }`}>
              {trend.value}
            </span>
          </div>
        )}
      </div>
      {icon && (
        <div className="p-3 bg-blue-50 text-primary rounded-xl border border-blue-100 relative z-10">
          {icon}
        </div>
      )}
    </div>
  );
};

export default StatCard;
