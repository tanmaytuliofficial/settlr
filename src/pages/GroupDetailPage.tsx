import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Archive,
  ArrowLeft,
  Check,
  Copy,
  Download,
  Plus,
  Receipt,
  Scale,
  Share2,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import {
  createInvitation,
  deleteGroup,
  fetchGroupExpenses,
  fetchGroupMembers,
  fetchGroupSettlements,
} from '@/lib/api';
import { calculateMemberStats } from '@/lib/finance';
import { formatINR, getDisplayName } from '@/lib/utils';
import type { Expense, Group, GroupMember, Settlement } from '@/types/database';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';

export function GroupDetailPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [group, setGroup] = useState<Group | null>(null);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (!groupId) return;
    let active = true;

    async function load() {
      setLoading(true);
      const [gRes, mList, eList, sList] = await Promise.all([
        supabase.from('groups').select('*').eq('id', groupId).single(),
        fetchGroupMembers(groupId!),
        fetchGroupExpenses(groupId!),
        fetchGroupSettlements(groupId!),
      ]);

      if (!active) return;
      if (gRes.data) setGroup(gRes.data as Group);
      setMembers(mList);
      setExpenses(eList);
      setSettlements(sList);
      setLoading(false);
    }

    load();
    return () => {
      active = false;
    };
  }, [groupId]);

  const handleGenerateInvite = async () => {
    if (!groupId || !user) return;
    const token = await createInvitation(groupId, user.id);
    const link = `${window.location.origin}/join/${token}`;
    setInviteLink(link);
  };

  const handleCopy = async () => {
    if (!inviteLink) return;
    await navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleToggleArchive = async () => {
    if (!group) return;
    const next = !group.is_archived;
    await supabase.from('groups').update({ is_archived: next }).eq('id', group.id);
    setGroup({ ...group, is_archived: next });
  };

  const handleDeleteGroup = async () => {
    if (!group) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteGroup(group.id);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'Could not delete group.'
      );
      setDeleting(false);
    }
  };

  const handleExportCsv = () => {
    if (!group || expenses.length === 0) return;
    const header = 'Date,Title,Category,Paid By,Amount (INR),Split Method\n';
    const rows = expenses
      .map((e) =>
        [
          e.expense_date,
          `"${e.title.replace(/"/g, '""')}"`,
          e.category,
          `"${getDisplayName(e.payer).replace(/"/g, '""')}"`,
          (e.amount_paise / 100).toFixed(2),
          e.split_method,
        ].join(',')
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${group.name.toLowerCase().replace(/\s+/g, '-')}-expenses.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return <div className="h-40 rounded-2xl bg-[#14171A] animate-pulse" />;
  }

  if (!group) {
    return (
      <div className="text-center py-12">
        <p className="text-sm text-[#939CA6]">Group not found or access denied.</p>
        <Button className="mt-4" onClick={() => navigate('/groups')}>
          Back to Groups
        </Button>
      </div>
    );
  }

  const memberIds = members.map((m) => m.user_id);
  const stats = calculateMemberStats(expenses, settlements, memberIds);
  const totalGroupSpend = expenses.reduce((sum, e) => sum + e.amount_paise, 0);

  return (
    <div className="space-y-6">
      <button
        onClick={() => navigate('/groups')}
        className="inline-flex items-center gap-1.5 text-xs text-[#939CA6] hover:text-[#F5F7F8] cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Groups
      </button>

      {/* Group Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          {group.image_url ? (
            <img
              src={group.image_url}
              alt={group.name}
              className="h-14 w-14 rounded-2xl object-cover border border-[#262B31]"
            />
          ) : (
            <div className="h-14 w-14 rounded-2xl bg-[#1B1F24] border border-[#262B31] flex items-center justify-center text-[#C8FF29] font-bold text-xl">
              {group.name.charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">{group.name}</h1>
              <Badge variant={group.is_archived ? 'default' : 'lime'}>
                {group.is_archived ? 'Archived' : 'Active'}
              </Badge>
            </div>
            <p className="text-sm text-[#939CA6]">
              {group.description || `${members.length} members`} · Total spent{' '}
              <span className="text-[#F5F7F8] font-medium">
                {formatINR(totalGroupSpend)}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {expenses.length > 0 && (
            <Button variant="secondary" size="sm" onClick={handleExportCsv}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={handleGenerateInvite}>
            <Share2 className="h-4 w-4" />
            Invite
          </Button>
          <Button variant="secondary" size="sm" onClick={handleToggleArchive}>
            <Archive className="h-4 w-4" />
            {group.is_archived ? 'Unarchive' : 'Archive'}
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => {
              setDeleteError(null);
              setConfirmDelete(true);
            }}
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate(`/settle?groupId=${group.id}`)}
          >
            <Scale className="h-4 w-4" />
            Settle Up
          </Button>
          <Button
            size="sm"
            onClick={() => navigate(`/expenses/new?groupId=${group.id}`)}
          >
            <Plus className="h-4 w-4" />
            Add Expense
          </Button>
        </div>
      </div>

      {inviteLink && (
        <Card className="border-[#C8FF29]/30 bg-[#C8FF29]/5">
          <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#C8FF29]">
                Shareable Invitation Link
              </div>
              <div className="text-xs text-[#939CA6] truncate mt-0.5">
                {inviteLink}
              </div>
            </div>
            <Button size="sm" variant="secondary" onClick={handleCopy}>
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#34D399]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Link
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Member Statistics */}
      <Card>
        <CardHeader>
          <CardTitle>Member Statistics ({members.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#262B31] text-[#939CA6]">
                  <th className="pb-2.5 font-medium">Member</th>
                  <th className="pb-2.5 font-medium text-right">Paid</th>
                  <th className="pb-2.5 font-medium text-right">Share</th>
                  <th className="pb-2.5 font-medium text-right">Expenses</th>
                  <th className="pb-2.5 font-medium text-right">Net Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#262B31]">
                {members.map((m) => {
                  const st = stats[m.user_id];
                  const net = st?.netBalancePaise ?? 0;
                  return (
                    <tr key={m.id}>
                      <td className="py-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar
                            name={getDisplayName(m.profile)}
                            src={m.profile?.avatar_url}
                            size="sm"
                          />
                          <div>
                            <div className="font-medium text-[#F5F7F8]">
                              {getDisplayName(m.profile)}
                            </div>
                            <div className="text-[11px] text-[#939CA6]">
                              {m.role}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 text-right">
                        {formatINR(st?.totalPaidPaise ?? 0)}
                      </td>
                      <td className="py-3 text-right">
                        {formatINR(st?.totalSharePaise ?? 0)}
                      </td>
                      <td className="py-3 text-right">{st?.expenseCount ?? 0}</td>
                      <td
                        className={`py-3 text-right font-semibold ${
                          net > 0
                            ? 'text-[#34D399]'
                            : net < 0
                            ? 'text-[#FF5C5C]'
                            : 'text-[#939CA6]'
                        }`}
                      >
                        {formatINR(net, true)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Group Expense History */}
      <Card>
        <CardHeader>
          <CardTitle>Group Expenses ({expenses.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {expenses.length === 0 ? (
            <div className="py-8 text-center">
              <Receipt className="h-8 w-8 text-[#939CA6] mx-auto mb-2 opacity-60" />
              <p className="text-sm text-[#939CA6]">No expenses in this group yet.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {expenses.map((exp) => (
                <Link
                  key={exp.id}
                  to={`/expenses/${exp.id}`}
                  className="flex items-center justify-between p-3 rounded-xl border border-[#262B31] bg-[#0B0D0E] hover:border-[#C8FF29]/40 transition-colors"
                >
                  <div>
                    <div className="text-sm font-medium">{exp.title}</div>
                    <div className="text-xs text-[#939CA6]">
                      Paid by {getDisplayName(exp.payer)} · {exp.expense_date} ·{' '}
                      {exp.category}
                    </div>
                  </div>
                  <div className="text-sm font-semibold">
                    {formatINR(exp.amount_paise)}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !deleting && setConfirmDelete(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-[#FF5C5C]/30 bg-[#111417] p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-[#F5F7F8]">
                Delete &ldquo;{group.name}&rdquo;?
              </h3>
              <p className="text-xs text-[#939CA6] leading-relaxed">
                This will permanently remove the group, all its expenses ({expenses.length}), settlements ({settlements.length}), and member records. This cannot be undone.
              </p>
            </div>
            {deleteError && (
              <div className="rounded-xl border border-[#FF5C5C]/30 bg-[#FF5C5C]/10 p-2.5 text-xs text-[#FF5C5C]">
                {deleteError}
              </div>
            )}
            <div className="flex items-center justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                disabled={deleting}
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                size="sm"
                disabled={deleting}
                onClick={handleDeleteGroup}
              >
                {deleting ? 'Deleting...' : 'Delete Permanently'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
