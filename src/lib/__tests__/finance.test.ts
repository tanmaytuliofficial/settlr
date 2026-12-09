import { describe, expect, it } from 'vitest';
import {
  calculateCustomSplit,
  calculateEqualSplit,
  calculateMemberBalances,
  calculateMemberStats,
  calculatePercentageSplit,
  calculateSharesSplit,
  simplifyDebts,
} from '../finance';

describe('SETTLR Financial Engine', () => {
  it('splits equally with exact paise remainder distribution', () => {
    // ₹100.00 (10000 paise) among 3 people => 3334, 3333, 3333
    const result = calculateEqualSplit(10000, ['u1', 'u2', 'u3']);
    expect(result.map((r) => r.sharePaise)).toEqual([3334, 3333, 3333]);
    expect(result.reduce((s, r) => s + r.sharePaise, 0)).toBe(10000);
  });

  it('splits ₹1,500 among 5 members into ₹300 each', () => {
    const result = calculateEqualSplit(150000, ['t', 'm', 'a', 'r', 'k']);
    expect(result.every((r) => r.sharePaise === 30000)).toBe(true);
  });

  it('validates custom split totals', () => {
    const valid = calculateCustomSplit(50000, [
      { userId: 'u1', value: 30000 },
      { userId: 'u2', value: 20000 },
    ]);
    expect(valid[0].sharePaise).toBe(30000);

    expect(() =>
      calculateCustomSplit(50000, [
        { userId: 'u1', value: 30000 },
        { userId: 'u2', value: 19900 },
      ])
    ).toThrow();
  });

  it('splits by percentage with exact paise rounding', () => {
    const result = calculatePercentageSplit(10000, [
      { userId: 'u1', value: 33.33 },
      { userId: 'u2', value: 33.33 },
      { userId: 'u3', value: 33.34 },
    ]);
    expect(result.reduce((s, r) => s + r.sharePaise, 0)).toBe(10000);
  });

  it('splits by shares with exact paise rounding', () => {
    const result = calculateSharesSplit(10000, [
      { userId: 'u1', value: 2 },
      { userId: 'u2', value: 1 },
    ]);
    expect(result.map((r) => r.sharePaise)).toEqual([6667, 3333]);
    expect(result.reduce((s, r) => s + r.sharePaise, 0)).toBe(10000);
  });

  it('calculates net balances from participants and settlements, not just total paid', () => {
    // Tanmay paid ₹2,000 for Tanmay & Manan (₹1,000 each)
    // Manan paid ₹500 for Manan & Aman (₹250 each)
    const expenses = [
      {
        amount_paise: 200000,
        paid_by: 'tanmay',
        participants: [
          { user_id: 'tanmay', share_paise: 100000 },
          { user_id: 'manan', share_paise: 100000 },
        ],
      },
      {
        amount_paise: 50000,
        paid_by: 'manan',
        participants: [
          { user_id: 'manan', share_paise: 25000 },
          { user_id: 'aman', share_paise: 25000 },
        ],
      },
    ];

    const balances = calculateMemberBalances(expenses, [], ['tanmay', 'manan', 'aman']);
    expect(balances.tanmay).toBe(100000); // +₹1,000
    expect(balances.manan).toBe(-75000); // -₹750
    expect(balances.aman).toBe(-25000); // -₹250

    // Partial settlement: Manan pays Tanmay ₹500
    const afterSettlement = calculateMemberBalances(
      expenses,
      [{ payer_id: 'manan', receiver_id: 'tanmay', amount_paise: 50000 }],
      ['tanmay', 'manan', 'aman']
    );
    expect(afterSettlement.tanmay).toBe(50000);
    expect(afterSettlement.manan).toBe(-25000);
    expect(afterSettlement.aman).toBe(-25000);

    const simplified = simplifyDebts(afterSettlement);
    expect(simplified).toEqual([
      { fromUserId: 'manan', toUserId: 'tanmay', amountPaise: 25000 },
      { fromUserId: 'aman', toUserId: 'tanmay', amountPaise: 25000 },
    ]);
  });

  it('computes member statistics accurately', () => {
    const stats = calculateMemberStats(
      [
        {
          amount_paise: 150000,
          paid_by: 'tanmay',
          participants: [
            { user_id: 'tanmay', share_paise: 50000 },
            { user_id: 'aman', share_paise: 100000 },
          ],
        },
      ],
      [],
      ['tanmay', 'aman']
    );
    expect(stats.tanmay.totalPaidPaise).toBe(150000);
    expect(stats.tanmay.totalSharePaise).toBe(50000);
    expect(stats.tanmay.netBalancePaise).toBe(100000);
    expect(stats.aman.netBalancePaise).toBe(-100000);
  });
});
