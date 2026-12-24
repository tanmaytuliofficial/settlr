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

          {item.kind === 'dollar' && (
            <img
              src="/dollar-100.png"
              alt="$100 bill"
              draggable={false}
              className="w-[148px] sm:w-[168px] h-auto rounded-sm shadow-[0_14px_32px_rgba(0,0,0,0.75)] select-none"
            />
          )}
          {item.kind === 'inr' && (
            <img
              src="/inr-100.jpg"
              alt="₹100 note"
              draggable={false}
              className="w-[148px] sm:w-[168px] h-auto rounded-sm shadow-[0_14px_32px_rgba(0,0,0,0.75)] select-none"
            />
          )}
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
