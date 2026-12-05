// Translates a chat message into Thai and English and stores both on the row.
// Inactive (returns skipped) until the ANTHROPIC_API_KEY secret is set.
import Anthropic from 'npm:@anthropic-ai/sdk@1.17.0';

import { admin, caller, cors, hasClaudeKey, json } from '../_shared/util.ts';

const SYSTEM = `You translate messages from a dating app chat between Thai and English speakers.
Return the message in natural Thai ("th") and natural English ("en"). The field in the message's own language must be the original text, unchanged.
Keep the tone, warmth, slang level, emojis and names. Do not add, explain or censor anything. For Thai, match the speaker's politeness particles (ค่ะ/ครับ/นะ) to the original.
If the message is in another language, translate it into both. "source" is the original language: "th", "en" or "other".`;

const SCHEMA = {
  type: 'object',
  properties: {
    source: { type: 'string', enum: ['th', 'en', 'other'] },
    th: { type: 'string' },
    en: { type: 'string' },
  },
  required: ['source', 'th', 'en'],
  additionalProperties: false,
} as const;

type Out = { source: 'th' | 'en' | 'other'; th: string; en: string };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const c = await caller(req);
  if (!c) return json({ error: 'unauthorized' }, 401);
  if (!hasClaudeKey()) return json({ skipped: 'no_key' });

  const { message_id } = await req.json().catch(() => ({}));
  if (typeof message_id !== 'string') return json({ error: 'message_id required' }, 400);

  // RLS: returns the row only if the caller is a participant of the match
  const { data: msg } = await c.db.from('messages').select('id, body, translations').eq('id', message_id).maybeSingle();
  if (!msg) return json({ error: 'not found' }, 404);
  if (msg.translations?.th && msg.translations?.en) return json({ ok: true, cached: true });

  const client = new Anthropic();
  try {
    // cheapest current model; thinking off, translation needs no reasoning
    const res = await client.messages.create({
      model: 'claude-haiku-5-5',
      max_tokens: 4000,
      thinking: { type: 'disabled' },
      output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
      system: SYSTEM,
      messages: [{ role: 'user', content: msg.body }],
    });
    if (res.stop_reason === 'refusal') return json({ skipped: 'refusal' });
    const text = res.content.find((b) => b.type === 'text');
    if (!text || text.type !== 'text') return json({ skipped: 'empty' });
    const out = JSON.parse(text.text) as Out;
    if (!out.th || !out.en) return json({ skipped: 'empty' });

    const { error } = await admin().from('messages')
      .update({ translations: { th: out.th, en: out.en }, lang: out.source === 'other' ? null : out.source })
      .eq('id', message_id);
    if (error) return json({ error: error.message }, 500);
    return json({ ok: true });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: 'rate_limited' }, 429);
    if (e instanceof Anthropic.APIError) { console.error('claude error', e.status, e.message); return json({ error: `claude ${e.status}` }, 502); }
    if (e instanceof SyntaxError) return json({ skipped: 'bad_json' });
    throw e;
  }
});
