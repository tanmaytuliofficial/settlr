import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Receipt, Search } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { fetchAllUserExpenses, fetchUserGroups } from '@/lib/api';
import { formatINR, getDisplayName } from '@/lib/utils';
import {
  EXPENSE_CATEGORIES,
  type Expense,
  type ExpenseCategory,
  type Group,
} from '@/types/database';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

type SortMode = 'newest' | 'oldest' | 'highest' | 'lowest';

export function ExpensesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [groups, setGroups] = useState<Group[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState<string>('All');
  const [category, setCategory] = useState<ExpenseCategory | 'All'>('All');
  const [sortBy, setSortBy] = useState<SortMode>('newest');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let active = true;
    async function load() {
      setLoading(true);
      const userGroups = await fetchUserGroups(user!.id);
      const data = await fetchAllUserExpenses(userGroups.map((g) => g.id));
      if (active) {
        setGroups(userGroups);
        setExpenses(data);
        setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user]);

  const groupNameMap: Record<string, string> = {};
  for (const g of groups) groupNameMap[g.id] = g.name;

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

  const filtered = expenses
    .filter((e) => {
      const matchesSearch = e.title.toLowerCase().includes(search.toLowerCase());
      const matchesCat = category === 'All' || e.category === category;
      const matchesGroup = groupFilter === 'All' || e.group_id === groupFilter;
      return matchesSearch && matchesCat && matchesGroup;
    })
    .sort((a, b) => {
      if (sortBy === 'oldest') return a.expense_date.localeCompare(b.expense_date);
      if (sortBy === 'highest') return b.amount_paise - a.amount_paise;
      if (sortBy === 'lowest') return a.amount_paise - b.amount_paise;
      return b.expense_date.localeCompare(a.expense_date);
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Expenses</h1>
          <p className="text-sm text-[#939CA6]">
            Filter, search, and track your share on every bill.
          </p>
        </div>
        <Button onClick={() => navigate('/expenses/new')}>
          <Plus className="h-4 w-4" />
          Add Expense
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="relative">
          <Search className="h-4 w-4 text-[#939CA6] absolute left-3.5 top-3" />
          <Input
            placeholder="Search bills..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <select
          value={groupFilter}
          onChange={(e) => setGroupFilter(e.target.value)}
          className="h-10 rounded-xl border border-[#262B31] bg-[#14171A] px-3 text-sm text-[#F5F7F8]"
        >
          <option value="All">All Groups</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as ExpenseCategory | 'All')}
          className="h-10 rounded-xl border border-[#262B31] bg-[#14171A] px-3 text-sm text-[#F5F7F8]"
        >
          <option value="All">All Categories</option>
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortMode)}
          className="h-10 rounded-xl border border-[#262B31] bg-[#14171A] px-3 text-sm text-[#F5F7F8]"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="highest">Highest ₹</option>
          <option value="lowest">Lowest ₹</option>
        </select>
      </div>

      {loading ? (
        <div className="h-40 rounded-2xl bg-[#14171A] animate-pulse" />
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Receipt className="h-10 w-10 text-[#939CA6] mx-auto mb-2 opacity-60" />
            <p className="text-sm text-[#939CA6]">No matching expenses found.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((exp) => {
            const impact = getUserExpenseImpact(exp);
            return (
              <Link key={exp.id} to={`/expenses/${exp.id}`}>
                <Card className="hover:border-[#C8FF29]/40 transition-colors">
                  <CardContent className="p-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold truncate">
                          {exp.title}
                        </span>
                        <Badge>{exp.category}</Badge>
                      </div>
                      <div className="text-xs text-[#939CA6] mt-1">
                        {groupNameMap[exp.group_id] || 'Group'} ·{' '}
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
                      <div className="text-[11px] font-mono-num text-[#656E78] mt-0.5">
                        {exp.split_method}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
