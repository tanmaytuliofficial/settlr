import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';

export function AuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const accessToken = hashParams.get('access_token') || searchParams.get('access_token');
    const refreshToken = hashParams.get('refresh_token') || searchParams.get('refresh_token');
    const errorDesc = hashParams.get('error') || searchParams.get('error');

    if (errorDesc) {
      setError(errorDesc);
      return;
    }

    if (accessToken && refreshToken) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) {
          navigate('/dashboard', { replace: true });
          return;
        }
        supabase.auth
          .setSession({ access_token: accessToken, refresh_token: refreshToken })
          .then(({ error: sessionErr }) => {
            if (sessionErr) {
              setError(sessionErr.message);
            } else {
              navigate('/dashboard', { replace: true });
            }
          });
      });
      return;
    }

    setError('Missing HackLab SSO session tokens.');
  }, [searchParams, navigate]);

  if (error) {
    return (
      <div className="min-h-screen bg-[#0B0D0E] text-[#F5F7F8] flex flex-col items-center justify-center p-4 text-center">
        <p className="text-sm text-[#FF5C5C] mb-4">{error}</p>
        <Button onClick={() => navigate('/auth')}>Back to Sign In</Button>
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
