import React from 'react';

/** Subtle floating golden Lumos embers (hidden automatically in Modern Light theme) */
export const MagicalBackdrop: React.FC = () => {
  const embers = [
    { left: '8%', top: '14%', size: 4, delay: '0s', duration: '7s' },
    { left: '22%', top: '72%', size: 3, delay: '1.5s', duration: '9s' },
    { left: '38%', top: '26%', size: 5, delay: '0.8s', duration: '8s' },
    { left: '54%', top: '82%', size: 3, delay: '2.2s', duration: '10s' },
    { left: '68%', top: '18%', size: 4, delay: '1.1s', duration: '7.5s' },
    { left: '84%', top: '64%', size: 5, delay: '2.8s', duration: '9.5s' },
    { left: '91%', top: '34%', size: 3, delay: '0.4s', duration: '8.5s' },
    { left: '14%', top: '46%', size: 3, delay: '3.1s', duration: '11s' },
  ];

  return (
    <div
      aria-hidden="true"
      className="hp-only fixed inset-0 pointer-events-none overflow-hidden z-0"
    >
      {embers.map((e, idx) => (
        <span
          key={idx}
          className="hp-ember absolute rounded-full"
          style={{
            left: e.left,
            top: e.top,
            width: `${e.size}px`,
            height: `${e.size}px`,
            animationDelay: e.delay,
            animationDuration: e.duration,
          }}
        />
      ))}
    </div>
  );
};

/** Antique gold SVG corner filigree ornaments (hidden in Modern Light theme) */
export const VintageCorners: React.FC<{ color?: string }> = ({
  color = '#8c6723',
}) => (
  <div className="hp-only contents">
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      className="w-6 h-6 absolute top-2.5 left-2.5 pointer-events-none opacity-75"
      fill="none"
    >
      <path
        d="M2 24V7C2 4.2 4.2 2 7 2H24M6 16V8.5C6 7.1 7.1 6 8.5 6H16"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="6" cy="6" r="1.6" fill={color} />
    </svg>
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      className="w-6 h-6 absolute top-2.5 right-2.5 pointer-events-none opacity-75 -scale-x-100"
      fill="none"
    >
      <path
        d="M2 24V7C2 4.2 4.2 2 7 2H24M6 16V8.5C6 7.1 7.1 6 8.5 6H16"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="6" cy="6" r="1.6" fill={color} />
    </svg>
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      className="w-6 h-6 absolute bottom-2.5 left-2.5 pointer-events-none opacity-75 -scale-y-100"
      fill="none"
    >
      <path
        d="M2 24V7C2 4.2 4.2 2 7 2H24M6 16V8.5C6 7.1 7.1 6 8.5 6H16"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="6" cy="6" r="1.6" fill={color} />
    </svg>
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      className="w-6 h-6 absolute bottom-2.5 right-2.5 pointer-events-none opacity-75 scale-[-1]"
      fill="none"
    >
      <path
        d="M2 24V7C2 4.2 4.2 2 7 2H24M6 16V8.5C6 7.1 7.1 6 8.5 6H16"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="6" cy="6" r="1.6" fill={color} />
    </svg>
  </div>
);

/** Ornamental divider (Deathly Hallows in Harry Potter; clean hairline in Modern Light) */
export const HogwartsDivider: React.FC<{ dark?: boolean }> = ({ dark = false }) => {
  const lineColor = dark ? 'rgba(212, 175, 55, 0.45)' : 'rgba(140, 103, 35, 0.45)';
  const iconColor = dark ? '#d4af37' : '#8c6723';
  return (
    <div aria-hidden="true" className="hp-divider flex items-center justify-center gap-3 py-1">
      <div
        className="h-px flex-1 max-w-[90px]"
        style={{
          background: `linear-gradient(to right, transparent, ${lineColor})`,
        }}
      />
      <svg viewBox="0 0 28 24" className="hp-only w-6 h-5 shrink-0" fill="none">
        <path
          d="M14 2L25 21H3L14 2Z"
          stroke={iconColor}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <circle cx="14" cy="14.5" r="4.2" stroke={iconColor} strokeWidth="1.3" />
        <line x1="14" y1="2" x2="14" y2="21" stroke={iconColor} strokeWidth="1.3" />
      </svg>
      <div
        className="h-px flex-1 max-w-[90px]"
        style={{
          background: `linear-gradient(to left, transparent, ${lineColor})`,
        }}
      />
    </div>
  );
};
