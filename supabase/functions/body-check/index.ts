// Know your stats (Premium, plus one free check per member). Called by the app with the member's login and 1–4 progress photos
// (JPEG, base64; for a video the app sends still frames). Claude estimates a body-fat range and
// gives nutrition and training tips; the cleaned result is saved to public.body_checks.
//   POST { images: [base64 JPEG, ...] } → { check: { id, created_at, result } }
// What changed (Premium only): Claude compares the first and latest photo of one pose.
//   POST { mode: 'compare', pose, thenDate, nowDate, workouts, images: [then, now] } → { check }
//
// SWITCHED OFF until the ANTHROPIC_API_KEY secret is set (no key = "coming soon", nothing billed).
// Secrets: ANTHROPIC_API_KEY. SUPABASE_URL / _ANON_KEY / _SERVICE_ROLE_KEY are provided automatically.
// Before deploying: npm run functions:sync (copies src/lib/bodyCheck.js into _shared/lib).
// Deploy: npx supabase functions deploy body-check --project-ref <ref>
import { createClient } from 'npm:@supabase/supabase-js@2';
import Anthropic from 'npm:@anthropic-ai/sdk';
import { COMPARE_PROMPT, COMPARE_SCHEMA, MAX_IMAGES, MAX_IMAGE_BYTES, MODEL, RESULT_SCHEMA, SYSTEM_PROMPT, accessProblem, checkProblem, cleanCompare, cleanResult, compareNote, compareProblem, isCompare, memberNote } from '../_shared/lib/bodyCheck.js';

const KEY = Deno.env.get('ANTHROPIC_API_KEY');
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const isJpeg = (b64: string) => b64.startsWith('/9j/'); // JPEG files start with FF D8 FF
const bytesOf = (b64: string) => Math.floor((b64.length * 3) / 4);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply({ error: 'POST only' }, 405);
  if (!KEY) return reply({ error: 'Know your stats is coming soon.' }, 503);

  const asMember = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const { data: { user } } = await asMember.auth.getUser();
  if (!user) return reply({ error: 'Log in first.' }, 401);

  // Premium (or admin), or the member's one free check.
  const [{ data: premium }, { data: isAdmin }, { data: trial }] = await Promise.all([
    asMember.rpc('is_premium'),
    asMember.rpc('is_admin'),
    admin.from('body_check_trials').select('user_id').eq('user_id', user.id).maybeSingle(),
  ]);
  const paid = premium === true || isAdmin === true;
  const body = await req.json().catch(() => ({}));
  const comparing = body.mode === 'compare';
  const denied = comparing ? '' : accessProblem({ premium: paid, freeUsed: Boolean(trial) });
  if (denied) return reply({ error: denied }, 403);

  const images: string[] = Array.isArray(body.images) ? body.images.filter((x: unknown) => typeof x === 'string') : [];
  if (images.some((b64) => !isJpeg(b64) || bytesOf(b64) > MAX_IMAGE_BYTES)) return reply({ error: 'Those photos could not be read. Try again.' }, 400);

  // The member's details (age, height, weight, goals) and their recent checks and comparisons.
  const [{ data: profileRow }, { data: rows }] = await Promise.all([
    admin.from('profiles').select('data').eq('user_id', user.id).maybeSingle(),
    admin.from('body_checks').select('created_at, result').eq('user_id', user.id).order('created_at', { ascending: false }).limit(40),
  ]);
  const profile = profileRow?.data ?? {};
  if (comparing) return compare(user.id, profile, body, images, paid, (rows ?? []).filter((r) => isCompare(r.result)).map((r) => r.created_at));
  const recent = (rows ?? []).filter((r) => !isCompare(r.result)).slice(0, 10);
  const problem = checkProblem({ age: profile.age, imageCount: images.length, recent: recent.map((r) => r.created_at) });
  if (problem) return reply({ error: problem }, 400);

  const last = recent.find((r) => r.result?.usable);
  const previous = last ? { ...last.result, date: String(last.created_at).slice(0, 10) } : null;

  try {
    const client = new Anthropic({ apiKey: KEY });
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 4000,
      system: SYSTEM_PROMPT,
      messages: [{
        role: 'user',
        content: [
          ...images.slice(0, MAX_IMAGES).map((data) => ({ type: 'image' as const, source: { type: 'base64' as const, media_type: 'image/jpeg' as const, data } })),
          { type: 'text' as const, text: memberNote(profile, previous) },
        ],
      }],
      output_config: { format: { type: 'json_schema', schema: RESULT_SCHEMA } },
    });
    if (response.stop_reason === 'refusal') return reply({ error: 'The check could not be done with these photos. Try different ones.' }, 422);
    const textBlock = response.content.find((b) => b.type === 'text');
    const raw = textBlock && 'text' in textBlock ? JSON.parse(textBlock.text) : null;
    const result = cleanResult(raw, profile);

    // Unusable photos don't use up one of the month's checks.
    if (!result.usable) return reply({ check: { id: null, created_at: new Date().toISOString(), result } });
    const { data: saved, error } = await admin.from('body_checks').insert({ user_id: user.id, result }).select('id, created_at, result').single();
    if (error) throw new Error(error.message);
    if (!paid) await admin.from('body_check_trials').insert({ user_id: user.id });
    return reply({ check: saved });
  } catch (e) {
    console.error('body-check failed', e);
    return reply({ error: 'The check did not work this time. Try again in a few minutes.' }, 502);
  }
});

// What changed between the first and latest photo of one pose (Premium). Unusable pairs aren't saved.
async function compare(userId: string, profile: Record<string, unknown>, body: Record<string, unknown>, images: string[], paid: boolean, recent: string[]) {
  const problem = compareProblem({ age: profile.age, premium: paid, recent });
  if (problem) return reply({ error: problem }, paid ? 400 : 403);
  const iso = /^\d{4}-\d{2}-\d{2}$/;
  const pose = ['front', 'side', 'back'].includes(String(body.pose)) ? String(body.pose) : '';
  const thenDate = String(body.thenDate ?? '');
  const nowDate = String(body.nowDate ?? '');
  if (images.length !== 2 || !pose || !iso.test(thenDate) || !iso.test(nowDate) || thenDate >= nowDate) return reply({ error: 'Pick two photos from different days.' }, 400);
  const days = Math.round((Date.parse(nowDate) - Date.parse(thenDate)) / 86_400_000);
  const workouts = Math.max(0, Math.min(500, Math.round(Number(body.workouts) || 0)));

  try {
    const client = new Anthropic({ apiKey: KEY });
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 1500,
      system: COMPARE_PROMPT,
      messages: [{
        role: 'user',
        content: [
          { type: 'text' as const, text: `FIRST photo (${thenDate}):` },
          { type: 'image' as const, source: { type: 'base64' as const, media_type: 'image/jpeg' as const, data: images[0] } },
          { type: 'text' as const, text: `LATEST photo (${nowDate}):` },
          { type: 'image' as const, source: { type: 'base64' as const, media_type: 'image/jpeg' as const, data: images[1] } },
          { type: 'text' as const, text: compareNote({ pose, days, workouts }) },
        ],
      }],
      output_config: { format: { type: 'json_schema', schema: COMPARE_SCHEMA } },
    });
    if (response.stop_reason === 'refusal') return reply({ error: 'These photos could not be compared. Try another pose.' }, 422);
    const textBlock = response.content.find((b) => b.type === 'text');
    const raw = textBlock && 'text' in textBlock ? JSON.parse(textBlock.text) : null;
    const result = cleanCompare(raw, { pose, thenDate, nowDate });
    if (!result.usable) return reply({ check: { id: null, created_at: new Date().toISOString(), result } });
    const { data: saved, error } = await admin.from('body_checks').insert({ user_id: userId, result }).select('id, created_at, result').single();
    if (error) throw new Error(error.message);
    return reply({ check: saved });
  } catch (e) {
    console.error('compare failed', e);
    return reply({ error: 'That did not work this time. Try again in a few minutes.' }, 502);
  }
}
