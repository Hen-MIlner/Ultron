import { NextRequest, NextResponse } from 'next/server';

export const revalidate = 300;

const BASE = 'https://eonet.gsfc.nasa.gov/api/v3';
const CATEGORIES = new Set([
  'drought', 'dustHaze', 'earthquakes', 'floods', 'landslides', 'manmade',
  'seaLakeIce', 'severeStorms', 'snow', 'tempExtremes', 'volcanoes',
  'waterColor', 'wildfires',
]);

export async function GET(request: NextRequest) {
  const requested = request.nextUrl.searchParams.get('category');
  const category = requested && CATEGORIES.has(requested) ? requested : null;
  const url = new URL(`${BASE}/events`);
  url.searchParams.set('status', 'open');
  url.searchParams.set('days', '30');
  url.searchParams.set('limit', '200');
  if (category) url.searchParams.set('category', category);

  try {
    const response = await fetch(url.toString(), {
      headers: { Accept: 'application/json' },
      next: { revalidate: 300 },
    });
    if (!response.ok) throw new Error(`NASA EONET returned ${response.status}`);
    const data = await response.json();
    const events = Array.isArray(data.events) ? data.events : [];
    return NextResponse.json({
      ok: true,
      count: events.length,
      events,
      updatedAt: new Date().toISOString(),
      source: 'NASA EONET v3',
    }, { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' } });
  } catch {
    return NextResponse.json({ ok: false, error: 'NASA event data is temporarily unavailable.' }, { status: 502 });
  }
}
