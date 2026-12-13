type ChipProps = {
  size?: number;
  className?: string;
  style?: React.CSSProperties;
  variant?: number;
};

const SHAPES = [
  "M8 40 C6 20 26 6 46 8 C64 9 80 22 78 42 C77 60 62 74 42 74 C22 75 9 60 8 40Z",
  "M10 34 C14 14 38 4 56 12 C74 20 80 40 70 56 C60 72 34 76 20 64 C9 55 7 44 10 34Z",
  "M6 46 C4 26 22 10 40 10 C58 9 78 18 80 36 C82 56 66 70 46 72 C28 74 8 64 6 46Z",
];

/** Golden potato-chip silhouette used for floating/storm chips. */
export function Chip({ size = 60, className, style, variant = 0 }: ChipProps) {
  const id = `chipg${variant % 3}`;
  return (
    <svg
      viewBox="0 0 86 82"
      width={size}
      height={size}
      className={className}
      style={style}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={id} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#fff2b8" />
          <stop offset="55%" stopColor="#f3c552" />
          <stop offset="100%" stopColor="#d79a2b" />
        </radialGradient>
      </defs>
      <path d={SHAPES[variant % 3]} fill={`url(#${id})`} />
      <path d="M20 40 C34 32 52 32 66 40" stroke="rgba(255,255,255,0.35)" strokeWidth="2" fill="none" />
      <circle cx="36" cy="30" r="1.6" fill="rgba(140,70,10,0.45)" />
      <circle cx="54" cy="52" r="1.4" fill="rgba(140,70,10,0.45)" />
      <circle cx="30" cy="56" r="1.2" fill="rgba(140,70,10,0.45)" />
    </svg>
  );
}

/** Deterministic pseudo-random list (safe to compute at module level). */
export function scatter(count: number, seed: number) {
  let s = seed;
  const r = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  return Array.from({ length: count }, (_, i) => ({
    i,
    x: r(),
    y: r(),
    size: r(),
    rot: r(),
    speed: r(),
    variant: Math.floor(r() * 3),
  }));
}
