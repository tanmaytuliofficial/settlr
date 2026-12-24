import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Scale,
  Send,
  Sparkles,
  Split,
  Users,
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
  const [activeCard, setActiveCard] = useState(0);

  const featureCards = [
    {
      tag: 'SMART SPLITS',
      icon: Split,
      headline: 'Split bills faster than your friends reply.',
      body: 'Equal, exact amounts, percentages, or shares — divide any bill fairly down to ₹1 without opening a spreadsheet.',
      metricLabel: 'FLEXIBLE MODES',
      metricValue: '4 Split Ways',
      num: '01/03',
    },
    {
      tag: 'ZERO DRAMA',
      icon: Scale,
      headline: 'Fewer transfers. Zero awkward reminders.',
      body: 'We do the math so your squad makes the fewest UPI transfers possible to get even after any trip or fest.',
      metricLabel: 'SETTLE SPEED',
      metricValue: '1-Tap UPI',
      num: '02/03',
    },
    {
      tag: 'SQUAD READY',
      icon: Users,
      headline: 'Made for trips, fests & late-night dinners.',
      body: 'Drop an invite link, snap the bill, and keep your whole circle on the same page from day one.',
      metricLabel: 'ACCESS',
      metricValue: '100% Private',
      num: '03/03',
    },
  ];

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
          {/* 3-Card Overlapping Gallery Carousel */}
          <div className="mt-24">
            <div className="relative mx-auto max-w-4xl h-[360px] flex items-center justify-center">
              {featureCards.map((card, idx) => {
                const offset =
                  (idx - activeCard + featureCards.length) %
                  featureCards.length;
                const isCenter = offset === 0;
                const isRight = offset === 1;
                const Icon = card.icon;

                const positionClass = isCenter
                  ? 'translate-x-0 scale-100 opacity-100 z-20 bg-[#12161A] border-[#C8FF29]/35 shadow-[0_25px_70px_-15px_rgba(0,0,0,0.95),0_0_35px_rgba(200,255,41,0.12)]'
                  : isRight
                  ? 'translate-x-[38%] sm:translate-x-[52%] scale-90 opacity-30 z-10 bg-[#0E1114] border-white/[0.06] hover:opacity-55'
                  : '-translate-x-[38%] sm:-translate-x-[52%] scale-90 opacity-30 z-10 bg-[#0E1114] border-white/[0.06] hover:opacity-55';

                return (
                  <button
                    key={card.num}
                    type="button"
                    onClick={() => setActiveCard(idx)}
                    className={`absolute w-[88%] sm:w-[400px] text-left rounded-3xl p-7 transition-all duration-500 ease-out cursor-pointer border ${positionClass}`}
                  >
                    <div className="flex items-center justify-between mb-6">
                      <div className="h-10 w-10 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-[#C8FF29]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold tracking-wider uppercase border border-white/[0.1] bg-white/[0.03] text-[#8B949E]">
                        {card.tag}
                      </span>
                    </div>

                    <h3 className="text-xl font-bold tracking-tight leading-snug text-[#F5F7F8]">
                      {card.headline}
                    </h3>
                    <p className="mt-3 text-xs text-[#8B949E] leading-relaxed">
                      {card.body}
                    </p>

                    <div className="mt-8 pt-4 border-t border-white/[0.06] flex items-end justify-between">
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-[#656E78]">
                          {card.metricLabel}
                        </div>
                        <div className="text-base font-bold font-mono-num text-[#F5F7F8] mt-0.5">
                          {card.metricValue}
                        </div>
                      </div>
                      <span className="text-xs font-mono-num text-[#656E78]">
                        {card.num}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Carousel Controls */}
            <div className="mt-6 flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={() =>
                  setActiveCard(
                    (c) => (c - 1 + featureCards.length) % featureCards.length
                  )
                }
                aria-label="Previous card"
                className="h-9 w-9 rounded-full border border-white/[0.1] bg-[#111417] flex items-center justify-center text-[#8B949E] hover:text-[#F5F7F8] hover:border-white/25 transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-xs font-mono-num text-[#8B949E]">
                0{activeCard + 1} / 0{featureCards.length}
              </span>
              <button
                type="button"
                onClick={() =>
                  setActiveCard((c) => (c + 1) % featureCards.length)
                }
                aria-label="Next card"
                className="h-9 w-9 rounded-full border border-white/[0.1] bg-[#111417] flex items-center justify-center text-[#8B949E] hover:text-[#F5F7F8] hover:border-white/25 transition-colors cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.08] bg-[#090B0C] pt-14 pb-10 px-4 md:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between gap-10 pb-12 border-b border-white/[0.08]">
            <div className="max-w-sm space-y-4">
              <SettlrLogo />
              <p className="text-xs text-[#8B949E] leading-relaxed">
                Settlr is a modern group expense platform by HackLab — built for
                squads, hackathon teams, trips, and communities to split bills
                fairly and settle smarter.
              </p>
              <div className="flex items-center gap-2.5 pt-1">
                <a
                  href="https://github.com/tanmaytuliofficial/settlr"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="GitHub"
                  className="h-9 w-9 rounded-xl border border-white/[0.08] bg-[#111417] flex items-center justify-center text-[#8B949E] hover:text-[#F5F7F8] hover:border-white/20 transition-colors"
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
                  className="h-9 w-9 rounded-xl border border-white/[0.08] bg-[#111417] flex items-center justify-center text-[#8B949E] hover:text-[#F5F7F8] hover:border-white/20 transition-colors"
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
                  className="h-9 w-9 rounded-xl border border-white/[0.08] bg-[#111417] flex items-center justify-center text-[#8B949E] hover:text-[#F5F7F8] hover:border-white/20 transition-colors"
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
                  className="h-9 w-9 rounded-xl border border-white/[0.08] bg-[#111417] flex items-center justify-center text-[#8B949E] hover:text-[#F5F7F8] hover:border-white/20 transition-colors"
                >
                  <Send className="h-4 w-4" />
                </a>
              </div>
            </div>

            <div className="md:text-right">
              <div className="text-[11px] font-semibold tracking-widest uppercase text-[#656E78] mb-4">
                PRODUCT
              </div>
              <ul className="space-y-2.5 text-xs text-[#8B949E]">
                <li>
                  <Link to="/dashboard" className="hover:text-[#F5F7F8] transition-colors">
                    Overview
                  </Link>
                </li>
                <li>
                  <Link to="/groups" className="hover:text-[#F5F7F8] transition-colors">
                    My Groups
                  </Link>
                </li>
                <li>
                  <Link to="/balances" className="hover:text-[#F5F7F8] transition-colors">
                    Balances
                  </Link>
                </li>
                <li>
                  <Link to="/settle" className="hover:text-[#F5F7F8] transition-colors">
                    Settle Up
                  </Link>
                </li>
                <li>
                  <Link to="/auth" className="hover:text-[#F5F7F8] transition-colors">
                    Sign In
                  </Link>
                </li>
                <li>
                  <a
                    href="https://hacklab.scalyth.tech"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[#C8FF29] transition-colors"
                  >
                    HackLab Portal
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 text-xs text-[#656E78]">
            © {new Date().getFullYear()} Settlr by HackLab. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
