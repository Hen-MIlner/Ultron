// Real data: CISA Known Exploited Vulnerabilities catalogue (public, free).
const URL_KEV = 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json';

export async function GET() {
  try {
    const r = await fetch(URL_KEV, { next: { revalidate: 3600 } });
    if (!r.ok) throw new Error(String(r.status));
    const j = await r.json();
    const items = (j.vulnerabilities as any[])
      .sort((a, b) => String(b.dateAdded).localeCompare(String(a.dateAdded)))
      .slice(0, 8)
      .map((x) => ({ id: x.cveID, who: `${x.vendorProject} ${x.product}`, name: x.vulnerabilityName, added: x.dateAdded }));
    return Response.json({ ok: true, count: j.count, released: j.dateReleased, items });
  } catch {
    return Response.json({ ok: false }, { status: 502 });
  }
}
