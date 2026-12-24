import React from 'react';

interface RainItem {
  id: number;
  left: string;
  duration: string;
  delay: string;
  rotate: string;
  scale: number;
  kind: 'upi' | 'note' | 'symbol';
  label: string;
  sub?: string;
}

const RAIN_ITEMS: RainItem[] = [
  { id: 1, left: '4%', duration: '11s', delay: '0s', rotate: '-8deg', scale: 0.92, kind: 'upi', label: 'Ansh paid Auto', sub: '₹120 · UPI' },
  { id: 2, left: '16%', duration: '14s', delay: '-3s', rotate: '12deg', scale: 1, kind: 'note', label: '₹500' },
  { id: 3, left: '28%', duration: '12.5s', delay: '-6s', rotate: '-5deg', scale: 0.88, kind: 'upi', label: 'Tanmay paid Pizza', sub: '₹850 · Equal' },
  { id: 4, left: '42%', duration: '15s', delay: '-9s', rotate: '16deg', scale: 0.95, kind: 'symbol', label: '$' },
  { id: 5, left: '54%', duration: '10.5s', delay: '-2s', rotate: '-10deg', scale: 0.9, kind: 'upi', label: 'Manan settled', sub: '₹400 · Done ✓' },
  { id: 6, left: '68%', duration: '13.5s', delay: '-7s', rotate: '9deg', scale: 1.02, kind: 'note', label: '$100' },
  { id: 7, left: '80%', duration: '11.8s', delay: '-4.5s', rotate: '-6deg', scale: 0.9, kind: 'upi', label: 'Riya paid Chai', sub: '₹60 · UPI' },
  { id: 8, left: '91%', duration: '14.2s', delay: '-10s', rotate: '14deg', scale: 0.86, kind: 'symbol', label: '₹' },
  { id: 9, left: '10%', duration: '13s', delay: '-8.2s', rotate: '7deg', scale: 0.88, kind: 'upi', label: 'Cab split · 4 ways', sub: '₹200 each' },
  { id: 10, left: '23%', duration: '10.8s', delay: '-1.2s', rotate: '-14deg', scale: 0.9, kind: 'symbol', label: '₹' },
  { id: 11, left: '36%', duration: '12.2s', delay: '-5.5s', rotate: '6deg', scale: 0.92, kind: 'note', label: '₹200' },
  { id: 12, left: '49%', duration: '14.6s', delay: '-11s', rotate: '-9deg', scale: 0.86, kind: 'upi', label: 'Aman paid Coffee', sub: '₹320 · UPI' },
  { id: 13, left: '62%', duration: '11.4s', delay: '-3.8s', rotate: '11deg', scale: 0.94, kind: 'symbol', label: '$' },
  { id: 14, left: '75%', duration: '13.8s', delay: '-9.4s', rotate: '-7deg', scale: 0.9, kind: 'upi', label: 'Goa Trip · Settled', sub: 'Zero balance ✓' },
  { id: 15, left: '86%', duration: '12s', delay: '-2.6s', rotate: '10deg', scale: 0.95, kind: 'note', label: '₹100' },
  { id: 16, left: '19%', duration: '15.2s', delay: '-12s', rotate: '-11deg', scale: 0.84, kind: 'upi', label: 'Uber Share paid', sub: '₹150 · UPI' },
  { id: 17, left: '60%', duration: '12.8s', delay: '-6.8s', rotate: '8deg', scale: 0.88, kind: 'upi', label: 'Hostel Wi-Fi split', sub: '₹1,200 · 4 ppl' },
  { id: 18, left: '94%', duration: '11.2s', delay: '-5s', rotate: '-12deg', scale: 0.9, kind: 'upi', label: 'UPI ✓ Paid', sub: '₹500 instant' },
];

export const HeroRain: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-0"
    >
      <style>{`
        @keyframes settlrFall {
          0% {
            transform: translateY(-160px) rotate(var(--r)) scale(var(--s));
            opacity: 0;
          }
          10% {
            opacity: 0.52;
          }
          82% {
            opacity: 0.44;
          }
          100% {
            transform: translateY(780px) rotate(calc(var(--r) + 22deg)) scale(var(--s));
            opacity: 0;
          }
        }
      `}</style>

      {RAIN_ITEMS.map((item) => (
        <div
          key={item.id}
          style={{
            left: item.left,
            animation: `settlrFall ${item.duration} linear ${item.delay} infinite`,
            '--r': item.rotate,
            '--s': item.scale,
          } as React.CSSProperties}
          className="absolute top-0 will-change-transform"
        >
          {item.kind === 'upi' && (
            <div className="whitespace-nowrap rounded-xl border border-[#C8FF29]/25 bg-[#0F1316]/85 backdrop-blur-md px-3 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.5)]">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#F5F7F8]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#C8FF29]" />
                {item.label}
              </div>
              {item.sub && (
                <div className="text-[10px] font-mono text-[#C8FF29]/90 mt-0.5 pl-3">
                  {item.sub}
                </div>
              )}
            </div>
          )}

          {item.kind === 'note' && (
            <div className="rounded-lg border border-[#34D399]/35 bg-[#0D1E18]/80 backdrop-blur-sm px-3.5 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.45)] flex items-center gap-2">
              <span className="h-2 w-2 rounded-full border border-[#34D399]/60" />
              <span className="font-mono text-xs font-extrabold tracking-wider text-[#34D399]">
                {item.label}
              </span>
              <span className="h-2 w-2 rounded-full border border-[#34D399]/60" />
            </div>
          )}

          {item.kind === 'symbol' && (
            <div className="text-2xl font-black text-[#C8FF29]/35 font-mono select-none">
              {item.label}
            </div>
          )}
        </div>
      ))}

      {/* Soft top & bottom fade so text stays ultra-legible */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#090B0C]/65 via-transparent to-[#090B0C]" />
    </div>
  );
};
