type Props = { id: number };

export function SymbolArt({ id }: Props) {
  switch (id) {
    case 0:
      return <Cafe />;
    case 1:
      return <Ola />;
    case 2:
      return <Lapa />;
    case 3:
      return <Volcan />;
    case 4:
      return <Perezoso />;
    default:
      return <Guaria />;
  }
}

function Cafe() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <ellipse cx="36" cy="62" rx="22" ry="5" fill="#e7d3b4" />
      <path
        d="M16 32h36v16c0 10-8 16-18 16s-18-6-18-16V32z"
        fill="#6f4e37"
      />
      <path d="M18 34h32v6H18z" fill="#8a6349" />
      <path
        d="M52 36h8c6 0 10 4 10 9s-4 9-10 9h-8"
        fill="none"
        stroke="#6f4e37"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M28 26c0-6 2-8 2-12M38 26c0-6 2-8 2-12"
        fill="none"
        stroke="#c4a484"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Ola() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <circle cx="58" cy="20" r="8" fill="#e0b15a" />
      <path
        d="M8 46c6-8 10-8 16 0s10 8 16 0 10-8 16 0 10 8 16 0"
        fill="none"
        stroke="#1f7a8c"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M8 58c6-8 10-8 16 0s10 8 16 0 10-8 16 0 10 8 16 0"
        fill="none"
        stroke="#7ec8c3"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Lapa() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <path d="M18 46c10 14 28 16 40 4" fill="none" stroke="#3d6fbf" strokeWidth="4" strokeLinecap="round" />
      <path d="M22 50c8 10 18 12 28 6" fill="none" stroke="#f2c14e" strokeWidth="4" strokeLinecap="round" />
      <path d="M26 54c6 6 12 8 18 4" fill="none" stroke="#d64545" strokeWidth="4" strokeLinecap="round" />
      <path d="M30 40c8-16 22-20 34-12-8 2-16 10-18 20-8 2-14-2-16-8z" fill="#d64545" />
      <path d="M40 42c6-2 12 2 14 8-8 2-14 0-18-4 0-2 2-4 4-4z" fill="#f2c14e" />
      <circle cx="56" cy="30" r="3" fill="#1c140f" />
      <path d="M60 32c6 2 10 2 14-2" fill="none" stroke="#f2c14e" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function Volcan() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <path d="M10 64 L32 28 h16 L70 64z" fill="#4e5d55" />
      <path d="M34 30h12l-2 14H36z" fill="#2c2420" />
      <path d="M38 40c2 6-2 10-4 16h12c0-6 2-10 0-16" fill="#ef5d3c" />
      <circle cx="28" cy="24" r="5" fill="#d9d3cc" opacity="0.85" />
      <circle cx="40" cy="18" r="7" fill="#f4efe8" opacity="0.9" />
      <circle cx="52" cy="24" r="4" fill="#d9d3cc" opacity="0.75" />
    </svg>
  );
}

function Perezoso() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <circle cx="40" cy="42" r="22" fill="#c4a574" />
      <path d="M22 40c4 10 32 10 36 0" fill="#6b5344" />
      <circle cx="32" cy="40" r="3.2" fill="#f7f1e4" />
      <circle cx="48" cy="40" r="3.2" fill="#f7f1e4" />
      <circle cx="32" cy="40" r="1.5" fill="#1c140f" />
      <circle cx="48" cy="40" r="1.5" fill="#1c140f" />
      <path d="M34 52c4 4 8 4 12 0" fill="none" stroke="#6b5344" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M24 20c6 6 8 6 10-2" fill="#2f6b45" />
      <path d="M46 16c2 8 6 8 12 2" fill="#3e8a58" />
    </svg>
  );
}

function Guaria() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <ellipse cx="40" cy="18" rx="8" ry="14" fill="#b6509e" transform="rotate(0 40 40)" />
      <ellipse cx="40" cy="18" rx="8" ry="14" fill="#c86aaf" transform="rotate(72 40 40)" />
      <ellipse cx="40" cy="18" rx="8" ry="14" fill="#b6509e" transform="rotate(144 40 40)" />
      <ellipse cx="40" cy="18" rx="8" ry="14" fill="#c86aaf" transform="rotate(216 40 40)" />
      <ellipse cx="40" cy="18" rx="8" ry="14" fill="#b6509e" transform="rotate(288 40 40)" />
      <circle cx="40" cy="40" r="7" fill="#f2c14e" />
    </svg>
  );
}
