import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import type { Database } from '@/integrations/supabase/types';
export type Detention = Database['public']['Tables']['detentions']['Row'];
export type DetentionType = Database['public']['Tables']['detention_types']['Row'];
export type DetentionLink = Database['public']['Tables']['detention_behaviours']['Row'];
export type DetentionInput = Pick<Detention, 'type_id' | 'scheduled_date' | 'scheduled_time' | 'location' | 'length_minutes' | 'note'>;
interface Value {
  detentions: Detention[]; types: DetentionType[]; links: DetentionLink[]; loading: boolean;
  reload: () => Promise<void>;
  award: (pupilIds: string[], input: DetentionInput) => Promise<Detention[]>;
  edit: (ids: string[], input: Partial<DetentionInput & Pick<Detention, 'status'>>) => Promise<void>;
  remove: (id: string) => Promise<void>;
  upscale: (id: string) => Promise<void>;
  saveType: (input: Omit<DetentionType, 'id'> & { id?: string }) => Promise<void>;
  removeType: (id: string) => Promise<void>;
  saveLink: (input: DetentionLink) => Promise<void>;
}
const Context = createContext<Value | null>(null);
export function DetentionsProvider({ children }: { children: ReactNode }) {
  const { currentStaff } = useAuth();
  const [detentions, setDetentions] = useState<Detention[]>([]);
  const [types, setTypes] = useState<DetentionType[]>([]);
  const [links, setLinks] = useState<DetentionLink[]>([]);
  const [loading, setLoading] = useState(false);
  const reload = useCallback(async () => {
    if (!currentStaff) return;
    setLoading(true);
    try {
      const [a,b,c] = await Promise.all([supabase.from('detentions').select('*').order('created_at', { ascending: false }), supabase.from('detention_types').select('*').order('length_minutes'), supabase.from('detention_behaviours').select('*')]);
      if (a.error || b.error || c.error) throw a.error ?? b.error ?? c.error;
      setDetentions(a.data ?? []); setTypes(b.data ?? []); setLinks(c.data ?? []);
    } finally { setLoading(false); }
  }, [currentStaff]);
  useEffect(() => {
    if (!currentStaff) { setDetentions([]); setTypes([]); setLinks([]); return; }
    void reload().catch(() => toast.error('Detentions could not be loaded.'));
  }, [currentStaff, reload]);
  const check = (error: { message: string } | null) => { if (error) { toast.error(error.message); throw error; } };
  const award: Value['award'] = async (pupilIds, input) => {
    if (!currentStaff) throw new Error('Sign in first.');
    const result = await supabase.from('detentions').insert([...new Set(pupilIds)].map(pupil_id => ({ ...input, pupil_id, teacher_user_id: currentStaff.userId, teacher_name: `${currentStaff.title} ${currentStaff.displayName}`.trim() }))).select();
    check(result.error); await reload(); toast.success('Detention awarded'); return result.data ?? [];
  };
  const edit: Value['edit'] = async (ids,input) => { const r = await supabase.from('detentions').update(input).in('id',ids).select('id'); check(r.error); if (r.data?.length !== ids.length) throw new Error('Some detentions could not be edited.'); await reload(); };
  const remove = async (id: string) => { const r = await supabase.from('detentions').delete().eq('id',id).select('id'); check(r.error); if (!r.data?.length) throw new Error('Detention could not be removed.'); await reload(); };
  const upscale = async (id: string) => { const r = await supabase.rpc('upscale_detention', { source_id: id }); check(r.error); await reload(); toast.success('Detention upscaled'); };
  const saveType: Value['saveType'] = async input => { const r = await supabase.from('detention_types').upsert(input).select('id'); check(r.error); if (!r.data?.length) throw new Error('Type could not be saved.'); await reload(); toast.success('Detention type saved'); };
  const removeType = async (id: string) => { const r = await supabase.from('detention_types').delete().eq('id',id); check(r.error); await reload(); };
  const saveLink: Value['saveLink'] = async input => { const r = await supabase.from('detention_behaviours').upsert(input); check(r.error); await reload(); };
  return <Context.Provider value={{ detentions, types, links, loading, reload, award, edit, remove, upscale, saveType, removeType, saveLink }}>{children}</Context.Provider>;
}
export function useDetentions() { const value = useContext(Context); if (!value) throw new Error('DetentionsProvider missing'); return value; }
