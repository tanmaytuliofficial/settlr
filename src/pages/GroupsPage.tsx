import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Archive, Link2, Loader2, Plus, Users } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
  createGroup,
  fetchUserGroups,
  joinGroupByToken,
  uploadFile,
} from '@/lib/api';
import type { Group } from '@/types/database';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export function GroupsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [inviteInput, setInviteInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadGroups = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await fetchUserGroups(user.id);
      setGroups(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load groups.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGroups();
  }, [user]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !name.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      let imageUrl: string | null = null;
      if (imageFile) {
        const ext = imageFile.name.split('.').pop() || 'png';
        imageUrl = await uploadFile(
          'group-images',
          `${user.id}/${Date.now()}.${ext}`,
          imageFile
        );
      }
      const created = await createGroup({
        name,
        description,
        imageUrl,
        userId: user.id,
      });
      setName('');
      setDescription('');
      setImageFile(null);
      setShowCreate(false);
      navigate(`/groups/${created.id}`);
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'message' in err
          ? String((err as { message: string }).message)
          : 'Failed to create group.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteInput.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const groupId = await joinGroupByToken(inviteInput);
      setInviteInput('');
      setShowJoin(false);
      navigate(`/groups/${groupId}`);
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'message' in err
          ? String((err as { message: string }).message)
          : 'Invalid or expired invite link.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const activeGroups = groups.filter((g) => !g.is_archived);
  const archivedGroups = groups.filter((g) => g.is_archived);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Groups</h1>
          <p className="text-sm text-[#939CA6]">
            Manage your hackathon teams, clubs, trips, and shared events.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            variant="secondary"
            onClick={() => {
              setShowJoin((v) => !v);
              setShowCreate(false);
            }}
          >
            <Link2 className="h-4 w-4" />
            Join via Link
          </Button>
          <Button
            onClick={() => {
              setShowCreate((v) => !v);
              setShowJoin(false);
            }}
          >
            <Plus className="h-4 w-4" />
            New Group
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#FF5C5C]/30 bg-[#FF5C5C]/10 p-3 text-xs text-[#FF5C5C]">
          {error}
        </div>
      )}

      {showCreate && (
        <Card>
          <CardHeader>
            <CardTitle>Create a New Group</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#939CA6] mb-1.5">
                  Group Name
                </label>
                <Input
                  placeholder="e.g., HackLab Core Team, CodeX 3.0"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#939CA6] mb-1.5">
                  Description (optional)
                </label>
                <Input
                  placeholder="Shared expenses for HackLab events and ops"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#939CA6] mb-1.5">
                  Group Cover Image (optional)
                </label>
                <Input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
                />
              </div>
              <div className="flex items-center gap-2">
                <Button type="submit" disabled={submitting}>
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Create Group
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowCreate(false)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {showJoin && (
        <Card>
          <CardHeader>
            <CardTitle>Join an Existing Group</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleJoin} className="flex flex-col sm:flex-row gap-3">
              <Input
                placeholder="Paste invitation link or token..."
                value={inviteInput}
                onChange={(e) => setInviteInput(e.target.value)}
                required
              />
              <Button type="submit" disabled={submitting} className="shrink-0">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Join Group
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-[#14171A] animate-pulse" />
          ))}
        </div>
      ) : activeGroups.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Users className="h-10 w-10 text-[#939CA6] mx-auto mb-3 opacity-60" />
            <h3 className="text-base font-semibold">No groups yet</h3>
            <p className="text-xs text-[#939CA6] mt-1 max-w-sm mx-auto">
              Create your first group like &ldquo;HackLab Core Team&rdquo; or
              join one using an invitation link.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeGroups.map((group) => (
            <Link key={group.id} to={`/groups/${group.id}`}>
              <Card className="h-full hover:border-[#C8FF29]/40 transition-colors">
                <CardContent className="p-5 flex items-start gap-3.5">
                  {group.image_url ? (
                    <img
                      src={group.image_url}
                      alt={group.name}
                      className="h-12 w-12 rounded-xl object-cover border border-[#262B31] shrink-0"
                    />
                  ) : (
                    <div className="h-12 w-12 rounded-xl bg-[#1B1F24] border border-[#262B31] flex items-center justify-center text-[#C8FF29] font-bold text-lg shrink-0">
                      {group.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold truncate">
                        {group.name}
                      </h3>
                      <Badge variant="lime">Active</Badge>
                    </div>
                    <p className="text-xs text-[#939CA6] mt-1 line-clamp-2">
                      {group.description || 'No description'}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {archivedGroups.length > 0 && (
        <div className="space-y-3 pt-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#939CA6] uppercase tracking-wider">
            <Archive className="h-3.5 w-3.5" />
            Archived Groups
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 opacity-75">
            {archivedGroups.map((group) => (
              <Link key={group.id} to={`/groups/${group.id}`}>
                <Card className="hover:border-[#262B31] transition-colors">
                  <CardContent className="p-4 flex items-center justify-between">
                    <span className="text-sm font-medium truncate">
                      {group.name}
                    </span>
                    <Badge>Archived</Badge>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
