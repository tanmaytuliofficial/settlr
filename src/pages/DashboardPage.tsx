import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Plus,
  Receipt,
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
import { useRealtimeSync } from '@/lib/useRealtimeSync';
import { formatINR, getDisplayName } from '@/lib/utils';
import type { Expense, Group, GroupMember } from '@/types/database';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';

interface GroupCardDebt {
  fromUserId: string;
  toUserId: string;
  amountPaise: number;
  otherName: string;
  otherUpiId?: string | null;
  direction: 'owe' | 'owed';
}

interface GroupCardData {
  group: Group;
  members: GroupMember[];
  myNet: number;
  myDebts: GroupCardDebt[];
  expenseCount: number;
}

export function DashboardPage() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [groupCards, setGroupCards] = useState<GroupCardData[]>([]);
  const [recentExpenses, setRecentExpenses] = useState<Expense[]>([]);
  const [groupNameMap, setGroupNameMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncTick, setSyncTick] = useState(0);

  useRealtimeSync(() => setSyncTick((t) => t + 1), 'dashboard', Boolean(user));

  useEffect(() => {
    if (!user) return;
    let active = true;

    async function load() {
      try {
        setLoading(true);
        const userGroups = await fetchUserGroups(user!.id);
        const activeGroups = userGroups.filter((g) => !g.is_archived);
        const groupIds = activeGroups.map((g) => g.id);

        const [allExpenses, allSettlements, ...memberLists] = await Promise.all([
          fetchAllUserExpenses(groupIds),
          fetchAllUserSettlements(groupIds),
          ...activeGroups.map((g) => fetchGroupMembers(g.id)),
        ]);

        if (!active) return;

        const nameMap: Record<string, string> = {};
        const cards: GroupCardData[] = activeGroups.map((group, idx) => {
          nameMap[group.id] = group.name;
          const members = memberLists[idx] || [];
          const memberMap: Record<string, GroupMember> = {};
          for (const m of members) memberMap[m.user_id] = m;

          const gExpenses = allExpenses.filter((e) => e.group_id === group.id);
          const gSettlements = allSettlements.filter(
            (s) => s.group_id === group.id
          );
          const balances = calculateMemberBalances(
            gExpenses,
            gSettlements,
            members.map((m) => m.user_id)
          );
          const simplified = simplifyDebts(balances);

          const myDebts: GroupCardDebt[] = [];
          for (const debt of simplified) {
            if (debt.fromUserId === user!.id) {
              const other = memberMap[debt.toUserId]?.profile;
              myDebts.push({
                fromUserId: debt.fromUserId,
                toUserId: debt.toUserId,
                amountPaise: debt.amountPaise,
                otherName: getDisplayName(other),
                otherUpiId: other?.upi_id,
                direction: 'owe',
              });
            } else if (debt.toUserId === user!.id) {
              const other = memberMap[debt.fromUserId]?.profile;
              myDebts.push({
                fromUserId: debt.fromUserId,
                toUserId: debt.toUserId,
                amountPaise: debt.amountPaise,
                otherName: getDisplayName(other),
                otherUpiId: other?.upi_id,
                direction: 'owed',
              });
            }
          }

          return {
            group,
            members,
            myNet: balances[user!.id] || 0,
            myDebts,
            expenseCount: gExpenses.length,
          };
        });

        setGroupNameMap(nameMap);
        setGroupCards(cards);
        setRecentExpenses(allExpenses.slice(0, 6));
      } catch (err: unknown) {
        if (!active) return;
        const msg =
          err && typeof err === 'object' && 'message' in err
            ? String((err as { message: string }).message)
            : 'Failed to load groups.';
        setError(msg);
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [user, syncTick]);

  const firstName = getDisplayName({
    name: profile?.name || (user?.user_metadata?.name as string | undefined),
    full_name:
      profile?.full_name ||
      (user?.user_metadata?.full_name as string | undefined),
    email: profile?.email || user?.email,
  }).split(' ')[0];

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
        <div className="h-9 w-52 rounded-xl bg-[#14171A] animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-[#14171A] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Header — Zero global net clutter, pure sigma squad focus */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-[#C8FF29] mb-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#C8FF29]" />
            <span>
              {groupCards.length} Active {groupCards.length === 1 ? 'Group' : 'Groups'}
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F5F7F8]">
            {firstName}&apos;s Squads
          </h1>
          <p className="text-xs text-[#8B949E] mt-1">
            Each group tracks its own math. Clean splits. Zero noise.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="secondary" onClick={() => navigate('/groups')}>
            <Users className="h-4 w-4" />
            New Group
          </Button>
          <Button
            className="shadow-[0_0_24px_rgba(200,255,41,0.22)]"
            onClick={() => navigate('/expenses/new')}
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            Add Expense
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-[#FF5C5C]/30 bg-[#FF5C5C]/10 p-4 text-xs text-[#FF5C5C]">
          {error}
        </div>
      )}

      {/* Self-Contained Group Cards */}
      {groupCards.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/[0.12] bg-[#0F1214] py-14 px-6 text-center space-y-3">
          <Users className="h-9 w-9 text-[#C8FF29]/70 mx-auto" />
          <div className="text-base font-bold text-[#F5F7F8]">
            No squads yet
          </div>
          <p className="text-xs text-[#8B949E] max-w-xs mx-auto">
            Create a group for your trip, hostel room, or hackathon team — every expense stays cleanly inside it.
          </p>
          <Button onClick={() => navigate('/groups')} className="mt-2">
            <Plus className="h-4 w-4" />
            Create Your First Group
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {groupCards.map(({ group, members, myNet, myDebts, expenseCount }) => (
            <div
              key={group.id}
              className="group relative rounded-3xl border border-white/[0.08] bg-gradient-to-b from-[#13171B] to-[#0D1012] p-5 hover:border-[#C8FF29]/45 transition-all duration-300 shadow-[0_12px_40px_rgba(0,0,0,0.45)] flex flex-col justify-between gap-4"
            >
              {/* Top Row: Name + Group-Only Balance */}
              <div className="flex items-start justify-between gap-3">
                <Link
                  to={`/groups/${group.id}`}
                  className="min-w-0 flex-1 space-y-1"
                >
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-extrabold tracking-tight text-[#F5F7F8] group-hover:text-[#C8FF29] transition-colors truncate">
                      {group.name}
                    </h2>
                    <ArrowRight className="h-3.5 w-3.5 text-[#656E78] group-hover:text-[#C8FF29] group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                  <p className="text-[11px] text-[#8B949E] truncate">
                    {group.description ||
                      `${members.length} members · ${expenseCount} bills`}
                  </p>
                </Link>

                {/* Group-Only Status Pill */}
                <div className="text-right shrink-0">
                  {myNet === 0 ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/[0.05] border border-white/[0.08] text-[11px] font-semibold text-[#8B949E]">
                      <CheckCircle2 className="h-3 w-3 text-[#C8FF29]" />
                      Settled
                    </span>
                  ) : myNet > 0 ? (
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#34D399]">
                        you get
                      </div>
                      <div className="text-lg font-extrabold font-mono-num text-[#34D399] leading-tight">
                        {formatINR(myNet)}
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#FF5C5C]">
                        you owe
                      </div>
                      <div className="text-lg font-extrabold font-mono-num text-[#FF5C5C] leading-tight">
                        {formatINR(-myNet)}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Inside-Group Payout Lines */}
              {myDebts.length > 0 && (
                <div className="space-y-2 border-t border-white/[0.06] pt-3">
                  {myDebts.slice(0, 2).map((d, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 rounded-xl bg-[#090B0C] border border-white/[0.06] px-3 py-2"
                    >
                      <span className="text-xs text-[#D1D5DB] truncate">
                        {d.direction === 'owe' ? (
                          <>
                            Pay <strong className="text-white">{d.otherName}</strong>
                          </>
                        ) : (
                          <>
                            <strong className="text-white">{d.otherName}</strong> owes you
                          </>
                        )}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`text-xs font-bold font-mono-num mr-0.5 ${
                            d.direction === 'owe' ? 'text-[#FF5C5C]' : 'text-[#34D399]'
                          }`}
                        >
                          {formatINR(d.amountPaise)}
                        </span>
                        {d.direction === 'owe' && d.otherUpiId && (
                          <a
                            href={`upi://pay?pa=${encodeURIComponent(
                              d.otherUpiId
                            )}&pn=${encodeURIComponent(d.otherName)}&am=${(
                              d.amountPaise / 100
                            ).toFixed(2)}&cu=INR&tn=${encodeURIComponent(
                              `Settlr: ${group.name}`
                            )}`}
                            className="h-6 px-2 rounded-md inline-flex items-center text-[10px] font-bold bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/30 hover:bg-[#34D399]/25"
                          >
                            UPI
                          </a>
                        )}
                        {d.direction === 'owed' && (
                          <a
                            href={`https://wa.me/?text=${encodeURIComponent(
                              `Hey ${d.otherName}, gentle reminder for ${group.name} on Settlr: ${formatINR(
                                d.amountPaise
                              )} pending.${
                                profile?.upi_id ? ` UPI: ${profile.upi_id}` : ''
                              }\n${window.location.origin}/groups/${group.id}`
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                            className="h-6 px-2 rounded-md inline-flex items-center text-[10px] font-bold bg-[#25D366]/15 text-[#25D366] border border-[#25D366]/30 hover:bg-[#25D366]/25"
                          >
                            WA
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              `/settle?groupId=${group.id}&payerId=${d.fromUserId}&receiverId=${d.toUserId}&amount=${(
                                d.amountPaise / 100
                              ).toFixed(2)}`
                            )
                          }
                          className="h-6 px-2 rounded-md bg-[#C8FF29]/15 text-[#C8FF29] border border-[#C8FF29]/30 hover:bg-[#C8FF29]/25 text-[10px] font-bold cursor-pointer"
                        >
                          Settle
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Bottom Bar: Member Stack + Quick +Expense */}
              <div className="flex items-center justify-between pt-2 border-t border-white/[0.06]">
                <div className="flex items-center -space-x-2">
                  {members.slice(0, 4).map((m) => (
                    <div
                      key={m.user_id}
                      className="rounded-full ring-2 ring-[#0D1012]"
                    >
                      <Avatar
                        name={getDisplayName(m.profile)}
                        src={m.profile?.avatar_url}
                        size="sm"
                      />
                    </div>
                  ))}
                  {members.length > 4 && (
                    <span className="h-7 w-7 rounded-full bg-[#1B1F24] ring-2 ring-[#0D1012] flex items-center justify-center text-[10px] font-bold text-[#939CA6]">
                      +{members.length - 4}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/groups/${group.id}`)}
                    className="h-8 px-3 rounded-xl border border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.08] text-[11px] font-semibold text-[#D1D5DB] transition-colors cursor-pointer"
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/expenses/new?groupId=${group.id}`)}
                    className="h-8 px-3 rounded-xl bg-[#C8FF29] hover:bg-[#D8FF61] text-[#0B0D0E] text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                    Expense
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Recent Bills Strip */}
      {recentExpenses.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-[#8B949E]">
              Recent Bills
            </h2>
            <Link
              to="/expenses"
              className="text-xs text-[#C8FF29] hover:underline font-medium"
            >
              View all
            </Link>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#0F1214] divide-y divide-white/[0.06]">
            {recentExpenses.map((exp) => {
              const impact = getUserExpenseImpact(exp);
              return (
                <Link
                  key={exp.id}
                  to={`/expenses/${exp.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-white/[0.03] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-8 w-8 rounded-xl bg-[#181C20] border border-white/[0.06] flex items-center justify-center shrink-0">
                      <Receipt className="h-3.5 w-3.5 text-[#C8FF29]" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#F5F7F8] truncate">
                        {exp.title}
                      </div>
                      <div className="text-[11px] text-[#8B949E] truncate">
                        {groupNameMap[exp.group_id] || 'Group'} ·{' '}
                        {exp.paid_by === user?.id
                          ? 'You paid'
                          : `${getDisplayName(exp.payer)} paid`}{' '}
                        {formatINR(exp.amount_paise)}
                      </div>
                    </div>
                  </div>
                  <div
                    className={`text-xs font-bold font-mono-num shrink-0 ${
                      impact.tone === 'positive'
                        ? 'text-[#34D399]'
                        : impact.tone === 'negative'
                        ? 'text-[#FF5C5C]'
                        : 'text-[#8B949E]'
                    }`}
                  >
                    {impact.label}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
