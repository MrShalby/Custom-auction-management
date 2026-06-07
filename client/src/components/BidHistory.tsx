import React from 'react';
import { Gavel, TrendingUp } from 'lucide-react';

interface BidHistoryProps {
  bids: {
    id: number;
    amount: number;
    created_at: string;
    team_name: string;
    team_id: number;
  }[];
}

export const BidHistory: React.FC<BidHistoryProps> = ({ bids }) => {
  const formatTime = (timeStr: string) => {
    try {
      const date = new Date(timeStr);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch {
      return '';
    }
  };

  return (
    <div className="card rounded-2xl p-5 flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
        <h4 className="text-[13px] font-heading font-bold text-slate-800 flex items-center gap-2">
          <div className="p-1.5 bg-blue-50 rounded-lg">
            <Gavel className="w-4 h-4 text-primary" />
          </div>
          Bid History
        </h4>
        <span className="text-[11px] bg-slate-100 text-slate-600 font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
          <TrendingUp className="w-3 h-3" />
          {bids.length}
        </span>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto space-y-2 pr-1 max-h-[300px]">
        {bids.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 py-8">
            <Gavel className="w-8 h-8 opacity-20 mb-2" />
            <p className="text-[12px]">Waiting for first bid...</p>
          </div>
        ) : (
          bids.map((bid, index) => {
            const isHighest = index === 0;
            return (
              <div
                key={bid.id}
                className={`flex items-center justify-between p-3 rounded-xl border transition-all animate-slide-in ${
                  isHighest
                    ? 'bg-amber-50 border-amber-200 shadow-sm'
                    : 'bg-slate-50 border-slate-100 hover:border-slate-200'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={`w-2 h-2 rounded-full flex-shrink-0 ${isHighest ? 'bg-amber-500 animate-pulse' : 'bg-slate-300'}`} />
                  <div className="truncate">
                    <span className="font-semibold text-[12px] text-slate-800 block">{bid.team_name}</span>
                    <span className="text-[10px] text-slate-400 block">
                      {formatTime(bid.created_at)}
                    </span>
                  </div>
                </div>

                <div className="text-right flex-shrink-0">
                  <span className={`font-mono text-[13px] font-bold block ${isHighest ? 'text-primary' : 'text-slate-700'}`}>
                    ₹{bid.amount.toLocaleString()}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default BidHistory;
