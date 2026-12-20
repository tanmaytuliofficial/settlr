import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowLeftRight, Loader2, ExternalLink } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
  fetchGroupExpenses,
  fetchGroupMembers,
  fetchGroupSettlements,
  fetchUserGroups,
  recordSettlement,
} from '@/lib/api';
import {
  calculateMemberBalances,
  simplifyDebts,
  type SimplifiedDebt,
} from '@/lib/finance';
import { formatINR, getDisplayName, rupeesToPaise } from '@/lib/utils';
import {
  PAYMENT_METHODS,
  type Group,
  type GroupMember,
  type PaymentMethod,
} from '@/types/database';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function SettleUpPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [groups, setGroups] = useState<Group[]>([]);
  const [groupId, setGroupId] = useState(searchParams.get('groupId') || '');
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [suggestions, setSuggestions] = useState<SimplifiedDebt[]>([]);

  const [payerId, setPayerId] = useState(searchParams.get('payerId') || '');
  const [receiverId, setReceiverId] = useState(
    searchParams.get('receiverId') || ''
  );
  const [amountStr, setAmountStr] = useState(searchParams.get('amount') || '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    fetchUserGroups(user.id).then((list) => {
      const active = list.filter((g) => !g.is_archived);
      setGroups(active);
      if (!groupId && active.length > 0) {
        setGroupId(active[0].id);
      }
    });
  }, [user]);

  useEffect(() => {
    if (!groupId) return;
    let active = true;

    Promise.all([
      fetchGroupMembers(groupId),
      fetchGroupExpenses(groupId),
      fetchGroupSettlements(groupId),
    ]).then(([mList, expenses, settlements]) => {
      if (!active) return;
      setMembers(mList);

      const balances = calculateMemberBalances(
        expenses,
        settlements,
        mList.map((m) => m.user_id)
      );
      const debts = simplifyDebts(balances);
      setSuggestions(debts);

      if (!payerId && user) setPayerId(user.id);
      if (!receiverId && mList.length > 1) {
        const other = mList.find((m) => m.user_id !== (payerId || user?.id));
        if (other) setReceiverId(other.user_id);
      }
    });

    return () => {
      active = false;
    };
  }, [groupId]);

  const handleSwap = () => {
    setPayerId(receiverId);
    setReceiverId(payerId);
  };

  const receiverMember = members.find((m) => m.user_id === receiverId);
  const selectedGroup = groups.find((g) => g.id === groupId);
  const amountPaisePreview = rupeesToPaise(amountStr);
  const upiHref =
    paymentMethod === 'UPI' &&
    receiverMember?.profile?.upi_id &&
    amountPaisePreview > 0
      ? `upi://pay?pa=${encodeURIComponent(
          receiverMember.profile.upi_id
        )}&pn=${encodeURIComponent(
          getDisplayName(receiverMember.profile)
        )}&am=${(amountPaisePreview / 100).toFixed(2)}&cu=INR&tn=${encodeURIComponent(
          `Settlr: ${selectedGroup?.name || 'Settlement'}`
        )}`
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !groupId) return;
    setError(null);

    const amountPaise = rupeesToPaise(amountStr);
    if (amountPaise <= 0) {
      setError('Enter a valid settlement amount greater than ₹0.');
      return;
    }
    if (payerId === receiverId) {
      setError('Payer and receiver must be different members.');
      return;
    }

    setSubmitting(true);
    try {
      await recordSettlement({
        groupId,
        payerId,
        receiverId,
        amountPaise,
        paymentMethod,
        reference,
        notes,
        createdBy: user.id,
      });
      navigate('/balances');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to record settlement.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-5">
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs text-[#939CA6] hover:text-[#F5F7F8] cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back
      </button>

      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settle Up</h1>
        <p className="text-sm text-[#939CA6]">
          Tap a suggested debt to auto-fill, pay via UPI, and record instantly.
        </p>
      </div>

      {/* 1-Tap Suggested Settlements */}
      {suggestions.length > 0 && (
        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8B949E]">
            Suggested in this group
          </div>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((d, idx) => {
              const from = getDisplayName(
                members.find((m) => m.user_id === d.fromUserId)?.profile
              ).split(' ')[0];
              const to = getDisplayName(
                members.find((m) => m.user_id === d.toUserId)?.profile
              ).split(' ')[0];
              const active =
                payerId === d.fromUserId &&
                receiverId === d.toUserId &&
                rupeesToPaise(amountStr) === d.amountPaise;

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setPayerId(d.fromUserId);
                    setReceiverId(d.toUserId);
                    setAmountStr((d.amountPaise / 100).toFixed(2));
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#C8FF29] text-[#0B0D0E] border-[#C8FF29] font-semibold'
                      : 'bg-[#14171A] text-[#F5F7F8] border-white/[0.1] hover:border-[#C8FF29]/50'
                  }`}
                >
                  {from} → {to}:{' '}
                  <span className="font-mono-num font-bold">
                    {formatINR(d.amountPaise)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-[#FF5C5C]/30 bg-[#FF5C5C]/10 p-3 text-xs text-[#FF5C5C]">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Payment Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#939CA6] mb-1.5">
                Group
              </label>
              <select
                value={groupId}
                onChange={(e) => setGroupId(e.target.value)}
                className="flex h-10 w-full rounded-xl border border-[#262B31] bg-[#0B0D0E] px-3 text-sm text-[#F5F7F8]"
                required
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
              <div>
                <label className="block text-xs font-medium text-[#939CA6] mb-1.5">
                  Payer
                </label>
                <select
                  value={payerId}
                  onChange={(e) => setPayerId(e.target.value)}
                  className="flex h-10 w-full rounded-xl border border-[#262B31] bg-[#0B0D0E] px-3 text-sm text-[#F5F7F8]"
                  required
                >
                  {members.map((m) => (
                    <option key={m.user_id} value={m.user_id}>
                      {getDisplayName(m.profile)}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleSwap}
                title="Swap payer and receiver"
                className="h-10 w-10 rounded-xl border border-white/[0.1] bg-[#14171A] hover:border-[#C8FF29]/50 text-[#939CA6] hover:text-[#C8FF29] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ArrowLeftRight className="h-4 w-4" />
              </button>

              <div>
                <label className="block text-xs font-medium text-[#939CA6] mb-1.5">
                  Receiver
                </label>
                <select
                  value={receiverId}
                  onChange={(e) => setReceiverId(e.target.value)}
                  className="flex h-10 w-full rounded-xl border border-[#262B31] bg-[#0B0D0E] px-3 text-sm text-[#F5F7F8]"
                  required
                >
                  {members.map((m) => (
                    <option key={m.user_id} value={m.user_id}>
                      {getDisplayName(m.profile)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#939CA6] mb-1.5">
                  Amount (INR ₹)
                </label>
                <Input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="500.00"
                  value={amountStr}
                  onChange={(e) => setAmountStr(e.target.value)}
                  className="font-mono-num font-bold"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#939CA6] mb-1.5">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value as PaymentMethod)
                  }
                  className="flex h-10 w-full rounded-xl border border-[#262B31] bg-[#0B0D0E] px-3 text-sm text-[#F5F7F8]"
                >
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm} value={pm}>
                      {pm}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {upiHref && (
              <a
                href={upiHref}
                className="w-full h-10 rounded-xl border border-[#34D399]/35 bg-[#34D399]/12 hover:bg-[#34D399]/20 text-[#34D399] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Pay {formatINR(amountPaisePreview)} via UPI ({receiverMember?.profile?.upi_id})
              </a>
            )}

            <div>
              <label className="block text-xs font-medium text-[#939CA6] mb-1.5">
                UPI / Transaction Reference (optional)
              </label>
              <Input
                placeholder="e.g., UTR 429103847123"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#939CA6] mb-1.5">
                Notes (optional)
              </label>
              <Input
                placeholder="Partial settlement note"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Record Settlement
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
