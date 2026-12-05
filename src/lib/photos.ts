import { useEffect, useState } from 'react';

import { supabase } from './supabase';

const cache = new Map<string, { url: string; exp: number }>();
const TTL = 3600;

// private bucket -> short-lived signed URLs, cached
export async function signedUrls(paths: string[]): Promise<Record<string, string>> {
  const now = Date.now();
  const out: Record<string, string> = {};
  const missing: string[] = [];
  for (const p of paths) {
    const c = cache.get(p);
    if (c && c.exp > now) out[p] = c.url;
    else missing.push(p);
  }
  if (missing.length) {
    const { data } = await supabase.storage.from('photos').createSignedUrls(missing, TTL);
    for (const d of data ?? []) {
      if (d.signedUrl && d.path) {
        cache.set(d.path, { url: d.signedUrl, exp: now + (TTL - 60) * 1000 });
        out[d.path] = d.signedUrl;
      }
    }
  }
  return out;
}

export function useSignedUrls(paths: string[]): Record<string, string> {
  const key = paths.join('|');
  const [urls, setUrls] = useState<Record<string, string>>({});
  useEffect(() => {
    let alive = true;
    const list = key ? key.split('|') : [];
    if (!list.length) { setUrls({}); return; }
    signedUrls(list).then((u) => { if (alive) setUrls(u); }).catch(() => {});
    return () => { alive = false; };
  }, [key]);
  return urls;
}

// upload a local image uri into <uid>/<random>.jpg
export async function uploadImage(bucket: 'photos' | 'selfies', uid: string, uri: string): Promise<string> {
  const res = await fetch(uri);
  const buf = await res.arrayBuffer();
  const path = `${uid}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await supabase.storage.from(bucket).upload(path, buf, { contentType: 'image/jpeg', upsert: false });
  if (error) throw error;
  return path;
}
