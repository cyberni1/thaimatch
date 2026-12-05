// Daily job (pg_cron): deletes verification selfies older than 30 days.
// Only the result (status) is kept, as promised in the consent text.
import { admin, json } from '../_shared/util.ts';

Deno.serve(async (req) => {
  const secret = Deno.env.get('CRON_SECRET');
  if (!secret || req.headers.get('x-cron-secret') !== secret) return json({ error: 'forbidden' }, 403);
  const db = admin();
  const cutoff = new Date(Date.now() - 30 * 86400000).toISOString();
  const { data } = await db.from('verifications').select('id, selfie_path')
    .lt('created_at', cutoff).neq('selfie_path', '').limit(500);
  const rows = data ?? [];
  if (rows.length) {
    await db.storage.from('selfies').remove(rows.map((r) => r.selfie_path));
    await db.from('verifications').update({ selfie_path: '' }).in('id', rows.map((r) => r.id));
  }
  return json({ deleted: rows.length });
});
