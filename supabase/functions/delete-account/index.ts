// Deletes the caller's account: storage files first, then the auth user
// (profiles, photos, matches, messages, notes cascade in the database).
import { admin, caller, cors, json } from '../_shared/util.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const c = await caller(req);
  if (!c) return json({ error: 'unauthorized' }, 401);
  const uid = c.user.id;
  const db = admin();

  for (const bucket of ['photos', 'selfies']) {
    const { data } = await db.storage.from(bucket).list(uid, { limit: 1000 });
    const paths = (data ?? []).map((f) => `${uid}/${f.name}`);
    if (paths.length) await db.storage.from(bucket).remove(paths);
  }
  const { error } = await db.auth.admin.deleteUser(uid);
  if (error) return json({ error: error.message }, 500);
  return json({ ok: true });
});
