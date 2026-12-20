import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Copy, Edit2, MessageSquare, Trash2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { deleteExpense } from '@/lib/api';
import { formatINR, getDisplayName } from '@/lib/utils';
import type { Expense } from '@/types/database';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';

export function ExpenseDetailPage() {
  const { expenseId } = useParams<{ expenseId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [expense, setExpense] = useState<Expense | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  useEffect(() => {
    if (!expenseId) return;
    let active = true;
    supabase
      .from('expenses')
      .select(
        '*, payer:profiles!expenses_paid_by_fkey(*), participants:expense_participants(*, profile:profiles(*))'
      )
      .eq('id', expenseId)
      .single()
      .then(({ data }) => {
        if (active) {
          setExpense((data as Expense) ?? null);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [expenseId]);

  const handleDelete = async () => {
    if (!expense || !user) return;
    if (!window.confirm('Delete this expense? Balances will be updated.')) {
      return;
    }
    setDeleting(true);
    try {
      await deleteExpense({
        expenseId: expense.id,
        groupId: expense.group_id,
        title: expense.title,
        amountPaise: expense.amount_paise,
        deletedBy: user.id,
      });
      navigate(`/groups/${expense.group_id}`);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return <div className="h-48 rounded-2xl bg-[#14171A] animate-pulse" />;
  }

  if (!expense) {
    return (
      <div className="text-center py-12">
        <p className="text-sm text-[#939CA6]">Expense not found.</p>
        <Button className="mt-4" onClick={() => navigate('/expenses')}>
          Back to Expenses
        </Button>
      </div>
    );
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

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">
              {expense.title}
            </h1>
            <Badge variant="lime">{expense.category}</Badge>
          </div>
          <p className="text-sm text-[#939CA6] mt-1">
            {expense.expense_date} · Paid by{' '}
            <span className="text-[#F5F7F8] font-medium">
              {getDisplayName(expense.payer)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={async () => {
              const lines = [
                `*${expense.title}* — ${formatINR(expense.amount_paise)}`,
                `Paid by: ${getDisplayName(expense.payer)} (${expense.expense_date})`,
                '',
                ...(expense.participants ?? []).map(
                  (p) => `• ${getDisplayName(p.profile)}: ${formatINR(p.share_paise)}`
                ),
              ];
              await navigator.clipboard.writeText(lines.join('\n'));
              setCopiedShare(true);
              setTimeout(() => setCopiedShare(false), 2000);
            }}
          >
            {copiedShare ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#34D399]" />
                Copied
              </>
            ) : (
              <>
                <MessageSquare className="h-3.5 w-3.5" />
                Share
              </>
            )}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate(`/expenses/new?duplicate=${expense.id}`)}
          >
            <Copy className="h-3.5 w-3.5" />
            Duplicate
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate(`/expenses/${expense.id}/edit`)}
          >
            <Edit2 className="h-3.5 w-3.5" />
            Edit
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={handleDelete}
            disabled={deleting}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-6 flex items-center justify-between">
          <div>
            <div className="text-xs text-[#939CA6]">Total Amount</div>
            <div className="text-3xl font-bold text-[#C8FF29] mt-1">
              {formatINR(expense.amount_paise)}
            </div>
          </div>
          <Badge>{expense.split_method} split</Badge>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Split Breakdown</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {(expense.participants ?? []).map((p) => (
            <div
              key={p.user_id}
              className="flex items-center justify-between p-3 rounded-xl border border-[#262B31] bg-[#0B0D0E]"
            >
              <div className="flex items-center gap-2.5">
                <Avatar
                  name={getDisplayName(p.profile)}
                  src={p.profile?.avatar_url}
                  size="sm"
                />
                <span className="text-sm font-medium">
                  {getDisplayName(p.profile)}
                </span>
              </div>
              <span className="text-sm font-semibold">
                {formatINR(p.share_paise)}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>

      {expense.notes && (
        <Card>
          <CardHeader>
            <CardTitle>Notes</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-[#939CA6]">
            {expense.notes}
          </CardContent>
        </Card>
      )}

      {expense.receipt_url && (
        <Card>
          <CardHeader>
            <CardTitle>Receipt</CardTitle>
          </CardHeader>
          <CardContent>
            <img
              src={expense.receipt_url}
              alt="Receipt"
              className="rounded-xl border border-[#262B31] max-h-96 object-contain"
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
