# ULTRON API Key Registry

Central reference for ULTRON's external services. This file records where to obtain credentials and how each integration is intended to be used.

> **Security:** Never put real API keys, access tokens, passwords, or passcodes in this file, the README, frontend code, or Git history. Store secrets in Vercel Environment Variables and read them only from server-side code. If a credential is exposed, revoke or rotate it.

## AI core

| Service | Environment variable | Get a key | Purpose |
|---|---|---|---|
| DeepSeek | `DEEPSEEK_API_KEY` | https://platform.deepseek.com/api_keys | Optional AI provider / fallback. |
| Groq | `GROQ_API_KEY` | https://console.groq.com/keys | AI provider currently documented by the project README. |

## NASA and Earth monitoring

| Service | Environment variable | Get access | Purpose |
|---|---|---|---|
| NASA Open APIs | `NASA_API_KEY` | https://api.nasa.gov/ | NASA API access for supported NASA datasets. |
| NASA FIRMS | `NASA_FIRMS_MAP_KEY` | https://firms.modaps.eosdis.nasa.gov/api/map_key/ | Satellite fire and thermal-anomaly data. |
| NASA EONET | None required for public API | https://eonet.gsfc.nasa.gov/ | Natural-event data such as storms, wildfires and earthquakes. |

## Defensive cybersecurity intelligence

| Service | Environment variable | Get access | Purpose |
|---|---|---|---|
| CISA KEV | None required for public catalogue | https://www.cisa.gov/known-exploited-vulnerabilities-catalog | Public catalogue of known exploited vulnerabilities. |
| abuse.ch URLhaus | `URLHAUS_AUTH_KEY` | https://auth.abuse.ch/user/me | Malware-hosting URL intelligence. Treat returned indicators as data; do not visit listed URLs. |
| VirusTotal | `VIRUSTOTAL_API_KEY` | https://www.virustotal.com/gui/my-apikey | Reputation and analysis lookups, subject to API plan limits and terms. |
| Shodan | `SHODAN_API_KEY` | https://account.shodan.io/ | Internet-exposure and asset information for authorised defensive research. |

## Weather and network context

| Service | Environment variable | Get access | Purpose |
|---|---|---|---|
| OpenWeather | `OPENWEATHER_API_KEY` | https://home.openweathermap.org/users/sign_up | Weather conditions and forecast data. |
| IPinfo | `IPINFO_TOKEN` | https://ipinfo.io/signup | IP address and network metadata. |

## Other public data sources

| Service | Environment variable | Get access | Purpose |
|---|---|---|---|
| OpenStreetMap | None for public map data itself | https://www.openstreetmap.org/ | Open map data. Follow the usage policy of whichever tile/geocoding provider is used. |
| GitHub REST API | None for basic public unauthenticated reads; optional `GITHUB_TOKEN` for authenticated access | https://github.com/settings/personal-access-tokens | Repository and project metadata. Use the minimum required token permissions. |
| Open-Meteo | None for its standard public forecast API | https://open-meteo.com/ | Weather data; check its terms for the intended usage. |
| USGS Earthquake Hazards Program | None for public feeds | https://earthquake.usgs.gov/ | Earthquake event data. |

## Vercel configuration

1. Open the ULTRON project in Vercel.
2. Go to **Settings → Environment Variables**.
3. Add each variable using the exact name in this registry and paste its corresponding secret as the value.
4. Enable only the environments in which the integration is needed (Production, Preview, and/or Development).
5. Redeploy after changing environment variables.

Do not add a variable just because it appears in this list. It is only required when the corresponding integration is implemented and enabled. Free plans, rate limits, commercial-use restrictions, and terms vary by provider; check each provider's current documentation.

## Integration requirements

Before enabling an integration:

- Read the provider's current API documentation and terms.
- Keep requests in server-side routes or backend services.
- Validate and limit user input; apply timeouts, caching, and rate-limit handling.
- Show an honest offline/unconfigured status when a key is missing or a provider fails.
- Do not claim that data is live unless it was successfully retrieved.
- Use external security feeds for defensive awareness and authorised systems only.

When adding a new provider, add its official registration/documentation link, exact environment-variable name (if any), purpose, authentication requirements, and known usage restrictions here.
