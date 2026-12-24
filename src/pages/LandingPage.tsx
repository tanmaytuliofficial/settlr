import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Send,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SettlrLogo } from '@/components/ui/logo';
import { HeroRain } from '@/components/landing/HeroRain';
import { useAuth } from '@/contexts/AuthContext';

const HOVER_TAGS = ['SPLIT', '₹500', 'UPI', 'FAIR', 'PAID', 'SQUAD', 'ZERO DRAMA', 'INSTANT'];
const HOVER_FONTS = [
  'font-serif italic',
  'font-mono',
  'italic font-black',
  'font-sans tracking-widest',
];

function KineticWord({
  text,
  baseClass = '',
  seed = 0,
}: {
  text: string;
  baseClass?: string;
  seed?: number;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  return (
    <span className={`inline-flex flex-wrap justify-center ${baseClass}`}>
      {text.split('').map((ch, idx) => {
        if (ch === ' ') {
          return (
            <span key={idx} className="inline-block w-[0.28em]">
              &nbsp;
            </span>
          );
        }
        const isHovered = hoveredIdx === idx;
        const tag = HOVER_TAGS[(idx + seed) % HOVER_TAGS.length];
        const hoverFont = HOVER_FONTS[(idx + seed) % HOVER_FONTS.length];
        const tilt = (idx + seed) % 2 === 0 ? '-6deg' : '6deg';

        return (
          <span
            key={idx}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            className={`relative inline-block cursor-default transition-all duration-200 select-none ${
              isHovered ? `${hoverFont} text-[#C8FF29] scale-115` : ''
            }`}
            style={{
              transform: isHovered ? `translateY(-6px) rotate(${tilt})` : undefined,
            }}
          >
            {ch}
            {isHovered && (
              <span className="pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#C8FF29] px-2 py-0.5 font-mono text-[9px] font-black tracking-wider text-[#090B0C] shadow-[0_6px_18px_rgba(200,255,41,0.45)] z-20">
                {tag}
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

export function LandingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-[#090B0C] text-[#F5F7F8] flex flex-col relative overflow-x-hidden">
      {/* Subtle ambient fintech glow */}
      <div
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[420px] rounded-full opacity-20 blur-[130px]"
        style={{
          background:
            'radial-gradient(circle, rgba(200,255,41,0.45) 0%, rgba(200,255,41,0) 70%)',
        }}
      />

      {/* Header */}
      <header className="border-b border-white/[0.08] bg-[#090B0C]/80 backdrop-blur-xl sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
          <SettlrLogo />
          <div className="flex items-center gap-3">
            {user ? (
              <Button onClick={() => navigate('/dashboard')} size="sm">
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <>
                <Link
                  to="/auth"
                  className="text-sm font-medium text-[#8B949E] hover:text-[#F5F7F8] px-3 py-1.5 transition-colors"
                >
                  Log in
                </Link>
                <Button onClick={() => navigate('/auth?mode=signup')} size="sm">
                  Get Started
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero — Centered Kinetic Display + Unlimited Money & UPI Rain */}
      <main className="flex-1 relative z-10">
        <section className="relative overflow-hidden min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 md:px-6 py-20 md:py-28">
          <HeroRain />

          <div className="relative z-10 max-w-4xl mx-auto text-center flex flex-col items-center">
            {/* Subtle soft radial dark halo behind headline so falling bills frame it cleanly */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-12 -inset-y-10 -z-10 rounded-full blur-3xl"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(9,11,12,0.92) 35%, rgba(9,11,12,0.45) 70%, transparent 100%)',
              }}
            />
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-white/[0.12] bg-[#090B0C]/80 backdrop-blur-md text-xs font-medium text-[#C8FF29] mb-8">
              <Sparkles className="h-3.5 w-3.5" />
              Built for HackLab &amp; student-led communities
            </div>

            <h1 className="text-5xl sm:text-7xl md:text-[88px] font-extrabold tracking-tight leading-[0.98] text-[#F5F7F8] flex flex-col items-center gap-1">
              <KineticWord text="Spend together." seed={0} />
              <KineticWord text="Settle smarter." baseClass="text-[#C8FF29]" seed={3} />
            </h1>

            <p className="mt-7 text-base md:text-lg text-[#B5BCC4] max-w-xl leading-relaxed bg-[#090B0C]/55 backdrop-blur-sm rounded-2xl px-4 py-2">
              Split INR bills to the exact paise, skip the spreadsheets, and
              settle debts in 1-tap UPI &amp; WhatsApp.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button
                size="lg"
                className="shadow-[0_0_32px_rgba(200,255,41,0.3)]"
                onClick={() =>
                  navigate(user ? '/dashboard' : '/auth?mode=signup')
                }
              >
                {user ? 'Go to Dashboard' : 'Start with HackLab'}
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                size="lg"
                variant="secondary"
                onClick={() => navigate('/auth')}
              >
                Sign In
              </Button>
            </div>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 md:px-6 pb-20 md:pb-28">
          {/* Google Labs-Style Core Features Grid (Settlr Color Scheme) */}
          <div className="pt-8">
            <h2 className="text-center text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-[#F5F7F8] mb-12">
              Core Features
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Card 1: Crisp White — Smart Split Visualizer */}
              <div className="group rounded-[32px] bg-[#F5F7F2] text-[#0B0D0E] p-7 min-h-[360px] flex flex-col justify-between transition-transform duration-300 hover:-translate-y-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
                <div className="flex-1 flex flex-col justify-center py-2">
                  <div className="rounded-[24px] bg-white border border-[#0B0D0E]/[0.08] p-4 shadow-[0_12px_28px_rgba(0,0,0,0.08)] space-y-3 transition-transform duration-300 group-hover:scale-[1.03]">
                    <div className="flex items-center justify-between pb-2.5 border-b border-[#0B0D0E]/[0.08]">
                      <div>
                        <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#6B7280]">
                          Team Dinner
                        </div>
                        <div className="text-lg font-extrabold font-mono-num text-[#0B0D0E]">
                          ₹1,200
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-[#C8FF29] text-[#0B0D0E] text-[10px] font-extrabold">
                        EQUAL
                      </span>
                    </div>
                    <div className="space-y-2">
                      {[
                        { name: 'Tanmay', share: '₹400', tag: 'Paid' },
                        { name: 'Ansh', share: '₹400', tag: 'Owes' },
                        { name: 'Kabir', share: '₹400', tag: 'Owes' },
                      ].map((row) => (
                        <div
                          key={row.name}
                          className="flex items-center justify-between rounded-xl bg-[#F5F7F2] px-3 py-2 text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <span className="h-5 w-5 rounded-full bg-[#0B0D0E] text-[#C8FF29] text-[10px] font-black flex items-center justify-center">
                              {row.name[0]}
                            </span>
                            <span className="font-bold">{row.name}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[10px] font-semibold ${
                                row.tag === 'Paid' ? 'text-[#059669]' : 'text-[#6B7280]'
                              }`}
                            >
                              {row.tag}
                            </span>
                            <span className="font-mono-num font-extrabold">
                              {row.share}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="pt-4">
                  <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#4B5563]">
                    01 · Smart Splits
                  </div>
                  <h3 className="text-xl font-extrabold tracking-tight mt-1">
                    Split faster than replies.
                  </h3>
                </div>
              </div>

              {/* Card 2: Electric Lime — Instant Bills & UPI */}
              <div className="group rounded-[32px] bg-[#C8FF29] text-[#0B0D0E] p-7 min-h-[360px] flex flex-col justify-between transition-transform duration-300 hover:-translate-y-1.5 shadow-[0_24px_60px_rgba(200,255,41,0.18)]">
                <div className="flex-1 flex items-center justify-center py-2">
                  <div className="w-full max-w-[230px] rounded-[26px] bg-[#F5F7F2] p-4 shadow-[0_14px_30px_rgba(0,0,0,0.14)] space-y-3 transition-transform duration-300 group-hover:scale-[1.03]">
                    <div className="h-24 rounded-2xl border-2 border-dashed border-[#0B0D0E]/25 bg-[#0B0D0E]/[0.04] flex flex-col items-center justify-center gap-1">
                      <span className="text-xs font-mono font-extrabold text-[#0B0D0E]/70">
                        RECEIPT
                      </span>
                      <span className="text-lg font-extrabold font-mono-num text-[#0B0D0E]">
                        ₹850.00
                      </span>
                    </div>
                    <div className="h-7 rounded-xl bg-[#0B0D0E]/[0.07] px-3 flex items-center justify-between text-[10px] font-mono font-bold">
                      <span>UPI ID</span>
                      <span className="text-[#059669]">READY</span>
                    </div>
                    <div className="h-10 rounded-2xl bg-[#0B0D0E] text-[#C8FF29] flex items-center justify-center text-xs font-extrabold tracking-wide">
                      Pay &amp; Settle →
                    </div>
                  </div>
                </div>
                <div className="pt-4">
                  <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#0B0D0E]/65">
                    02 · Zero Drama
                  </div>
                  <h3 className="text-xl font-extrabold tracking-tight mt-1">
                    1-tap UPI &amp; WhatsApp.
                  </h3>
                </div>
              </div>

              {/* Card 3: Deep Obsidian/Emerald — Simplified Timeline */}
              <div className="group rounded-[32px] bg-[#131917] border border-white/[0.08] text-[#F5F7F8] p-7 min-h-[360px] flex flex-col justify-between transition-transform duration-300 hover:-translate-y-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.5)]">
                <div className="flex-1 flex flex-col justify-center gap-2.5 py-2">
                  <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#34D399] mb-1">
                    SETTLEMENT HISTORY
                  </div>
                  <div className="rounded-2xl bg-white/[0.05] border border-white/[0.06] px-4 py-2.5 opacity-60">
                    <div className="text-xs font-bold">Pizza Night added</div>
                    <div className="text-[10px] text-[#8B949E]">2h ago · Equal split</div>
                  </div>
                  <div className="rounded-2xl bg-white/[0.06] border border-white/[0.08] px-4 py-2.5 opacity-80">
                    <div className="text-xs font-bold">Debts simplified</div>
                    <div className="text-[10px] text-[#8B949E]">4 bills → 1 transfer</div>
                  </div>
                  <div className="rounded-2xl bg-[#F5F7F8] text-[#0B0D0E] px-4 py-3 shadow-lg flex items-center justify-between transition-transform duration-300 group-hover:scale-[1.03]">
                    <div>
                      <div className="text-xs font-extrabold">Settled via UPI ✓</div>
                      <div className="text-[10px] text-[#4B5563]">Just now · ₹400</div>
                    </div>
                    <span className="h-6 w-6 rounded-full bg-[#C8FF29] flex items-center justify-center text-xs font-black">
                      →
                    </span>
                  </div>
                  <div className="rounded-2xl bg-white/[0.04] border border-white/[0.05] px-4 py-2.5 opacity-50">
                    <div className="text-xs font-bold">Group created</div>
                    <div className="text-[10px] text-[#8B949E]">Goa Squad</div>
                  </div>
                </div>
                <div className="pt-4">
                  <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#34D399]">
                    03 · Squad Ready
                  </div>
                  <h3 className="text-xl font-extrabold tracking-tight mt-1">
                    Live group math.
                  </h3>
                </div>
              </div>
            </div>
          </div>

          {/* How It Works — 3-Step Flow */}
          <div className="pt-28 md:pt-32">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <div className="text-[11px] font-mono font-bold uppercase tracking-[0.22em] text-[#C8FF29] mb-2">
                How It Works
              </div>
              <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#F5F7F8]">
                Three taps. Zero math.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Step 01 */}
              <div className="group relative overflow-hidden rounded-3xl border border-white/[0.09] bg-gradient-to-b from-[#14181A] to-[#0D1011] p-7 hover:border-[#C8FF29]/50 transition-all duration-300 flex flex-col justify-between gap-6 shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
                <div className="pointer-events-none absolute -top-12 -right-12 h-32 w-32 rounded-full bg-[#C8FF29]/10 blur-2xl group-hover:bg-[#C8FF29]/20 transition-colors" />
                <div className="flex items-start justify-between">
                  <span className="font-mono text-4xl font-extrabold text-[#C8FF29]">
                    01
                  </span>
                  <div className="flex -space-x-2">
                    {['T', 'A', 'K'].map((ch, idx) => (
                      <span
                        key={ch}
                        className={`h-7 w-7 rounded-full ring-2 ring-[#111417] flex items-center justify-center text-[10px] font-black ${
                          idx === 0
                            ? 'bg-[#C8FF29] text-[#0B0D0E]'
                            : idx === 1
                            ? 'bg-[#34D399] text-[#0B0D0E]'
                            : 'bg-[#F5F7F8] text-[#0B0D0E]'
                        }`}
                      >
                        {ch}
                      </span>
                    ))}
                    <span className="h-7 w-7 rounded-full bg-[#1E2429] ring-2 ring-[#111417] flex items-center justify-center text-[9px] font-bold text-[#939CA6]">
                      +2
                    </span>
                  </div>
                </div>

                {/* Mini Invite Link Pill */}
                <div className="rounded-xl border border-white/[0.08] bg-[#090B0C] px-3 py-2 flex items-center justify-between text-[11px] font-mono">
                  <span className="text-[#8B949E] truncate">settlr.scalyth.tech/join/goa</span>
                  <span className="text-[#C8FF29] font-bold shrink-0 ml-2">COPY</span>
                </div>

                <div>
                  <h3 className="text-xl font-extrabold text-[#F5F7F8]">
                    Create a squad
                  </h3>
                  <p className="text-sm text-[#8B949E] mt-1.5 leading-relaxed">
                    Start a group for your trip, hostel room, or hackathon team and share one invite link.
                  </p>
                </div>
              </div>

              {/* Step 02 */}
              <div className="group relative overflow-hidden rounded-3xl border border-white/[0.09] bg-gradient-to-b from-[#14181A] to-[#0D1011] p-7 hover:border-[#C8FF29]/50 transition-all duration-300 flex flex-col justify-between gap-6 shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
                <div className="pointer-events-none absolute -top-12 -right-12 h-32 w-32 rounded-full bg-[#C8FF29]/10 blur-2xl group-hover:bg-[#C8FF29]/20 transition-colors" />
                <div className="flex items-start justify-between">
                  <span className="font-mono text-4xl font-extrabold text-[#C8FF29]">
                    02
                  </span>
                  <span className="px-2.5 py-1 rounded-full border border-[#C8FF29]/30 bg-[#C8FF29]/10 text-[10px] font-mono font-bold text-[#C8FF29]">
                    ₹1,500 → ₹300
                  </span>
                </div>

                {/* Mini Split Mode Chips */}
                <div className="grid grid-cols-4 gap-1.5 rounded-xl border border-white/[0.08] bg-[#090B0C] p-1.5 text-[10px] font-bold text-center">
                  <span className="rounded-lg bg-[#C8FF29] text-[#0B0D0E] py-1.5">Equal</span>
                  <span className="rounded-lg text-[#8B949E] py-1.5">₹</span>
                  <span className="rounded-lg text-[#8B949E] py-1.5">%</span>
                  <span className="rounded-lg text-[#8B949E] py-1.5">Shares</span>
                </div>

                <div>
                  <h3 className="text-xl font-extrabold text-[#F5F7F8]">
                    Drop bills in 3 seconds
                  </h3>
                  <p className="text-sm text-[#8B949E] mt-1.5 leading-relaxed">
                    Pick Equal, Exact ₹, Percentage, or Shares — Settlr splits down to the exact paise.
                  </p>
                </div>
              </div>

              {/* Step 03 */}
              <div className="group relative overflow-hidden rounded-3xl border border-white/[0.09] bg-gradient-to-b from-[#14181A] to-[#0D1011] p-7 hover:border-[#34D399]/50 transition-all duration-300 flex flex-col justify-between gap-6 shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
                <div className="pointer-events-none absolute -top-12 -right-12 h-32 w-32 rounded-full bg-[#34D399]/10 blur-2xl group-hover:bg-[#34D399]/20 transition-colors" />
                <div className="flex items-start justify-between">
                  <span className="font-mono text-4xl font-extrabold text-[#34D399]">
                    03
                  </span>
                  <span className="px-2.5 py-1 rounded-full border border-[#34D399]/35 bg-[#34D399]/15 text-[10px] font-mono font-bold text-[#34D399]">
                    UPI ✓
                  </span>
                </div>

                {/* Mini Settlement Row */}
                <div className="rounded-xl border border-white/[0.08] bg-[#090B0C] px-3 py-2 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#D1D5DB]">Ansh → Tanmay</span>
                  <span className="font-mono font-extrabold text-[#C8FF29]">₹400</span>
                </div>

                <div>
                  <h3 className="text-xl font-extrabold text-[#F5F7F8]">
                    Settle in 1-tap UPI
                  </h3>
                  <p className="text-sm text-[#8B949E] mt-1.5 leading-relaxed">
                    We simplify messy group debts into the fewest payouts with instant UPI &amp; WhatsApp nudges.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Built for Every Squad + Final Launch CTA */}
          <div className="pt-28 md:pt-32">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <div className="text-[11px] font-mono font-bold uppercase tracking-[0.22em] text-[#34D399] mb-2">
                Use Cases
              </div>
              <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#F5F7F8]">
                Built for every squad.
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-16">
              {[
                { title: 'Hackathon Teams', desc: 'Track cabs, food, domains, and prize splits cleanly.' },
                { title: 'Goa & Road Trips', desc: 'Log fuel, stays, and late-night dinners on the move.' },
                { title: 'Hostel & Flatmates', desc: 'Keep rent, Wi-Fi, and groceries balanced every month.' },
                { title: 'College Clubs', desc: 'Manage fest expenses and reimbursements with receipts.' },
              ].map((uc) => (
                <div
                  key={uc.title}
                  className="rounded-2xl border border-white/[0.08] bg-[#0F1214] p-5 hover:border-white/20 transition-colors"
                >
                  <h3 className="text-base font-bold text-[#F5F7F8]">{uc.title}</h3>
                  <p className="text-xs text-[#8B949E] mt-1.5 leading-relaxed">
                    {uc.desc}
                  </p>
                </div>
              ))}
            </div>

            {/* Final CTA Banner */}
            <div className="relative overflow-hidden rounded-[32px] border border-[#C8FF29]/30 bg-gradient-to-br from-[#141A10] via-[#0E1210] to-[#0B0D0E] px-6 py-14 sm:px-12 text-center shadow-[0_24px_80px_rgba(200,255,41,0.1)]">
              <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#F5F7F8]">
                Ready to ditch the spreadsheets?
              </h2>
              <p className="text-sm sm:text-base text-[#939CA6] max-w-lg mx-auto mt-3">
                Free for squads, trips, and communities. Sign in with your HackLab account or email in seconds.
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <Button
                  size="lg"
                  className="shadow-[0_0_28px_rgba(200,255,41,0.28)]"
                  onClick={() => navigate(user ? '/dashboard' : '/auth?mode=signup')}
                >
                  {user ? 'Open Dashboard' : 'Launch Settlr Free'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button
                  size="lg"
                  variant="secondary"
                  onClick={() => navigate('/auth')}
                >
                  Sign In
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Google Labs-Style Giant Footer with Bouncing 3D Golden Coin */}
      <footer className="relative overflow-hidden border-t border-white/[0.08] bg-[#090B0C] pt-10 pb-8 px-4 md:px-8">
        <style>{`
          @keyframes settlrCoinDrop {
            0% {
              transform: translate(-180px, -190px) rotateY(0deg) rotateZ(-28deg) scale(0.95);
              opacity: 0;
            }
            8% {
              opacity: 1;
            }
            28% {
              transform: translate(-40px, 0px) rotateY(540deg) rotateZ(10deg) scale(1);
            }
            40% {
              transform: translate(15px, -78px) rotateY(900deg) rotateZ(18deg) scale(1.03);
            }
            52% {
              transform: translate(65px, 0px) rotateY(1260deg) rotateZ(-8deg) scale(1);
            }
            60% {
              transform: translate(98px, -36px) rotateY(1500deg) rotateZ(12deg) scale(1);
            }
            68% {
              transform: translate(128px, 0px) rotateY(1800deg) rotateZ(0deg) scale(1);
            }
            78% {
              transform: translate(185px, 14px) rotateY(2160deg) rotateZ(45deg) scale(0.96);
              opacity: 1;
            }
            90% {
              transform: translate(260px, 95px) rotateY(2520deg) rotateZ(120deg) scale(0.88);
              opacity: 0;
            }
            100% {
              transform: translate(260px, 95px) rotateY(2520deg) rotateZ(120deg) scale(0.88);
              opacity: 0;
            }
          }
          @keyframes settlrCoinShadow {
            0%, 8% { transform: translate(-180px, 0) scale(0.2); opacity: 0; }
            28% { transform: translate(-40px, 0) scale(1); opacity: 0.55; }
            40% { transform: translate(15px, 0) scale(0.45); opacity: 0.25; }
            52% { transform: translate(65px, 0) scale(0.95); opacity: 0.5; }
            60% { transform: translate(98px, 0) scale(0.55); opacity: 0.25; }
            68% { transform: translate(128px, 0) scale(0.9); opacity: 0.45; }
            85%, 100% { transform: translate(230px, 0) scale(0.15); opacity: 0; }
          }
        `}</style>

        <div className="max-w-7xl mx-auto">
          {/* Top hairline row (Google Labs style) */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-8 border-b border-white/[0.08] text-xs text-[#939CA6]">
            <div className="font-medium text-[#D1D5DB]">
              Built by <span className="text-[#F5F7F8] font-bold">HackLab Community</span> · On a Mission
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <Link to="/dashboard" className="hover:text-[#F5F7F8] transition-colors">Overview</Link>
              <Link to="/groups" className="hover:text-[#F5F7F8] transition-colors">My Groups</Link>
              <Link to="/balances" className="hover:text-[#F5F7F8] transition-colors">Balances</Link>
              <Link to="/settle" className="hover:text-[#F5F7F8] transition-colors">Settle Up</Link>
              <Link to="/auth" className="hover:text-[#F5F7F8] transition-colors">Sign In</Link>
              <a
                href="https://hacklab.scalyth.tech"
                target="_blank"
                rel="noreferrer"
                className="text-[#C8FF29] hover:underline font-medium"
              >
                HackLab Portal
              </a>
            </div>
          </div>

          {/* Massive Giant Wordmark + Bouncing 3D Golden Coin */}
          <div className="relative py-10 sm:py-14 md:py-16 flex items-center justify-center overflow-hidden select-none">
            {/* Soft lime ambient floor glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-32 opacity-25 blur-3xl"
              style={{
                background: 'radial-gradient(ellipse at center, rgba(200,255,41,0.45) 0%, transparent 70%)',
              }}
            />

            {/* Giant Wordmark */}
            <div
              className="relative font-extrabold tracking-[-0.055em] leading-[0.82] bg-gradient-to-b from-[#F5F7F8] via-[#E5E9EC] to-[#8B949E]/70 bg-clip-text text-transparent text-center"
              style={{ fontSize: 'clamp(5.2rem, 23vw, 20rem)' }}
            >
              Settlr
              <span className="text-[#C8FF29]">.</span>
            </div>

            {/* Golden Coin Shadow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-12 sm:bottom-14 left-1/2 -ml-7 w-14 h-3 rounded-full bg-black blur-sm"
              style={{ animation: 'settlrCoinShadow 5.2s ease-in-out infinite' }}
            />

            {/* Bouncing Spinning 3D Golden Coin */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-12 sm:bottom-14 left-1/2 -ml-8 w-16 h-16 sm:w-20 sm:h-20"
              style={{
                perspective: '600px',
                animation: 'settlrCoinDrop 5.2s cubic-bezier(0.32, 0.08, 0.35, 1) infinite',
                transformStyle: 'preserve-3d',
              }}
            >
              <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_12px_28px_rgba(245,158,11,0.65)]">
                <defs>
                  <linearGradient id="goldRim" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FFF7CC" />
                    <stop offset="35%" stopColor="#FBBF24" />
                    <stop offset="70%" stopColor="#D97706" />
                    <stop offset="100%" stopColor="#FEF08A" />
                  </linearGradient>
                  <radialGradient id="goldFace" cx="35%" cy="30%" r="70%">
                    <stop offset="0%" stopColor="#FFFBEB" />
                    <stop offset="32%" stopColor="#FCD34D" />
                    <stop offset="72%" stopColor="#F59E0B" />
                    <stop offset="100%" stopColor="#B45309" />
                  </radialGradient>
                </defs>
                {/* Outer coin rim */}
                <circle cx="50" cy="50" r="47" fill="url(#goldRim)" stroke="#92400E" strokeWidth="2" />
                {/* Inner face */}
                <circle cx="50" cy="50" r="39" fill="url(#goldFace)" stroke="#FEF3C7" strokeWidth="1.5" />
                {/* Subtle inner ring */}
                <circle cx="50" cy="50" r="33" fill="none" stroke="#B45309" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.65" />
                {/* Rupee Symbol */}
                <text
                  x="50"
                  y="62"
                  textAnchor="middle"
                  fill="#78350F"
                  fontFamily="Inter, system-ui, sans-serif"
                  fontWeight="900"
                  fontSize="38"
                >
                  ₹
                </text>
                {/* Specular highlight */}
                <ellipse cx="36" cy="27" rx="13" ry="5" fill="#FFFFFF" opacity="0.45" transform="rotate(-24 36 27)" />
              </svg>
            </div>
          </div>

          {/* Bottom hairline legal + socials row */}
          <div className="pt-6 border-t border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <SettlrLogo size="sm" />
              <span className="text-[11px] uppercase tracking-widest text-[#656E78]">
                © {new Date().getFullYear()} Settlr by HackLab
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <a
                href="https://github.com/hacklab-community"
                target="_blank"
                rel="noreferrer"
                aria-label="GitHub"
                className="h-8 w-8 rounded-lg border border-white/[0.08] bg-[#111417] flex items-center justify-center text-[#8B949E] hover:text-[#F5F7F8] hover:border-white/20 transition-colors"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                </svg>
              </a>
              <a
                href="https://www.instagram.com/teamhacklab/"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="h-8 w-8 rounded-lg border border-white/[0.08] bg-[#111417] flex items-center justify-center text-[#8B949E] hover:text-[#F5F7F8] hover:border-white/20 transition-colors"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3Z" />
                </svg>
              </a>
              <a
                href="https://www.linkedin.com/company/teamhacklab/"
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn"
                className="h-8 w-8 rounded-lg border border-white/[0.08] bg-[#111417] flex items-center justify-center text-[#8B949E] hover:text-[#F5F7F8] hover:border-white/20 transition-colors"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                </svg>
              </a>
              <a
                href="https://hacklab.scalyth.tech"
                target="_blank"
                rel="noreferrer"
                aria-label="Community"
                className="h-8 w-8 rounded-lg border border-white/[0.08] bg-[#111417] flex items-center justify-center text-[#8B949E] hover:text-[#F5F7F8] hover:border-white/20 transition-colors"
              >
                <Send className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
