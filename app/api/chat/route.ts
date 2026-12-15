import { timingSafeEqual } from 'node:crypto';

export const runtime = 'nodejs';

const MAX_BODY_BYTES = 16 * 1024;
const MAX_MESSAGES = 10;
const MAX_MESSAGE_CHARS = 2_000;

function hasValidPasscode(req: Request): boolean {
  const configured = process.env.ULTRON_PASSCODE;
  const supplied = req.headers.get('x-passcode') ?? '';

  if (!configured || !supplied) return false;

  const expected = Buffer.from(configured);
  const actual = Buffer.from(supplied);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export async function GET(req: Request) {
  return json({
    ai: Boolean(process.env.ANTHROPIC_API_KEY),
    // Authentication is always required. If no passcode is configured,
    // access stays locked until the owner sets ULTRON_PASSCODE in Vercel.
    auth: true,
    ok: hasValidPasscode(req),
  });
}

export async function POST(req: Request) {
  if (!process.env.ULTRON_PASSCODE) {
    return json({ text: 'ULTRON is locked: configure ULTRON_PASSCODE in the server environment.' }, 503);
  }

  if (!hasValidPasscode(req)) {
    return json({ text: 'ACCESS DENIED.' }, 401);
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return json({ text: 'AI CORE OFFLINE: the server AI key is not configured.' }, 503);
  }

  const declaredLength = Number(req.headers.get('content-length') ?? 0);
  if (declaredLength > MAX_BODY_BYTES) {
    return json({ text: 'Request is too large.' }, 413);
  }

  let rawBody: string;
  try {
    rawBody = await req.text();
  } catch {
    return json({ text: 'Could not read request.' }, 400);
  }

  if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
    return json({ text: 'Request is too large.' }, 413);
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return json({ text: 'Invalid JSON request.' }, 400);
  }

  const candidate = (body as { messages?: unknown } | null)?.messages;
  if (!Array.isArray(candidate) || candidate.length < 1 || candidate.length > MAX_MESSAGES) {
    return json({ text: 'Messages must contain between 1 and 10 entries.' }, 400);
  }

  const messages: Array<{ role: 'user' | 'assistant'; content: string }> = [];
  for (const item of candidate) {
    if (
      !item ||
      typeof item !== 'object' ||
      !('role' in item) ||
      !('content' in item) ||
      !['user', 'assistant'].includes(String(item.role)) ||
      typeof item.content !== 'string' ||
      item.content.trim().length === 0 ||
      item.content.length > MAX_MESSAGE_CHARS
    ) {
      return json({ text: 'A message has an invalid role or content.' }, 400);
    }

    messages.push({
      role: item.role as 'user' | 'assistant',
      content: item.content.trim(),
    });
  }

  if (messages[messages.length - 1]?.role !== 'user') {
    return json({ text: 'The final message must be from the user.' }, 400);
  }

  try {
    const upstream = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5',
        max_tokens: 400,
        system:
          'You are ULTRON, a concise defensive cybersecurity assistant. ' +
          'Help users secure systems they own or are authorised to assess. ' +
          'Prioritise safe configuration, monitoring, detection and remediation. ' +
          'Do not provide instructions for breaking into systems, evading detection, ' +
          'stealing credentials, deploying malware or disrupting services. ' +
          'Never claim access to hardware, networks or data that was not supplied. ' +
          'The Raspberry Pi is not connected unless the request explicitly includes live Pi telemetry.',
        messages,
      }),
      signal: AbortSignal.timeout(25_000),
      cache: 'no-store',
    });

    if (!upstream.ok) {
      return json({ text: 'AI CORE ERROR: the provider request failed. Try again later.' }, 502);
    }

    const result = await upstream.json();
    const text = Array.isArray(result?.content)
      ? result.content
          .filter((part: { type?: string; text?: string }) => part?.type === 'text' && typeof part.text === 'string')
          .map((part: { text: string }) => part.text)
          .join('\n')
          .slice(0, 4_000)
      : '';

    return json({ text: text || 'AI CORE ERROR: the provider returned no text.' });
  } catch {
    return json({ text: 'AI CORE UNREACHABLE: request timed out or could not connect.' }, 502);
  }
}
