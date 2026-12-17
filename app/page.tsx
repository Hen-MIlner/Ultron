'use client';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent as RKE } from 'react';

type L = { id: number; t: string; k?: string };
type Sys = { cores?: number; mem?: number; net?: string; down?: number; rtt?: number; bat?: string; ping?: number; ai?: boolean; auth?: boolean; ok?: boolean; providers?: string[] };
type Threat = { id: string; who: string; name: string; added: string };
type Feed = { count: number; released: string; items: Threat[] } | null | false;

const MODES = [
  { id: 'command', label: 'COMMAND', detail: 'General ULTRON command console' },
  { id: 'cyber', label: 'CYBER', detail: 'Defensive cybersecurity and vulnerability intelligence' },
  { id: 'earth', label: 'EARTH', detail: 'NASA natural events and Earth observation' },
  { id: 'intel', label: 'INTELLIGENCE', detail: 'Aggregated global data and service monitoring' },
  { id: 'system', label: 'SYSTEM', detail: 'Device diagnostics and Raspberry Pi connection status' },
  { id: 'vision', label: 'VISION', detail: 'Camera and image-analysis connection status' },
] as const;
type ModeId = typeof MODES[number]['id'];

const CMDS: [string, string][] = [
  ['mode', 'list or switch operating modes'],
  ['hello', 'talk to the AI core'],
  ['network', 'real connection readout (this device)'],
  ['security', 'CISA actively-exploited CVE feed'],
  ['earth', 'NASA global natural-event monitoring'],
  ['intel', 'global intelligence and service monitoring'],
  ['live', 'system snapshot'],
  ['vision', 'camera / vision status'],
  ['ai', 'AI core status'],
  ['clear', 'wipe screen'],
  ['help', 'show commands'],
];

// Ambient radar. Decorative only: it shows no data and makes no claims.
function Radar() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!;
    const x = cv.getContext('2d')!;
    let raf = 0, a = 0;
    const fit = () => { cv.width = innerWidth; cv.height = innerHeight; };
    fit();
    addEventListener('resize', fit);
    const draw = () => {
      const w = cv.width, h = cv.height, cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.46;
      x.clearRect(0, 0, w, h);
      x.lineWidth = 1;
      x.strokeStyle = '#1c6f94';
      for (let i = 1; i <= 5; i++) { x.globalAlpha = 0.35; x.beginPath(); x.arc(cx, cy, (R * i) / 5, 0, 7); x.stroke(); }
      x.globalAlpha = 0.3; x.beginPath(); x.moveTo(cx - R, cy); x.lineTo(cx + R, cy); x.moveTo(cx, cy - R); x.lineTo(cx, cy + R); x.stroke();
      for (let i = 0; i < 120; i++) {
        const t = (i / 120) * 6.2832 - a * 0.3, l = i % 10 ? 6 : 14;
        x.globalAlpha = 0.5; x.beginPath(); x.moveTo(cx + Math.cos(t) * R, cy + Math.sin(t) * R); x.lineTo(cx + Math.cos(t) * (R + l), cy + Math.sin(t) * (R + l)); x.stroke();
      }
      x.strokeStyle = '#5ad1ff';
      for (let i = 0; i < 40; i++) {
        const t = a - i * 0.02;
        x.globalAlpha = (1 - i / 40) * 0.35; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(t) * R, cy + Math.sin(t) * R); x.stroke();
      }
      x.strokeStyle = '#1c6f94'; x.globalAlpha = 0.5; x.setLineDash([4, 10]);
      x.beginPath(); x.arc(cx, cy, R * 1.12, -a * 0.5, -a * 0.5 + 5); x.stroke(); x.setLineDash([]);
      a += 0.012; raf = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', fit); };
  }, []);
  return <canvas ref={ref} />;
}

export default function Page() {
  const [lines, setLines] = useState<L[]>([]);
  const [val, setVal] = useState('');
  const [sys, setSys] = useState<Sys>({});
  const [feed, setFeed] = useState<Feed>(null);
  const [clock, setClock] = useState('');
  const [ov, setOv] = useState(false);
  const [activeMode, setActiveMode] = useState<ModeId>('command');
  const [locked, setLocked] = useState(false);
  const [ready, setReady] = useState(false);
  const hist = useRef<{ role: string; content: string }[]>([]);
  const past = useRef<string[]>([]);
  const pi = useRef(0);
  const uid = useRef(0);
  const outRef = useRef<HTMLDivElement>(null);
  const inRef = useRef<HTMLInputElement>(null);
  const pass = useRef('');

  const say = useCallback((t: string, k?: string) => {
    const id = uid.current++;
    setLines((p) => [...p, { id, t, k }]);
    return id;
  }, []);

  // Types text into an existing line, a few characters at a time.
  const typeInto = useCallback((id: number, text: string, k?: string) => new Promise<void>((res) => {
    let i = 0;
    const iv = setInterval(() => {
      i += 3;
      setLines((p) => p.map((l) => (l.id === id ? { ...l, t: text.slice(0, i), k } : l)));
      if (i >= text.length) { clearInterval(iv); res(); }
    }, 16);
  }), []);

  // Real readouts from this browser + a real latency test against ULTRON's own API.
  const probe = useCallback(async () => {
    const n: any = navigator;
    const c = n.connection || {};
    const s: Sys = { cores: n.hardwareConcurrency, mem: n.deviceMemory, net: c.effectiveType, down: c.downlink, rtt: c.rtt };
    try { const b = await n.getBattery?.(); if (b) s.bat = Math.round(b.level * 100) + '%' + (b.charging ? ' CHG' : ''); } catch {}
    try {
      const t0 = performance.now();
      const r = await fetch('/api/chat', { cache: 'no-store', headers: { 'x-passcode': pass.current } });
      const j = await r.json();
      s.ping = Math.round(performance.now() - t0); s.ai = j.ai; s.auth = j.auth; s.ok = j.ok; s.providers = j.providers;
    } catch {}
    setSys(s);
    return s;
  }, []);

  const loadFeed = useCallback(async () => {
    try { const r = await fetch('/api/threats'); const j = await r.json(); if (!j.ok) throw 0; setFeed(j); return j; } catch { setFeed(false); return null; }
  }, []);

  useEffect(() => {
    let dead = false;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    (async () => {
      const boot = ['ULTRON CORE v0.4', 'display ................. ok', 'local sensors ........... probing', 'raspberry pi uplink ..... NO HEARTBEAT', 'threat feed ............. syncing'];
      for (const b of boot) { if (dead) return; say(b, b.includes('NO HEART') ? 'warn' : 'dim'); await wait(380); }
      const s = await probe();
      loadFeed();
      if (s.auth && !s.ok) { setLocked(true); say('AUTHORISED ACCESS ONLY. ENTER PASSCODE:', 'warn'); }
      else say('ready. try: hello | network | security | earth | intel | live | vision | ai   (` = commands, Tab = complete, up/down = history)', 'ok');
      setReady(true);
    })();
    const t = setInterval(() => setClock(new Date().toISOString().slice(11, 19) + ' UTC'), 1000);
    const p = setInterval(probe, 10000);
    return () => { dead = true; clearInterval(t); clearInterval(p); };
  }, [say, probe, loadFeed]);

  useEffect(() => { outRef.current?.scrollTo(0, 1e9); }, [lines]);
  useEffect(() => { if (ready) inRef.current?.focus(); }, [ready, locked]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === '`' || e.key === 'Escape') { e.preventDefault(); setOv((o) => !o); }
      else if (e.ctrlKey && e.key.toLowerCase() === 'c' && !window.getSelection()?.toString()) { e.preventDefault(); setOv((o) => !o); }
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, []);

  const onKey = (e: RKE<HTMLInputElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const m = CMDS.find(([a]) => val && a.startsWith(val.toLowerCase()));
      if (m) setVal(m[0]);
    } else if (e.key === 'ArrowUp' && !locked) {
      e.preventDefault();
      pi.current = Math.max(0, pi.current - 1);
      setVal(past.current[pi.current] ?? '');
    } else if (e.key === 'ArrowDown' && !locked) {
      e.preventDefault();
      pi.current = Math.min(past.current.length, pi.current + 1);
      setVal(past.current[pi.current] ?? '');
    }
  };

  const run = async (raw: string) => {
    const q = raw.trim();
    if (!q) return;
    if (locked) {
      pass.current = q;
      const s = await probe();
      if (s.ok) { setLocked(false); say('ACCESS GRANTED. type help.', 'ok'); } else say('ACCESS DENIED.', 'warn');
      return;
    }
    past.current.push(q);
    pi.current = past.current.length;
    say('> ' + q, 'you');
    const cmd = q.toLowerCase();
    if (/^modes?$/.test(cmd)) {
      say('AVAILABLE OPERATING MODES', 'ok');
      MODES.forEach((m, index) => {
        const current = m.id === activeMode ? '  [ACTIVE]' : '';
        say(`${index + 1}. ${m.label.padEnd(14)} ${m.detail}${current}`, m.id === activeMode ? 'ok' : 'dim');
      });
      say('Switch with: mode <name>  |  Example: mode cyber', 'dim');
      return;
    }
    if (/^mode\s+/.test(cmd)) {
      const requested = cmd.replace(/^mode\s+/, '').trim();
      const aliases: Record<string, ModeId> = { operations: 'command', general: 'command', security: 'cyber', cybersecurity: 'cyber', nasa: 'earth', world: 'earth', intelligence: 'intel', monitoring: 'system', diagnostics: 'system' };
      const byNumber = Number(requested);
      const selected = Number.isInteger(byNumber) && byNumber >= 1 && byNumber <= MODES.length
        ? MODES[byNumber - 1]
        : MODES.find((m) => m.id === (aliases[requested] || requested));
      if (!selected) {
        say('Unknown mode: ' + requested, 'warn');
        say('Type mode to see the available modes.', 'dim');
        return;
      }
      setActiveMode(selected.id);
      say('OPERATING MODE: ' + selected.label, 'ok');
      say(selected.detail, 'dim');
      if (selected.id === 'earth') say('Available command: earth', 'dim');
      if (selected.id === 'cyber') say('Available command: security', 'dim');
      if (selected.id === 'intel') say('Available command: intel', 'dim');
      if (selected.id === 'system') say('Available commands: network | live | ai', 'dim');
      if (selected.id === 'vision') say('Vision hardware is not connected yet.', 'warn');
      return;
    }
    if (cmd === 'clear') return setLines([]);
    if (cmd === 'help') { CMDS.forEach(([a, b]) => say(a.padEnd(10) + b, 'dim')); return; }
    if (cmd === 'network') {
      const s = await probe();
      say('readout is for THIS device. Pi network scan arrives in phase 4.', 'dim');
      say('[LIVE] link ........ ' + (navigator.onLine ? 'ONLINE' : 'OFFLINE'), 'ok');
      say('[LIVE] type ........ ' + (s.net ?? 'n/a (browser hides it)'));
      say('[LIVE] downlink .... ' + (s.down != null ? s.down + ' Mbps (est.)' : 'n/a'));
      say('[LIVE] rtt ......... ' + (s.rtt != null ? s.rtt + ' ms (est.)' : 'n/a'));
      say('[LIVE] to ULTRON ... ' + (s.ping != null ? s.ping + ' ms' : 'n/a'));
      say('[LIVE] timezone .... ' + Intl.DateTimeFormat().resolvedOptions().timeZone);
      say('[OFFLINE] pi network scan: no Pi connected', 'warn');
      return;
    }
    if (cmd === 'security') {
      say('querying CISA known-exploited-vulnerabilities...', 'dim');
      const j = await loadFeed();
      if (!j) return say('[OFFLINE] feed unreachable', 'warn');
      say(`[LIVE] ${j.count} actively exploited CVEs tracked. newest:`, 'ok');
      j.items.slice(0, 6).forEach((t: Threat) => say(`${t.added} ${t.id} ${t.who}`, 'warn'));
      say('[LIVE] this connection: ' + location.protocol.replace(':', '').toUpperCase());
      say('[OFFLINE] pi security events: no Pi connected', 'warn');
      return;
    }
    if (cmd === 'intel') {
      say('[LIVE] opening intelligence centre...', 'ok');
      window.location.assign('/intelligence');
      return;
    }
    if (cmd === 'earth') {
      say('[LIVE] opening NASA Earth event monitor...', 'ok');
      window.location.assign('/earth');
      return;
    }
    if (cmd === 'live') {
      const s = await probe();
      say('[LIVE] time ....... ' + new Date().toString().slice(0, 24));
      say('[LIVE] cpu cores .. ' + (s.cores ?? 'n/a'));
      say('[LIVE] memory ..... ' + (s.mem ? 'at least ' + s.mem + ' GB' : 'n/a'));
      say('[LIVE] battery .... ' + (s.bat ?? 'n/a'));
      say('[OFFLINE] raspberry pi ... no heartbeat', 'warn');
      return;
    }
    if (cmd === 'vision') return say('[OFFLINE] no camera or model connected. waiting on the Pi.', 'warn');
    if (cmd === 'ai') {
      const s = await probe();
      return say('[LIVE] ai core ... ' + (s.ai ? 'ONLINE via ' + (s.providers || []).join(' > ') : 'NO KEY SET'), s.ai ? 'ok' : 'warn');
    }
    hist.current.push({ role: 'user', content: q });
    const id = say('...', 'dim');
    try {
      const r = await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json', 'x-passcode': pass.current }, body: JSON.stringify({ messages: hist.current }) });
      const j = await r.json();
      hist.current.push({ role: 'assistant', content: j.text });
      await typeInto(id, j.text, 'ok');
    } catch {
      await typeInto(id, 'AI core unreachable.', 'warn');
    }
  };

  const tt = feed ? feed.items.map((t) => `${t.id} ${t.who} (${t.added})`).join('   Ã¢ÂÂ   ') + '   Ã¢ÂÂ   ' : feed === false ? '[OFFLINE] threat feed unreachable   ' : 'syncing threat feed...   ';

  return (
    <>
      <Radar />
      <div className='vig' />
      <div className='scan' />
      <div className='app' onClick={() => inRef.current?.focus()}>
        <div className='bar'>
          <span><b>ULTRON</b> // {MODES.find((m) => m.id === activeMode)?.label} MODE</span>
          <span className='pulse'>Ã¢ÂÂ {sys.ping != null ? 'UPLINK ' + sys.ping + 'ms' : 'UPLINK ...'}</span>
          <span>{clock}</span>
        </div>
        <nav className='mode-strip' aria-label='ULTRON operating modes'>
          {MODES.map((mode) => (
            <button key={mode.id} type='button' className={activeMode === mode.id ? 'mode-chip active' : 'mode-chip'}
              aria-pressed={activeMode === mode.id}
              onClick={() => { setActiveMode(mode.id); say('OPERATING MODE: ' + mode.label, 'ok'); say(mode.detail, 'dim'); inRef.current?.focus(); }}>
              {mode.label}
            </button>
          ))}
        </nav>
        <div className='term'>
          <div className='out' ref={outRef}>
            {lines.map((l) => <div key={l.id} className={l.k} style={{ whiteSpace: 'pre-wrap' }}>{l.t}</div>)}
          </div>
          <form className='in' onSubmit={(e) => { e.preventDefault(); const v = val; setVal(''); run(v); }}>
            <span>{locked ? 'KEY' : 'ultron'}<span className='bl'>Ã¢ÂÂ</span></span>
            <input ref={inRef} value={val} onChange={(e) => setVal(e.target.value)} onKeyDown={onKey} type={locked ? 'password' : 'text'} autoComplete='off' spellCheck={false} disabled={!ready} />
          </form>
        </div>
        <div className='tick'>
          <span className='ok'>[LIVE] CISA KEV</span>
          <div className='tw'><div className='tr'>{tt}{tt}</div></div>
        </div>
        <div className='bar'>
          <span>` or CTRL+C : COMMANDS</span>
          <span>PI: <span className='warn'>OFFLINE</span></span>
        </div>
      </div>
      {ov && (
        <div className='ov' onClick={() => setOv(false)}>
          <div className='box'>
            <h4 className='dim'>COMMANDS</h4>
            {CMDS.map(([a, b]) => <div key={a}><span className='ok'>{a.padEnd(10, ' ')}</span><span className='dim'>{b}</span></div>)}
            <div className='dim' style={{ marginTop: 12 }}>ESC or click to close</div>
          </div>
        </div>
      )}
    </>
  );
}
