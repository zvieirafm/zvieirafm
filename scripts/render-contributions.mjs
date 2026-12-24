import { writeFile } from 'node:fs/promises';

// MV Carbon: render a public profile calendar without third-party dependencies.
function renderCalendar(days) {
  const valid=days.map(d=>({date:String(d.date),count:Number(d.count)})).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d.date)&&Number.isInteger(d.count)&&d.count>=0).sort((a,b)=>a.date.localeCompare(b.date));
  if(valid.length<350||valid.length>380)throw Error("Expected a full public contribution calendar");
  const start=new Date(valid[0].date+"T00:00:00Z"); start.setUTCDate(start.getUTCDate()-start.getUTCDay());
  const end=valid.at(-1).date;
  const counts=Object.fromEntries(valid.map(d=>[d.date,d.count]));
  const total=valid.reduce((s,d)=>s+d.count,0), active=valid.filter(d=>d.count>0).length;
  const elapsed=(s)=>(new Date(s+"T00:00:00Z")-start)/86400000;
  const weeks=Math.floor(elapsed(end)/7)+1, max=Math.max(1,...valid.map(d=>d.count));
  const dx=12.45,dy=1.55,rx=-8.4,ry=9.7, ox=106,oy=124;
  const pos=(c,r,z=0)=>[ox+c*dx+r*rx,oy+c*dy+r*ry-z];
  const p=(xy)=>xy.map(x=>x.toFixed(2)).join(",");
  const poly=(pts,fill,extra="")=>`<polygon points="${pts.map(p).join(" ")}" fill="${fill}" ${extra}/>`;
  const fmt=(s,options)=>new Date(s+"T00:00:00Z").toLocaleDateString("en-GB",{timeZone:"UTC",...options});
  let cells="", bars="", labels="", months="";
  const W=weeks-.10, R=6.96;
  const A=pos(-.35,-.35),B=pos(W,-.35),C=pos(W,R),D=pos(-.35,R);
  const push=(xy,n)=>[xy[0],xy[1]+n];
  let deck=poly([D,C,push(C,9),push(D,9)],"url(#edge)",'stroke="#70523b" stroke-width=".65"')+poly([B,C,push(C,9),push(B,9)],"#1b1715",'stroke="#70523b" stroke-width=".65"')+poly([A,B,C,D],"url(#deck)",'stroke="#866548" stroke-width="1"');
  for(const d of valid){
    const i=elapsed(d.date),c=Math.floor(i/7),r=i%7,n=d.count;
    const h=n?8+52*Math.sqrt(n/max):0;
    const coords=(z)=>[pos(c+.08,r+.09,z),pos(c+.87,r+.09,z),pos(c+.87,r+.86,z),pos(c+.08,r+.86,z)];
    const base=coords(0);
    cells+=poly(base,n?"#70533b":"#232326",`stroke="${n?"#b48a61":"#4b4745"}" stroke-width=".45"`);
    if(n){
      const top=coords(h);
      const shadow=poly(base.map(q=>[q[0]+4,q[1]+3]),"#000",'opacity=".65"');
      bars+=`<g><title>${d.date}: ${n} contribution${n===1?"":"s"}</title>${shadow}${poly([top[1],top[2],base[2],base[1]],"url(#goldSide)")}${poly([top[2],top[3],base[3],base[2]],"url(#goldFront)")}${poly(top,"url(#goldTop)",'stroke="#ffe1ae" stroke-width=".8"')}</g>`;
      if(active<=12){
        const x=top.reduce((s,q)=>s+q[0],0)/4,y=Math.min(...top.map(q=>q[1]))-5;
        labels+=`<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-size="11" font-weight="700" text-anchor="middle" fill="#f5d9ad">${n}</text>`;
      }
    }
  }
  const first=valid[0].date;
  for (const d of valid.filter(d=>d.date.endsWith("-01"))){
    const c=Math.floor(elapsed(d.date)/7), q=pos(c,7.23);
    if(c>1&&c<weeks-1)months+=`<text x="${q[0].toFixed(2)}" y="${(q[1]+20).toFixed(2)}" fill="#a59a8e" font-size="11" font-weight="500">${fmt(d.date,{month:"short"})}</text>`;
  }
  const desc=`${total} contributions on ${active} active days, public profile calendar through ${end}.`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="864" height="365" viewBox="0 0 864 365" role="img" aria-labelledby="title desc">
<title id="title">Contribution landscape</title><desc id="desc">${desc}</desc>
<defs>
 <linearGradient id="surface" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#252527"/><stop offset=".44" stop-color="#121214"/><stop offset="1" stop-color="#0a0a0c"/></linearGradient>
 <linearGradient id="rim"><stop stop-color="#cca781"/><stop offset=".3" stop-color="#514234"/><stop offset=".7" stop-color="#302b28"/><stop offset="1" stop-color="#876345"/></linearGradient>
 <linearGradient id="deck" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#343235"/><stop offset="1" stop-color="#18181b"/></linearGradient>
 <linearGradient id="edge" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#43352c"/><stop offset="1" stop-color="#100e0e"/></linearGradient>
 <linearGradient id="goldFront" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#edc498"/><stop offset=".5" stop-color="#ad7950"/><stop offset="1" stop-color="#58402d"/></linearGradient>
 <linearGradient id="goldSide" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#a87348"/><stop offset="1" stop-color="#503827"/></linearGradient>
 <linearGradient id="goldTop"><stop stop-color="#fff0d4"/><stop offset="1" stop-color="#c39564"/></linearGradient>
 <linearGradient id="titleColor"><stop stop-color="#ffe5c5"/><stop offset="1" stop-color="#c19b74"/></linearGradient>
 <pattern id="grain" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 1H5 M0 4H5" stroke="#eac49a" stroke-opacity=".022"/></pattern>
 <radialGradient id="spot" cx=".25" cy=".05" r=".75"><stop stop-color="#c79c6a" stop-opacity=".10"/><stop offset="1" stop-color="#c79c6a" stop-opacity="0"/></radialGradient>
</defs>
<rect x="1" y="1" width="862" height="363" rx="12" fill="url(#surface)" stroke="url(#rim)" stroke-width="1.5"/>
<rect x="3" y="3" width="858" height="359" rx="10" fill="url(#grain)"/><rect x="3" y="3" width="858" height="359" rx="10" fill="url(#spot)"/>
<g font-family="Arial,Helvetica,sans-serif">
<text x="29" y="39" font-size="23" font-weight="700" fill="url(#titleColor)">Contribution landscape</text>
<text x="30" y="62" font-size="12" fill="#b3a79c">${fmt(first,{month:"short",year:"numeric"})} — ${fmt(end,{month:"short",year:"numeric"})} · Profile calendar</text>
<text x="835" y="38" text-anchor="end" font-size="23" font-weight="700" fill="#eac49a">${total} contributions</text>
<text x="835" y="60" text-anchor="end" font-size="12" fill="#b3a79c">${active} active days · Snapshot ${fmt(end,{day:"numeric",month:"short",year:"numeric"})}</text>
<path d="M30 80H834" stroke="#a57d55" stroke-opacity=".34"/>
${deck}${cells}${bars}${labels}${months}
<g transform="translate(30 335)"><rect width="12" height="12" rx="2" fill="#26262a" stroke="#66584a"/><text x="19" y="10" font-size="12" fill="#b6aba0">No contributions</text><rect x="147" width="12" height="12" rx="2" fill="url(#goldFront)"/><text x="166" y="10" font-size="12" fill="#b6aba0">Active day · Height reflects count</text></g>
<text x="835" y="345" text-anchor="end" font-size="11" fill="#8f8071">@zvieirafm</text>
</g></svg>`;
}

const login = 'zvieirafm';
async function fromGraphQL() {
  if (!process.env.GITHUB_TOKEN) throw new Error('No repository token');
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {Authorization: 'Bearer ' + process.env.GITHUB_TOKEN, 'Content-Type':'application/json', 'User-Agent':'MV-Carbon-Calendar'},
    body: JSON.stringify({query:'query($login:String!){ user(login:$login){ contributionsCollection { contributionCalendar { weeks { contributionDays { date contributionCount } } } } } }', variables:{login}})
  });
  if (!response.ok) throw new Error('GitHub API returned ' + response.status);
  const payload = await response.json();
  if (payload.errors) throw new Error('GraphQL calendar unavailable');
  return payload.data.user.contributionsCollection.contributionCalendar.weeks.flatMap(w => w.contributionDays.map(d => ({date:d.date,count:d.contributionCount})));
}
async function fromPublicProfile() {
  const response = await fetch('https://github.com/' + login, {headers:{'User-Agent':'MV-Carbon-Calendar/1.0','Accept':'text/html'}});
  if (!response.ok) throw new Error('Public profile unavailable: ' + response.status);
  const html=await response.text();
  // Read the same date cells and contribution-count tooltips as the public profile.
  const tips = new Map();
  for (const match of html.matchAll(/<tool-tip\b([^>]*)>([\s\S]*?)<\/tool-tip>/gi)) {
    const id=match[1].match(/\bfor="([^"]+)"/)?.[1];
    const label=match[2].replace(/<[^>]*>/g,' ').trim();
    const count=label.match(/^(\d+)\s+contribution/i)?.[1];
    if(id && (count!==undefined || /^No contributions/i.test(label))) tips.set(id, Number(count || 0));
  }
  const days=[];
  for (const match of html.matchAll(/<td\b([^>]*\bdata-date="\d{4}-\d{2}-\d{2}"[^>]*)>/gi)) {
    const date=match[1].match(/\bdata-date="([^"]+)"/)?.[1],id=match[1].match(/\bid="([^"]+)"/)?.[1];
    if(date && id && tips.has(id)) days.push({date,count:tips.get(id)});
  }
  if(days.length<350) throw new Error('Public calendar not present or incomplete');
  return days;
}
let calendar;
try { calendar=await fromGraphQL(); if(calendar.length<350)throw new Error('Incomplete calendar'); }
catch(err) { console.warn('Using public calendar fallback:', err.message); calendar=await fromPublicProfile(); }
await writeFile('assets/carbon-contributions.svg', renderCalendar(calendar),'utf8');
console.log('Contribution landscape updated.');
