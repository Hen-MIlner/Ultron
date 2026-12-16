'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';

type Category = { id: string; title: string };
type Geometry = { date?: string; type?: string; coordinates?: unknown };
type EventItem = {
  id: string;
  title: string;
  description?: string | null;
  link?: string;
  categories?: Category[];
  sources?: { id?: string; title?: string; url?: string }[];
  geometry?: Geometry[];
};
type Feed = { ok: boolean; count?: number; events?: EventItem[]; updatedAt?: string; error?: string };

const FILTERS = [
  ['all', 'All events'], ['wildfires', 'Wildfires'], ['severeStorms', 'Severe storms'],
  ['volcanoes', 'Volcanoes'], ['floods', 'Floods'], ['earthquakes', 'Earthquakes'],
  ['dustHaze', 'Dust & haze'], ['landslides', 'Landslides'], ['snow', 'Snow'],
  ['drought', 'Drought'], ['seaLakeIce', 'Sea & lake ice'], ['tempExtremes', 'Temperature'],
  ['waterColor', 'Water colour'], ['manmade', 'Other'],
] as const;

function lastCoordinate(value: unknown): [number, number] | null {
  if (!Array.isArray(value)) return null;
  if (value.length >= 2 && typeof value[0] === 'number' && typeof value[1] === 'number') {
    return [value[0], value[1]];
  }
  for (let i = value.length - 1; i >= 0; i--) {
    const found = lastCoordinate(value[i]);
    if (found) return found;
  }
  return null;
}

function eventPoint(event: EventItem): [number, number] | null {
  const geometries = event.geometry || [];
  for (let i = geometries.length - 1; i >= 0; i--) {
    const point = lastCoordinate(geometries[i]?.coordinates);
    if (point) return point;
  }
  return null;
}

function project([longitude, latitude]: [number, number]) {
  return { x: ((longitude + 180) / 360) * 1000, y: ((90 - latitude) / 180) * 500 };
}

function categoryColour(id?: string) {
  if (id === 'wildfires') return '#ff875e';
  if (id === 'severeStorms') return '#f6c85f';
  if (id === 'volcanoes') return '#e879f9';
  if (id === 'floods') return '#58b9ff';
  return '#71d6bd';
}

function dateLabel(value?: string) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
}

export default function EarthMonitoringPage() {
  const [category, setCategory] = useState('all');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState('');

  const load = useCallback(async () => {
    try {
      setError('');
      const query = category === 'all' ? '' : `?category=${encodeURIComponent(category)}`;
      const response = await fetch(`/api/earth${query}`, { cache: 'no-store' });
      const data: Feed = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Unable to load NASA data.');
      setEvents(data.events || []);
      setUpdatedAt(data.updatedAt || new Date().toISOString());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'NASA event data is unavailable.');
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    let mounted = true;
    const run = async () => { if (mounted) await load(); };
    void run();
    const timer = window.setInterval(() => { void run(); }, 300000);
    return () => { mounted = false; window.clearInterval(timer); };
  }, [load]);

  const selectedEvent = useMemo(() => events.find((event) => event.id === selected) || null, [events, selected]);
  const locatedEvents = useMemo(() => events.map((event) => ({ event, point: eventPoint(event) })).filter((item) => item.point), [events]);
  const counts = useMemo(() => {
    const values = new Map<string, number>();
    events.forEach((event) => event.categories?.forEach((item) => values.set(item.id, (values.get(item.id) || 0) + 1)));
    return values;
  }, [events]);

  return (
    <main className="earth-shell">
      <header className="earth-header">
        <div>
          <Link href="/" className="earth-back">← COMMAND CORE</Link>
          <div className="earth-kicker">ULTRON / ENVIRONMENTAL INTELLIGENCE</div>
          <h1>EARTH <span>MONITORING</span></h1>
          <p>Global natural-event observations from NASA Earth Observatory.</p>
        </div>
        <div className="earth-header-actions">
          <span className="earth-live"><i /> NASA EONET FEED</span>
          <button className="earth-refresh" onClick={() => { setLoading(true); void load(); }}>↻ Refresh</button>
        </div>
      </header>

      <section className="earth-stats">
        <div><span>REPORTED EVENTS</span><strong>{loading ? '—' : events.length}</strong><small>Open records · recent 30-day observations</small></div>
        <div><span>LOCATED ON MAP</span><strong>{loading ? '—' : locatedEvents.length}</strong><small>Events with usable coordinates</small></div>
        <div><span>DATA SOURCE</span><strong className="earth-source">NASA EONET</strong><small>API version 3 · public data</small></div>
      </section>

      <section className="earth-panel">
        <div className="earth-panel-head">
          <div><span className="earth-kicker">GLOBAL VIEW</span><h2>EVENT MAP</h2></div>
          <span className="earth-map-note">EQUIRECTANGULAR PLOT · NOT A NAVIGATION MAP</span>
        </div>
        <div className="earth-map-wrap">
          <svg className="earth-map" viewBox="0 0 1000 500" role="img" aria-label="World map with NASA natural event locations">
            <defs><pattern id="earth-grid" width="100" height="50" patternUnits="userSpaceOnUse"><path d="M 100 0 L 0 0 0 50" fill="none" stroke="#28404a" strokeWidth="1" opacity=".55" /></pattern></defs>
            <rect width="1000" height="500" fill="url(#earth-grid)" />
            <g fill="#18313a" stroke="#31515a" strokeWidth="1.5" opacity=".95">
              <path d="M72 100 L112 69 172 58 215 76 248 112 229 143 195 153 177 183 143 190 126 224 103 208 91 169 62 145Z" />
              <path d="M220 224 L250 240 270 282 259 324 244 369 222 418 203 390 205 342 188 298 194 258Z" />
              <path d="M420 112 L450 88 493 92 516 112 550 106 586 118 619 105 670 119 716 106 770 124 823 154 850 181 829 207 790 207 763 228 726 215 697 237 668 219 634 237 607 214 581 228 558 206 526 204 509 180 478 183 462 157 432 149Z" />
              <path d="M470 210 L510 202 547 220 562 257 550 300 529 344 501 365 482 328 466 288 450 248Z" />
              <path d="M754 303 L789 289 836 299 862 325 847 354 807 363 773 344Z" />
              <path d="M887 420 L911 410 929 423 920 444 895 447Z" />
              <path d="M350 76 L374 65 394 79 385 96 361 94Z" />
            </g>
            {locatedEvents.map(({ event, point }) => {
              if (!point) return null;
              const pos = project(point);
              const categoryId = event.categories?.[0]?.id;
              const active = selected === event.id;
              return <g key={event.id} className="earth-marker" onClick={() => setSelected(event.id)} role="button" tabIndex={0} aria-label={`Select ${event.title}`} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setSelected(event.id); }}>
                <circle cx={pos.x} cy={pos.y} r={active ? 10 : 6} fill={categoryColour(categoryId)} opacity=".2" />
                <circle cx={pos.x} cy={pos.y} r={active ? 5 : 3.2} fill={categoryColour(categoryId)} stroke="#071116" strokeWidth="1.5" />
              </g>;
            })}
          </svg>
          {loading && <div className="earth-map-overlay">CONNECTING TO NASA EONET…</div>}
          {error && <div className="earth-map-overlay earth-error">{error}</div>}
          <div className="earth-map-legend"><span><i style={{ background: '#ff875e' }} /> Wildfires</span><span><i style={{ background: '#f6c85f' }} /> Storms</span><span><i style={{ background: '#e879f9' }} /> Volcanoes</span><span><i style={{ background: '#58b9ff' }} /> Floods</span><span><i style={{ background: '#71d6bd' }} /> Other</span></div>
        </div>
      </section>

      <section className="earth-content-grid">
        <div className="earth-panel earth-events-panel">
          <div className="earth-panel-head"><div><span className="earth-kicker">NASA CATALOGUE</span><h2>OBSERVED EVENTS</h2></div><span className="earth-count">{events.length} RECORDS</span></div>
          <div className="earth-filters">{FILTERS.map(([id, label]) => <button key={id} className={category === id ? 'active' : ''} onClick={() => { setLoading(true); setCategory(id); setSelected(null); }}>{label}{id !== 'all' && counts.get(id) ? <small>{counts.get(id)}</small> : null}</button>)}</div>
          <div className="earth-event-list">
            {!loading && !error && events.length === 0 && <div className="earth-empty">No events match this filter in the selected observation window.</div>}
            {events.map((event) => {
              const latest = event.geometry?.[event.geometry.length - 1];
              const cat = event.categories?.[0];
              return <button key={event.id} className={`earth-event ${selected === event.id ? 'selected' : ''}`} onClick={() => setSelected(event.id)}>
                <i style={{ background: categoryColour(cat?.id) }} />
                <span className="earth-event-main"><strong>{event.title}</strong><small>{cat?.title || 'Natural event'} · {dateLabel(latest?.date)}</small></span>
                <span className="earth-event-arrow">↗</span>
              </button>;
            })}
          </div>
        </div>

        <aside className="earth-panel earth-detail-panel">
          <span className="earth-kicker">EVENT INTELLIGENCE</span>
          {selectedEvent ? <>
            <h2>{selectedEvent.title}</h2>
            <p>{selectedEvent.description || 'NASA has not supplied an additional description for this event.'}</p>
            <div className="earth-detail-meta"><span>EVENT ID</span><strong>{selectedEvent.id}</strong></div>
            <div className="earth-detail-meta"><span>CATEGORY</span><strong>{selectedEvent.categories?.map((item) => item.title).join(', ') || 'Uncategorised'}</strong></div>
            <div className="earth-detail-meta"><span>LATEST OBSERVATION</span><strong>{dateLabel(selectedEvent.geometry?.[selectedEvent.geometry.length - 1]?.date)}</strong></div>
            <div className="earth-source-links">{selectedEvent.sources?.map((source) => source.url ? <a key={source.id || source.url} href={source.url} target="_blank" rel="noreferrer">{source.title || 'Event source'} ↗</a> : null)}{selectedEvent.link && <a href={selectedEvent.link} target="_blank" rel="noreferrer">NASA event record ↗</a>}</div>
          </> : <div className="earth-detail-empty"><span>◎</span><strong>SELECT AN EVENT</strong><p>Choose a map marker or event record to inspect its description, category, observation date and source links.</p></div>}
        </aside>
      </section>

      <footer className="earth-footer"><span>DATA: NASA EARTH OBSERVATORY NATURAL EVENT TRACKER · API V3</span><span>{updatedAt ? `LAST FETCH ${new Date(updatedAt).toLocaleTimeString()}` : 'WAITING FOR DATA'}</span><span>NOT AN EMERGENCY ALERT SERVICE</span></footer>
    </main>
  );
}
