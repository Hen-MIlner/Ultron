# ULTRON

Standalone AI + defensive cybersecurity command console. Separate from Sentinel.

- Frontend: Next.js + TypeScript on Vercel
- Raspberry Pi backend (Python): not connected yet (Phase 2+)

## What is real right now

- `[LIVE]` readouts come from your own browser (cores, memory, connection, battery, latency to ULTRON)
- `[LIVE]` threat feed is the public CISA Known Exploited Vulnerabilities catalogue
- `[OFFLINE]` anything that needs the Pi. Nothing is faked.

## Environment variables (Vercel settings, not in the repo)

- `ANTHROPIC_API_KEY` enables the AI core (`hello`)
- `ULTRON_PASSCODE` locks the AI core behind a passcode. Set this BEFORE the API key, because the site is public.

## Controls

Type commands. Backtick, Esc or Ctrl+C (when no text is selected) opens the command list.
