-- Allow group members / creators to permanently delete a group.
-- All child records (group_members, expenses, expense_participants, settlements,
-- invitations, activity_logs) already use ON DELETE CASCADE.

CREATE POLICY "Group members can delete their groups"
  ON public.groups FOR DELETE TO authenticated
  USING (public.is_group_member(id) OR created_by = auth.uid());
