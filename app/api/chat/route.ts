// AI core. Keys live in server environment variables only, never in the repo.
const need = process.env.ULTRON_PASSCODE;
const authed = (req: Request) => !need || req.headers.get('x-passcode') === need;

export async function GET(req: Request) {
  return Response.json({ ai: !!process.env.ANTHROPIC_API_KEY, auth: !!need, ok: authed(req) });
}

export async function POST(req: Request) {
  if (!authed(req)) return Response.json({ text: 'ACCESS DENIED.' }, { status: 401 });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return Response.json({ text: 'AI CORE OFFLINE: no ANTHROPIC_API_KEY set on the server.' });
  const { messages } = await req.json();
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: 'claude-sonnet-5-5',
      max_tokens: 400,
      system: 'You are ULTRON, the terse AI core of a defensive cybersecurity console. Plain text only, max 4 short lines. Never claim access to hardware, networks or data you were not given. The Raspberry Pi is not connected yet.',
      messages: (messages || []).slice(-10),
    }),
  });
  const j = await r.json();
  return Response.json({ text: j.content?.[0]?.text ?? 'AI CORE ERROR.' });
}
