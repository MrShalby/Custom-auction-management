import React from 'react';
import { Gavel, History } from 'lucide-react';
import { teamColors } from '../lib/ui';

interface BidHistoryProps {
  bids: {
    id: number;
    amount: number;
    created_at: string;
    team_name: string | null;
    team_id: number | null;
    event_type?: string;
  }[];
}

const formatTime = (timeStr: string) => {
  const date = new Date(timeStr);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
};

export const BidHistory: React.FC<BidHistoryProps> = ({ bids }) => (
  <div className="card flex h-full flex-col overflow-hidden">
    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
      <h4 className="section-heading flex items-center gap-2.5">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#070b18] text-gold"><History className="h-4 w-4" /></span>
        Bid history
      </h4>
      <span className="status-badge tabular-nums">{bids.length} {bids.length === 1 ? 'bid' : 'bids'}</span>
    </div>

    <div className="max-h-[360px] flex-1 overflow-y-auto p-3">
      {bids.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center text-slate-400">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-slate-50"><Gavel className="h-6 w-6 opacity-40" /></span>
          <p className="mt-3 text-sm font-medium">Waiting for the first bid…</p>
        </div>
      ) : (
        <ol className="relative">
          {bids.map((bid, index) => {
            const isHighest = index === 0;
            const color = teamColors(bid.team_id ?? bid.team_name).solid;
            return (
              <li key={bid.id} className={`relative flex animate-slide-in items-center justify-between gap-3 rounded-xl px-3 py-3 ${isHighest ? 'bg-gradient-to-r from-amber-50 to-transparent' : ''}`}>
                {index < bids.length - 1 && <span aria-hidden="true" className="absolute left-[19px] top-8 h-[calc(100%-12px)] w-px bg-slate-200" />}
                <div className="flex min-w-0 items-center gap-3">
                  <span className="relative z-[1] h-3.5 w-3.5 shrink-0 rounded-full border-[3px] border-white shadow-[0_0_0_1px_rgba(15,23,42,.08)]" style={{ background: isHighest ? '#f5b700' : color }} />
                  <div className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-slate-800">{bid.event_type === 'bid_correction' ? 'Bid corrected' : bid.team_name || 'Bid placed'}</span>
                    <span className="block text-xs text-slate-400">{formatTime(bid.created_at)}</span>
                  </div>
                </div>
                <span className={`shrink-0 font-heading text-sm font-bold tabular-nums ${isHighest ? 'text-amber-600' : 'text-slate-600'}`}>
                  {bid.amount.toLocaleString()}
                  {isHighest && <span className="ml-2 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700">Top</span>}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  </div>
);

export default BidHistory;
