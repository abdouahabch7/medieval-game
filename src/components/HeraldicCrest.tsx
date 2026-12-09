import type { CrestShape, HelmStyle, WeaponStyle } from '../game/types';

interface HeraldicCrestProps {
  shape: CrestShape;
  className?: string;
}

export function HeraldicCrest({ shape, className = 'w-6 h-6' }: HeraldicCrestProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M5.5 4.5h21v11.5c0 6.8-4.5 11.2-10.5 13-6-1.8-10.5-6.2-10.5-13V4.5z"
        stroke="currentColor"
        strokeWidth="1.6"
        fill="rgba(212,162,76,0.14)"
      />
      <path
        d="M8 7h16v8.8c0 5.1-3.3 8.6-8 10.1-4.7-1.5-8-5-8-10.1V7z"
        stroke="currentColor"
        strokeWidth="0.8"
        strokeOpacity="0.45"
      />
      {shape === 'sun' && (
        <>
          <circle cx="16" cy="14" r="3.4" stroke="currentColor" strokeWidth="1.6" />
          <path
            d="M16 8.2v1.8M16 18v1.8M10.2 14H12M20 14h1.8M12 10l1.3 1.3M18.7 16.7L20 18M20 10l-1.3 1.3M13.3 16.7L12 18"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </>
      )}
      {shape === 'willow' && (
        <path
          d="M16 8v14M16 11c-3.5 0.5-5 3-5.5 6.5M16 11c3.5 0.5 5 3 5.5 6.5M16 14.5c-2.2 0.6-3.2 2.2-3.5 4.5M16 14.5c2.2 0.6 3.2 2.2 3.5 4.5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      )}
      {shape === 'tower' && (
        <path
          d="M11 22V12h10v10M11 12V9h2.5v1.5h2.5V9h2.5v1.5H21V12M14.5 22v-4a1.5 1.5 0 0 1 3 0v4"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {shape === 'crescent' && (
        <path
          d="M18.5 9.2a6 6 0 1 0 3.2 9.8A5.2 5.2 0 0 1 18.5 9.2z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      )}
      {shape === 'chalice' && (
        <path
          d="M11 9h10c0 4-2 6.5-5 7.5-3-1-5-3.5-5-7.5zM16 16.5V22M12.5 22h7"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

export function WeaponIllustration({
  style,
  bladeHex,
  guardHex,
  className = 'w-28 h-28',
}: {
  style: WeaponStyle;
  bladeHex: string;
  guardHex: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
      <g transform="rotate(42 60 60)">
        {/* Pommel */}
        <circle cx="60" cy="105" r={style === 'gilded' ? 6 : 4.8} fill={guardHex} />
        {/* Grip */}
        <rect x="57.2" y="84" width="5.6" height="17" rx="1.5" fill="#5A3D28" stroke={guardHex} strokeWidth="0.9" />
        {/* Guard variants */}
        {style === 'claymore' ? (
          <>
            <path d="M60 84 L41 72 M60 84 L79 72" stroke={guardHex} strokeWidth="4" strokeLinecap="round" />
            <circle cx="40" cy="71" r="3.4" stroke={guardHex} strokeWidth="1.8" />
            <circle cx="80" cy="71" r="3.4" stroke={guardHex} strokeWidth="1.8" />
          </>
        ) : style === 'estoc' ? (
          <>
            <path d="M44 84 H76" stroke={guardHex} strokeWidth="3.2" strokeLinecap="round" />
            <path d="M63 84 C74 87, 74 100, 62 103" stroke={guardHex} strokeWidth="2.2" fill="none" />
          </>
        ) : style === 'gilded' ? (
          <path d="M41 77 Q60 92 79 77" stroke={guardHex} strokeWidth="4" strokeLinecap="round" fill="none" />
        ) : (
          <>
            <path d="M40 84 H80" stroke={guardHex} strokeWidth={style === 'bastard' ? 4.2 : 3.5} strokeLinecap="round" />
            <circle cx="40" cy="84" r="2.6" fill={guardHex} />
            <circle cx="80" cy="84" r="2.6" fill={guardHex} />
          </>
        )}
        {/* Blade */}
        <path
          d={
            style === 'estoc'
              ? 'M57.5 82 L58.4 20 L60 11 L61.6 20 L62.5 82 Z'
              : style === 'claymore'
                ? 'M55.2 82 L56.5 22 L60 10 L63.5 22 L64.8 82 Z'
                : 'M56.2 82 L57.4 21 L60 11 L62.6 21 L63.8 82 Z'
          }
          fill={bladeHex}
          stroke="rgba(28,24,20,0.45)"
          strokeWidth="1"
        />
        {/* Fuller groove */}
        <line
          x1="60"
          y1="78"
          x2="60"
          y2="28"
          stroke={style === 'gilded' ? guardHex : 'rgba(60,68,78,0.6)'}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export function HelmIllustration({
  style,
  tabardHex,
  trimHex,
  steelHex,
  className = 'w-28 h-28',
}: {
  style: HelmStyle;
  tabardHex: string;
  trimHex: string;
  steelHex: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
      {/* Shoulders & Tabard Silhouette */}
      <path
        d="M24 106 C26 84, 38 78, 60 78 C82 78, 94 84, 96 106 Z"
        fill={tabardHex}
        stroke={trimHex}
        strokeWidth="1.8"
      />
      <rect x="55" y="79" width="10" height="27" fill={trimHex} fillOpacity="0.85" />
      <path
        d="M22 92 C24 79, 34 74, 44 77 L40 93 Z M98 92 C96 79, 86 74, 76 77 L80 93 Z"
        fill={steelHex}
        stroke={trimHex}
        strokeWidth="1.4"
      />
      {/* Gorget */}
      <path d="M46 76 Q60 84 74 76 L72 68 H48 Z" fill={steelHex} stroke={trimHex} strokeWidth="1.3" />
      {/* Helmet Variants */}
      {style === 'greathelm' ? (
        <>
          <path d="M41 34 L60 22 L79 34 V68 H41 Z" fill={steelHex} stroke="rgba(28,24,20,0.5)" strokeWidth="1.2" />
          <path d="M44 45 H76" stroke="#24201C" strokeWidth="4" />
          <path d="M60 30 V66 M43 45 H77" stroke={trimHex} strokeWidth="2.4" />
        </>
      ) : style === 'pointed' ? (
        <>
          <path d="M43 64 L48 22 L60 15 L72 24 L76 64 Z" fill={steelHex} stroke="rgba(28,24,20,0.45)" strokeWidth="1.2" />
          <path d="M58 40 L84 48 L60 56 Z" fill={steelHex} stroke={trimHex} strokeWidth="1.4" />
        </>
      ) : style === 'sallet' ? (
        <>
          <path d="M36 62 C36 30, 48 24, 62 24 C75 24, 82 34, 82 48 L40 52 L28 65 Z" fill={steelHex} stroke="rgba(28,24,20,0.45)" strokeWidth="1.2" />
          <path d="M56 44 H82" stroke="#24201C" strokeWidth="3.2" />
          <path d="M43 37 Q62 32 79 40" stroke={trimHex} strokeWidth="1.6" />
        </>
      ) : style === 'crowned' ? (
        <>
          <ellipse cx="60" cy="46" rx="19" ry="22" fill={steelHex} stroke="rgba(28,24,20,0.45)" strokeWidth="1.2" />
          <path d="M41 31 L47 22 L53 29 L60 20 L67 29 L73 22 L79 31 Z" fill={trimHex} />
          <path d="M48 45 H74" stroke="#24201C" strokeWidth="3.2" />
        </>
      ) : (
        <>
          <path d="M44 44 C44 27, 76 27, 76 44 Z" fill={steelHex} />
          <path d="M32 45 H88 L82 51 H38 Z" fill={steelHex} stroke={trimHex} strokeWidth="1.3" />
          <rect x="48" y="51" width="24" height="15" rx="5" fill="#5A3D28" />
        </>
      )}
    </svg>
  );
}

export function CloisterTitleLockup() {
  return (
    <div className="flex items-center gap-4">
      <svg
        viewBox="0 0 64 64"
        fill="none"
        className="w-14 h-14 text-[#D4A24C] shrink-0"
        aria-hidden="true"
      >
        <path
          d="M14 54V28a18 18 0 0 1 36 0v26"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M20 54V29a12 12 0 0 1 24 0v25"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeOpacity="0.6"
        />
        <path
          d="M18 46L44 18M44 18l-1 4M44 18l-4 1M21 38l5 5"
          stroke="#F5EFE6"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M46 46L20 18M20 18l1 4M20 18l4 1M43 38l-5 5"
          stroke="#F5EFE6"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M10 54h44" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <div>
        <p className="text-xs font-medium tracking-[0.14em] text-[#D4A24C] mb-1">
          Saint-Aurelian Monastery Lists
        </p>
        <h1 className="font-[var(--font-display)] text-4xl md:text-5xl font-semibold tracking-tight text-[#F5EFE6] leading-none">
          Cloister of Steel
        </h1>
      </div>
    </div>
  );
}
