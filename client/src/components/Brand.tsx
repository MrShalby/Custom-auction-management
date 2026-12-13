import { Gavel } from 'lucide-react';

export function BrandMark({ size = 40 }: { size?: number }) {
  return (
    <span
      className="relative grid shrink-0 place-items-center overflow-hidden rounded-xl text-[#070b18]"
      style={{
        width: size, height: size,
        background: 'linear-gradient(140deg, #ffe48a 0%, #f5b700 55%, #d99a00 100%)',
        boxShadow: 'inset 0 1px 0 rgb(255 255 255 / 55%), 0 8px 22px -8px rgb(245 183 0 / 65%)',
      }}
    >
      <Gavel size={Math.round(size * 0.48)} strokeWidth={2.4} />
    </span>
  );
}

export function Brand({ dark = true, subtitle }: { dark?: boolean; subtitle?: string }) {
  return (
    <span className="flex items-center gap-3">
      <BrandMark />
      <span className="leading-none">
        <span className={`block font-heading text-[17px] font-bold tracking-tight ${dark ? 'text-white' : 'text-slate-900'}`}>
          Auction<span className="text-gold">.</span>
        </span>
        {subtitle && <span className={`mt-1 block text-[11px] font-semibold uppercase tracking-[0.14em] ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{subtitle}</span>}
      </span>
    </span>
  );
}

export default Brand;
