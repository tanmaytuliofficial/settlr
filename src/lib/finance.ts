import type { Expense, Settlement, SplitMethod } from '@/types/database';

export interface SplitAllocation {
  userId: string;
  sharePaise: number;
  shareValue: number | null;
}

export interface SplitInputEntry {
  userId: string;
  value: number; // paise for custom, percentage (0-100) for percentage, weight for shares
}

export interface SimplifiedDebt {
  fromUserId: string;
  toUserId: string;
  amountPaise: number;
}

export interface MemberStats {
  userId: string;
  totalPaidPaise: number;
  totalSharePaise: number;
  netBalancePaise: number;
  expenseCount: number;
  settlementPaidPaise: number;
  settlementReceivedPaise: number;
}

/**
 * Distributes `totalPaise` equally among `userIds`.
 * Any remainder paise (totalPaise % n) is distributed 1 paise each to the first `r` users.
 */
export function calculateEqualSplit(
  totalPaise: number,
  userIds: string[]
): SplitAllocation[] {
  if (!Number.isInteger(totalPaise) || totalPaise <= 0) {
    throw new Error('Total amount must be a positive integer in paise.');
  }
  if (userIds.length === 0) {
    throw new Error('At least one participant is required.');
  }

  const n = userIds.length;
  const base = Math.floor(totalPaise / n);
  const remainder = totalPaise % n;

  return userIds.map((userId, index) => ({
    userId,
    sharePaise: base + (index < remainder ? 1 : 0),
    shareValue: null,
  }));
}

/**
 * Validates and returns custom paise allocations.
 * Exact sum must equal `totalPaise`.
 */
export function calculateCustomSplit(
  totalPaise: number,
  entries: SplitInputEntry[]
): SplitAllocation[] {
  if (!Number.isInteger(totalPaise) || totalPaise <= 0) {
    throw new Error('Total amount must be a positive integer in paise.');
  }
  if (entries.length === 0) {
    throw new Error('At least one participant is required.');
  }

  let sum = 0;
  const allocations: SplitAllocation[] = entries.map((entry) => {
    const paise = Math.round(entry.value);
    if (!Number.isFinite(paise) || paise < 0) {
      throw new Error('Custom split amounts must be non-negative.');
    }
    sum += paise;
    return {
      userId: entry.userId,
      sharePaise: paise,
      shareValue: paise,
    };
  });

  if (sum !== totalPaise) {
    throw new Error(
      `Custom split total (${sum} paise) does not match expense total (${totalPaise} paise).`
    );
  }

  return allocations;
}

/**
 * Distributes `totalPaise` by percentage using Hamilton (largest-remainder) rounding
 * so the resulting paise sum is guaranteed to equal `totalPaise`.
 */
export function calculatePercentageSplit(
  totalPaise: number,
  entries: SplitInputEntry[]
): SplitAllocation[] {
  if (!Number.isInteger(totalPaise) || totalPaise <= 0) {
    throw new Error('Total amount must be a positive integer in paise.');
  }
  if (entries.length === 0) {
    throw new Error('At least one participant is required.');
  }

  const totalPct = entries.reduce((acc, e) => acc + e.value, 0);
  if (Math.abs(totalPct - 100) > 0.01) {
    throw new Error(`Percentages must sum to 100% (currently ${totalPct.toFixed(2)}%).`);
  }

  const raw = entries.map((entry) => {
    if (entry.value < 0) {
      throw new Error('Percentages cannot be negative.');
    }
    const exact = (totalPaise * entry.value) / 100;
    const floored = Math.floor(exact);
    return {
      userId: entry.userId,
      floored,
      remainder: exact - floored,
      shareValue: entry.value,
    };
  });

  const allocatedSum = raw.reduce((acc, r) => acc + r.floored, 0);
  let diff = totalPaise - allocatedSum;

  const sortedByRemainder = [...raw]
    .map((item, idx) => ({ ...item, idx }))
    .sort((a, b) => b.remainder - a.remainder);

  const finalPaise = raw.map((r) => r.floored);
  for (let i = 0; i < sortedByRemainder.length && diff > 0; i++) {
    finalPaise[sortedByRemainder[i].idx] += 1;
    diff -= 1;
  }

  return raw.map((r, idx) => ({
    userId: r.userId,
    sharePaise: finalPaise[idx],
    shareValue: r.shareValue,
  }));
}

/**
 * Distributes `totalPaise` by share weights using largest-remainder rounding.
 */
export function calculateSharesSplit(
  totalPaise: number,
  entries: SplitInputEntry[]
): SplitAllocation[] {
  if (!Number.isInteger(totalPaise) || totalPaise <= 0) {
    throw new Error('Total amount must be a positive integer in paise.');
  }
  if (entries.length === 0) {
    throw new Error('At least one participant is required.');
  }

  const totalShares = entries.reduce((acc, e) => acc + e.value, 0);
  if (totalShares <= 0) {
    throw new Error('Total shares must be greater than 0.');
  }

  const raw = entries.map((entry) => {
    if (entry.value < 0) {
      throw new Error('Share weights cannot be negative.');
    }
    const exact = (totalPaise * entry.value) / totalShares;
    const floored = Math.floor(exact);
    return {
      userId: entry.userId,
      floored,
      remainder: exact - floored,
      shareValue: entry.value,
    };
  });

  const allocatedSum = raw.reduce((acc, r) => acc + r.floored, 0);
  let diff = totalPaise - allocatedSum;

  const sortedByRemainder = [...raw]
    .map((item, idx) => ({ ...item, idx }))
    .sort((a, b) => b.remainder - a.remainder);

  const finalPaise = raw.map((r) => r.floored);
  for (let i = 0; i < sortedByRemainder.length && diff > 0; i++) {
    finalPaise[sortedByRemainder[i].idx] += 1;
    diff -= 1;
  }

  return raw.map((r, idx) => ({
    userId: r.userId,
    sharePaise: finalPaise[idx],
    shareValue: r.shareValue,
  }));
}

export function computeSplit(
  method: SplitMethod,
  totalPaise: number,
  entries: SplitInputEntry[]
): SplitAllocation[] {
  switch (method) {
    case 'equal':
      return calculateEqualSplit(
        totalPaise,
        entries.map((e) => e.userId)
      );
    case 'custom':
      return calculateCustomSplit(totalPaise, entries);
    case 'percentage':
      return calculatePercentageSplit(totalPaise, entries);
    case 'shares':
      return calculateSharesSplit(totalPaise, entries);
  }
}

/**
 * Calculates net balance (in paise) for each member from expenses and settlements.
 * Positive = member is owed money. Negative = member owes money.
 */
export function calculateMemberBalances(
  expenses: Pick<Expense, 'amount_paise' | 'paid_by' | 'participants'>[],
  settlements: Pick<Settlement, 'payer_id' | 'receiver_id' | 'amount_paise'>[],
  memberIds: string[] = []
): Record<string, number> {
  const balances: Record<string, number> = {};
  for (const id of memberIds) {
    balances[id] = 0;
  }

  const ensure = (id: string) => {
    if (balances[id] === undefined) balances[id] = 0;
  };

  for (const expense of expenses) {
    ensure(expense.paid_by);
    balances[expense.paid_by] += expense.amount_paise;

    for (const p of expense.participants ?? []) {
      ensure(p.user_id);
      balances[p.user_id] -= p.share_paise;
    }
  }

  for (const settlement of settlements) {
    ensure(settlement.payer_id);
    ensure(settlement.receiver_id);
    balances[settlement.payer_id] += settlement.amount_paise;
    balances[settlement.receiver_id] -= settlement.amount_paise;
  }

  return balances;
}

/**
 * Computes detailed per-member statistics for a group.
 */
export function calculateMemberStats(
  expenses: Pick<Expense, 'amount_paise' | 'paid_by' | 'participants'>[],
  settlements: Pick<Settlement, 'payer_id' | 'receiver_id' | 'amount_paise'>[],
  memberIds: string[]
): Record<string, MemberStats> {
  const stats: Record<string, MemberStats> = {};
  for (const id of memberIds) {
    stats[id] = {
      userId: id,
      totalPaidPaise: 0,
      totalSharePaise: 0,
      netBalancePaise: 0,
      expenseCount: 0,
      settlementPaidPaise: 0,
      settlementReceivedPaise: 0,
    };
  }

  const ensure = (id: string) => {
    if (!stats[id]) {
      stats[id] = {
        userId: id,
        totalPaidPaise: 0,
        totalSharePaise: 0,
        netBalancePaise: 0,
        expenseCount: 0,
        settlementPaidPaise: 0,
        settlementReceivedPaise: 0,
      };
    }
  };

  for (const exp of expenses) {
    ensure(exp.paid_by);
    stats[exp.paid_by].totalPaidPaise += exp.amount_paise;
    stats[exp.paid_by].expenseCount += 1;

    for (const p of exp.participants ?? []) {
      ensure(p.user_id);
      stats[p.user_id].totalSharePaise += p.share_paise;
    }
  }

  for (const s of settlements) {
    ensure(s.payer_id);
    ensure(s.receiver_id);
    stats[s.payer_id].settlementPaidPaise += s.amount_paise;
    stats[s.receiver_id].settlementReceivedPaise += s.amount_paise;
  }

  const netBalances = calculateMemberBalances(expenses, settlements, memberIds);
  for (const [id, net] of Object.entries(netBalances)) {
    ensure(id);
    stats[id].netBalancePaise = net;
  }

  return stats;
}

/**
 * Simplifies group debts into the minimum number of transactions
 * using a greedy creditor/debtor matching algorithm.
 */
export function simplifyDebts(balances: Record<string, number>): SimplifiedDebt[] {
  const creditors: { userId: string; amount: number }[] = [];
  const debtors: { userId: string; amount: number }[] = [];

  for (const [userId, balance] of Object.entries(balances)) {
    if (balance > 0) {
      creditors.push({ userId, amount: balance });
    } else if (balance < 0) {
      debtors.push({ userId, amount: -balance });
    }
  }

  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const result: SimplifiedDebt[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transfer = Math.min(debtor.amount, creditor.amount);

    if (transfer > 0) {
      result.push({
        fromUserId: debtor.userId,
        toUserId: creditor.userId,
        amountPaise: transfer,
      });
    }

    debtor.amount -= transfer;
    creditor.amount -= transfer;

    if (debtor.amount === 0) i++;
    if (creditor.amount === 0) j++;
  }

  return result;
}
