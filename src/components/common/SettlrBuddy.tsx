import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

type Mood = 'cool' | 'happy' | 'default' | 'love' | 'dizzy';

const MOOD_CYCLE: Mood[] = ['cool', 'happy', 'default', 'love'];

const PAGE_TIPS: Array<{ match: (p: string) => boolean; text: string }> = [
  { match: (p) => p.startsWith('/expenses/new'), text: 'Fast split? Hit All & save in 3s ⚡' },
  { match: (p) => p.startsWith('/settle'), text: 'Tap a debt chip to auto-fill & pay UPI 💸' },
  { match: (p) => p.startsWith('/groups/'), text: 'Every bill stays inside this group.' },
  { match: (p) => p.startsWith('/groups'), text: 'Create a squad. Keep the math clean.' },
  { match: (p) => p.startsWith('/balances'), text: 'Simplified payouts — zero confusion.' },
  { match: (p) => p.startsWith('/profile'), text: 'Add your UPI ID for 1-tap payouts.' },
  { match: () => true, text: 'No noise. Just clean splits. Press N!' },
];

export const SettlrBuddy: React.FC = () => {
  const { pathname } = useLocation();
  const [moodIdx, setMoodIdx] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [showBubble, setShowBubble] = useState(true);
  const [dismissedBubble, setDismissedBubble] = useState(false);

  const tip = (PAGE_TIPS.find((t) => t.match(pathname)) || PAGE_TIPS[PAGE_TIPS.length - 1]).text;

  useEffect(() => {
    setShowBubble(!dismissedBubble);
  }, [pathname, dismissedBubble]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setMoodIdx((prev) => (prev + 1) % MOOD_CYCLE.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, []);

  const mood: Mood = hovered ? 'love' : MOOD_CYCLE[moodIdx];

  return (
    <div className="fixed bottom-[84px] md:bottom-5 right-4 md:right-6 z-30 flex items-end gap-2 pointer-events-none select-none">
      {/* Compact Speech Bubble */}
      {showBubble && (
        <button
          type="button"
          onClick={() => {
            setShowBubble(false);
            setDismissedBubble(true);
          }}
          title="Tap to hide tip"
          className="pointer-events-auto mb-5 max-w-[190px] rounded-2xl rounded-br-sm border border-[#C8FF29]/30 bg-[#0F1214]/95 backdrop-blur-md px-3 py-2 text-left text-[11px] font-medium text-[#F5F7F8] shadow-[0_8px_30px_rgba(0,0,0,0.6)] hover:border-[#C8FF29]/60 transition-colors cursor-pointer"
        >
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#C8FF29] mr-1.5 align-middle" />
          {tip}
        </button>
      )}

      {/* Settlr Buddy Robot */}
      <button
        type="button"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onClick={() => {
          setDismissedBubble(false);
          setShowBubble((v) => !v);
          setMoodIdx((prev) => (prev + 1) % MOOD_CYCLE.length);
        }}
        aria-label="HackLab Buddy"
        className="pointer-events-auto relative h-14 w-14 flex items-center justify-center rounded-full cursor-pointer transition-transform duration-300 hover:scale-110 active:scale-95"
      >
        {/* Subtle Lime Aura */}
        <span className="absolute inset-1 rounded-full bg-[#C8FF29]/20 blur-xl animate-pulse" />

        <svg
          viewBox="0 0 120 120"
          className="relative h-14 w-14 drop-shadow-[0_6px_16px_rgba(200,255,41,0.28)]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Floating Bob Animation */}
          <g className="animate-[bounce_3.6s_ease-in-out_infinite]">
            {/* Cloud Hair / Head Shell */}
            <path
              d="M36 30C36 20 45 14 55 15C59 10 70 10 75 16C85 16 92 23 91 32C97 36 98 46 92 52C91 58 84 62 76 62H44C36 62 29 57 29 50C23 45 24 34 36 30Z"
              fill="#C8FF29"
            />
            <path
              d="M42 29C42 22 49 18 57 19C62 15 70 15 74 20C81 20 86 25 85 32C85 41 79 51 60 51C41 51 35 42 35 34C35 31 38 29 42 29Z"
              fill="#D9FF66"
              opacity="0.35"
            />

            {/* Face Visor */}
            <rect x="34" y="31" width="52" height="27" rx="11" fill="#0B0D0E" />
            <rect
              x="35.5"
              y="32.5"
              width="49"
              height="24"
              rx="9.5"
              stroke="#C8FF29"
              strokeOpacity="0.45"
              strokeWidth="1.2"
            />

            {/* Dynamic Mood Eyes */}
            {mood === 'cool' && (
              <g>
                <rect x="42" y="39" width="15" height="9" rx="3" fill="#C8FF29" />
                <rect x="63" y="39" width="15" height="9" rx="3" fill="#C8FF29" />
                <rect x="57" y="42" width="6" height="2.5" rx="1" fill="#C8FF29" />
                <line x1="45" y1="41" x2="50" y2="41" stroke="#0B0D0E" strokeWidth="1.4" strokeLinecap="round" opacity="0.45" />
                <line x1="66" y1="41" x2="71" y2="41" stroke="#0B0D0E" strokeWidth="1.4" strokeLinecap="round" opacity="0.45" />
              </g>
            )}
            {mood === 'happy' && (
              <g stroke="#C8FF29" strokeWidth="3" strokeLinecap="round" fill="none">
                <path d="M44 45C46 40 52 40 54 45" />
                <path d="M66 45C68 40 74 40 76 45" />
                <path d="M55 50C57.5 52.5 62.5 52.5 65 50" strokeWidth="2.2" />
              </g>
            )}
            {mood === 'love' && (
              <g fill="#C8FF29">
                <path d="M49 48.5L44.8 44.3C43.2 42.7 43.2 40.2 44.8 38.7C46.3 37.3 48.3 37.7 49 39.2C49.7 37.7 51.7 37.3 53.2 38.7C54.8 40.2 54.8 42.7 53.2 44.3L49 48.5Z" />
                <path d="M71 48.5L66.8 44.3C65.2 42.7 65.2 40.2 66.8 38.7C68.3 37.3 70.3 37.7 71 39.2C71.7 37.7 73.7 37.3 75.2 38.7C76.8 40.2 76.8 42.7 75.2 44.3L71 48.5Z" />
              </g>
            )}
            {mood === 'default' && (
              <g>
                <circle cx="49" cy="43.5" r="4.2" fill="#C8FF29" />
                <circle cx="71" cy="43.5" r="4.2" fill="#C8FF29" />
                <circle cx="50.4" cy="42" r="1.4" fill="#FFFFFF" />
                <circle cx="72.4" cy="42" r="1.4" fill="#FFFFFF" />
                <path d="M56 50.5C58 52 62 52 64 50.5" stroke="#C8FF29" strokeWidth="2" strokeLinecap="round" />
              </g>
            )}

            {/* Arms */}
            <rect
              x="26"
              y="67"
              width="12"
              height="24"
              rx="6"
              fill="#1E2429"
              stroke="#C8FF29"
              strokeOpacity="0.4"
              strokeWidth="1.5"
              transform={hovered ? 'rotate(-28 32 70)' : 'rotate(8 32 70)'}
            />
            <rect
              x="82"
              y="67"
              width="12"
              height="24"
              rx="6"
              fill="#1E2429"
              stroke="#C8FF29"
              strokeOpacity="0.4"
              strokeWidth="1.5"
              transform={hovered ? 'rotate(28 88 70)' : 'rotate(-8 88 70)'}
            />

            {/* Torso */}
            <rect x="40" y="64" width="40" height="34" rx="12" fill="#14171A" stroke="#C8FF29" strokeWidth="2" />

            {/* HackLab "H" Chest Mark */}
            <rect x="52" y="72" width="4.5" height="17" rx="1.5" fill="#F5F7F8" />
            <rect x="63.5" y="72" width="4.5" height="17" rx="1.5" fill="#C8FF29" />
            <rect x="54" y="78.5" width="12" height="4" rx="1" fill="#F5F7F8" />

            {/* Feet */}
            <rect x="46" y="96" width="11" height="10" rx="5" fill="#1E2429" stroke="#C8FF29" strokeOpacity="0.5" strokeWidth="1.3" />
            <rect x="63" y="96" width="11" height="10" rx="5" fill="#1E2429" stroke="#C8FF29" strokeOpacity="0.5" strokeWidth="1.3" />
          </g>
        </svg>
      </button>
    </div>
  );
};
