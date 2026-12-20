import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Scale } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
  fetchGroupExpenses,
  fetchGroupMembers,
  fetchGroupSettlements,
  fetchUserGroups,
} from '@/lib/api';
import {
  calculateMemberBalances,
  simplifyDebts,
  type SimplifiedDebt,
} from '@/lib/finance';
import { useRealtimeSync } from '@/lib/useRealtimeSync';
import { formatINR, getDisplayName } from '@/lib/utils';
import type { Group, GroupMember } from '@/types/database';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';

interface GroupBalanceSummary {
  group: Group;
  members: Record<string, GroupMember>;
  balances: Record<string, number>;
  simplified: SimplifiedDebt[];
}

export function BalancesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [summaries, setSummaries] = useState<GroupBalanceSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncTick, setSyncTick] = useState(0);

  useRealtimeSync(() => setSyncTick((t) => t + 1), 'balances', Boolean(user));

  useEffect(() => {
    if (!user) return;
    let active = true;

    async function load() {
      setLoading(true);
      const groups = await fetchUserGroups(user!.id);
      const results: GroupBalanceSummary[] = await Promise.all(
        groups.map(async (group) => {
          const [members, expenses, settlements] = await Promise.all([
            fetchGroupMembers(group.id),
            fetchGroupExpenses(group.id),
            fetchGroupSettlements(group.id),
          ]);
          const memberMap: Record<string, GroupMember> = {};
          for (const m of members) memberMap[m.user_id] = m;

          const balances = calculateMemberBalances(
            expenses,
            settlements,
            members.map((m) => m.user_id)
          );
          const simplified = simplifyDebts(balances);
          return { group, members: memberMap, balances, simplified };
        })
      );

      if (active) {
        setSummaries(results);
        setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [user, syncTick]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Balances</h1>
          <p className="text-sm text-[#939CA6]">
            Who owes whom and simplified settlement suggestions per group.
          </p>
        </div>
        <Button onClick={() => navigate('/settle')}>
          <Scale className="h-4 w-4" />
          Record Settlement
        </Button>
      </div>

      {loading ? (
        <div className="h-48 rounded-2xl bg-[#14171A] animate-pulse" />
      ) : summaries.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Scale className="h-10 w-10 text-[#939CA6] mx-auto mb-2 opacity-60" />
            <p className="text-sm text-[#939CA6]">
              Join or create a group to see balances.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {summaries.map(({ group, members, balances, simplified }) => (
            <Card key={group.id}>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>{group.name}</CardTitle>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => navigate(`/settle?groupId=${group.id}`)}
                >
                  Settle Up
                </Button>
              </CardHeader>
              <CardContent className="space-y-5">
                {/* Simplified Debts */}
                <div>
                  <div className="text-xs font-medium text-[#939CA6] mb-2.5 uppercase tracking-wider">
                    Simplified Settlements
                  </div>
                  {simplified.length === 0 ? (
                    <div className="flex items-center gap-2 text-xs text-[#34D399] bg-[#34D399]/10 border border-[#34D399]/25 rounded-xl p-3">
                      <CheckCircle2 className="h-4 w-4" />
                      All settled up in {group.name}!
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {simplified.map((debt, idx) => {
                        const fromName = getDisplayName(
                          members[debt.fromUserId]?.profile
                        );
                        const toName = getDisplayName(
                          members[debt.toUserId]?.profile
                        );

                        return (
                          <div
                            key={idx}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl border border-[#262B31] bg-[#0B0D0E]"
                          >
                            <div className="flex items-center gap-2 text-sm">
                              <span className="font-semibold text-[#FF5C5C]">
                                {fromName}
                              </span>
                              <ArrowRight className="h-3.5 w-3.5 text-[#939CA6]" />
                              <span className="font-semibold text-[#34D399]">
                                {toName}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold font-mono-num text-[#F5F7F8] mr-1">
                                {formatINR(debt.amountPaise)}
                              </span>
                              {members[debt.toUserId]?.profile?.upi_id && (
                                <a
                                  href={`upi://pay?pa=${encodeURIComponent(
                                    members[debt.toUserId].profile!.upi_id!
                                  )}&pn=${encodeURIComponent(toName)}&am=${(
                                    debt.amountPaise / 100
                                  ).toFixed(2)}&cu=INR&tn=${encodeURIComponent(
                                    `Settlr: ${group.name}`
                                  )}`}
                                  className="inline-flex items-center h-8 px-3 rounded-lg text-xs font-semibold bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/30 hover:bg-[#34D399]/25 transition-colors"
                                >
                                  Pay UPI
                                </a>
                              )}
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
                </div>

                {/* Individual Net Balances */}
                <div>
                  <div className="text-xs font-medium text-[#939CA6] mb-2.5 uppercase tracking-wider">
                    Individual Net Balances
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    {Object.entries(balances).map(([uid, net]) => {
                      const m = members[uid];
                      const name = getDisplayName(m?.profile);
                      return (
                        <div
                          key={uid}
                          className="flex items-center justify-between p-2.5 rounded-xl border border-[#262B31] bg-[#0B0D0E]"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Avatar
                              name={name}
                              src={m?.profile?.avatar_url}
                              size="sm"
                            />
                            <span className="text-xs font-medium truncate">
                              {name}
                            </span>
                          </div>
                          <span
                            className={`text-xs font-semibold shrink-0 ml-2 ${
                              net > 0
                                ? 'text-[#34D399]'
                                : net < 0
                                ? 'text-[#FF5C5C]'
                                : 'text-[#939CA6]'
                            }`}
                          >
                            {formatINR(net, true)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
