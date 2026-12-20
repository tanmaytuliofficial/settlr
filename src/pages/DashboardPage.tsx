import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Plus,
  Receipt,
  Scale,
  Users,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
  fetchAllUserExpenses,
  fetchAllUserSettlements,
  fetchGroupMembers,
  fetchUserGroups,
} from '@/lib/api';
import { calculateMemberBalances, simplifyDebts } from '@/lib/finance';
import { formatINR, getDisplayName } from '@/lib/utils';
import type { Expense, Group, GroupMember, Settlement } from '@/types/database';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';

interface PendingAction {
  groupId: string;
  groupName: string;
  fromUserId: string;
  toUserId: string;
  amountPaise: number;
  otherName: string;
  otherAvatar?: string | null;
  otherUpiId?: string | null;
  direction: 'owe' | 'owed';
}

export function DashboardPage() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [groups, setGroups] = useState<Group[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [membersByGroup, setMembersByGroup] = useState<
    Record<string, Record<string, GroupMember>>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;

    async function load() {
      try {
        setLoading(true);
        const userGroups = await fetchUserGroups(user!.id);
        const groupIds = userGroups.map((g) => g.id);

        const [allExpenses, allSettlements, ...memberLists] = await Promise.all([
          fetchAllUserExpenses(groupIds),
          fetchAllUserSettlements(groupIds),
          ...userGroups.map((g) => fetchGroupMembers(g.id)),
        ]);

        if (!active) return;

        const mMap: Record<string, Record<string, GroupMember>> = {};
        userGroups.forEach((g, idx) => {
          const inner: Record<string, GroupMember> = {};
          for (const m of memberLists[idx] || []) {
            inner[m.user_id] = m;
          }
          mMap[g.id] = inner;
        });

        setGroups(userGroups);
        setExpenses(allExpenses);
        setSettlements(allSettlements);
        setMembersByGroup(mMap);
      } catch (err: unknown) {
        if (!active) return;
        const msg =
          err && typeof err === 'object' && 'message' in err
            ? String((err as { message: string }).message)
            : 'Failed to load dashboard.';
        setError(msg);
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [user]);

  // Compute exact balances per group + actionable "who owes whom" rows for the current user
  let totalOwedToYou = 0;
  let totalYouOwe = 0;
  const groupNetMap: Record<string, number> = {};
  const pendingActions: PendingAction[] = [];

  if (user) {
    for (const group of groups) {
      const gExpenses = expenses.filter((e) => e.group_id === group.id);
      const gSettlements = settlements.filter((s) => s.group_id === group.id);
      const balances = calculateMemberBalances(gExpenses, gSettlements, [user.id]);
      groupNetMap[group.id] = balances[user.id] || 0;

      const simplified = simplifyDebts(balances);
      const mMap = membersByGroup[group.id] || {};

      for (const debt of simplified) {
        if (debt.toUserId === user.id) {
          totalOwedToYou += debt.amountPaise;
          const other = mMap[debt.fromUserId]?.profile;
          pendingActions.push({
            groupId: group.id,
            groupName: group.name,
            fromUserId: debt.fromUserId,
            toUserId: debt.toUserId,
            amountPaise: debt.amountPaise,
            otherName: getDisplayName(other),
            otherAvatar: other?.avatar_url,
            otherUpiId: other?.upi_id,
            direction: 'owed',
          });
        }
        if (debt.fromUserId === user.id) {
          totalYouOwe += debt.amountPaise;
          const other = mMap[debt.toUserId]?.profile;
          pendingActions.push({
            groupId: group.id,
            groupName: group.name,
            fromUserId: debt.fromUserId,
            toUserId: debt.toUserId,
            amountPaise: debt.amountPaise,
            otherName: getDisplayName(other),
            otherAvatar: other?.avatar_url,
            otherUpiId: other?.upi_id,
            direction: 'owe',
          });
        }
      }
    }
  }

  pendingActions.sort((a, b) => b.amountPaise - a.amountPaise);

  const netBalance = totalOwedToYou - totalYouOwe;
  const activeGroups = groups.filter((g) => !g.is_archived);
  const recentExpenses = expenses.slice(0, 6);

  const getUserExpenseImpact = (exp: Expense) => {
    if (!user) return { label: '', tone: 'muted' as const };
    const myPart = (exp.participants ?? []).find((p) => p.user_id === user.id);
    const myShare = myPart?.share_paise ?? 0;
    const paid = exp.paid_by === user.id ? exp.amount_paise : 0;
    const delta = paid - myShare;

    if (delta > 0) {
      return { label: `you lent ${formatINR(delta)}`, tone: 'positive' as const };
    }
    if (delta < 0) {
      return { label: `you owe ${formatINR(-delta)}`, tone: 'negative' as const };
    }
    return { label: 'not involved', tone: 'muted' as const };
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 rounded-xl bg-[#14171A] animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-[#14171A] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8B949E] mb-1">
            Overview · {activeGroups.length} Active{' '}
            {activeGroups.length === 1 ? 'Group' : 'Groups'}
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            {
              getDisplayName(
                profile ?? {
                  name: user?.user_metadata?.name as string | undefined,
                  full_name: user?.user_metadata?.full_name as string | undefined,
                  email: user?.email,
                }
              ).split(' ')[0]
            }
            &apos;s Ledger
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="secondary" onClick={() => navigate('/settle')}>
            <Scale className="h-4 w-4" />
            Settle Up
          </Button>
          <Button
            className="shadow-[0_0_24px_rgba(200,255,41,0.2)]"
            onClick={() => navigate('/expenses/new')}
          >
            <Plus className="h-4 w-4" />
            Add Expense
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-[#FF5C5C]/30 bg-[#FF5C5C]/10 p-4 text-xs text-[#FF5C5C] space-y-1">
          <div className="font-semibold">Database connection issue</div>
          <div className="opacity-90">{error}</div>
          {error.includes('does not exist') && (
            <div className="text-[#F5F7F8]/80 pt-1">
              Run <code className="font-mono">supabase/migrations/001_initial_schema.sql</code> in your Supabase SQL Editor, then refresh.
            </div>
          )}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 rounded-2xl border border-white/[0.08] bg-[#111417] divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08]">
        <div className="p-6">
          <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-[#8B949E]">
            <span>You Owe</span>
            <ArrowUpRight className="h-4 w-4 text-[#FF5C5C]" />
          </div>
          <div className="mt-2.5 text-3xl font-extrabold font-mono-num text-[#FF5C5C]">
            {formatINR(totalYouOwe)}
          </div>
        </div>

        <div className="p-6">
          <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-[#8B949E]">
            <span>Owed to You</span>
            <ArrowDownLeft className="h-4 w-4 text-[#34D399]" />
          </div>
          <div className="mt-2.5 text-3xl font-extrabold font-mono-num text-[#34D399]">
            {formatINR(totalOwedToYou)}
          </div>
        </div>

        <div className="p-6">
          <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-[#8B949E]">
            <span>Net Balance</span>
            <Badge variant={netBalance >= 0 ? 'lime' : 'danger'}>
              {netBalance === 0 ? 'Settled' : netBalance > 0 ? 'In Credit' : 'In Debt'}
            </Badge>
          </div>
          <div
            className={`mt-2.5 text-3xl font-extrabold font-mono-num ${
              netBalance >= 0 ? 'text-[#C8FF29]' : 'text-[#FF5C5C]'
            }`}
          >
            {formatINR(netBalance, true)}
          </div>
        </div>
      </div>

      {/* Actionable "Who Owes Whom" Strip (Splitwise core view) */}
      {pendingActions.length > 0 ? (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Quick Settlements</CardTitle>
            <Link
              to="/balances"
              className="text-xs text-[#C8FF29] hover:underline font-medium"
            >
              All balances
            </Link>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {pendingActions.slice(0, 4).map((act, idx) => (
                <div
                  key={`${act.groupId}-${act.fromUserId}-${act.toUserId}-${idx}`}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-white/[0.08] bg-[#0B0D0E]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar name={act.otherName} src={act.otherAvatar} size="sm" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#F5F7F8] truncate">
                        {act.direction === 'owe' ? (
                          <>
                            You owe <span className="text-[#FF5C5C]">{act.otherName}</span>
                          </>
                        ) : (
                          <>
                            <span className="text-[#34D399]">{act.otherName}</span> owes you
                          </>
                        )}
                      </div>
                      <div className="text-[11px] text-[#8B949E] truncate">
                        {act.groupName}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-xs font-bold font-mono-num ${
                        act.direction === 'owe' ? 'text-[#FF5C5C]' : 'text-[#34D399]'
                      }`}
                    >
                      {formatINR(act.amountPaise)}
                    </span>
                    {act.direction === 'owe' && act.otherUpiId && (
                      <a
                        href={`upi://pay?pa=${encodeURIComponent(
                          act.otherUpiId
                        )}&pn=${encodeURIComponent(act.otherName)}&am=${(
                          act.amountPaise / 100
                        ).toFixed(2)}&cu=INR&tn=${encodeURIComponent(
                          `Settlr: ${act.groupName}`
                        )}`}
                        className="h-7 px-2.5 rounded-lg inline-flex items-center text-[11px] font-semibold bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/30 hover:bg-[#34D399]/25 transition-colors"
                      >
                        UPI
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          `/settle?groupId=${act.groupId}&payerId=${act.fromUserId}&receiverId=${act.toUserId}&amount=${(
                            act.amountPaise / 100
                          ).toFixed(2)}`
                        )
                      }
                      className="h-7 px-2.5 rounded-lg bg-[#C8FF29]/15 text-[#C8FF29] border border-[#C8FF29]/30 hover:bg-[#C8FF29]/25 text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      Settle
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : (
        activeGroups.length > 0 && (
          <div className="rounded-2xl border border-[#34D399]/25 bg-[#34D399]/10 px-4 py-3 text-xs text-[#34D399] flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>You are completely settled up across all groups!</span>
          </div>
        )
      )}

      {/* Active Groups & Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Active Groups</CardTitle>
            <Link
              to="/groups"
              className="text-xs text-[#C8FF29] hover:underline font-medium"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {activeGroups.length === 0 ? (
              <div className="py-8 text-center">
                <Users className="h-8 w-8 text-[#939CA6] mx-auto mb-2 opacity-60" />
                <p className="text-sm text-[#939CA6]">No active groups yet.</p>
                <Button
                  size="sm"
                  className="mt-3"
                  onClick={() => navigate('/groups')}
                >
                  Create or Join a Group
                </Button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {activeGroups.slice(0, 6).map((group) => {
                  const net = groupNetMap[group.id] || 0;
                  return (
                    <Link
                      key={group.id}
                      to={`/groups/${group.id}`}
                      className="flex items-center justify-between p-3 rounded-xl border border-[#262B31] bg-[#0B0D0E] hover:border-[#C8FF29]/40 transition-colors"
                    >
                      <div className="min-w-0 pr-3">
                        <div className="text-sm font-medium text-[#F5F7F8] truncate">
                          {group.name}
                        </div>
                        {group.description && (
                          <div className="text-xs text-[#939CA6] truncate">
                            {group.description}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-xs font-semibold font-mono-num ${
                            net > 0
                              ? 'text-[#34D399]'
                              : net < 0
                              ? 'text-[#FF5C5C]'
                              : 'text-[#8B949E]'
                          }`}
                        >
                          {net === 0
                            ? 'settled up'
                            : net > 0
                            ? `owed ${formatINR(net)}`
                            : `owe ${formatINR(-net)}`}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#656E78]" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Transactions</CardTitle>
            <Link
              to="/expenses"
              className="text-xs text-[#C8FF29] hover:underline font-medium"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {recentExpenses.length === 0 ? (
              <div className="py-8 text-center">
                <Receipt className="h-8 w-8 text-[#939CA6] mx-auto mb-2 opacity-60" />
                <p className="text-sm text-[#939CA6]">No expenses recorded yet.</p>
                <Button
                  size="sm"
                  className="mt-3"
                  onClick={() => navigate('/expenses/new')}
                >
                  Add First Expense
                </Button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {recentExpenses.map((exp) => {
                  const impact = getUserExpenseImpact(exp);
                  return (
                    <Link
                      key={exp.id}
                      to={`/expenses/${exp.id}`}
                      className="flex items-center justify-between p-3 rounded-xl border border-[#262B31] bg-[#0B0D0E] hover:border-[#C8FF29]/40 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#F5F7F8] truncate">
                          {exp.title}
                        </div>
                        <div className="text-xs text-[#939CA6]">
                          {exp.paid_by === user?.id
                            ? 'You paid'
                            : `${getDisplayName(exp.payer)} paid`}{' '}
                          {formatINR(exp.amount_paise)} · {exp.category}
                        </div>
                      </div>
                      <div className="text-right shrink-0 ml-3">
                        <div
                          className={`text-xs font-semibold font-mono-num ${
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
    </div>
  );
}
