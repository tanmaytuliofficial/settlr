import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Receipt, Search } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { fetchAllUserExpenses, fetchUserGroups } from '@/lib/api';
import { formatINR } from '@/lib/utils';
import {
  EXPENSE_CATEGORIES,
  type Expense,
  type ExpenseCategory,
} from '@/types/database';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export function ExpensesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ExpenseCategory | 'All'>('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let active = true;
    async function load() {
      setLoading(true);
      const groups = await fetchUserGroups(user!.id);
      const data = await fetchAllUserExpenses(groups.map((g) => g.id));
      if (active) {
        setExpenses(data);
        setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user]);

  const filtered = expenses.filter((e) => {
    const matchesSearch = e.title.toLowerCase().includes(search.toLowerCase());
    const matchesCat = category === 'All' || e.category === category;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Expenses</h1>
          <p className="text-sm text-[#939CA6]">
            All shared expenses across your groups.
          </p>
        </div>
        <Button onClick={() => navigate('/expenses/new')}>
          <Plus className="h-4 w-4" />
          Add Expense
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-[#939CA6] absolute left-3.5 top-3" />
          <Input
            placeholder="Search expenses..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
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
          {filtered.map((exp) => (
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
                      Paid by {exp.payer?.name || 'Member'} · {exp.expense_date} ·{' '}
                      {exp.split_method} split
                    </div>
                  </div>
                  <div className="text-base font-bold text-[#F5F7F8] shrink-0">
                    {formatINR(exp.amount_paise)}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
