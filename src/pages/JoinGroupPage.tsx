import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { joinGroupByToken } from '@/lib/api';
import { Button } from '@/components/ui/button';

export function JoinGroupPage() {
  const { token } = useParams<{ token: string }>();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading || !token) return;

    if (!user) {
      navigate(`/auth?redirect=/join/${token}`, { replace: true });
      return;
    }

    joinGroupByToken(token)
      .then((groupId) => {
        navigate(`/groups/${groupId}`, { replace: true });
      })
      .catch((err: unknown) => {
        const msg =
          err && typeof err === 'object' && 'message' in err
            ? String((err as { message: string }).message)
            : 'Failed to join group.';
        setError(msg);
      });
  }, [authLoading, user, token, navigate]);

  if (error) {
    return (
      <div className="min-h-screen bg-[#0B0D0E] text-[#F5F7F8] flex flex-col items-center justify-center p-4 text-center">
        <p className="text-sm text-[#FF5C5C] mb-4">{error}</p>
        <Button onClick={() => navigate('/groups')}>Go to My Groups</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0D0E] text-[#F5F7F8] flex items-center justify-center gap-2 text-sm text-[#939CA6]">
      <Loader2 className="h-4 w-4 animate-spin text-[#C8FF29]" />
      Joining group...
    </div>
  );
}
