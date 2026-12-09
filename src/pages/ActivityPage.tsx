import { useEffect, useState } from 'react';
import { Activity as ActivityIcon } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { fetchActivityLogs, fetchUserGroups } from '@/lib/api';
import { formatINR } from '@/lib/utils';
import type { ActivityLog } from '@/types/database';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

function describeActivity(log: ActivityLog): string {
  const actor = log.actor?.name || 'Someone';
  const meta = log.metadata || {};
  const title = typeof meta.title === 'string' ? meta.title : '';
  const amount =
    typeof meta.amount_paise === 'number'
      ? formatINR(meta.amount_paise)
      : '';

  switch (log.action_type) {
    case 'group_created':
      return `${actor} created group "${meta.name || ''}"`;
    case 'member_joined':
      return `${actor} joined the group`;
    case 'expense_added':
      return `${actor} added expense "${title}" (${amount})`;
    case 'expense_edited':
      return `${actor} edited expense "${title}" (${amount})`;
    case 'expense_deleted':
      return `${actor} deleted expense "${title}" (${amount})`;
    case 'settlement_recorded':
      return `${actor} recorded a ${meta.payment_method || ''} settlement of ${amount}`;
    default:
      return `${actor} performed ${log.action_type}`;
  }
}

export function ActivityPage() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const groups = await fetchUserGroups(user!.id);
        const data = await fetchActivityLogs(groups.map((g) => g.id));
        if (active) setLogs(data);
      } catch {
        if (active) setLogs([]);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Activity</h1>
        <p className="text-sm text-[#939CA6]">
          Chronological audit trail of expenses, settlements, and group changes.
        </p>
      </div>

      {loading ? (
        <div className="h-48 rounded-2xl bg-[#14171A] animate-pulse" />
      ) : logs.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <ActivityIcon className="h-10 w-10 text-[#939CA6] mx-auto mb-2 opacity-60" />
            <p className="text-sm text-[#939CA6]">No activity recorded yet.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {logs.map((log) => (
            <Card key={log.id}>
              <CardContent className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm text-[#F5F7F8]">
                    {describeActivity(log)}
                  </div>
                  <div className="text-xs text-[#939CA6] mt-0.5">
                    {new Date(log.created_at).toLocaleString('en-IN')}
                  </div>
                </div>
                <Badge>{log.action_type.replace('_', ' ')}</Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
