'use client';

type ChicharonVariantId = 'classic' | 'curl' | 'laman' | 'puff' | 'spiced';

interface ChicharonParticle {
  id: string;
  variant: ChicharonVariantId;
  left: string;
  size: number;
  duration: string;
  delay: string;
  drift: string;
  spin: string;
  opacity: number;
  desktopOnly?: boolean;
}

const PARTICLES: ChicharonParticle[] = [
  { id: 'p01', variant: 'classic', left: '3%', size: 32, duration: '13.5s', delay: '-2.1s', drift: '18px', spin: '220deg', opacity: 0.28 },
  { id: 'p02', variant: 'curl', left: '10%', size: 26, duration: '15.2s', delay: '-9.4s', drift: '-14px', spin: '-190deg', opacity: 0.24, desktopOnly: true },
  { id: 'p03', variant: 'laman', left: '17%', size: 34, duration: '12.4s', delay: '-5.8s', drift: '22px', spin: '250deg', opacity: 0.3 },
  { id: 'p04', variant: 'puff', left: '25%', size: 24, duration: '14.6s', delay: '-1.5s', drift: '-18px', spin: '-210deg', opacity: 0.24 },
  { id: 'p05', variant: 'spiced', left: '33%', size: 36, duration: '11.8s', delay: '-7.3s', drift: '16px', spin: '240deg', opacity: 0.3, desktopOnly: true },
  { id: 'p06', variant: 'classic', left: '41%', size: 28, duration: '15.8s', delay: '-11.2s', drift: '-16px', spin: '-220deg', opacity: 0.22 },
  { id: 'p07', variant: 'curl', left: '49%', size: 38, duration: '12.9s', delay: '-3.9s', drift: '20px', spin: '260deg', opacity: 0.32, desktopOnly: true },
  { id: 'p08', variant: 'puff', left: '57%', size: 25, duration: '14.1s', delay: '-8.6s', drift: '-15px', spin: '-185deg', opacity: 0.25 },
  { id: 'p09', variant: 'laman', left: '64%', size: 34, duration: '11.6s', delay: '-4.4s', drift: '14px', spin: '230deg', opacity: 0.28 },
  { id: 'p10', variant: 'spiced', left: '72%', size: 28, duration: '15.0s', delay: '-12.1s', drift: '-20px', spin: '-240deg', opacity: 0.24, desktopOnly: true },
  { id: 'p11', variant: 'classic', left: '79%', size: 36, duration: '12.6s', delay: '-6.5s', drift: '18px', spin: '245deg', opacity: 0.3 },
  { id: 'p12', variant: 'curl', left: '86%', size: 26, duration: '14.4s', delay: '-1.9s', drift: '-14px', spin: '-200deg', opacity: 0.25 },
  { id: 'p13', variant: 'puff', left: '91%', size: 32, duration: '13.2s', delay: '-10.3s', drift: '12px', spin: '215deg', opacity: 0.28, desktopOnly: true },
  { id: 'p14', variant: 'spiced', left: '95%', size: 25, duration: '16.0s', delay: '-7.7s', drift: '-16px', spin: '-225deg', opacity: 0.24 },
];

function ChicharonIcon({ variant, pid }: { variant: ChicharonVariantId; pid: string }) {
  switch (variant) {
    case 'classic':
      return (
        <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          <defs>
            <linearGradient id={`c1b-${pid}`} x1="8" y1="12" x2="56" y2="52" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE08D" />
              <stop offset="52%" stopColor="#E59A32" />
              <stop offset="100%" stopColor="#B86214" />
            </linearGradient>
            <linearGradient id={`c1c-${pid}`} x1="12" y1="42" x2="54" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#9A480B" />
              <stop offset="100%" stopColor="#6B2D05" />
            </linearGradient>
          </defs>
          <path
            d="M10 34C8 24 15 15 26 14C34 13 41 16 47 21C54 26 57 35 53 43C49 50 38 52 28 50C17 48 12 43 10 34Z"
            fill={`url(#c1c-${pid})`}
          />
          <path
            d="M11 31C9 22 17 13 28 12C36 11 43 14 49 19C55 24 57 32 52 39C48 45 38 47 28 45C18 43 12 39 11 31Z"
            fill={`url(#c1b-${pid})`}
            stroke="#8F450D"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <ellipse cx="24" cy="24" rx="5.5" ry="3.8" transform="rotate(-14 24 24)" fill="#FFF2B8" opacity="0.82" />
          <ellipse cx="38" cy="23" rx="4.5" ry="3.2" transform="rotate(12 38 23)" fill="#FFE699" opacity="0.78" />
          <ellipse cx="45" cy="33" rx="4" ry="2.8" transform="rotate(-8 45 33)" fill="#FFF0B3" opacity="0.72" />
          <ellipse cx="29" cy="35" rx="6" ry="3.6" transform="rotate(8 29 35)" fill="#D9821E" opacity="0.65" />
          <circle cx="20" cy="33" r="2.2" fill="#B45B10" opacity="0.65" />
          <circle cx="35" cy="31" r="2" fill="#A6510D" opacity="0.6" />
          <circle cx="43" cy="26" r="1.6" fill="#9E4A0B" opacity="0.55" />
          <circle cx="29" cy="20" r="1.4" fill="#B45B10" opacity="0.5" />
          <path d="M18 39C24 42 35 43 44 40" stroke="#7A3607" strokeWidth="1.8" strokeLinecap="round" opacity="0.55" />
        </svg>
      );
    case 'curl':
      return (
        <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          <defs>
            <linearGradient id={`c2b-${pid}`} x1="12" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFE699" />
              <stop offset="50%" stopColor="#E89E34" />
              <stop offset="100%" stopColor="#AE5912" />
            </linearGradient>
          </defs>
          <path
            d="M16 42C11 33 13 19 24 13C35 8 49 13 53 24C56 32 52 40 45 43C40 45 36 41 38 36C39 33 42 32 41 28C40 23 33 21 28 24C23 27 23 34 27 38C30 41 34 42 33 47C32 52 21 51 16 42Z"
            fill={`url(#c2b-${pid})`}
            stroke="#8A410B"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <ellipse cx="26" cy="18" rx="4.2" ry="2.6" transform="rotate(-24 26 18)" fill="#FFF4C2" opacity="0.85" />
          <ellipse cx="42" cy="19" rx="4.4" ry="2.8" transform="rotate(24 42 19)" fill="#FFEBA3" opacity="0.8" />
          <ellipse cx="19" cy="31" rx="3.4" ry="4.6" transform="rotate(-12 19 31)" fill="#FFF1B8" opacity="0.72" />
          <circle cx="34" cy="16" r="1.9" fill="#A64E0C" opacity="0.6" />
          <circle cx="48" cy="29" r="2.2" fill="#A64E0C" opacity="0.58" />
          <circle cx="24" cy="43" r="2.1" fill="#9E4A0B" opacity="0.62" />
          <circle cx="44" cy="38" r="1.6" fill="#9E4A0B" opacity="0.55" />
          <path d="M19 39C21 44 26 46 30 46" stroke="#7A3607" strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
        </svg>
      );
    case 'laman':
      return (
        <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          <defs>
            <linearGradient id={`c3s-${pid}`} x1="10" y1="14" x2="54" y2="34" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFE89E" />
              <stop offset="60%" stopColor="#E79B30" />
              <stop offset="100%" stopColor="#C67018" />
            </linearGradient>
            <linearGradient id={`c3m-${pid}`} x1="14" y1="34" x2="52" y2="52" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#9E4B1B" />
              <stop offset="100%" stopColor="#6B2B0E" />
            </linearGradient>
          </defs>
          <path
            d="M12 35C14 44 23 50 35 50C46 50 53 44 54 36L52 30L12 31V35Z"
            fill={`url(#c3m-${pid})`}
            stroke="#572108"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M10 31C10 22 17 15 26 15C30 15 33 13 38 14C46 15 54 21 55 29C55 34 49 37 42 36C37 35 33 38 26 37C17 37 10 36 10 31Z"
            fill={`url(#c3s-${pid})`}
            stroke="#8B430C"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M16 40C24 42 39 42 49 39" stroke="#C87544" strokeWidth="1.8" strokeLinecap="round" opacity="0.65" />
          <ellipse cx="23" cy="23" rx="4.5" ry="2.8" transform="rotate(-12 23 23)" fill="#FFF4C2" opacity="0.85" />
          <ellipse cx="38" cy="21" rx="5" ry="2.9" transform="rotate(10 38 21)" fill="#FFECA6" opacity="0.8" />
          <ellipse cx="47" cy="28" rx="3.4" ry="2.2" fill="#FFF0B3" opacity="0.7" />
          <circle cx="30" cy="28" r="2" fill="#A9530E" opacity="0.6" />
          <circle cx="41" cy="30" r="1.8" fill="#A9530E" opacity="0.55" />
          <circle cx="19" cy="30" r="1.6" fill="#A9530E" opacity="0.55" />
        </svg>
      );
    case 'puff':
      return (
        <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          <defs>
            <radialGradient id={`c4b-${pid}`} cx="38%" cy="32%" r="65%">
              <stop offset="0%" stopColor="#FFF0B3" />
              <stop offset="55%" stopColor="#EC9F35" />
              <stop offset="100%" stopColor="#B55D12" />
            </radialGradient>
          </defs>
          <path
            d="M22 15C28 10 38 11 43 17C50 18 55 25 53 33C55 41 48 49 40 49C34 54 23 53 19 46C11 44 8 35 12 28C11 20 16 16 22 15Z"
            fill={`url(#c4b-${pid})`}
            stroke="#8E440C"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="25" cy="24" r="4.6" fill="#FFF5C8" opacity="0.82" />
          <circle cx="40" cy="25" r="3.8" fill="#FFEB9E" opacity="0.75" />
          <circle cx="22" cy="37" r="3.4" fill="#FFE694" opacity="0.65" />
          <circle cx="38" cy="39" r="4.2" fill="#D57D1B" opacity="0.62" />
          <circle cx="32" cy="31" r="2.2" fill="#A8500D" opacity="0.6" />
          <circle cx="45" cy="34" r="1.9" fill="#9E4A0B" opacity="0.58" />
          <circle cx="29" cy="43" r="1.8" fill="#9E4A0B" opacity="0.55" />
          <circle cx="33" cy="19" r="1.5" fill="#B45B10" opacity="0.5" />
        </svg>
      );
    case 'spiced':
      return (
        <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          <defs>
            <linearGradient id={`c5b-${pid}`} x1="12" y1="16" x2="54" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE18E" />
              <stop offset="52%" stopColor="#E39229" />
              <stop offset="100%" stopColor="#AF5810" />
            </linearGradient>
          </defs>
          <path
            d="M12 27C14 20 22 17 30 19C38 21 44 17 50 20C55 23 56 32 52 38C48 44 40 46 32 44C24 42 18 46 13 41C9 37 10 32 12 27Z"
            fill={`url(#c5b-${pid})`}
            stroke="#8A400A"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <ellipse cx="22" cy="27" rx="4.2" ry="2.5" transform="rotate(-15 22 27)" fill="#FFF2BA" opacity="0.82" />
          <ellipse cx="42" cy="27" rx="4.4" ry="2.6" transform="rotate(14 42 27)" fill="#FFE99E" opacity="0.78" />
          <ellipse cx="32" cy="36" rx="4.8" ry="2.4" fill="#D57A19" opacity="0.6" />
          <circle cx="19" cy="35" r="1.7" fill="#C93418" />
          <circle cx="33" cy="25" r="1.6" fill="#C93418" />
          <circle cx="46" cy="35" r="1.7" fill="#C93418" />
          <circle cx="27" cy="32" r="1.2" fill="#7D3706" opacity="0.7" />
          <circle cx="39" cy="33" r="1.3" fill="#7D3706" opacity="0.65" />
          <circle cx="48" cy="27" r="1.1" fill="#C93418" opacity="0.85" />
        </svg>
      );
  }
}

/** Decorative falling Santa Maria chicharon particles for the homepage hero banner. */
export default function ChicharonRain() {
  return (
    <div
      className="absolute inset-0 overflow-hidden pointer-events-none select-none z-0"
      aria-hidden="true"
    >
      {PARTICLES.map((p) => (
        <div
          key={p.id}
          className={`chicharon-fall-piece ${p.desktopOnly ? 'hidden sm:block' : ''}`}
          style={
            {
              left: p.left,
              width: `${p.size}px`,
              height: `${p.size}px`,
              '--chicharon-dur': p.duration,
              '--chicharon-delay': p.delay,
              '--chicharon-drift': p.drift,
              '--chicharon-spin': p.spin,
              '--chicharon-opacity': p.opacity,
            } as React.CSSProperties
          }
        >
          <ChicharonIcon variant={p.variant} pid={p.id} />
        </div>
      ))}
    </div>
  );
}
