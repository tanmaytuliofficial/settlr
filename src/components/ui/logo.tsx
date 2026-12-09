import { useId } from 'react';
import { cn } from '@/lib/utils';

export function SettlrMark({ className }: { className?: string }) {
  const gradId = useId();
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 128 128"
      fill="none"
      className={cn('h-9 w-9 shrink-0', className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={gradId}
          x1="0"
          y1="0"
          x2="128"
          y2="128"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#C8FF29" />
          <stop offset="100%" stopColor="#19E65C" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="120" height="120" rx="34" fill={`url(#${gradId})`} />
      <path
        d="M36 46C36 40.4772 40.4772 36 46 36H84C87.3137 36 90 38.6863 90 42V48H46C42.6863 48 40 45.3137 40 42"
        stroke="#0B0D0E"
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="34"
        y="48"
        width="60"
        height="44"
        rx="11"
        stroke="#0B0D0E"
        strokeWidth="6.5"
        strokeLinejoin="round"
      />
      <path
        d="M78 63H94V77H78C74.134 77 71 73.866 71 70C71 66.134 74.134 63 78 63Z"
        stroke="#0B0D0E"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <circle cx="79" cy="70" r="3" fill="#0B0D0E" />
    </svg>
  );
}

export function SettlrLogo({
  showSubtitle = true,
  size = 'md',
  className,
}: {
  showSubtitle?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const gradId = useId();
  const height = size === 'sm' ? 38 : 46;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 340 96"
      height={height}
      fill="none"
      className={cn('w-auto select-none', className)}
      role="img"
      aria-label="Settlr by HackLab"
    >
      <defs>
        <linearGradient
          id={gradId}
          x1="4"
          y1="4"
          x2="88"
          y2="88"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#C8FF29" />
          <stop offset="100%" stopColor="#19E65C" />
        </linearGradient>
      </defs>
      {/* Squircle Mark */}
      <rect x="4" y="6" width="84" height="84" rx="24" fill={`url(#${gradId})`} />
      <path
        d="M27 35C27 31.134 30.134 28 34 28H60C62.2091 28 64 29.7909 64 32V36H34C31.7909 36 30 34.2091 30 32"
        stroke="#0B0D0E"
        strokeWidth="4.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="25"
        y="36"
        width="42"
        height="31"
        rx="8"
        stroke="#0B0D0E"
        strokeWidth="4.6"
        strokeLinejoin="round"
      />
      <path
        d="M56 46.5H67V56.5H56C53.2386 56.5 51 54.2614 51 51.5C51 48.7386 53.2386 46.5 56 46.5Z"
        stroke="#0B0D0E"
        strokeWidth="4.2"
        strokeLinejoin="round"
      />
      <circle cx="56.5" cy="51.5" r="2.2" fill="#0B0D0E" />

      {/* Wordmark in SVG */}
      <text
        x="108"
        y={showSubtitle ? '54' : '60'}
        fill="#F5F7F8"
        fontFamily="Inter, system-ui, -apple-system, sans-serif"
        fontWeight="800"
        fontSize="44"
        letterSpacing="-1.2"
      >
        Settlr
      </text>
      {showSubtitle && (
        <text
          x="110"
          y="79"
          fill="#B0B8C1"
          fontFamily="Inter, system-ui, -apple-system, sans-serif"
          fontWeight="600"
          fontSize="16.5"
          letterSpacing="5"
        >
          BY HACKLAB
        </text>
      )}
    </svg>
  );
}
