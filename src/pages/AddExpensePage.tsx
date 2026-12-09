import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import {
  createExpense,
  fetchGroupMembers,
  fetchUserGroups,
  updateExpense,
  uploadFile,
} from '@/lib/api';
import { computeSplit } from '@/lib/finance';
import { formatINR, paiseToRupeesInput, rupeesToPaise } from '@/lib/utils';
import {
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
  type Group,
  type GroupMember,
  type SplitMethod,
} from '@/types/database';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function AddExpensePage() {
  const { expenseId } = useParams<{ expenseId?: string }>();
  const [searchParams] = useSearchParams();
  const isEdit = Boolean(expenseId);
  const { user } = useAuth();
  const navigate = useNavigate();

  const [groups, setGroups] = useState<Group[]>([]);
  const [groupId, setGroupId] = useState(searchParams.get('groupId') || '');
  const [members, setMembers] = useState<GroupMember[]>([]);

  const [title, setTitle] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [expenseDate, setExpenseDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [category, setCategory] = useState<ExpenseCategory>('Food');
  const [splitMethod, setSplitMethod] = useState<SplitMethod>('equal');
  const [notes, setNotes] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [existingReceiptUrl, setExistingReceiptUrl] = useState<string | null>(
    null
  );

  // Selected participants & their split inputs
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [splitValues, setSplitValues] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;

    async function init() {
      setLoading(true);
      const userGroups = await fetchUserGroups(user!.id);
      if (!active) return;
      const activeList = userGroups.filter((g) => !g.is_archived);
      setGroups(activeList);

      if (isEdit && expenseId) {
        const { data: exp } = await supabase
          .from('expenses')
          .select('*, participants:expense_participants(*)')
          .eq('id', expenseId)
          .single();
        if (exp && active) {
          setGroupId(exp.group_id);
          setTitle(exp.title);
          setAmountStr(paiseToRupeesInput(exp.amount_paise));
          setPaidBy(exp.paid_by);
          setExpenseDate(exp.expense_date);
          setCategory(exp.category as ExpenseCategory);
          setSplitMethod(exp.split_method as SplitMethod);
          setNotes(exp.notes || '');
          setExistingReceiptUrl(exp.receipt_url);

          const parts = (exp.participants ?? []) as {
            user_id: string;
            share_paise: number;
            share_value: number | null;
          }[];
          setSelectedIds(parts.map((p) => p.user_id));
          const vals: Record<string, string> = {};
          for (const p of parts) {
            if (exp.split_method === 'custom') {
              vals[p.user_id] = paiseToRupeesInput(p.share_paise);
            } else if (p.share_value != null) {
              vals[p.user_id] = String(p.share_value);
            }
          }
          setSplitValues(vals);
        }
      } else if (!groupId && activeList.length > 0) {
        setGroupId(activeList[0].id);
      }
      if (active) setLoading(false);
    }

    init();
    return () => {
      active = false;
    };
  }, [user, expenseId, isEdit]);

  useEffect(() => {
    if (!groupId) return;
    let active = true;
    fetchGroupMembers(groupId).then((mList) => {
      if (!active) return;
      setMembers(mList);
      if (!isEdit) {
        if (!paidBy && user) setPaidBy(user.id);
        setSelectedIds(mList.map((m) => m.user_id));
      }
    });
    return () => {
      active = false;
    };
  }, [groupId, isEdit, user]);

  const totalPaise = rupeesToPaise(amountStr);

  const splitPreview = useMemo(() => {
    if (totalPaise <= 0 || selectedIds.length === 0) {
      return { allocations: null, error: null };
    }
    try {
      const entries = selectedIds.map((uid) => {
        const raw = parseFloat(splitValues[uid] || '0');
        return {
          userId: uid,
          value:
            splitMethod === 'custom'
              ? rupeesToPaise(splitValues[uid] || '0')
              : Number.isFinite(raw)
              ? raw
              : splitMethod === 'shares'
              ? 1
              : 0,
        };
      });
      const allocations = computeSplit(splitMethod, totalPaise, entries);
      return { allocations, error: null };
    } catch (err) {
      return {
        allocations: null,
        error: err instanceof Error ? err.message : 'Invalid split',
      };
    }
  }, [totalPaise, selectedIds, splitMethod, splitValues]);

  const toggleMember = (uid: string) => {
    setSelectedIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !groupId) return;
    setError(null);

    if (totalPaise <= 0) {
      setError('Enter a valid amount greater than ₹0.');
      return;
    }
    if (!splitPreview.allocations) {
      setError(splitPreview.error || 'Please fix the split allocation.');
      return;
    }

    setSubmitting(true);
    try {
      let receiptUrl = existingReceiptUrl;
      if (receiptFile) {
        const ext = receiptFile.name.split('.').pop() || 'png';
        receiptUrl = await uploadFile(
          'receipts',
          `${groupId}/${Date.now()}.${ext}`,
          receiptFile
        );
      }

      if (isEdit && expenseId) {
        await updateExpense({
          expenseId,
          groupId,
          title,
          amountPaise: totalPaise,
          paidBy,
          expenseDate,
          category,
          splitMethod,
          notes,
          receiptUrl,
          updatedBy: user.id,
          allocations: splitPreview.allocations,
        });
        navigate(`/expenses/${expenseId}`);
      } else {
        const created = await createExpense({
          groupId,
          title,
          amountPaise: totalPaise,
          paidBy,
          expenseDate,
          category,
          splitMethod,
          notes,
          receiptUrl,
          createdBy: user.id,
          allocations: splitPreview.allocations,
        });
        navigate(`/expenses/${created.id}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save expense.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="h-64 rounded-2xl bg-[#14171A] animate-pulse" />;
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs text-[#939CA6] hover:text-[#F5F7F8] cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back
      </button>

      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {isEdit ? 'Edit Expense' : 'Add Expense'}
        </h1>
        <p className="text-sm text-[#939CA6]">
          Record a shared expense in INR with exact paise-level splitting.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-[#FF5C5C]/30 bg-[#FF5C5C]/10 p-3 text-xs text-[#FF5C5C]">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <Card>
          <CardHeader>
            <CardTitle>Expense Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#939CA6] mb-1.5">
                  Group
                </label>
                <select
                  value={groupId}
                  onChange={(e) => setGroupId(e.target.value)}
                  disabled={isEdit}
                  className="flex h-10 w-full rounded-xl border border-[#262B31] bg-[#0B0D0E] px-3 text-sm text-[#F5F7F8] focus:outline-none focus:ring-2 focus:ring-[#C8FF29]/50"
                  required
                >
                  <option value="" disabled>
                    Select group
                  </option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#939CA6] mb-1.5">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                  className="flex h-10 w-full rounded-xl border border-[#262B31] bg-[#0B0D0E] px-3 text-sm text-[#F5F7F8] focus:outline-none focus:ring-2 focus:ring-[#C8FF29]/50"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#939CA6] mb-1.5">
                Title
              </label>
              <Input
                placeholder="e.g., Team Dinner at Pizza Hut"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#939CA6] mb-1.5">
                  Amount (INR ₹)
                </label>
                <Input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="1500.00"
                  value={amountStr}
                  onChange={(e) => setAmountStr(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#939CA6] mb-1.5">
                  Paid By
                </label>
                <select
                  value={paidBy}
                  onChange={(e) => setPaidBy(e.target.value)}
                  className="flex h-10 w-full rounded-xl border border-[#262B31] bg-[#0B0D0E] px-3 text-sm text-[#F5F7F8] focus:outline-none focus:ring-2 focus:ring-[#C8FF29]/50"
                  required
                >
                  {members.map((m) => (
                    <option key={m.user_id} value={m.user_id}>
                      {m.profile?.name || m.profile?.email || 'Member'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#939CA6] mb-1.5">
                  Date
                </label>
                <Input
                  type="date"
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#939CA6] mb-1.5">
                  Notes (optional)
                </label>
                <Input
                  placeholder="Any context or bill number"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#939CA6] mb-1.5">
                  Receipt Image (optional)
                </label>
                <Input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setReceiptFile(e.target.files?.[0] ?? null)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Smart Splitting */}
        <Card>
          <CardHeader>
            <CardTitle>Split Method</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { id: 'equal', label: 'Equal' },
                  { id: 'custom', label: 'Custom (₹)' },
                  { id: 'percentage', label: 'Percentage (%)' },
                  { id: 'shares', label: 'Shares' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSplitMethod(m.id)}
                  className={`h-9 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                    splitMethod === m.id
                      ? 'bg-[#C8FF29] text-[#0B0D0E] border-[#C8FF29] font-semibold'
                      : 'bg-[#0B0D0E] text-[#939CA6] border-[#262B31] hover:text-[#F5F7F8]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {members.map((m) => {
                const checked = selectedIds.includes(m.user_id);
                const alloc = splitPreview.allocations?.find(
                  (a) => a.userId === m.user_id
                );

                return (
                  <div
                    key={m.user_id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[#262B31] bg-[#0B0D0E]"
                  >
                    <label className="flex items-center gap-2.5 cursor-pointer min-w-0 flex-1">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleMember(m.user_id)}
                        className="accent-[#C8FF29] h-4 w-4 rounded"
                      />
                      <span className="text-sm truncate">
                        {m.profile?.name || m.profile?.email || 'Member'}
                      </span>
                    </label>

                    {checked && splitMethod !== 'equal' && (
                      <Input
                        type="number"
                        step={splitMethod === 'shares' ? '1' : '0.01'}
                        min="0"
                        placeholder={
                          splitMethod === 'custom'
                            ? '₹0'
                            : splitMethod === 'percentage'
                            ? '%'
                            : '1'
                        }
                        value={splitValues[m.user_id] ?? ''}
                        onChange={(e) =>
                          setSplitValues((prev) => ({
                            ...prev,
                            [m.user_id]: e.target.value,
                          }))
                        }
                        className="w-28 h-8 text-right text-xs"
                      />
                    )}

                    <div className="w-24 text-right text-xs font-semibold text-[#C8FF29] shrink-0">
                      {checked && alloc ? formatINR(alloc.sharePaise) : '—'}
                    </div>
                  </div>
                );
              })}
            </div>

            {splitPreview.error && (
              <p className="text-xs text-[#FF5C5C]">{splitPreview.error}</p>
            )}
          </CardContent>
        </Card>

        <div className="flex items-center justify-end gap-3">
          <Button type="button" variant="ghost" onClick={() => navigate(-1)}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting || !splitPreview.allocations}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEdit ? 'Save Changes' : 'Save Expense'}
          </Button>
        </div>
      </form>
    </div>
  );
}
