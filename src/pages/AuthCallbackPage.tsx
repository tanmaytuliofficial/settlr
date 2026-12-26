import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';

export function AuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const handledRef = useRef(false);

  const completeSignIn = async (accessToken: string, refreshToken: string) => {
    setError(null);
    let lastError = '';

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const { error: sessionErr } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (!sessionErr) {
          window.history.replaceState(null, '', window.location.pathname);
          navigate('/dashboard', { replace: true });
          return;
        }
        lastError = sessionErr.message;
        if (!/failed to fetch|network/i.test(lastError)) {
          break;
        }
      } catch (err) {
        lastError = err instanceof Error ? err.message : 'Unable to complete sign-in.';
      }
      await new Promise((r) => setTimeout(r, 400));
    }

    setError(lastError || 'Unable to complete HackLab sign-in.');
  };

  useEffect(() => {
    if (handledRef.current) return;
    handledRef.current = true;

    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const accessToken = hashParams.get('access_token') || searchParams.get('access_token');
    const refreshToken = hashParams.get('refresh_token') || searchParams.get('refresh_token');
    const code = searchParams.get('code');
    const errorDesc =
      hashParams.get('error_description') ||
      hashParams.get('error') ||
      searchParams.get('error_description') ||
      searchParams.get('error');

    if (errorDesc) {
      setError(errorDesc);
      return;
    }

    if (code) {
      supabase.auth
        .exchangeCodeForSession(code)
        .then(({ error: codeErr }) => {
          if (codeErr) {
            setError(codeErr.message);
            return;
          }
          window.history.replaceState(null, '', window.location.pathname);
          navigate('/dashboard', { replace: true });
        })
        .catch((err) => {
          setError(err instanceof Error ? err.message : 'Unable to complete Google sign-in.');
        });
      return;
    }

    if (accessToken && refreshToken) {
      void completeSignIn(accessToken, refreshToken);
      return;
    }

    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (session) {
          navigate('/dashboard', { replace: true });
        } else {
          setError('Missing HackLab SSO session tokens.');
        }
      })
      .catch(() => {
        setError('Missing HackLab SSO session tokens.');
      });
  }, [searchParams, navigate]);

  const handleRetry = () => {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const accessToken = hashParams.get('access_token') || searchParams.get('access_token');
    const refreshToken = hashParams.get('refresh_token') || searchParams.get('refresh_token');
    if (accessToken && refreshToken) {
      void completeSignIn(accessToken, refreshToken);
    } else {
      navigate('/auth', { replace: true });
    }
  };

  if (error) {
    return (
      <div className="min-h-screen bg-[#0B0D0E] text-[#F5F7F8] flex flex-col items-center justify-center p-4 text-center">
        <p className="text-sm text-[#FF5C5C] mb-4">{error}</p>
        <div className="flex items-center gap-3">
          <Button onClick={handleRetry} variant="secondary">
            Retry
          </Button>
          <Button onClick={() => navigate('/auth')}>Back to Sign In</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0D0E] text-[#F5F7F8] flex items-center justify-center gap-2 text-sm text-[#939CA6]">
      <Loader2 className="h-4 w-4 animate-spin text-[#C8FF29]" />
      Completing HackLab Sign-In...
    </div>
  );
}
