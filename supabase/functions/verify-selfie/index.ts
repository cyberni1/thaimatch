// Checks the caller's latest pending selfie: a live photo of a real person,
// doing the requested pose, who looks like the person in the profile photos.
// Clear pass -> verified. Clear fail -> rejected. Anything unsure stays pending
// for a human moderator. Inactive (stays pending) without ANTHROPIC_API_KEY.
import Anthropic from 'npm:@anthropic-ai/sdk@1.17.0';
import { encodeBase64 } from 'jsr:@std/encoding@1/base64';

import { admin, caller, cors, hasClaudeKey, json } from '../_shared/util.ts';

// same order as the poses shown in the app (index stored in verifications.pose)
const POSES = ['thumbs up', 'peace sign (V with two fingers)', 'hand touching the cheek', 'pointing at the camera'];

const SCHEMA = {
  type: 'object',
  properties: {
    live_person: { type: 'boolean' },
    pose_matches: { type: 'boolean' },
    same_person: { type: 'string', enum: ['yes', 'no', 'unsure'] },
    reason: { type: 'string' },
  },
  required: ['live_person', 'pose_matches', 'same_person', 'reason'],
  additionalProperties: false,
} as const;

type Out = { live_person: boolean; pose_matches: boolean; same_person: 'yes' | 'no' | 'unsure'; reason: string };

async function image(db: ReturnType<typeof admin>, bucket: string, path: string) {
  const { data } = await db.storage.from(bucket).download(path);
  if (!data) return null;
  const type: 'image/png' | 'image/jpeg' = data.type === 'image/png' ? 'image/png' : 'image/jpeg';
  return { type: 'image' as const, source: { type: 'base64' as const, media_type: type, data: encodeBase64(new Uint8Array(await data.arrayBuffer())) } };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const c = await caller(req);
  if (!c) return json({ error: 'unauthorized' }, 401);
  const uid = c.user.id;
  const db = admin();

  const { data: v } = await db.from('verifications').select('id, pose, selfie_path')
    .eq('user_id', uid).eq('status', 'pending').order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (!v) return json({ error: 'no pending verification' }, 404);
  if (!v.selfie_path.startsWith(`${uid}/`)) return json({ error: 'bad path' }, 400);
  if (!hasClaudeKey()) return json({ status: 'pending', skipped: 'no_key' });

  const pose = POSES[Number(v.pose)] ?? POSES[0];
  const selfie = await image(db, 'selfies', v.selfie_path);
  const { data: ph } = await db.from('photos').select('path').eq('user_id', uid).order('position').limit(2);
  const profile = (await Promise.all((ph ?? []).map((p) => image(db, 'photos', p.path)))).filter((x) => x !== null);
  if (!selfie) return json({ error: 'selfie missing' }, 400);

  const client = new Anthropic();
  let out: Out;
  try {
    const res = await client.beta.messages.create({
      model: 'claude-opus-5-5',
      max_tokens: 2000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
      system: 'You check selfies for a dating app\'s profile verification. Be strict: only answer "yes" for same_person when the face clearly matches. Screenshots, photos of screens or prints are not live_person.',
      messages: [{
        role: 'user',
        content: [
          { type: 'text', text: `Image 1 is the verification selfie. The user was asked to do this pose: ${pose}.` },
          selfie,
          ...(profile.length ? [{ type: 'text' as const, text: 'The following images are the user\'s profile photos.' }, ...profile] : []),
          { type: 'text', text: profile.length ? 'Is image 1 a live photo of a real person doing the pose, and is it the same person as in the profile photos?' : 'Is image 1 a live photo of a real person doing the pose? There are no profile photos, so answer same_person "unsure".' },
        ],
      }],
    });
    if (res.stop_reason === 'refusal') return json({ status: 'pending' });
    const text = res.content.find((b) => b.type === 'text');
    if (!text || text.type !== 'text') return json({ status: 'pending' });
    out = JSON.parse(text.text) as Out;
  } catch (e) {
    if (e instanceof Anthropic.APIError || e instanceof SyntaxError) return json({ status: 'pending' });
    throw e;
  }

  const status = out.live_person && out.pose_matches && out.same_person === 'yes' ? 'approved'
    : !out.live_person || !out.pose_matches || out.same_person === 'no' ? 'rejected' : 'pending';
  await db.from('verifications').update({ status, score: status === 'approved' ? 1 : status === 'rejected' ? 0 : 0.5 }).eq('id', v.id);
  if (status === 'approved') await db.from('profiles').update({ verified: true }).eq('id', uid);
  return json({ status, reason: out.reason });
});
