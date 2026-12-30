import {snapshot,venues,areas,round,edition,pacific,pad,ccfVenue} from './data.js';

export const hour = 3600000, day = 24*hour;
export const zoneOffset = {AoE:-12, CST:8};
export const zoneName = {AoE:'Anywhere on Earth (UTC−12)', CST:'China Standard Time (UTC+8)'};
export const isoAt = (ms,zone) => new Date(ms+zoneOffset[zone]*hour).toISOString();
export const dateAt = (ms,zone) => isoAt(ms,zone).slice(0,10);
export const clockAt = (ms,zone) => isoAt(ms,zone).slice(11,19);
export const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export const toDate = (date,full=true) => months[Number(date.slice(5,7))-1]+' '+Number(date.slice(8,10))+(full?', '+date.slice(0,4):'');
export const weekdayDate = (date) => new Date(date+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
export const timed = e=>!!e && e.when.includes('T');
export const eventDate = (e,z)=>timed(e)?dateAt(Date.parse(e.when),z):e.when;
export const eventTime = (e,z)=>timed(e)?clockAt(Date.parse(e.when),z).slice(0,5)+' '+z:'';
export const dateText = (e,z,full=true)=>e?(e.approx?'~':'')+toDate(eventDate(e,z),full):'TBA';
// A date-only announcement is visible throughout the selected calendar day.
// It has no precise release time, so it never receives a ticking countdown.
export const future = (e,now,z)=>timed(e)?Date.parse(e.when)>now:e.when>=dateAt(now,z);
export const order = (e,z)=>!e?Infinity:timed(e)?Date.parse(e.when):Date.parse(e.when)+(24-zoneOffset[z])*hour-1;
export const remaining = (e,now,z,precise=false)=>{
  if (!e || !future(e,now,z)) return '';
  if (!timed(e)) {
    const n=(Date.parse(e.when)-Date.parse(dateAt(now,z)))/day;
    return (e.approx?'~':'')+(n===0?'Today':n===1?'Tomorrow':n+' days');
  }
  let s=Math.max(1,Math.ceil((Date.parse(e.when)-now)/1000));
  let d=Math.floor(s/86400),h=Math.floor(s/3600)%24,m=Math.floor(s/60)%60;
  return precise ? (d?d+'d ':'')+pad(h)+'h '+pad(m)+'m '+pad(s%60)+'s' :
    d ? d+'d '+h+'h' : h ? h+'h '+m+'m' : m ? m+'m '+s%60+'s' : s+'s';
};
export const get = (r,t)=>r.events.find(e=>e.type===t);
export const isSubmission = e=>['paper','abstract'].includes(e.type);
export const feedback = ['reviews','response','discussion','meta','initial'];
export const outcomes = ['decision','initial'];
export const afterPaper = [...feedback,'end','close','stage','decision','commit','fees','registration','checklist','revision','supplement'];
export function matches(key,q) {
  const [area,,long,alias='']=venues[key];
  return (key+' '+long+' '+alias+' '+areas[area]+(area==='nlp'?' ARR':'')).toLowerCase().includes(q);
}
export const statusLabels = {submit:'Upcoming deadlines',review:'Under review',pending:'Dates pending',closed:'Closed'};
// Keep the conference acronym together so "ACM MM" doesn't match PACMMOD.
const searchWords=search=>search.trim().toLowerCase().replace(/\bacm[\s-]+mm\b/g,'acmmm').split(/\s+/);
export function candidates(data,filters,now,z) {
  const {area,rank,status,sort,search='',onlySaved,saved=[]}=filters;
  const words=searchWords(search);
  const cards=[];
  for(const key of Object.keys(venues)) {
    const [field,grade]=venues[key];
    if ((area && area!==field) || (rank && rank!==grade) || (onlySaved && !saved.includes(key))) continue;
    const group=data.filter(c=>c.key===key);
    const eds=group.filter(c=>words.every(q=>matches(key,q)||(c.year+' '+c.place).toLowerCase().includes(q)));
    const rows=[];
    for (const c of eds) {
      for(const [index,r] of c.rounds.entries()) {
        const events=r.events.filter(e=>future(e,now,z)).sort((a,b)=>order(a,z)-order(b,z));
        const submit=events.find(isSubmission);
        const review=events.find(e=>afterPaper.includes(e.type));
        const state=submit?'submit':review?'review':(r.events.length?'closed':'pending');
        const next=submit||review||get(r,'decision')||get(r,'initial')||get(r,'paper');
        let target;
        if (sort==='paper') target=events.find(e=>e.type==='paper');
        if (sort==='feedback') target=events.find(e=>feedback.includes(e.type));
        if (sort==='decision') target=events.find(e=>outcomes.includes(e.type));
        const priority={submit:0,review:1,pending:2,closed:3}[state];
        const position=state==='closed'?-order(next,z):order(next,z);
        rows.push({key,c,r,index,next:target||next,target,priority,position,state});
      }
    }
    const compare=(a,b)=>order(a.target,z)-order(b.target,z) || a.priority-b.priority || a.position-b.position || b.c.year-a.c.year;
    rows.sort(compare);
    // Keep old cycles available in the detail view without counting a venue as closed
    // when the same edition still has an upcoming paper deadline.
    let row=rows[0];
    if (status==='review') row=rows.find(a=>a.state==='review');
    if (status==='submit') row=rows.find(a=>a.state==='submit');
    if (status==='pending') row=rows.find(a=>a.state==='pending');
    if (status==='closed' && rows.some(a=>a.state!=='closed')) continue;
    if (row) cards.push(row);
  }
  return cards.sort((a,b)=>{
    if(sort==='alpha')return a.key.localeCompare(b.key);
    return order(a.target,z)-order(b.target,z) || a.priority-b.priority || a.position-b.position || a.key.localeCompare(b.key);
  });
}
export function eventList(data,filters,now,z) {
  const keys=new Set(candidates(data,{...filters,status:''},now,z).map(r=>r.key));
  const result=[];
  const words=searchWords(filters.search||'');
  for (const c of data) {
    if(!keys.has(c.key) || !words.every(q=>matches(c.key,q)||(c.year+' '+c.place).toLowerCase().includes(q))) continue;
    c.rounds.forEach((r,index)=>{
      for (const e of r.events) {
        if (filters.kind && !eventGroups[filters.kind].includes(e.type))continue;
        result.push({c,r,index,e,date:eventDate(e,z)});
      }
    });
  }
  return result.sort((a,b)=>order(a.e,z)-order(b.e,z)||a.c.key.localeCompare(b.c.key));
}
export const eventGroups={submit:['abstract','paper','commit','revision'],feedback:[...feedback,'end','close'],decision:['stage','initial','decision'],other:['fees','registration','checklist','supplement','camera']};
export const groupOf = type=>['decision','submit','feedback','other'].find(k=>eventGroups[k].includes(type))||'other';
export function eventsICS(items,now) {
  const escapeICS=t=>String(t).replaceAll('\\','\\\\').replaceAll('\n','\\n').replaceAll(',','\\,').replaceAll(';','\\;');
  const stamp=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').replace(/\.\d+Z/,'Z');
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','CALSCALE:GREGORIAN','PRODID:-//Paperclock//Conference dates//EN'];
  for(const {c,r,index,e} of items){
    const ms=Date.parse(e.when);
    const start=timed(e)?'DTSTART:'+stamp(ms):'DTSTART;VALUE=DATE:'+e.when.replaceAll('-','');
    const description=[c.place,c.dates,r.limit||c.limit,e.type==='fees'?c.fee:'',c.url].filter(Boolean).join('\n');
    lines.push('BEGIN:VEVENT','UID:'+c.key.toLowerCase()+'-'+c.year+'-'+index+'-'+e.type+'@paperclock',
      'DTSTAMP:'+stamp(now),start,'SUMMARY:'+escapeICS(c.key+' '+c.year+(c.rounds.length>1?' · '+r.name:'')+' · '+e.label+(e.approx?' (approx.)':'')),
      'DESCRIPTION:'+escapeICS(description),'URL:'+c.url,'TRANSP:TRANSPARENT','END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  const encoder=new TextEncoder();
  return lines.map(line=>{
    let n=0,out='';
    for(const char of line){
      const bytes=encoder.encode(char).length;
      if(n+bytes>75){out+='\r\n ';n=1}
      out+=char;n+=bytes;
    }
    return out;
  }).join('\r\n')+'\r\n';
}

// Only documented CCFDDL wall times with an unambiguous offset enter the calendar.
export function feedTime(text,tz) {
  const part=/^(20\d\d-\d\d-\d\d) (\d\d:\d\d:\d\d)$/.exec(text);
  if(!part)return null;
  const [,date,clock]=part;
  if(!Number.isFinite(Date.parse(date+'T'+clock+'Z')))return null;
  if(new Date(date).toISOString().slice(0,10)!==date)return null;
  if(tz==='PT') {
    const value=pacific(date,clock);
    const pt=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Los_Angeles',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
    const ms=Date.parse(value);
    if (pt.format(ms)!==clock||pt.format(ms-hour)===clock||pt.format(ms+hour)===clock)return null;
    return value;
  }
  const offset=tz==='AoE'?'-12':/^UTC([+-]\d{1,2})$/.exec(tz)?.[1];
  if(!offset||+offset>14||+offset< -12)return null;
  return date+'T'+clock+(+offset<0?'-':'+')+pad(Math.abs(+offset))+':00';
}
const validURL=u=>{
  try{const url=new URL(u);if(url.protocol==='https:'&&!url.username&&!url.password)return url.href}catch{}
  return '';
};
export function fromFeed(list, reviewed=snapshot) {
  if(!Array.isArray(list))throw Error('Invalid catalog');
  const data=structuredClone(reviewed);
  let count=0;
  for (const key of Object.keys(venues)){
    const {title,sub}=ccfVenue(key);
    const source=list.find(v=>v?.title===title && v.sub===sub);
    if(!Array.isArray(source?.confs))continue;
    count++;
    const known=data.filter(d=>d.key===key);
    const latest=Math.max(...known.map(c=>c.year));
    for(const entry of source.confs) {
      const year=Number(entry.year);
      if(!Number.isInteger(year)||year>new Date().getUTCFullYear()+4||year<2026)continue;
      let d=known.find(c=>c.year===year);
      if(!d&&year<=latest)continue;
      const safe = text=>typeof text==='string' && text!=='TBD'?text.slice(0,150):'';
      const link=validURL(entry.link);
      if (!d) {
        if(!link)continue;
        d=edition(key,year,safe(entry.place),safe(entry.date),link,{live:true});
        data.push(d);
      }
      if(d.pending && link) {
        if(safe(entry.place)) d.place=safe(entry.place);
        if(safe(entry.date)) d.dates=safe(entry.date);
        d.url=link;d.live=true;d.pending=false;d.detail='';
      }
      if(!Array.isArray(entry.timeline))continue;
      const rounds=entry.timeline.slice(0,30).map((t,i)=>{
        const when=k=>feedTime(t[k],entry.timezone);
        const commitment=/commitment/i.test(t.comment);
        return round(safe(t.comment)?.slice(0,45) || (entry.timeline.length>1?'Round '+(i+1):'Main track'),{
          abstract:when('abstract_deadline'),[commitment?'commit':'paper']:when('deadline'),
          end:when('rebuttal_deadline'),decision:when('decision_deadline')?.slice(0,10)
        });
      }).filter(r=>r.events.length);
      if (!rounds.length) continue;
      if(!d.rounds.some(r=>r.events.length)){
        d.rounds=rounds; d.live=true; d.detail='';
        continue;
      }
      // Preserve reviewed dates and track-specific policies. Surface changed paper
      // deadlines to the reader. A rebuttal deadline cannot establish a score date.
      for(const [i,rr] of rounds.entries()){
        const r=d.rounds[i];
        if(!r || get(rr,'commit'))continue;
        for(const e of rr.events){
          const local=get(r,e.type) || (e.type==='end' && get(r,'close'));
          if(!local && (e.type==='decision'||e.type==='end') && get(rr,'paper')?.when===get(r,'paper')?.when) {
            r.events.push({...e,feed:true}); d.live=true;
            if(d.key==='EMNLP')d.detail='The venue is Barceló Maya Riviera.';
          }
          if(isSubmission(e) && local && Math.abs(Date.parse(local.when)-Date.parse(e.when))>=60000){
            r.conflict=true;
          }
        }
        r.events.sort((a,b)=>order(a,'AoE')-order(b,'AoE'));
      }
    }
  }
  if(count<18)throw Error('Incomplete catalog');
  return data;
}
