import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Github,
  Linkedin,
  Scale,
  Send,
  Sparkles,
  Split,
  Twitter,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SettlrLogo } from '@/components/ui/logo';
import { useAuth } from '@/contexts/AuthContext';

export function LandingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [phoneTab, setPhoneTab] = useState<'feed' | 'settle'>('feed');
  const [settled, setSettled] = useState(false);
  const [activeCard, setActiveCard] = useState(0);

  const featureCards = [
    {
      tag: 'SMART SPLITS',
      icon: Split,
      headline: 'Splits bills faster than your friends reply.',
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

      {/* Hero */}
      <main className="flex-1 relative z-10">
        <section className="max-w-6xl mx-auto px-4 md:px-6 pt-14 pb-20 md:pt-24 md:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/[0.1] bg-white/[0.03] text-xs font-medium text-[#C8FF29] mb-6">
                <Sparkles className="h-3.5 w-3.5" />
                Built for HackLab &amp; student-led communities
              </div>

              <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.05] text-[#F5F7F8]">
                Spend together.
                <br />
                <span className="text-[#C8FF29]">Settle smarter.</span>
              </h1>

              <p className="mt-5 text-base md:text-lg text-[#8B949E] max-w-xl leading-relaxed">
                Group expense management engineered for hackathon teams, college
                clubs, trips, and events. Split INR bills to the exact paise and
                settle debts in seconds.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button
                  size="lg"
                  className="shadow-[0_0_28px_rgba(200,255,41,0.28)]"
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

            {/* Interactive Phone Demo */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="relative w-[300px] sm:w-[320px] rounded-[44px] border-[6px] border-[#1F242A] bg-[#090B0C] p-3.5 shadow-[0_25px_70px_-15px_rgba(0,0,0,0.9),0_0_40px_rgba(200,255,41,0.12)]">
                {/* Dynamic Island */}
                <div className="mx-auto mb-3 h-5 w-24 rounded-full bg-[#14171A] border border-white/[0.06]" />

                {/* Screen Content */}
                <div className="rounded-[30px] bg-[#111417] border border-white/[0.06] p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-[#8B949E]">
                        HackLab Trip
                      </div>
                      <div className="text-sm font-bold text-[#F5F7F8]">
                        Goa Squad · 5 friends
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#C8FF29]/15 text-[#C8FF29]">
                      Live Demo
                    </span>
                  </div>

                  {/* Mini Tab Switcher */}
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#090B0C] border border-white/[0.06]">
                    <button
                      type="button"
                      onClick={() => setPhoneTab('feed')}
                      className={`py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                        phoneTab === 'feed'
                          ? 'bg-[#1B1F24] text-[#F5F7F8]'
                          : 'text-[#8B949E]'
                      }`}
                    >
                      Expenses
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhoneTab('settle')}
                      className={`py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                        phoneTab === 'settle'
                          ? 'bg-[#1B1F24] text-[#F5F7F8]'
                          : 'text-[#8B949E]'
                      }`}
                    >
                      Settle Up
                    </button>
                  </div>

                  {phoneTab === 'feed' ? (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#090B0C]/90 border border-white/[0.05]">
                        <div>
                          <div className="text-xs font-medium">Team Dinner</div>
                          <div className="text-[10px] text-[#8B949E]">
                            Tanmay paid · Equal
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs font-bold font-mono-num">
                            ₹1,500
                          </div>
                          <div className="text-[10px] text-[#34D399]">
                            ₹300 each
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#090B0C]/90 border border-white/[0.05]">
                        <div>
                          <div className="text-xs font-medium">Cab to Venue</div>
                          <div className="text-[10px] text-[#8B949E]">
                            Manan paid · 3 people
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs font-bold font-mono-num">
                            ₹600
                          </div>
                          <div className="text-[10px] text-[#34D399]">
                            ₹200 each
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#090B0C]/90 border border-white/[0.05]">
                        <div>
                          <div className="text-xs font-medium">Coffee Run</div>
                          <div className="text-[10px] text-[#8B949E]">
                            Aman paid · Shares
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs font-bold font-mono-num">
                            ₹450
                          </div>
                          <div className="text-[10px] text-[#C8FF29]">
                            Split fair
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 py-2">
                      <div className="p-3 rounded-xl bg-[#090B0C]/90 border border-white/[0.06] text-center">
                        <div className="text-[10px] text-[#8B949E]">
                          Aman owes Tanmay
                        </div>
                        <div className="text-2xl font-extrabold font-mono-num text-[#C8FF29] mt-1">
                          {settled ? '₹0' : '₹600'}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSettled((s) => !s)}
                        className={`w-full py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          settled
                            ? 'bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/30'
                            : 'bg-[#C8FF29] text-[#090B0C] hover:bg-[#D8FF61]'
                        }`}
                      >
                        {settled ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Settled via UPI
                          </>
                        ) : (
                          'Mark Paid via UPI'
                        )}
                      </button>
                    </div>
                  )}
                </div>

                {/* Home Indicator */}
                <div className="mx-auto mt-3 h-1 w-24 rounded-full bg-white/20" />
              </div>
            </div>
          </div>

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
                  ? 'translate-x-0 scale-100 opacity-100 z-20 glass-card border-[#C8FF29]/35 shadow-[0_25px_70px_-15px_rgba(0,0,0,0.95),0_0_35px_rgba(200,255,41,0.12)]'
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
                  <Github className="h-4 w-4" />
                </a>
                <a
                  href="https://hacklab-5tg.pages.dev"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Twitter"
                  className="h-9 w-9 rounded-xl border border-white/[0.08] bg-[#111417] flex items-center justify-center text-[#8B949E] hover:text-[#F5F7F8] hover:border-white/20 transition-colors"
                >
                  <Twitter className="h-4 w-4" />
                </a>
                <a
                  href="https://hacklab-5tg.pages.dev"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="LinkedIn"
                  className="h-9 w-9 rounded-xl border border-white/[0.08] bg-[#111417] flex items-center justify-center text-[#8B949E] hover:text-[#F5F7F8] hover:border-white/20 transition-colors"
                >
                  <Linkedin className="h-4 w-4" />
                </a>
                <a
                  href="https://hacklab-5tg.pages.dev"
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
                    href="https://hacklab-5tg.pages.dev"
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
