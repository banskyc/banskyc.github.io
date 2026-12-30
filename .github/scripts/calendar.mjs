import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
import {catalogURL,venues,labels} from '../../ddl/data.js';
import {dateAt,fromFeed,order} from '../../ddl/engine.js';

const file=new URL('../../ddl/catalog.json',import.meta.url);
const id=c=>c.key+'-'+c.year;
const validDay=value=>/^20\d\d-\d\d-\d\d$/.test(value) && new Date(value).toISOString().slice(0,10)===value;
const safeURL=value=>{
  const u=new URL(value);
  return u.protocol==='https:' && !u.username && !u.password;
};

export function validate(rows,complete=true) {
  assert(Array.isArray(rows));
  assert.equal(new Set(rows.map(id)).size,rows.length,'Repeated edition');
  if(complete)for(const k of Object.keys(venues))assert(rows.some(c=>c.key===k),'Missing '+k);
  for(const c of rows){
    assert(Object.hasOwn(venues,c.key) && Number.isInteger(c.year) && c.year>=2026 && c.year<=new Date().getUTCFullYear()+4);
    assert(safeURL(c.url) && Object.values(c.sources).every(safeURL),id(c));
    if(complete)assert(validDay(c.checked) && !c.live && !c.feed,id(c));
    assert(Array.isArray(c.rounds) && c.rounds.length && c.rounds.length<=36);
    for(const part of [c,...c.rounds]){
      if(part.cap!=null)assert(Number.isInteger(part.cap) && part.cap>0 && part.cap<=500);
      if(part.unit)assert(/^[a-z ]{1,25}$/i.test(part.unit));
    }
    for(const r of c.rounds){
      assert(typeof r.name==='string' && r.name.length>0 && Array.isArray(r.events));
      const types=new Set();
      let last=0;
      for(const e of r.events){
        assert(Object.hasOwn(labels,e.type) && !types.has(e.type) && typeof e.label==='string');
        assert(validDay(e.when.slice(0,10)) && (e.when.length===10 || /T\d\d:\d\d:\d\d(?:Z|[+-]\d\d:\d\d)$/.test(e.when)));
        const ms=order(e,'AoE');
        // Time-only uncertainty can reorder events on the same published day.
        assert(Number.isFinite(ms) && ms>=last-86400000,id(c)+' invalid dates');
        types.add(e.type);last=ms;
      }
    }
  }
}

// A Git edit can be newer than the optional reviewed calendar. Never downgrade
// or drop an edition, round or date when that source is older or incomplete.
export function mergeReviewed(local,other) {
  const rows=new Map(local.map(c=>[id(c),c]));
  validate(other,false);
  for(const c of other){
    if(c.live || !validDay(c.checked) || c.checked>dateAt(Date.now(),'CST')) continue;
    const prior=rows.get(id(c));
    if(prior && (c.checked<=prior.checked || !prior.rounds.every(r=>{
      const next=c.rounds.find(n=>n.name===r.name);
      return next && r.events.every(e=>next.events.some(x=>x.type===e.type));
    }))) continue;
    rows.set(id(c),c);
  }
  const result=[...rows.values()];
  validate(result);
  return result;
}
async function get(url) {
  const r=await fetch(url,{signal:AbortSignal.timeout(30000),redirect:'error'});
  if(!r.ok)throw Error('Source unavailable');
  return r;
}
const calendar=JSON.parse(await readFile(file,'utf8'));
validate(calendar.editions);
validate(calendar.cached,false);
if(process.argv.includes('--update')){
  // This optional, public, read-only feed supplies reviewed changes. Never
  // send a GitHub credential to a conference or an external calendar.
  if(process.env.PAPERCLOCK_SOURCE){
    try{
      const source=new URL(process.env.PAPERCLOCK_SOURCE);
      assert(safeURL(source) && source.hostname.endsWith('.chatgpt.site') && source.pathname==='/api/catalog');
      const shared=JSON.parse(execFileSync('curl',['-q','-fs','--proto','=https','--max-time','30',source.href],
        {encoding:'utf8',maxBuffer:1048576}));
      calendar.editions=mergeReviewed(calendar.editions,shared.editions);
      console.log('Checked reviewed editions against the optional feed.');
    }catch{console.warn('::warning::Reviewed feed unavailable or incomplete. Kept Git records.')}
  }
  // Only additional information is cached. It never replaces a reviewed entry in Git.
  const feed=await (await get(catalogURL)).json();
  const rows=fromFeed(feed,calendar.editions);
  const changes=rows.filter(c=>c.live || c.rounds.some(r=>r.conflict));
  validate(changes,false);
  calendar.cached=changes;
  calendar.ccfChecked=dateAt(Date.now(),'AoE');
  console.log('CCFDDL additions or conflicts:',changes.map(id).join(', ')||'none');
  const mm=calendar.editions.filter(c=>c.key==='ACMMM').sort((a,b)=>b.year-a.year)[0];
  if(!mm.rounds.some(r=>r.events.length)){
    try{
      assert(new URL(mm.url).hostname.endsWith('.acmmm.org'));
      const page=await (await get(mm.url)).text();
      if(/call for (?:technical |research )?papers|abstract (submission|deadline)|paper (submission|deadline)|important dates/i.test(page)){
        console.warn('::warning::ACM MM has a call or dates to review. Check the author cap, fee and schedule.');
      }
    }catch{console.warn('::warning::Could not check ACM MM. Kept the last verified rules.')}
  }
  await writeFile(file,JSON.stringify(calendar,null,2)+'\n');
}
console.log(Object.keys(venues).length+' conference series, '+calendar.editions.length+' reviewed editions');
