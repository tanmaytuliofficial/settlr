import React from 'react';

interface RainItem {
  id: number;
  left: string;
  duration: string;
  delay: string;
  rotate: string;
  scale: number;
  kind: 'upi' | 'dollar' | 'inr' | 'receipt';
  label: string;
  sub?: string;
}

const RAIN_ITEMS: RainItem[] = [
  { id: 1, left: '3%', duration: '11.5s', delay: '0s', rotate: '-10deg', scale: 0.96, kind: 'dollar', label: '$100' },
  { id: 2, left: '13%', duration: '13.2s', delay: '-3.2s', rotate: '8deg', scale: 0.94, kind: 'upi', label: 'Ansh paid Auto', sub: '₹120 · UPI ✓' },
  { id: 3, left: '24%', duration: '12.4s', delay: '-6.5s', rotate: '-6deg', scale: 0.92, kind: 'receipt', label: 'PIZZA HUT', sub: '₹850.00' },
  { id: 4, left: '36%', duration: '14.5s', delay: '-9.1s', rotate: '14deg', scale: 0.96, kind: 'inr', label: '₹500' },
  { id: 5, left: '47%', duration: '10.8s', delay: '-2.1s', rotate: '-8deg', scale: 0.92, kind: 'upi', label: 'Manan settled', sub: '₹400 · Paid ✓' },
  { id: 6, left: '59%', duration: '13.6s', delay: '-7.4s', rotate: '11deg', scale: 1.0, kind: 'dollar', label: '$100' },
  { id: 7, left: '70%', duration: '11.9s', delay: '-4.2s', rotate: '-7deg', scale: 0.94, kind: 'upi', label: 'Riya paid Chai', sub: '₹60 · UPI ✓' },
  { id: 8, left: '82%', duration: '13.8s', delay: '-10.2s', rotate: '12deg', scale: 0.94, kind: 'receipt', label: 'UBER SHARE', sub: '₹240.00' },
  { id: 9, left: '91%', duration: '12.2s', delay: '-5.6s', rotate: '-13deg', scale: 0.92, kind: 'inr', label: '₹200' },
  { id: 10, left: '8%', duration: '12.9s', delay: '-8.3s', rotate: '9deg', scale: 0.9, kind: 'upi', label: 'Cab split · 4 ways', sub: '₹200 each' },
  { id: 11, left: '20%', duration: '11.1s', delay: '-1.4s', rotate: '-14deg', scale: 0.95, kind: 'dollar', label: '$50' },
  { id: 12, left: '32%', duration: '12.6s', delay: '-5.1s', rotate: '6deg', scale: 0.92, kind: 'inr', label: '₹500' },
  { id: 13, left: '44%', duration: '14.1s', delay: '-11.3s', rotate: '-9deg', scale: 0.9, kind: 'upi', label: 'Aman paid Coffee', sub: '₹320 · UPI ✓' },
  { id: 14, left: '56%', duration: '11.6s', delay: '-3.9s', rotate: '10deg', scale: 0.96, kind: 'receipt', label: 'DOMINOS', sub: '₹1,140.00' },
  { id: 15, left: '66%', duration: '13.5s', delay: '-9.6s', rotate: '-6deg', scale: 0.92, kind: 'upi', label: 'Goa Trip · Settled', sub: 'Zero balance ✓' },
  { id: 16, left: '78%', duration: '12.0s', delay: '-2.7s', rotate: '12deg', scale: 0.98, kind: 'dollar', label: '$100' },
  { id: 17, left: '87%', duration: '14.4s', delay: '-12.0s', rotate: '-10deg', scale: 0.9, kind: 'upi', label: 'Tanmay paid Metro', sub: '₹90 · UPI ✓' },
  { id: 18, left: '52%', duration: '12.8s', delay: '-6.9s', rotate: '8deg', scale: 0.92, kind: 'upi', label: 'Hostel Wi-Fi', sub: '₹1,200 · 4 ppl' },
];

const DollarBill: React.FC<{ amount: string }> = ({ amount }) => (
  <svg
    width="124"
    height="60"
    viewBox="0 0 124 60"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="drop-shadow-[0_10px_24px_rgba(16,185,129,0.35)]"
  >
    <rect width="124" height="60" rx="6" fill="#0F3A2B" stroke="#34D399" strokeWidth="1.6" />
    <rect x="4" y="4" width="116" height="52" rx="3" stroke="#6EE7B7" strokeWidth="0.9" strokeDasharray="3 2" opacity="0.85" />
    <circle cx="62" cy="30" r="17" fill="#14533C" stroke="#6EE7B7" strokeWidth="1.2" />
    <text x="62" y="36" textAnchor="middle" fill="#D1FAE5" fontFamily="Georgia, serif" fontWeight="bold" fontSize="18">
      $
    </text>
    <text x="10" y="16" fill="#A7F3D0" fontFamily="monospace" fontWeight="800" fontSize="9">
      {amount}
    </text>
    <text x="114" y="16" textAnchor="end" fill="#A7F3D0" fontFamily="monospace" fontWeight="800" fontSize="9">
      {amount}
    </text>
    <text x="10" y="51" fill="#6EE7B7" fontFamily="monospace" fontWeight="800" fontSize="9">
      {amount}
    </text>
    <text x="114" y="51" textAnchor="end" fill="#6EE7B7" fontFamily="monospace" fontWeight="800" fontSize="9">
      {amount}
    </text>
    <line x1="22" y1="30" x2="39" y2="30" stroke="#6EE7B7" strokeWidth="0.8" opacity="0.6" />
    <line x1="85" y1="30" x2="102" y2="30" stroke="#6EE7B7" strokeWidth="0.8" opacity="0.6" />
  </svg>
);

const InrNote: React.FC<{ amount: string }> = ({ amount }) => (
  <svg
    width="124"
    height="58"
    viewBox="0 0 124 58"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="drop-shadow-[0_10px_24px_rgba(200,255,41,0.28)]"
  >
    <rect width="124" height="58" rx="6" fill="#2A3122" stroke="#C8FF29" strokeWidth="1.5" />
    <rect x="4" y="4" width="116" height="50" rx="3" stroke="#E4FF9A" strokeWidth="0.8" opacity="0.65" />
    <rect x="42" y="10" width="40" height="38" rx="4" fill="#3B452D" opacity="0.7" />
    <text x="62" y="34" textAnchor="middle" fill="#ECFFB8" fontFamily="monospace" fontWeight="900" fontSize="14">
      {amount}
    </text>
    <text x="10" y="16" fill="#C8FF29" fontFamily="monospace" fontWeight="800" fontSize="9">
      INR
    </text>
    <text x="114" y="50" textAnchor="end" fill="#C8FF29" fontFamily="monospace" fontWeight="800" fontSize="9">
      {amount}
    </text>
    <circle cx="24" cy="36" r="8" stroke="#C8FF29" strokeWidth="1" opacity="0.5" />
    <circle cx="100" cy="22" r="6" stroke="#E4FF9A" strokeWidth="1" opacity="0.5" />
  </svg>
);

const ReceiptBill: React.FC<{ store: string; amount: string }> = ({ store, amount }) => (
  <div className="w-[104px] rounded-lg bg-[#F5F5F0] text-[#111417] px-2.5 py-2 shadow-[0_10px_24px_rgba(0,0,0,0.65)] border-t-[3px] border-dashed border-[#090B0C]">
    <div className="text-[8px] font-mono font-black tracking-widest text-[#374151] text-center">
      {store}
    </div>
    <div className="my-1.5 border-t border-dashed border-[#9CA3AF]" />
    <div className="space-y-1">
      <div className="h-1 w-4/5 rounded bg-[#D1D5DB]" />
      <div className="h-1 w-3/5 rounded bg-[#D1D5DB]" />
    </div>
    <div className="my-1.5 border-t border-dashed border-[#9CA3AF]" />
    <div className="flex items-center justify-between text-[9px] font-mono font-black">
      <span>TOTAL</span>
      <span className="text-[#059669]">{amount}</span>
    </div>
  </div>
);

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
          8% {
            opacity: 0.92;
          }
          86% {
            opacity: 0.88;
          }
          100% {
            transform: translateY(820px) rotate(calc(var(--r) + 24deg)) scale(var(--s));
            opacity: 0;
          }
        }
      `}</style>

      {RAIN_ITEMS.map((item) => (
        <div
          key={item.id}
          style={
            {
              left: item.left,
              animation: `settlrFall ${item.duration} linear ${item.delay} infinite`,
              '--r': item.rotate,
              '--s': item.scale,
            } as React.CSSProperties
          }
          className="absolute top-0 will-change-transform"
        >
          {item.kind === 'upi' && (
            <div className="whitespace-nowrap rounded-xl border border-[#C8FF29]/60 bg-[#0E1317]/95 backdrop-blur-md px-3.5 py-2 shadow-[0_10px_28px_rgba(0,0,0,0.65)]">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#FFFFFF]">
                <span className="h-2 w-2 rounded-full bg-[#C8FF29] shadow-[0_0_8px_#C8FF29]" />
                {item.label}
              </div>
              {item.sub && (
                <div className="text-[10px] font-mono font-bold text-[#C8FF29] mt-0.5 pl-3.5">
                  {item.sub}
                </div>
              )}
            </div>
          )}

          {item.kind === 'dollar' && <DollarBill amount={item.label} />}
          {item.kind === 'inr' && <InrNote amount={item.label} />}
          {item.kind === 'receipt' && (
            <ReceiptBill store={item.label} amount={item.sub || '₹0'} />
          )}
        </div>
      ))}

      {/* Gentle bottom fade only so the whole hero stays vibrant */}
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#090B0C] to-transparent" />
    </div>
  );
};
