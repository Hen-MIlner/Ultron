// AI core. Keys live in server environment variables only, never in the repo.
// Tries Groq first (fast), then DeepSeek if Groq is missing or fails.
const need = process.env.ULTRON_PASSCODE;
const authed = (req: Request) => !need || req.headers.get('x-passcode') === need;

const SYSTEM = 'You are ULTRON, the terse AI core of a defensive cybersecurity console. Plain text only, max 4 short lines. Never claim access to hardware, networks or data you were not given. The Raspberry Pi is not connected yet.';

const providers = () =>
  [
    { name: 'groq', key: process.env.GROQ_API_KEY, url: 'https://api.groq.com/openai/v1/chat/completions', model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile' },
    { name: 'deepseek', key: process.env.DEEPSEEK_API_KEY, url: 'https://api.deepseek.com/chat/completions', model: process.env.DEEPSEEK_MODEL || 'deepseek-chat' },
  ].filter((p) => p.key);

export async function GET(req: Request) {
  const p = providers();
  return Response.json({ ai: p.length > 0, providers: p.map((x) => x.name), auth: !!need, ok: authed(req) });
}

export async function POST(req: Request) {
  if (!authed(req)) return Response.json({ text: 'ACCESS DENIED.' }, { status: 401 });
  const list = providers();
  if (!list.length) return Response.json({ text: 'AI CORE OFFLINE: set GROQ_API_KEY and/or DEEPSEEK_API_KEY on the server.' });
  const { messages } = await req.json();
  const msgs = [{ role: 'system', content: SYSTEM }, ...(messages || []).slice(-10)];
  for (const p of list) {
    try {
      const r = await fetch(p.url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${p.key}` },
        body: JSON.stringify({ model: p.model, max_tokens: 400, messages: msgs }),
      });
      if (!r.ok) continue;
      const j = await r.json();
      const text = j.choices?.[0]?.message?.content;
      if (text) return Response.json({ text, via: p.name });
    } catch {}
  }
  return Response.json({ text: 'AI CORE ERROR: all providers failed.' });
}
