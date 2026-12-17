# ULTRON

Standalone AI + defensive cybersecurity command console. Separate from Sentinel.

- Frontend: Next.js + TypeScript on Vercel
- Raspberry Pi backend (Python): not connected yet (Phase 2+)

## What is real right now

- `[LIVE]` readouts come from your own browser (cores, memory, connection, battery, latency to ULTRON)
- `[LIVE]` threat feed is the public CISA Known Exploited Vulnerabilities catalogue
- `[OFFLINE]` anything that needs the Pi. Nothing is faked.

## Environment variables (Vercel settings, not in the repo)

- `ULTRON_PASSCODE` locks the AI core behind a passcode. Set this FIRST, because the site is public.
- `GROQ_API_KEY` enables the AI core (`hello`). Groq is tried first.
- `DEEPSEEK_API_KEY` is the fallback if Groq is missing or fails. Either key alone also works.

## Controls

Type commands. Backtick, Esc or Ctrl+C (when no text is selected) opens the command list.


## NASA Earth Monitoring

The `/earth` dashboard uses the public NASA Earth Observatory Natural Event Tracker (EONET) v3 API. The server route `/api/earth` retrieves open event records with observations in the last 30 days, supports category filtering, and caches upstream responses for five minutes. This is an informational event feed, not an emergency alert service.

## Unified Intelligence Centre

Open the /intelligence route or type intel in the command console. It aggregates USGS earthquakes, Open-Meteo weather, NIST NVD CVEs, abuse.ch URLhaus indicators and GitHub, Vercel and Supabase status feeds. It links to NASA Worldview, Cloudflare Radar, OpenStreetMap, CISA KEV and NASA FIRMS. NASA FIRMS and UptimeRobot account integrations require optional server-side keys configured in Vercel: NASA_FIRMS_MAP_KEY and UPTIMEROBOT_API_KEY. URLhaus entries are defensive indicators only; do not visit listed URLs.

## API key registry

See [docs/API_KEYS.md](docs/API_KEYS.md) for the central list of API registration links, environment variable names, purposes, and credential-handling rules. Never commit actual API keys or tokens.
