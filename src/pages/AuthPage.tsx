import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Eye, EyeOff, Loader2, MailCheck } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { SettlrLogo } from '@/components/ui/logo';
import { Input } from '@/components/ui/input';

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'signup' ? 'signup' : 'login';
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!isSupabaseConfigured) {
      setError(
        'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.'
      );
      return;
    }

    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    if (mode === 'signup' && !name.trim()) {
      setError('Please enter your full name.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { name: name.trim() },
          },
        });
        if (signUpErr) throw signUpErr;
        if (data.session) {
          navigate('/dashboard');
          return;
        }

        // Instant sign-in attempt (zero-friction onboarding when email confirmation is disabled)
        const { data: loginData } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (loginData.session) {
          navigate('/dashboard');
          return;
        }

        setMessage(
          'Account created! Turn off "Confirm email" in Supabase Auth settings for instant sign-in without email verification.'
        );
        setMode('login');
      } else {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInErr) throw signInErr;
        const redirectTo = searchParams.get('redirect') || '/dashboard';
        navigate(redirectTo);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090B0C] text-[#F5F7F8] grid grid-cols-1 lg:grid-cols-2">
      {/* Left Brand Panel */}
      <div className="relative hidden lg:flex flex-col justify-between p-10 border-r border-white/[0.06] overflow-hidden">
        <div
          className="pointer-events-none absolute -top-32 -left-32 w-[560px] h-[560px] rounded-full opacity-20 blur-[140px]"
          style={{
            background:
              'radial-gradient(circle, rgba(200,255,41,0.4) 0%, rgba(200,255,41,0) 70%)',
          }}
        />

        <div className="relative z-10 flex items-center justify-between">
          <SettlrLogo />
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-white/[0.1] bg-white/[0.03] text-xs font-medium text-[#8B949E] hover:text-[#F5F7F8] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Website
          </Link>
        </div>

        <div className="relative z-10 max-w-md">
          <h1 className="text-5xl font-extrabold tracking-tight leading-[1.08]">
            Spend together.
            <br />
            <span className="text-[#C8FF29] italic">Settle smarter.</span>
          </h1>
          <p className="mt-4 text-base text-[#8B949E]">
            Group expense tracking for squads, trips &amp; events.
          </p>
        </div>

        <div className="relative z-10 text-xs text-[#656E78]">
          © {new Date().getFullYear()} Settlr by HackLab
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-col justify-center items-center p-6 sm:p-10">
        <div className="w-full max-w-sm">
          {/* Mobile Header */}
          <div className="lg:hidden flex items-center justify-between mb-8">
            <SettlrLogo size="sm" />
            <Link
              to="/"
              className="inline-flex items-center gap-1 text-xs text-[#8B949E] hover:text-[#F5F7F8]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </Link>
          </div>

          <h2 className="text-2xl font-bold tracking-tight">
            {mode === 'login' ? 'Log into Settlr' : 'Create your account'}
          </h2>
          <p className="text-xs text-[#8B949E] mt-1 mb-6">
            {mode === 'login'
              ? 'Enter your credentials to access your groups.'
              : 'Join your squad and start splitting bills fairly.'}
          </p>

          {!isSupabaseConfigured && (
            <div className="mb-4 rounded-xl border border-[#FBBF24]/30 bg-[#FBBF24]/10 p-3 text-xs text-[#FBBF24] flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Add <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> to{' '}
                <code className="font-mono">.env</code> to enable auth.
              </span>
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-xl border border-[#FF5C5C]/30 bg-[#FF5C5C]/10 p-3 text-xs text-[#FF5C5C]">
              {error}
            </div>
          )}

          {message && (
            <div className="mb-5 rounded-2xl border border-[#34D399]/25 bg-[#34D399]/[0.07] p-3.5 flex items-start gap-3">
              <div className="h-8 w-8 rounded-xl bg-[#34D399]/15 flex items-center justify-center text-[#34D399] shrink-0">
                <MailCheck className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-[#F5F7F8]">
                  Check your inbox
                </div>
                <div className="text-[11px] text-[#8B949E] mt-0.5 leading-relaxed">
                  {message}
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'signup' && (
              <Input
                type="text"
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-11 bg-[#111417] border-white/[0.08]"
                required
              />
            )}

            <Input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 bg-[#111417] border-white/[0.08]"
              required
            />

            <div className="relative">
              <Input
                type={showPassword ? 'text' : 'password'}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                className="h-11 bg-[#111417] border-white/[0.08] pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-3 text-[#8B949E] hover:text-[#F5F7F8] cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            <Button
              type="submit"
              className="w-full h-11 shadow-[0_0_24px_rgba(200,255,41,0.22)]"
              disabled={loading}
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === 'login' ? 'Log In' : 'Create Account'}
            </Button>
          </form>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-white/[0.08]" />
            </div>
            <div className="relative flex justify-center text-[11px] uppercase">
              <span className="bg-[#090B0C] px-2.5 text-[#8B949E]">or</span>
            </div>
          </div>

          <div className="space-y-2.5">
            <Button
              type="button"
              variant="secondary"
              className="w-full h-11 flex items-center justify-center gap-2.5"
              disabled={loading || !isSupabaseConfigured}
              onClick={async () => {
                setError(null);
                setLoading(true);
                const { error: oauthErr } = await supabase.auth.signInWithOAuth({
                  provider: 'google',
                  options: {
                    redirectTo: `${window.location.origin}/auth/callback`,
                  },
                });
                if (oauthErr) {
                  setError(oauthErr.message);
                  setLoading(false);
                }
              }}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
                <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z" />
                <path fill="#34A853" d="M3.6 7.3l3.2 2.3C7.7 7.4 9.7 6 12 6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5c-3.7 0-6.9 2.1-8.4 4.8z" />
                <path fill="#FBBC05" d="M12 21.5c2.5 0 4.6-.8 6.1-2.3l-2.9-2.4c-.8.6-1.8 1-3.2 1-2.4 0-4.5-1.6-5.2-3.8l-3.2 2.5c1.5 3 4.6 5 8.4 5z" />
                <path fill="#4285F4" d="M21.1 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.2-1 2.2-2.2 2.9l2.9 2.4c1.7-1.6 2.9-4 2.9-7.6z" />
              </svg>
              Continue with Google
            </Button>

            <Button
              type="button"
              variant="secondary"
              className="w-full h-11"
              onClick={() => {
                const authBase =
                  (import.meta.env.VITE_HACKLAB_AUTH_URL as string | undefined) ||
                  'https://hacklab.scalyth.tech';
                const callback = `${window.location.origin}/auth/callback`;
                window.location.href = `${authBase.replace(/\/$/, '')}/sso?redirect=${encodeURIComponent(
                  callback
                )}&app=settlr`;
              }}
            >
              Continue with HackLab
            </Button>
          </div>

          <div className="mt-6 text-center text-xs text-[#8B949E]">
            {mode === 'login' ? (
              <>
                New to Settlr?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError(null);
                  }}
                  className="text-[#C8FF29] hover:underline font-medium cursor-pointer"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className="text-[#C8FF29] hover:underline font-medium cursor-pointer"
                >
                  Log in
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
