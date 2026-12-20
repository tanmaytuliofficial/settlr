import { supabase } from '@/lib/supabase';
import type {
  ActivityActionType,
  ActivityLog,
  Expense,
  ExpenseCategory,
  Group,
  GroupMember,
  PaymentMethod,
  Profile,
  Settlement,
  SplitMethod,
} from '@/types/database';
import type { SplitAllocation } from '@/lib/finance';

export async function fetchUserGroups(userId: string): Promise<Group[]> {
  const { data: memberships, error: memErr } = await supabase
    .from('group_members')
    .select('group_id')
    .eq('user_id', userId);

  if (memErr) throw memErr;
  const groupIds = (memberships ?? []).map((m) => m.group_id);
  if (groupIds.length === 0) return [];

  const { data, error } = await supabase
    .from('groups')
    .select('*')
    .in('id', groupIds)
    .order('updated_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as Group[];
}

export async function fetchGroupMembers(groupId: string): Promise<GroupMember[]> {
  const { data, error } = await supabase
    .from('group_members')
    .select('*, profile:profiles(*)')
    .eq('group_id', groupId)
    .order('joined_at', { ascending: true });

  if (error) throw error;
  return (data ?? []) as GroupMember[];
}

export async function createGroup(params: {
  name: string;
  description: string;
  imageUrl?: string | null;
  userId: string;
}): Promise<Group> {
  const { data: group, error } = await supabase
    .from('groups')
    .insert({
      name: params.name.trim(),
      description: params.description.trim(),
      image_url: params.imageUrl ?? null,
      created_by: params.userId,
    })
    .select()
    .single();

  if (error) throw error;

  const { error: memberErr } = await supabase.from('group_members').insert({
    group_id: group.id,
    user_id: params.userId,
    role: 'admin',
  });

  if (memberErr) throw memberErr;

  await logActivity({
    groupId: group.id,
    actorId: params.userId,
    actionType: 'group_created',
    entityType: 'group',
    entityId: group.id,
    metadata: { name: group.name },
  });

  return group as Group;
}

export async function createInvitation(groupId: string, userId: string): Promise<string> {
  const { data, error } = await supabase
    .from('invitations')
    .insert({
      group_id: groupId,
      created_by: userId,
    })
    .select('token')
    .single();

  if (error) throw error;
  return data.token as string;
}

export async function joinGroupByToken(token: string): Promise<string> {
  const cleanToken = token.includes('/join/')
    ? token.split('/join/').pop()?.trim() || ''
    : token.trim();

  const { data, error } = await supabase.rpc('join_group_by_invite', {
    invite_token: cleanToken,
  });

  if (error) throw error;
  return data as string;
}

export async function fetchGroupExpenses(groupId: string): Promise<Expense[]> {
  const { data, error } = await supabase
    .from('expenses')
    .select(
      '*, payer:profiles!expenses_paid_by_fkey(*), participants:expense_participants(*, profile:profiles(*))'
    )
    .eq('group_id', groupId)
    .order('expense_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as Expense[];
}

export async function fetchAllUserExpenses(groupIds: string[]): Promise<Expense[]> {
  if (groupIds.length === 0) return [];
  const { data, error } = await supabase
    .from('expenses')
    .select(
      '*, payer:profiles!expenses_paid_by_fkey(*), participants:expense_participants(*, profile:profiles(*))'
    )
    .in('group_id', groupIds)
    .order('expense_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as Expense[];
}

export async function fetchAllUserSettlements(groupIds: string[]): Promise<Settlement[]> {
  if (groupIds.length === 0) return [];
  const { data, error } = await supabase
    .from('settlements')
    .select(
      '*, payer:profiles!settlements_payer_id_fkey(*), receiver:profiles!settlements_receiver_id_fkey(*)'
    )
    .in('group_id', groupIds)
    .order('settled_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as Settlement[];
}

export async function fetchGroupSettlements(groupId: string): Promise<Settlement[]> {
  const { data, error } = await supabase
    .from('settlements')
    .select(
      '*, payer:profiles!settlements_payer_id_fkey(*), receiver:profiles!settlements_receiver_id_fkey(*)'
    )
    .eq('group_id', groupId)
    .order('settled_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as Settlement[];
}

export async function createExpense(params: {
  groupId: string;
  title: string;
  amountPaise: number;
  paidBy: string;
  expenseDate: string;
  category: ExpenseCategory;
  splitMethod: SplitMethod;
  notes: string;
  receiptUrl: string | null;
  createdBy: string;
  allocations: SplitAllocation[];
}): Promise<Expense> {
  const { data: expense, error } = await supabase
    .from('expenses')
    .insert({
      group_id: params.groupId,
      title: params.title.trim(),
      amount_paise: params.amountPaise,
      paid_by: params.paidBy,
      expense_date: params.expenseDate,
      category: params.category,
      split_method: params.splitMethod,
      notes: params.notes.trim(),
      receipt_url: params.receiptUrl,
      created_by: params.createdBy,
    })
    .select()
    .single();

  if (error) throw error;

  const participantRows = params.allocations.map((a) => ({
    expense_id: expense.id,
    user_id: a.userId,
    share_paise: a.sharePaise,
    share_value: a.shareValue,
  }));

  const { error: partErr } = await supabase
    .from('expense_participants')
    .insert(participantRows);

  if (partErr) throw partErr;

  await logActivity({
    groupId: params.groupId,
    actorId: params.createdBy,
    actionType: 'expense_added',
    entityType: 'expense',
    entityId: expense.id,
    metadata: {
      title: expense.title,
      amount_paise: expense.amount_paise,
      category: expense.category,
    },
  });

  return expense as Expense;
}

export async function updateExpense(params: {
  expenseId: string;
  groupId: string;
  title: string;
  amountPaise: number;
  paidBy: string;
  expenseDate: string;
  category: ExpenseCategory;
  splitMethod: SplitMethod;
  notes: string;
  receiptUrl: string | null;
  updatedBy: string;
  allocations: SplitAllocation[];
}): Promise<void> {
  const { error } = await supabase
    .from('expenses')
    .update({
      title: params.title.trim(),
      amount_paise: params.amountPaise,
      paid_by: params.paidBy,
      expense_date: params.expenseDate,
      category: params.category,
      split_method: params.splitMethod,
      notes: params.notes.trim(),
      receipt_url: params.receiptUrl,
    })
    .eq('id', params.expenseId);

  if (error) throw error;

  const { error: delErr } = await supabase
    .from('expense_participants')
    .delete()
    .eq('expense_id', params.expenseId);

  if (delErr) throw delErr;

  const participantRows = params.allocations.map((a) => ({
    expense_id: params.expenseId,
    user_id: a.userId,
    share_paise: a.sharePaise,
    share_value: a.shareValue,
  }));

  const { error: partErr } = await supabase
    .from('expense_participants')
    .insert(participantRows);

  if (partErr) throw partErr;

  await logActivity({
    groupId: params.groupId,
    actorId: params.updatedBy,
    actionType: 'expense_edited',
    entityType: 'expense',
    entityId: params.expenseId,
    metadata: {
      title: params.title.trim(),
      amount_paise: params.amountPaise,
    },
  });
}

export async function deleteExpense(params: {
  expenseId: string;
  groupId: string;
  title: string;
  amountPaise: number;
  deletedBy: string;
}): Promise<void> {
  const { error } = await supabase
    .from('expenses')
    .delete()
    .eq('id', params.expenseId);

  if (error) throw error;

  await logActivity({
    groupId: params.groupId,
    actorId: params.deletedBy,
    actionType: 'expense_deleted',
    entityType: 'expense',
    entityId: params.expenseId,
    metadata: {
      title: params.title,
      amount_paise: params.amountPaise,
    },
  });
}

export async function recordSettlement(params: {
  groupId: string;
  payerId: string;
  receiverId: string;
  amountPaise: number;
  paymentMethod: PaymentMethod;
  reference: string;
  notes: string;
  createdBy: string;
}): Promise<Settlement> {
  const { data, error } = await supabase
    .from('settlements')
    .insert({
      group_id: params.groupId,
      payer_id: params.payerId,
      receiver_id: params.receiverId,
      amount_paise: params.amountPaise,
      payment_method: params.paymentMethod,
      reference: params.reference.trim(),
      notes: params.notes.trim(),
      created_by: params.createdBy,
    })
    .select()
    .single();

  if (error) throw error;

  await logActivity({
    groupId: params.groupId,
    actorId: params.createdBy,
    actionType: 'settlement_recorded',
    entityType: 'settlement',
    entityId: data.id,
    metadata: {
      amount_paise: params.amountPaise,
      payment_method: params.paymentMethod,
      payer_id: params.payerId,
      receiver_id: params.receiverId,
    },
  });

  return data as Settlement;
}

export async function fetchActivityLogs(groupIds: string[]): Promise<ActivityLog[]> {
  if (groupIds.length === 0) return [];
  const { data, error } = await supabase
    .from('activity_logs')
    .select('*, actor:profiles!activity_logs_actor_id_fkey(*)')
    .in('group_id', groupIds)
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) throw error;
  return (data ?? []) as ActivityLog[];
}

export async function logActivity(params: {
  groupId: string;
  actorId: string;
  actionType: ActivityActionType;
  entityType: string;
  entityId: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  await supabase.from('activity_logs').insert({
    group_id: params.groupId,
    actor_id: params.actorId,
    action_type: params.actionType,
    entity_type: params.entityType,
    entity_id: params.entityId,
    metadata: params.metadata ?? {},
  });
}

function compressImageFileToDataUrl(
  file: File,
  maxDimension = 600,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Could not read image file.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadFile(
  bucket: 'avatars' | 'group-images' | 'receipts',
  path: string,
  file: File
): Promise<string> {
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    upsert: true,
  });

  if (error) {
    // Gracefully fall back to a compressed inline data URL when the Supabase Storage bucket doesn't exist yet
    if (/bucket not found|not found|row-level security|policy/i.test(error.message)) {
      return compressImageFileToDataUrl(
        file,
        bucket === 'receipts' ? 900 : 480,
        0.78
      );
    }
    throw error;
  }

  if (bucket === 'receipts') {
    const { data } = await supabase.storage
      .from(bucket)
      .createSignedUrl(path, 60 * 60 * 24 * 365);
    return data?.signedUrl ?? path;
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

export async function deleteGroup(groupId: string): Promise<'deleted' | 'archived'> {
  // First try real hard delete (works once the DELETE RLS policy is added on public.groups).
  // All child tables (group_members, expenses, settlements, invitations, activity_logs) have ON DELETE CASCADE.
  const { data: deletedRows, error: delError } = await supabase
    .from('groups')
    .delete()
    .eq('id', groupId)
    .select('id');

  if (!delError && deletedRows && deletedRows.length > 0) {
    return 'deleted';
  }

  // Fallback when Supabase RLS doesn't have a DELETE policy on public.groups yet:
  // remove expenses/settlements (allowed for members) and archive the group so it disappears immediately.
  const { data: exps } = await supabase
    .from('expenses')
    .select('id')
    .eq('group_id', groupId);

  const expenseIds = (exps ?? []).map((e) => e.id as string);
  if (expenseIds.length > 0) {
    await supabase
      .from('expense_participants')
      .delete()
      .in('expense_id', expenseIds);
  }
  await supabase.from('expenses').delete().eq('group_id', groupId);
  await supabase.from('settlements').delete().eq('group_id', groupId);

  const { error: archiveError } = await supabase
    .from('groups')
    .update({ is_archived: true })
    .eq('id', groupId);

  if (archiveError) {
    throw archiveError;
  }
  return 'archived';
}

export async function updateUserProfile(
  userId: string,
  updates: Partial<Pick<Profile, 'name' | 'avatar_url' | 'upi_id'>>
): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId);
  if (error) throw error;
}
