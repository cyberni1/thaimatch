import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { useT } from './i18n';
import { supabase } from './supabase';
import type { Profile, ProfileUpdate } from './types';

export type Photo = { id: string; path: string; position: number };

type Ctx = {
  ready: boolean;
  session: Session | null;
  profile: Profile | null;
  photos: Photo[];
  verification: 'none' | 'pending' | 'approved' | 'rejected';
  reload: () => Promise<void>;
  update: (patch: ProfileUpdate) => Promise<string | null>;
  signOut: () => Promise<void>;
};

const AuthCtx = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { setLang } = useT();
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [verification, setVerification] = useState<Ctx['verification']>('none');

  const load = useCallback(async (s: Session | null) => {
    if (!s) {
      setProfile(null); setPhotos([]); setVerification('none');
      return;
    }
    const uid = s.user.id;
    const [p, ph, v] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', uid).maybeSingle(),
      supabase.from('photos').select('id,path,position').eq('user_id', uid).order('position'),
      supabase.from('verifications').select('status').eq('user_id', uid).order('created_at', { ascending: false }).limit(1),
    ]);
    const prof = (p.data as Profile | null) ?? null;
    setProfile(prof);
    setPhotos((ph.data as Photo[] | null) ?? []);
    const st = (v.data?.[0]?.status as Ctx['verification'] | undefined) ?? 'none';
    setVerification(prof?.verified ? 'approved' : st);
    if (prof?.ui_lang) setLang(prof.ui_lang);
  }, [setLang]);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive) return;
      setSession(data.session);
      await load(data.session).catch(() => {});
      if (alive) setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      // defer: supabase forbids awaiting other calls inside this callback
      setTimeout(() => { load(s).catch(() => {}); }, 0);
    });
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, [load]);

  const reload = useCallback(() => load(session), [load, session]);

  const update = useCallback(async (patch: ProfileUpdate) => {
    if (!session) return 'not signed in';
    const { error } = await supabase.from('profiles').update(patch).eq('id', session.user.id);
    if (error) return error.message;
    setProfile((p) => (p ? { ...p, ...patch } : p));
    if (patch.ui_lang) setLang(patch.ui_lang);
    return null;
  }, [session, setLang]);

  const signOut = useCallback(async () => { await supabase.auth.signOut(); }, []);

  const value = useMemo(
    () => ({ ready, session, profile, photos, verification, reload, update, signOut }),
    [ready, session, profile, photos, verification, reload, update, signOut],
  );
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth(): Ctx {
  const c = useContext(AuthCtx);
  if (!c) throw new Error('useAuth outside AuthProvider');
  return c;
}
