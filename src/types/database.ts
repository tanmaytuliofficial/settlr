export type SplitMethod = 'equal' | 'custom' | 'percentage' | 'shares';

export type ExpenseCategory =
  | 'Food'
  | 'Travel'
  | 'Accommodation'
  | 'Registration'
  | 'Equipment'
  | 'Marketing'
  | 'Shopping'
  | 'Miscellaneous';

export type PaymentMethod = 'UPI' | 'Cash' | 'Bank Transfer' | 'Card' | 'Other';

export type ActivityActionType =
  | 'group_created'
  | 'member_joined'
  | 'expense_added'
  | 'expense_edited'
  | 'expense_deleted'
  | 'settlement_recorded';

export interface Profile {
  id: string;
  name?: string;
  full_name?: string;
  email: string;
  avatar_url: string | null;
  upi_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Group {
  id: string;
  name: string;
  description: string;
  image_url: string | null;
  is_archived: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface GroupMember {
  id: string;
  group_id: string;
  user_id: string;
  role: 'admin' | 'member';
  joined_at: string;
  profile?: Profile;
}

export interface Invitation {
  id: string;
  group_id: string;
  token: string;
  created_by: string;
  expires_at: string | null;
  max_uses: number | null;
  uses_count: number;
  created_at: string;
}

export interface ExpenseParticipant {
  id?: string;
  expense_id?: string;
  user_id: string;
  share_paise: number;
  share_value?: number | null;
  profile?: Profile;
}

export interface Expense {
  id: string;
  group_id: string;
  title: string;
  amount_paise: number;
  paid_by: string;
  expense_date: string;
  category: ExpenseCategory;
  split_method: SplitMethod;
  notes: string;
  receipt_url: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  payer?: Profile;
  participants?: ExpenseParticipant[];
}

export interface Settlement {
  id: string;
  group_id: string;
  payer_id: string;
  receiver_id: string;
  amount_paise: number;
  payment_method: PaymentMethod;
  reference: string;
  notes: string;
  settled_at: string;
  created_by: string;
  created_at: string;
  payer?: Profile;
  receiver?: Profile;
}

export interface ActivityLog {
  id: string;
  group_id: string;
  actor_id: string;
  action_type: ActivityActionType;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  actor?: Profile;
}

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Food',
  'Travel',
  'Accommodation',
  'Registration',
  'Equipment',
  'Marketing',
  'Shopping',
  'Miscellaneous',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'UPI',
  'Cash',
  'Bank Transfer',
  'Card',
  'Other',
];
