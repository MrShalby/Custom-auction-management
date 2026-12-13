import { initials, teamColors } from '../lib/ui';

interface AvatarProps {
  name: string | null | undefined;
  colorKey?: string | number | null;
  imageUrl?: string | null;
  size?: number;
  rounded?: 'full' | 'xl';
  className?: string;
}

/** Initials avatar with a deterministic gradient, optionally overlaid with an image. */
export function Avatar({ name, colorKey, imageUrl, size = 40, rounded = 'xl', className = '' }: AvatarProps) {
  const colors = teamColors(colorKey ?? name);
  return (
    <span
      aria-hidden="true"
      className={`relative grid shrink-0 place-items-center overflow-hidden font-heading font-bold text-white ${rounded === 'full' ? 'rounded-full' : 'rounded-xl'} ${className}`}
      style={{ width: size, height: size, background: colors.gradient, fontSize: Math.max(11, Math.round(size * 0.36)), boxShadow: 'inset 0 1px 0 rgb(255 255 255 / 25%)' }}
    >
      {initials(name)}
      {imageUrl && (
        <img key={imageUrl} src={imageUrl} alt="" loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
          onError={event => { event.currentTarget.style.display = 'none'; }} />
      )}
    </span>
  );
}

export default Avatar;
