import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  MessageSquare,
  Plus,
  Receipt,
  Scale,
  Search,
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
import { calculateMemberStats, simplifyDebts } from '@/lib/finance';
import { useRealtimeSync } from '@/lib/useRealtimeSync';
import { formatINR, getDisplayName } from '@/lib/utils';
import {
  EXPENSE_CATEGORIES,
  type Expense,
  type ExpenseCategory,
  type Group,
  type GroupMember,
  type Settlement,
} from '@/types/database';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
  const [reminderCopied, setReminderCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'expenses' | 'settlements' | 'totals'>('expenses');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ExpenseCategory | 'All'>('All');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [syncTick, setSyncTick] = useState(0);

  useRealtimeSync(() => setSyncTick((t) => t + 1), `group-${groupId || 'none'}`, Boolean(groupId));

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
  }, [groupId, syncTick]);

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
  const memberMap: Record<string, GroupMember> = {};
  for (const m of members) memberMap[m.user_id] = m;

  const stats = calculateMemberStats(expenses, settlements, memberIds);
  const netBalanceMap: Record<string, number> = {};
  for (const uid of Object.keys(stats)) {
    netBalanceMap[uid] = stats[uid].netBalancePaise;
  }
  const simplifiedDebts = simplifyDebts(netBalanceMap);

  const totalGroupSpend = expenses.reduce((sum, e) => sum + e.amount_paise, 0);
  const myStats = user ? stats[user.id] : undefined;
  const myNet = myStats?.netBalancePaise ?? 0;

  const handleCopyReminder = async () => {
    const lines = [
      `*${group.name}* — Settlr Summary`,
      `Total spent: ${formatINR(totalGroupSpend)}`,
      '',
    ];
    if (simplifiedDebts.length === 0) {
      lines.push('All settled up!');
    } else {
      lines.push('Pending payouts:');
      for (const d of simplifiedDebts) {
        const from = getDisplayName(memberMap[d.fromUserId]?.profile);
        const to = getDisplayName(memberMap[d.toUserId]?.profile);
        const upi = memberMap[d.toUserId]?.profile?.upi_id;
        lines.push(`• ${from} pays ${to} ${formatINR(d.amountPaise)}${upi ? ` (UPI: ${upi})` : ''}`);
      }
    }
    lines.push('', `Open group: ${window.location.href}`);
    const text = lines.join('\n');
    await navigator.clipboard.writeText(text).catch(() => {});
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    setReminderCopied(true);
    setTimeout(() => setReminderCopied(false), 2000);
  };

  const getUserExpenseImpact = (exp: Expense) => {
    if (!user) return { label: '', tone: 'muted' as const };
    const myPart = (exp.participants ?? []).find((p) => p.user_id === user.id);
    const myShare = myPart?.share_paise ?? 0;
    const paid = exp.paid_by === user.id ? exp.amount_paise : 0;
    const delta = paid - myShare;
    if (delta > 0) return { label: `you lent ${formatINR(delta)}`, tone: 'positive' as const };
    if (delta < 0) return { label: `you owe ${formatINR(-delta)}`, tone: 'negative' as const };
    return { label: 'not involved', tone: 'muted' as const };
  };

  const filteredExpenses = expenses.filter((e) => {
    const matchesSearch = e.title.toLowerCase().includes(search.toLowerCase());
    const matchesCat = categoryFilter === 'All' || e.category === categoryFilter;
    return matchesSearch && matchesCat;
  });

  // Category spend breakdown for Totals tab
  const categoryTotals: Record<string, number> = {};
  for (const e of expenses) {
    categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount_paise;
  }
  const sortedCategories = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-6">
      <button
        onClick={() => navigate('/dashboard')}
        className="inline-flex items-center gap-1.5 text-xs text-[#939CA6] hover:text-[#F5F7F8] cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Squads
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
              {group.description || `${members.length} members`} · Group total{' '}
              <span className="text-[#F5F7F8] font-semibold font-mono-num">
                {formatINR(totalGroupSpend)}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleCopyReminder}>
            {reminderCopied ? (
              <>
                <Check className="h-4 w-4 text-[#34D399]" />
                Copied!
              </>
            ) : (
              <>
                <MessageSquare className="h-4 w-4" />
                Remind
              </>
            )}
          </Button>
          {expenses.length > 0 && (
            <Button variant="secondary" size="sm" onClick={handleExportCsv}>
              <Download className="h-4 w-4" />
              CSV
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

      {/* Inside-Group Who Owes Whom (Splitwise Core!) */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle>Who Owes Whom</CardTitle>
          <span
            className={`text-xs font-bold font-mono-num ${
              myNet > 0
                ? 'text-[#34D399]'
                : myNet < 0
                ? 'text-[#FF5C5C]'
                : 'text-[#8B949E]'
            }`}
          >
            {myNet === 0
              ? 'You are settled up'
              : myNet > 0
              ? `You get ${formatINR(myNet)}`
              : `You owe ${formatINR(-myNet)}`}
          </span>
        </CardHeader>
        <CardContent>
          {simplifiedDebts.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-[#34D399] bg-[#34D399]/10 border border-[#34D399]/25 rounded-xl p-3">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              All settled up inside {group.name}!
            </div>
          ) : (
            <div className="space-y-2">
              {simplifiedDebts.map((debt, idx) => {
                const fromName = getDisplayName(memberMap[debt.fromUserId]?.profile);
                const toName = getDisplayName(memberMap[debt.toUserId]?.profile);
                const toUpi = memberMap[debt.toUserId]?.profile?.upi_id;

                return (
                  <div
                    key={idx}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl border border-white/[0.08] bg-[#0B0D0E]"
                  >
                    <div className="flex items-center gap-2 text-xs sm:text-sm">
                      <span className="font-semibold text-[#FF5C5C]">{fromName}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#656E78]" />
                      <span className="font-semibold text-[#34D399]">{toName}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold font-mono-num text-[#F5F7F8]">
                        {formatINR(debt.amountPaise)}
                      </span>
                      {toUpi && (
                        <a
                          href={`upi://pay?pa=${encodeURIComponent(toUpi)}&pn=${encodeURIComponent(
                            toName
                          )}&am=${(debt.amountPaise / 100).toFixed(2)}&cu=INR&tn=${encodeURIComponent(
                            `Settlr: ${group.name}`
                          )}`}
                          className="h-7 px-2.5 rounded-lg inline-flex items-center text-[11px] font-semibold bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/30 hover:bg-[#34D399]/25"
                        >
                          Pay UPI
                        </a>
                      )}
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(
                          `Hey ${fromName}, reminder for *${group.name}* on Settlr: ${formatINR(
                            debt.amountPaise
                          )} to ${toName}.${toUpi ? ` UPI: ${toUpi}` : ''}\n${window.location.href}`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="h-7 px-2.5 rounded-lg inline-flex items-center text-[11px] font-semibold bg-[#25D366]/15 text-[#25D366] border border-[#25D366]/30 hover:bg-[#25D366]/25"
                      >
                        WhatsApp
                      </a>
                      <Button
                        size="sm"
                        onClick={() =>
                          navigate(
                            `/settle?groupId=${group.id}&payerId=${debt.fromUserId}&receiverId=${debt.toUserId}&amount=${(
                              debt.amountPaise / 100
                            ).toFixed(2)}`
                          )
                        }
                      >
                        Settle
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Splitwise Tabs: Expenses / Settlements / Totals */}
      <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-[#111417] border border-white/[0.08] w-fit">
        {(
          [
            { id: 'expenses', label: `Expenses (${expenses.length})` },
            { id: 'settlements', label: `Payments (${settlements.length})` },
            { id: 'totals', label: 'Totals' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#C8FF29] text-[#0B0D0E]'
                : 'text-[#939CA6] hover:text-[#F5F7F8]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: EXPENSES */}
      {activeTab === 'expenses' && (
        <div className="space-y-4">
          {expenses.length > 0 && (
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-[#939CA6] absolute left-3.5 top-3" />
                <Input
                  placeholder="Search bills in this group..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <select
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(e.target.value as ExpenseCategory | 'All')
                }
                className="h-10 rounded-xl border border-[#262B31] bg-[#14171A] px-3 text-sm text-[#F5F7F8]"
              >
                <option value="All">All Categories</option>
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          )}

          <Card>
            <CardContent className="pt-5">
              {filteredExpenses.length === 0 ? (
                <div className="py-10 text-center">
                  <Receipt className="h-8 w-8 text-[#939CA6] mx-auto mb-2 opacity-60" />
                  <p className="text-sm text-[#939CA6]">
                    {expenses.length === 0
                      ? 'No expenses in this group yet.'
                      : 'No matching bills.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredExpenses.map((exp) => {
                    const impact = getUserExpenseImpact(exp);
                    return (
                      <Link
                        key={exp.id}
                        to={`/expenses/${exp.id}`}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[#262B31] bg-[#0B0D0E] hover:border-[#C8FF29]/40 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold truncate">
                              {exp.title}
                            </span>
                            <Badge>{exp.category}</Badge>
                          </div>
                          <div className="text-xs text-[#939CA6] mt-0.5">
                            {exp.paid_by === user?.id
                              ? 'You paid'
                              : `${getDisplayName(exp.payer)} paid`}{' '}
                            {formatINR(exp.amount_paise)} · {exp.expense_date}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div
                            className={`text-xs font-bold font-mono-num ${
                              impact.tone === 'positive'
                                ? 'text-[#34D399]'
                                : impact.tone === 'negative'
                                ? 'text-[#FF5C5C]'
                                : 'text-[#8B949E]'
                            }`}
                          >
                            {impact.label}
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 2: SETTLEMENTS / PAYMENTS */}
      {activeTab === 'settlements' && (
        <Card>
          <CardContent className="pt-5">
            {settlements.length === 0 ? (
              <div className="py-10 text-center">
                <Scale className="h-8 w-8 text-[#939CA6] mx-auto mb-2 opacity-60" />
                <p className="text-sm text-[#939CA6]">
                  No settlements recorded in this group yet.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {settlements.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[#262B31] bg-[#0B0D0E]"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#F5F7F8]">
                        {getDisplayName(memberMap[s.payer_id]?.profile)} paid{' '}
                        {getDisplayName(memberMap[s.receiver_id]?.profile)}
                      </div>
                      <div className="text-xs text-[#939CA6] mt-0.5">
                        {s.payment_method}
                        {s.reference ? ` · Ref: ${s.reference}` : ''} ·{' '}
                        {new Date(s.created_at).toLocaleDateString('en-IN')}
                      </div>
                    </div>
                    <span className="text-sm font-bold font-mono-num text-[#34D399] shrink-0">
                      {formatINR(s.amount_paise)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 3: TOTALS & BREAKDOWN */}
      {activeTab === 'totals' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border border-white/[0.08] bg-[#111417] p-4">
              <div className="text-[11px] uppercase tracking-wider text-[#8B949E]">
                Total Group Spend
              </div>
              <div className="text-2xl font-extrabold font-mono-num text-[#F5F7F8] mt-1">
                {formatINR(totalGroupSpend)}
              </div>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-[#111417] p-4">
              <div className="text-[11px] uppercase tracking-wider text-[#8B949E]">
                You Paid
              </div>
              <div className="text-2xl font-extrabold font-mono-num text-[#C8FF29] mt-1">
                {formatINR(myStats?.totalPaidPaise ?? 0)}
              </div>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-[#111417] p-4">
              <div className="text-[11px] uppercase tracking-wider text-[#8B949E]">
                Your Share
              </div>
              <div className="text-2xl font-extrabold font-mono-num text-[#D1D5DB] mt-1">
                {formatINR(myStats?.totalSharePaise ?? 0)}
              </div>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Member Breakdown ({members.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {members.map((m) => {
                const st = stats[m.user_id];
                const net = st?.netBalancePaise ?? 0;
                const pct =
                  totalGroupSpend > 0
                    ? Math.round(((st?.totalPaidPaise ?? 0) / totalGroupSpend) * 100)
                    : 0;
                return (
                  <div
                    key={m.id}
                    className="p-3 rounded-xl border border-white/[0.06] bg-[#0B0D0E] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar
                          name={getDisplayName(m.profile)}
                          src={m.profile?.avatar_url}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">
                            {getDisplayName(m.profile)}
                          </div>
                          <div className="text-[11px] text-[#8B949E]">
                            Paid {formatINR(st?.totalPaidPaise ?? 0)} · Share{' '}
                            {formatINR(st?.totalSharePaise ?? 0)}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-sm font-bold font-mono-num shrink-0 ${
                          net > 0
                            ? 'text-[#34D399]'
                            : net < 0
                            ? 'text-[#FF5C5C]'
                            : 'text-[#8B949E]'
                        }`}
                      >
                        {formatINR(net, true)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#C8FF29]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {sortedCategories.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Spending by Category</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {sortedCategories.map(([cat, amount]) => {
                  const pct =
                    totalGroupSpend > 0
                      ? Math.round((amount / totalGroupSpend) * 100)
                      : 0;
                  return (
                    <div key={cat} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#F5F7F8]">{cat}</span>
                        <span className="font-mono-num text-[#939CA6]">
                          {formatINR(amount)} ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#34D399]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}
        </div>
      )}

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
