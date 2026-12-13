// Shared visual helpers: deterministic team colours and initials.

const PALETTE: [string, string][] = [
  ['#2563eb', '#60a5fa'], // blue
  ['#7c3aed', '#a78bfa'], // violet
  ['#059669', '#34d399'], // emerald
  ['#e11d48', '#fb7185'], // rose
  ['#d97706', '#fbbf24'], // amber
  ['#0891b2', '#22d3ee'], // cyan
  ['#c026d3', '#e879f9'], // fuchsia
  ['#4f46e5', '#818cf8'], // indigo
  ['#65a30d', '#a3e635'], // lime
  ['#ea580c', '#fb923c'], // orange
];

function hash(value: string) {
  let h = 0;
  for (let i = 0; i < value.length; i++) h = (h * 31 + value.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function teamColors(key: string | number | null | undefined) {
  const index = typeof key === 'number' ? Math.abs(key) % PALETTE.length : hash(String(key ?? '')) % PALETTE.length;
  const [solid, light] = PALETTE[index];
  return { solid, light, gradient: `linear-gradient(135deg, ${solid} 0%, ${light} 100%)` };
}

export function initials(name: string | null | undefined, count = 2) {
  return (name || '?').trim().split(/\s+/).slice(0, count).map(part => part[0]).join('').toUpperCase();
}

export const AUCTION_STATUS: Record<string, { label: string; tone: 'live' | 'paused' | 'done' | 'idle' }> = {
  active: { label: 'Live', tone: 'live' },
  paused: { label: 'Paused', tone: 'paused' },
  completed: { label: 'Completed', tone: 'done' },
  not_started: { label: 'Not started', tone: 'idle' },
};

export function statusInfo(status?: string) {
  return AUCTION_STATUS[status || 'not_started'] || AUCTION_STATUS.not_started;
}
