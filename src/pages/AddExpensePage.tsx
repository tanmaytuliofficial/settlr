import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Loader2,
  Plus,
} from 'lucide-react';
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
import {
  formatINR,
  getDisplayName,
  paiseToRupeesInput,
  rupeesToPaise,
} from '@/lib/utils';
import {
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
  type Group,
  type GroupMember,
  type SplitMethod,
} from '@/types/database';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar } from '@/components/ui/avatar';

export function AddExpensePage() {
  const { expenseId } = useParams<{ expenseId?: string }>();
  const [searchParams] = useSearchParams();
  const duplicateId = searchParams.get('duplicate');
  const isEdit = Boolean(expenseId);
  const sourceExpenseId = expenseId || duplicateId;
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
  const [showSplitPanel, setShowSplitPanel] = useState(false);
  const [showMoreDetails, setShowMoreDetails] = useState(false);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;

    async function init() {
      setLoading(true);
      const userGroups = await fetchUserGroups(user!.id);
      if (!active) return;
      const activeList = userGroups.filter((g) => !g.is_archived);
      setGroups(activeList);

      if (sourceExpenseId) {
        const { data: exp } = await supabase
          .from('expenses')
          .select('*, participants:expense_participants(*)')
          .eq('id', sourceExpenseId)
          .single();
        if (exp && active) {
          setGroupId(exp.group_id);
          setTitle(exp.title);
          setAmountStr(paiseToRupeesInput(exp.amount_paise));
          setPaidBy(exp.paid_by);
          if (isEdit) {
            setExpenseDate(exp.expense_date);
          }
          setCategory(exp.category as ExpenseCategory);
          setSplitMethod(exp.split_method as SplitMethod);
          setNotes(exp.notes || '');
          if (isEdit) {
            setExistingReceiptUrl(exp.receipt_url);
          }
          if (exp.split_method !== 'equal') setShowSplitPanel(true);
          if (exp.notes || (isEdit && exp.receipt_url)) setShowMoreDetails(true);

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
      if (!sourceExpenseId) {
        setPaidBy((prev) =>
          prev && mList.some((m) => m.user_id === prev)
            ? prev
            : user?.id || mList[0]?.user_id || ''
        );
        setSelectedIds(mList.map((m) => m.user_id));
      }
    });
    return () => {
      active = false;
    };
  }, [groupId, sourceExpenseId, user]);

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

  // Remaining calculator for custom / percentage splits
  const splitBalanceInfo = useMemo(() => {
    if (splitMethod === 'custom') {
      const allocated = selectedIds.reduce(
        (sum, uid) => sum + rupeesToPaise(splitValues[uid] || '0'),
        0
      );
      const diff = totalPaise - allocated;
      return { unit: '₹' as const, diff, isBalanced: diff === 0 && totalPaise > 0 };
    }
    if (splitMethod === 'percentage') {
      const allocated = selectedIds.reduce((sum, uid) => {
        const n = parseFloat(splitValues[uid] || '0');
        return sum + (Number.isFinite(n) ? n : 0);
      }, 0);
      const diff = Math.round((100 - allocated) * 100) / 100;
      return { unit: '%' as const, diff, isBalanced: Math.abs(diff) <= 0.01 };
    }
    return null;
  }, [splitMethod, selectedIds, splitValues, totalPaise]);

  const toggleMember = (uid: string) => {
    setSelectedIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleAutoFillRemaining = () => {
    if (selectedIds.length === 0 || !splitBalanceInfo) return;
    if (splitMethod === 'custom' && totalPaise > 0) {
      const empty = selectedIds.filter(
        (uid) => !splitValues[uid] || rupeesToPaise(splitValues[uid]) === 0
      );
      const targets = empty.length > 0 ? empty : [selectedIds[selectedIds.length - 1]];
      const existing = selectedIds
        .filter((uid) => !targets.includes(uid))
        .reduce((sum, uid) => sum + rupeesToPaise(splitValues[uid] || '0'), 0);
      const rem = totalPaise - existing;
      if (rem < 0) return;
      const base = Math.floor(rem / targets.length);
      const mod = rem % targets.length;
      setSplitValues((prev) => {
        const next = { ...prev };
        targets.forEach((uid, i) => {
          next[uid] = paiseToRupeesInput(base + (i < mod ? 1 : 0));
        });
        return next;
      });
    } else if (splitMethod === 'percentage') {
      const empty = selectedIds.filter(
        (uid) => !splitValues[uid] || parseFloat(splitValues[uid]) === 0
      );
      const targets = empty.length > 0 ? empty : [selectedIds[selectedIds.length - 1]];
      const existing = selectedIds
        .filter((uid) => !targets.includes(uid))
        .reduce((sum, uid) => sum + (parseFloat(splitValues[uid] || '0') || 0), 0);
      const rem = Math.max(0, 100 - existing);
      const each = Math.round((rem / targets.length) * 100) / 100;
      setSplitValues((prev) => {
        const next = { ...prev };
        targets.forEach((uid, i) => {
          const val =
            i === targets.length - 1
              ? Math.round((rem - each * (targets.length - 1)) * 100) / 100
              : each;
          next[uid] = String(val);
        });
        return next;
      });
    }
  };

  const payerMember = members.find((m) => m.user_id === paidBy);
  const payerShortName =
    paidBy === user?.id
      ? 'you'
      : getDisplayName(payerMember?.profile).split(' ')[0] || 'member';

  const perPersonEqualPaise =
    splitMethod === 'equal' && totalPaise > 0 && selectedIds.length > 0
      ? Math.round(totalPaise / selectedIds.length)
      : 0;

  const saveExpense = async (addAnother: boolean) => {
    if (!user || !groupId) return;
    setError(null);
    setSavedToast(null);

    if (!title.trim()) {
      setError('Enter a short description.');
      return;
    }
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
          title: title.trim(),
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
        await createExpense({
          groupId,
          title: title.trim(),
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

        if (addAnother) {
          setSavedToast(`Saved "${title.trim()}" (${formatINR(totalPaise)})`);
          setTitle('');
          setAmountStr('');
          setNotes('');
          setReceiptFile(null);
          setSplitValues({});
          setSplitMethod('equal');
          window.setTimeout(() => setSavedToast(null), 2800);
        } else {
          navigate(`/groups/${groupId}`);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save expense.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void saveExpense(false);
  };

  if (loading) {
    return <div className="h-64 rounded-2xl bg-[#14171A] animate-pulse" />;
  }

  return (
    <div className="max-w-xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs text-[#939CA6] hover:text-[#F5F7F8] cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </button>

        {/* Group Selector Pill */}
        <select
          value={groupId}
          onChange={(e) => setGroupId(e.target.value)}
          disabled={isEdit}
          aria-label="Group"
          className="h-8 rounded-full border border-white/[0.12] bg-[#14171A] px-3 text-xs font-medium text-[#F5F7F8] focus:outline-none focus:ring-2 focus:ring-[#C8FF29]/50 cursor-pointer"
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

      {savedToast && (
        <div className="rounded-xl border border-[#C8FF29]/30 bg-[#C8FF29]/10 px-3.5 py-2.5 text-xs font-medium text-[#C8FF29] flex items-center gap-2">
          <Check className="h-4 w-4 shrink-0" />
          <span>{savedToast} — ready for the next one!</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-[#FF5C5C]/30 bg-[#FF5C5C]/10 p-3 text-xs text-[#FF5C5C]">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Main Fast-Entry Card */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#111417] p-5 sm:p-6 space-y-5">
          <div className="space-y-3">
            <h1 className="text-lg font-bold tracking-tight text-[#F5F7F8]">
              {isEdit ? 'Edit expense' : 'Add an expense'}
            </h1>

            {/* Description */}
            <Input
              placeholder="What was it for? (e.g., Chai & Samosa, Uber)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus={!isEdit}
              className="h-11 text-sm bg-[#0B0D0E] border-white/[0.1]"
              required
            />

            {/* Hero Amount Input */}
            <div className="relative flex items-center rounded-2xl border border-white/[0.12] bg-[#0B0D0E] px-4 focus-within:border-[#C8FF29]/60 focus-within:ring-2 focus-within:ring-[#C8FF29]/20 transition-all">
              <span className="text-2xl font-bold text-[#939CA6] mr-2">₹</span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                className="w-full h-16 bg-transparent text-3xl sm:text-4xl font-extrabold font-mono-num text-[#F5F7F8] placeholder:text-[#3A414A] focus:outline-none"
                required
              />
            </div>
          </div>

          {/* Iconic Splitwise One-Line Summary */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs sm:text-sm text-[#939CA6] bg-[#0B0D0E] border border-white/[0.06] rounded-xl px-3 py-2.5">
            <span>Paid by</span>
            <select
              value={paidBy}
              onChange={(e) => setPaidBy(e.target.value)}
              className="px-2 py-0.5 rounded-lg bg-[#1B1F24] border border-white/[0.1] text-[#F5F7F8] font-semibold text-xs focus:outline-none focus:ring-1 focus:ring-[#C8FF29] cursor-pointer"
            >
              {members.map((m) => (
                <option key={m.user_id} value={m.user_id}>
                  {m.user_id === user?.id ? 'you' : getDisplayName(m.profile)}
                </option>
              ))}
            </select>
            <span>and split</span>
            <button
              type="button"
              onClick={() => setShowSplitPanel((v) => !v)}
              className="px-2.5 py-0.5 rounded-lg bg-[#C8FF29]/15 border border-[#C8FF29]/35 text-[#C8FF29] font-semibold text-xs hover:bg-[#C8FF29]/25 transition-colors cursor-pointer"
            >
              {splitMethod === 'equal'
                ? selectedIds.length === members.length
                  ? 'equally'
                  : `among ${selectedIds.length}`
                : splitMethod === 'custom'
                ? 'by exact ₹'
                : splitMethod === 'percentage'
                ? 'by %'
                : 'by shares'}
            </button>
            {perPersonEqualPaise > 0 && (
              <span className="text-[11px] font-mono-num text-[#656E78] w-full text-center mt-0.5">
                {payerShortName} paid {formatINR(totalPaise)} ·{' '}
                <strong className="text-[#C8FF29]">
                  {formatINR(perPersonEqualPaise)}
                </strong>{' '}
                / person
              </span>
            )}
          </div>

          {/* 2-Person Splitwise Quick Presets */}
          {members.length === 2 && user && (
            (() => {
              const other = members.find((m) => m.user_id !== user.id);
              if (!other) return null;
              const otherName = getDisplayName(other.profile).split(' ')[0];
              return (
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setPaidBy(user.id);
                      setSplitMethod('equal');
                      setSelectedIds(members.map((m) => m.user_id));
                    }}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-medium border border-white/[0.08] bg-[#0B0D0E] text-[#D1D5DB] hover:border-[#C8FF29]/50 cursor-pointer"
                  >
                    You paid · split equal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPaidBy(user.id);
                      setSplitMethod('equal');
                      setSelectedIds([other.user_id]);
                    }}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-medium border border-white/[0.08] bg-[#0B0D0E] text-[#34D399] hover:border-[#34D399]/50 cursor-pointer"
                  >
                    {otherName} owes full ₹
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPaidBy(other.user_id);
                      setSplitMethod('equal');
                      setSelectedIds([user.id]);
                    }}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-medium border border-white/[0.08] bg-[#0B0D0E] text-[#FF5C5C] hover:border-[#FF5C5C]/50 cursor-pointer"
                  >
                    You owe full ₹
                  </button>
                </div>
              );
            })()
          )}

          {/* Quick Category Chips */}
          <div className="flex flex-wrap gap-1.5">
            {EXPENSE_CATEGORIES.map((c) => {
              const active = category === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#F5F7F8] text-[#0B0D0E] border-[#F5F7F8] font-semibold'
                      : 'bg-[#0B0D0E] text-[#939CA6] border-white/[0.08] hover:text-[#F5F7F8] hover:border-white/20'
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>

          {/* Expandable Split Editor */}
          <div className="border-t border-white/[0.06] pt-3">
            <button
              type="button"
              onClick={() => setShowSplitPanel((v) => !v)}
              className="w-full flex items-center justify-between text-xs font-semibold text-[#939CA6] hover:text-[#F5F7F8] cursor-pointer py-1"
            >
              <span>
                Split details ({selectedIds.length}/{members.length} people)
              </span>
              {showSplitPanel ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>

            {showSplitPanel && (
              <div className="mt-3 space-y-3">
                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: 'equal', label: 'Equal' },
                      { id: 'custom', label: 'Exact ₹' },
                      { id: 'percentage', label: '%' },
                      { id: 'shares', label: 'Shares' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSplitMethod(m.id)}
                      className={`h-8 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                        splitMethod === m.id
                          ? 'bg-[#C8FF29] text-[#0B0D0E] border-[#C8FF29] font-semibold'
                          : 'bg-[#0B0D0E] text-[#939CA6] border-white/[0.08] hover:text-[#F5F7F8]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {/* All / None + Remaining bar */}
                <div className="flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedIds(members.map((m) => m.user_id))}
                      className="text-[#C8FF29] hover:underline cursor-pointer"
                    >
                      All
                    </button>
                    <span className="text-white/20">·</span>
                    <button
                      type="button"
                      onClick={() => setSelectedIds([])}
                      className="text-[#939CA6] hover:text-white hover:underline cursor-pointer"
                    >
                      None
                    </button>
                  </div>

                  {splitBalanceInfo && (
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-mono-num font-semibold ${
                          splitBalanceInfo.isBalanced
                            ? 'text-[#34D399]'
                            : 'text-[#FBBF24]'
                        }`}
                      >
                        {splitBalanceInfo.isBalanced
                          ? '✓ Balanced'
                          : splitBalanceInfo.unit === '₹'
                          ? `${formatINR(Math.abs(splitBalanceInfo.diff))} ${
                              splitBalanceInfo.diff > 0 ? 'left' : 'over'
                            }`
                          : `${Math.abs(splitBalanceInfo.diff).toFixed(1)}% ${
                              splitBalanceInfo.diff > 0 ? 'left' : 'over'
                            }`}
                      </span>
                      {!splitBalanceInfo.isBalanced && splitBalanceInfo.diff > 0 && (
                        <button
                          type="button"
                          onClick={handleAutoFillRemaining}
                          className="px-2 py-0.5 rounded bg-[#C8FF29]/15 text-[#C8FF29] font-semibold hover:bg-[#C8FF29]/25 cursor-pointer"
                        >
                          Auto-fill
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  {members.map((m) => {
                    const checked = selectedIds.includes(m.user_id);
                    const alloc = splitPreview.allocations?.find(
                      (a) => a.userId === m.user_id
                    );
                    const name = getDisplayName(m.profile);

                    return (
                      <div
                        key={m.user_id}
                        className={`flex items-center justify-between gap-2.5 p-2.5 rounded-xl border transition-colors ${
                          checked
                            ? 'border-white/[0.12] bg-[#0B0D0E]'
                            : 'border-white/[0.04] bg-[#0B0D0E]/40 opacity-60'
                        }`}
                      >
                        <label className="flex items-center gap-2.5 cursor-pointer min-w-0 flex-1">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleMember(m.user_id)}
                            className="accent-[#C8FF29] h-4 w-4 rounded"
                          />
                          <Avatar name={name} src={m.profile?.avatar_url} size="sm" />
                          <span className="text-xs font-medium truncate">
                            {m.user_id === user?.id ? `${name} (you)` : name}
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
                            className="w-24 h-8 text-right text-xs"
                          />
                        )}

                        <div className="w-20 text-right text-xs font-mono-num font-semibold text-[#C8FF29] shrink-0">
                          {checked && alloc ? formatINR(alloc.sharePaise) : '—'}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {splitPreview.error && (
                  <p className="text-[11px] text-[#FF5C5C]">{splitPreview.error}</p>
                )}
              </div>
            )}
          </div>

          {/* Expandable Optional Details */}
          <div className="border-t border-white/[0.06] pt-3">
            <button
              type="button"
              onClick={() => setShowMoreDetails((v) => !v)}
              className="w-full flex items-center justify-between text-xs font-semibold text-[#939CA6] hover:text-[#F5F7F8] cursor-pointer py-1"
            >
              <span>Date, notes &amp; receipt ({expenseDate})</span>
              {showMoreDetails ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>

            {showMoreDetails && (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-[#939CA6] mb-1">
                    Date
                  </label>
                  <Input
                    type="date"
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    className="h-9 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#939CA6] mb-1">
                    Receipt (optional)
                  </label>
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setReceiptFile(e.target.files?.[0] ?? null)}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] text-[#939CA6] mb-1">
                    Notes (optional)
                  </label>
                  <Input
                    placeholder="Bill number, context, or reminder"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sticky-friendly Action Row */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
          {!isEdit && (
            <Button
              type="button"
              variant="secondary"
              disabled={submitting || !splitPreview.allocations}
              onClick={() => void saveExpense(true)}
            >
              <Plus className="h-4 w-4" />
              Save &amp; Add Another
            </Button>
          )}
          <Button
            type="submit"
            disabled={submitting || !splitPreview.allocations}
            className="sm:min-w-[140px] shadow-[0_0_24px_rgba(200,255,41,0.2)]"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEdit ? 'Save Changes' : 'Save Expense'}
          </Button>
        </div>
      </form>
    </div>
  );
}
