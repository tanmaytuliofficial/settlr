-- SETTLR Initial Database Schema
-- Enables UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. PROFILES
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  upi_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. GROUPS
CREATE TABLE public.groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  image_url TEXT,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. GROUP MEMBERS
CREATE TABLE public.group_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (group_id, user_id)
);

-- 4. INVITATIONS
CREATE TABLE public.invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ,
  max_uses INTEGER,
  uses_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. EXPENSES
CREATE TABLE public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  paid_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  category TEXT NOT NULL CHECK (
    category IN (
      'Food',
      'Travel',
      'Accommodation',
      'Registration',
      'Equipment',
      'Marketing',
      'Shopping',
      'Miscellaneous'
    )
  ),
  split_method TEXT NOT NULL CHECK (
    split_method IN ('equal', 'custom', 'percentage', 'shares')
  ),
  notes TEXT DEFAULT '',
  receipt_url TEXT,
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. EXPENSE PARTICIPANTS
CREATE TABLE public.expense_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_id UUID NOT NULL REFERENCES public.expenses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  share_paise BIGINT NOT NULL CHECK (share_paise >= 0),
  share_value NUMERIC(12, 4),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (expense_id, user_id)
);

-- 7. SETTLEMENTS
CREATE TABLE public.settlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  payer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  receiver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  payment_method TEXT NOT NULL DEFAULT 'UPI' CHECK (
    payment_method IN ('UPI', 'Cash', 'Bank Transfer', 'Card', 'Other')
  ),
  reference TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  settled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (payer_id <> receiver_id)
);

-- 8. ACTIVITY LOGS
CREATE TABLE public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  actor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  action_type TEXT NOT NULL CHECK (
    action_type IN (
      'group_created',
      'member_joined',
      'expense_added',
      'expense_edited',
      'expense_deleted',
      'settlement_recorded'
    )
  ),
  entity_type TEXT NOT NULL,
  entity_id UUID,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- INDEXES
CREATE INDEX idx_group_members_user_id ON public.group_members(user_id);
CREATE INDEX idx_group_members_group_id ON public.group_members(group_id);
CREATE INDEX idx_expenses_group_id ON public.expenses(group_id);
CREATE INDEX idx_expenses_paid_by ON public.expenses(paid_by);
CREATE INDEX idx_expenses_date ON public.expenses(expense_date DESC);
CREATE INDEX idx_expense_participants_expense_id ON public.expense_participants(expense_id);
CREATE INDEX idx_expense_participants_user_id ON public.expense_participants(user_id);
CREATE INDEX idx_settlements_group_id ON public.settlements(group_id);
CREATE INDEX idx_activity_logs_group_id_created ON public.activity_logs(group_id, created_at DESC);
CREATE INDEX idx_invitations_token ON public.invitations(token);

-- UPDATED_AT TRIGGER
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER trg_groups_updated_at
  BEFORE UPDATE ON public.groups
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER trg_expenses_updated_at
  BEFORE UPDATE ON public.expenses
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- AUTO-CREATE PROFILE ON SIGNUP
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, name, email, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.email, ''),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- HELPER: CHECK GROUP MEMBERSHIP
CREATE OR REPLACE FUNCTION public.is_group_member(gid UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.group_members
    WHERE group_id = gid AND user_id = auth.uid()
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- HELPER: JOIN GROUP VIA INVITE TOKEN
CREATE OR REPLACE FUNCTION public.join_group_by_invite(invite_token TEXT)
RETURNS UUID AS $$
DECLARE
  inv RECORD;
BEGIN
  SELECT * INTO inv FROM public.invitations WHERE token = invite_token;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid invitation link';
  END IF;
  IF inv.expires_at IS NOT NULL AND inv.expires_at < NOW() THEN
    RAISE EXCEPTION 'Invitation link has expired';
  END IF;
  IF inv.max_uses IS NOT NULL AND inv.uses_count >= inv.max_uses THEN
    RAISE EXCEPTION 'Invitation link has reached maximum uses';
  END IF;

  INSERT INTO public.group_members (group_id, user_id, role)
  VALUES (inv.group_id, auth.uid(), 'member')
  ON CONFLICT (group_id, user_id) DO NOTHING;

  UPDATE public.invitations SET uses_count = uses_count + 1 WHERE id = inv.id;

  INSERT INTO public.activity_logs (group_id, actor_id, action_type, entity_type, entity_id, metadata)
  VALUES (
    inv.group_id,
    auth.uid(),
    'member_joined',
    'group',
    inv.group_id,
    jsonb_build_object('via', 'invite_link')
  );

  RETURN inv.group_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ENABLE ROW LEVEL SECURITY
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expense_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- PROFILES POLICIES
CREATE POLICY "Profiles are viewable by authenticated users"
  ON public.profiles FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

-- GROUPS POLICIES
CREATE POLICY "Group members can view their groups"
  ON public.groups FOR SELECT TO authenticated
  USING (public.is_group_member(id) OR created_by = auth.uid());

CREATE POLICY "Authenticated users can create groups"
  ON public.groups FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Group members can update their groups"
  ON public.groups FOR UPDATE TO authenticated
  USING (public.is_group_member(id));

-- GROUP MEMBERS POLICIES
CREATE POLICY "Group members can view roster"
  ON public.group_members FOR SELECT TO authenticated
  USING (public.is_group_member(group_id));

CREATE POLICY "Group creator or admins can add members"
  ON public.group_members FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id AND EXISTS (
      SELECT 1 FROM public.groups g WHERE g.id = group_id AND g.created_by = auth.uid()
    )
    OR public.is_group_member(group_id)
  );

-- INVITATIONS POLICIES
CREATE POLICY "Group members can view and create invitations"
  ON public.invitations FOR SELECT TO authenticated
  USING (public.is_group_member(group_id));

CREATE POLICY "Group members can create invitations"
  ON public.invitations FOR INSERT TO authenticated
  WITH CHECK (public.is_group_member(group_id) AND auth.uid() = created_by);

-- EXPENSES POLICIES
CREATE POLICY "Group members can view expenses"
  ON public.expenses FOR SELECT TO authenticated
  USING (public.is_group_member(group_id));

CREATE POLICY "Group members can insert expenses"
  ON public.expenses FOR INSERT TO authenticated
  WITH CHECK (public.is_group_member(group_id) AND auth.uid() = created_by);

CREATE POLICY "Group members can update expenses"
  ON public.expenses FOR UPDATE TO authenticated
  USING (public.is_group_member(group_id));

CREATE POLICY "Group members can delete expenses"
  ON public.expenses FOR DELETE TO authenticated
  USING (public.is_group_member(group_id));

-- EXPENSE PARTICIPANTS POLICIES
CREATE POLICY "Group members can view expense participants"
  ON public.expense_participants FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.expenses e
      WHERE e.id = expense_id AND public.is_group_member(e.group_id)
    )
  );

CREATE POLICY "Group members can manage expense participants"
  ON public.expense_participants FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.expenses e
      WHERE e.id = expense_id AND public.is_group_member(e.group_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.expenses e
      WHERE e.id = expense_id AND public.is_group_member(e.group_id)
    )
  );

-- SETTLEMENTS POLICIES
CREATE POLICY "Group members can view settlements"
  ON public.settlements FOR SELECT TO authenticated
  USING (public.is_group_member(group_id));

CREATE POLICY "Group members can record settlements"
  ON public.settlements FOR INSERT TO authenticated
  WITH CHECK (public.is_group_member(group_id) AND auth.uid() = created_by);

-- ACTIVITY LOGS POLICIES
CREATE POLICY "Group members can view activity logs"
  ON public.activity_logs FOR SELECT TO authenticated
  USING (public.is_group_member(group_id));

CREATE POLICY "Group members can insert activity logs"
  ON public.activity_logs FOR INSERT TO authenticated
  WITH CHECK (public.is_group_member(group_id) AND auth.uid() = actor_id);

-- STORAGE BUCKETS (avatars, group-images, receipts)
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('avatars', 'avatars', true),
  ('group-images', 'group-images', true),
  ('receipts', 'receipts', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Authenticated users can upload avatars"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars');

CREATE POLICY "Public avatars read"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'avatars');

CREATE POLICY "Authenticated users can upload group images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'group-images');

CREATE POLICY "Public group images read"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'group-images');

CREATE POLICY "Authenticated users can upload receipts"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'receipts');

CREATE POLICY "Authenticated users can read receipts"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'receipts');
