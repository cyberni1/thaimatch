// Official "Sign in with Google" button (web only). Login runs on thaimatch.app via ID token,
// so Google shows our domain instead of the Supabase project URL.
import { useEffect, useRef } from 'react';
import { View } from 'react-native';

import { supabase } from '@/lib/supabase';

type GoogleId = {
  initialize: (o: Record<string, unknown>) => void;
  renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
};
type GoogleWindow = Window & { google?: { accounts?: { id?: GoogleId } } };

const CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID;
const SRC = 'https://accounts.google.com/gsi/client';

function loadGis(): Promise<GoogleId> {
  const w = window as GoogleWindow;
  if (w.google?.accounts?.id) return Promise.resolve(w.google.accounts.id);
  return new Promise((resolve, reject) => {
    let tag = document.querySelector<HTMLScriptElement>(`script[src="${SRC}"]`);
    if (!tag) {
      tag = document.createElement('script');
      tag.src = SRC; tag.async = true;
      document.head.appendChild(tag);
    }
    tag.addEventListener('load', () => (w.google?.accounts?.id ? resolve(w.google.accounts.id) : reject(new Error('gis'))));
    tag.addEventListener('error', () => reject(new Error('gis')));
  });
}

async function sha256Hex(s: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function GoogleWebButton({ lang, onError }: { lang: 'th' | 'en'; onError: (msg: string) => void }) {
  const box = useRef<unknown>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!CLIENT_ID) throw new Error('Google client id missing');
      const gid = await loadGis();
      const raw = crypto.randomUUID();
      const hashed = await sha256Hex(raw);
      const el = box.current as unknown as HTMLElement | null;
      if (!alive || !el) return;
      gid.initialize({
        client_id: CLIENT_ID,
        nonce: hashed,
        ux_mode: 'popup',
        use_fedcm_for_prompt: true,
        callback: async (r: { credential?: string }) => {
          if (!r.credential) { onError('Google'); return; }
          const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token: r.credential, nonce: raw });
          if (error) onError(error.message);
        },
      });
      el.innerHTML = '';
      gid.renderButton(el, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', locale: lang, width: Math.min(el.offsetWidth || 320, 400) });
    })().catch((e: unknown) => { if (alive) onError(e instanceof Error ? e.message : 'Google'); });
    return () => { alive = false; };
  }, [lang, onError]);

  return <View ref={box as never} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }} />;
}
