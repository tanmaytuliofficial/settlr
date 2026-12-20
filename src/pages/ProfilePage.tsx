import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { updateUserProfile, uploadFile } from '@/lib/api';
import { getDisplayName } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';

export function ProfilePage() {
  const { user, profile, refreshProfile, signOut } = useAuth();
  const [name, setName] = useState('');
  const [upiId, setUpiId] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (profile || user) {
      const resolvedName = getDisplayName({
        name: profile?.name || (user?.user_metadata?.name as string | undefined),
        full_name:
          profile?.full_name ||
          (user?.user_metadata?.full_name as string | undefined),
        email: profile?.email || user?.email,
      });
      setName(resolvedName === 'Member' ? '' : resolvedName);
      setUpiId(profile?.upi_id || '');
    }
  }, [profile, user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setMessage(null);
    try {
      let avatarUrl = profile?.avatar_url ?? null;
      if (avatarFile) {
        const ext = avatarFile.name.split('.').pop() || 'png';
        avatarUrl = await uploadFile(
          'avatars',
          `${user.id}/${Date.now()}.${ext}`,
          avatarFile
        );
      }
      await updateUserProfile(user.id, {
        name: name.trim(),
        upi_id: upiId.trim() || null,
        avatar_url: avatarUrl,
      });
      await refreshProfile();
      setMessage('Profile updated.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Profile</h1>
        <p className="text-sm text-[#939CA6]">
          Manage your display name, photo, and UPI ID for settlements.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <Avatar
              name={name || user?.email || 'User'}
              src={profile?.avatar_url}
              size="lg"
            />
            <div>
              <CardTitle>{name || getDisplayName({ email: user?.email })}</CardTitle>
              <p className="text-xs text-[#939CA6]">{user?.email}</p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {message && (
            <div className="mb-4 rounded-xl border border-[#34D399]/30 bg-[#34D399]/10 p-3 text-xs text-[#34D399]">
              {message}
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#939CA6] mb-1.5">
                Full Name
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#939CA6] mb-1.5">
                UPI ID (optional)
              </label>
              <Input
                placeholder="tanmay@okaxis"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#939CA6] mb-1.5">
                Profile Photo
              </label>
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => setAvatarFile(e.target.files?.[0] ?? null)}
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <Button type="button" variant="destructive" onClick={signOut}>
                Sign Out
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Profile
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
