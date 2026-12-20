import { useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';

/**
 * Subscribes to Supabase Realtime changes for Settlr ledger tables
 * and invokes `onChange` (debounced) whenever any friend adds a bill,
 * records a settlement, or updates group membership.
 */
export function useRealtimeSync(
  onChange: () => void,
  channelKey: string,
  enabled = true
) {
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!enabled) return;

    let timer: number | null = null;
    const trigger = () => {
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        onChangeRef.current();
      }, 300);
    };

    const channel = supabase
      .channel(`settlr-sync-${channelKey}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'expenses' },
        trigger
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'settlements' },
        trigger
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'groups' },
        trigger
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'group_members' },
        trigger
      )
      .subscribe();

    return () => {
      if (timer !== null) window.clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [channelKey, enabled]);
}
