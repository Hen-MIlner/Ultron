import { NextRequest, NextResponse } from 'next/server';
export const revalidate=300;
async function get(url:string){const r=await fetch(url,{headers:{Accept:'application/json','User-Agent':'ULTRON/1.0'},signal:AbortSignal.timeout(8000),next:{revalidate:300}});if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}
async function safe<T>(p:Promise<T>){try{return {ok:true,data:await p};}catch(e){return {ok:false,error:e instanceof Error?e.message:'Unavailable'};}}
export async function GET(req:NextRequest){
 const place=(req.nextUrl.searchParams.get('location')||'Mount Gambier').slice(0,80);
 const weather=safe(get('https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(place)+'&count=1&language=en&format=json').then(async g=>{const p=g.results&&g.results[0];if(!p)throw new Error('Location not found');const w=await get('https://api.open-meteo.com/v1/forecast?latitude='+p.latitude+'&longitude='+p.longitude+'&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=3');return {place:[p.name,p.admin1,p.country].filter(Boolean).join(', '),current:w.current,daily:w.daily};}));
 const start=new Date(Date.now()-7*86400000).toISOString().replace(/\.\d{3}Z$/,'.000Z'),end=new Date().toISOString().replace(/\.\d{3}Z$/,'.000Z');
 const nvd='https://services.nvd.nist.gov/rest/json/cves/2.0?resultsPerPage=8&pubStartDate='+encodeURIComponent(start)+'&pubEndDate='+encodeURIComponent(end);
 const [quakes,cves,urlhaus,github,vercel,supabase]=await Promise.all([
 safe(get('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson').then(d=>({count:d.metadata?.count||0,items:(d.features||[]).slice(0,10).map((x:any)=>({id:x.id,title:x.properties?.title,mag:x.properties?.mag,time:x.properties?.time,url:x.properties?.url}))}))),
 weather,
 safe(get(nvd).then(d=>({total:d.totalResults||0,items:(d.vulnerabilities||[]).slice(0,8).map((x:any)=>({id:x.cve?.id,description:x.cve?.descriptions?.find((v:any)=>v.lang==='en')?.value,url:'https://nvd.nist.gov/vuln/detail/'+x.cve?.id}))}))),
 safe(fetch('https://urlhaus-api.abuse.ch/v1/urls/recent/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'limit=8',signal:AbortSignal.timeout(8000)}).then(async r=>{if(!r.ok)throw new Error('URLhaus unavailable');const d=await r.json();return (d.urls||[]).slice(0,8).map((x:any)=>({id:x.id,host:x.host,threat:x.threat,date:x.date_added,reference:x.urlhaus_reference}));})),
 safe(get('https://www.githubstatus.com/api/v2/summary.json').then(d=>d.status)),
 safe(get('https://www.vercel-status.com/api/v2/summary.json').then(d=>d.status)),
 safe(get('https://status.supabase.com/api/v2/summary.json').then(d=>d.status))
 ]);
 return NextResponse.json({ok:true,updatedAt:new Date().toISOString(),feeds:{quakes,weather,cves,urlhaus,github,vercel,supabase},optional:{firms:!!process.env.NASA_FIRMS_MAP_KEY,uptimeRobot:!!process.env.UPTIMEROBOT_API_KEY}});
}
