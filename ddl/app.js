import {snapshot,venues,areas,verified,catalogURL,ccfURL,pad} from './data.js';
import {day,zoneName,clockAt,dateAt,toDate,weekdayDate,eventDate,eventTime,dateText,timed,order,future,remaining,get,feedback,statusLabels,candidates,eventList,groupOf,eventsICS,fromFeed} from './engine.js';
import {icon} from './icons.js';

const $=s=>document.querySelector(s);
const all=s=>[...document.querySelectorAll(s)];
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shortName=(c)=>(c.key==='ACMMM'?'ACM MM':esc(c.key))+' '+c.year;
const link=(url,label,cls='')=>`<a class="out ${cls}" href="${esc(url)}" rel="noopener noreferrer" target="_blank">${esc(label)}${icon('external-link',15)}</a>`;
const store={
  read(key,otherwise){try{return JSON.parse(localStorage.getItem('paperclock.'+key))??otherwise}catch{return otherwise}},
  set(key,value){try{localStorage.setItem('paperclock.'+key,JSON.stringify(value));return true}catch{return false}}
};
let data=snapshot, feedStatus='Checking CCFDDL…', scheduleStatus='Loading the calendar…';
let zone=store.read('zone','AoE')==='CST'?'CST':'AoE';
let layout=store.read('layout','grid')==='list'?'list':'grid';
let saved=store.read('saved',[]);
saved=Array.isArray(saved)?saved.filter(x=>Object.hasOwn(venues,x)):[];
let page='conferences',month=dateAt(Date.now(),zone).slice(0,7),selectedDate='', focusItem=null;
const filters={area:'',rank:'',status:'',sort:'next',kind:'',search:'',onlySaved:false};
const settings=()=>({...filters,saved,onlySaved:page==='saved'||(page==='calendar'&&filters.onlySaved)});
const areaIcons={db:'database',nlp:'message-square-text',ml:'brain-circuit',ai:'cpu',dm:'network',mm:'image',other:'layers-3'};
const sortNames={next:'Next deadline',paper:'Paper deadline',feedback:'Review date',decision:'Decision date',alpha:'Name A–Z'};
const kinds={submit:'Submissions',feedback:'Reviews & responses',decision:'Decisions',other:'Other dates'};
const modal=$('#modal');
all('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon,+i.dataset.size||17));
let timer,rollover=Infinity,today='';
function notify(message) {
  clearTimeout(timer);
  const t=$('#toast');
  t.textContent=message;
  t.classList.add('visible');
  timer=setTimeout(()=>t.classList.remove('visible'),2300);
}
function selectControl(id,caption,options,current,name='',cls='',aria='') {
  const list=Object.entries(options);
  if(caption)list.unshift(['',caption]);
  const text=options[current]||caption;
  return `<label class="pick ${cls} ${current&&caption?'filtered':''}" title="${esc(text)}">
    ${name?icon(name,17):''}<span>${esc(text)}</span>${icon('chevron-down',15)}
    <select aria-label="${esc(aria||caption||id)}" data-select="${id}">${list.map(([value,label])=>`<option value="${esc(value)}" ${value===String(current)?'selected':''}>${esc(label)}</option>`).join('')}</select>
  </label>`;
}
function toolbar() {
  const cal=page==='calendar';
  $('#filters').innerHTML=selectControl('area','All areas',areas,filters.area,'layers','area-pick','Research area')+
    selectControl('rank','CCF rank',{A:'CCF A',B:'CCF B'},filters.rank,'','rank-pick')+
    (cal?selectControl('kind','All events',kinds,filters.kind,'','status-pick','Event type'):
      selectControl('status','Status',statusLabels,filters.status,'','status-pick'));
  $('#display').innerHTML=cal?`<button class="button small" data-action="only" aria-pressed="${filters.onlySaved}">${icon('bookmark',16)}Saved only</button>`:
    selectControl('sort','',sortNames,filters.sort,'arrow-down-wide-narrow','sort-pick','Sort conferences')+
    `<div class="switch layouts" role="group" aria-label="Display">
     ${['grid','list'].map(l=>`<button data-layout="${l}" aria-pressed="${layout===l}" title="${l==='grid'?'Grid':'List'} view" aria-label="${l==='grid'?'Grid':'List'} view">${icon(l==='grid'?'layout-grid':'list',18)}</button>`).join('')}</div>`;
}
function updateSaved() {
  $('#saveCount').hidden=!saved.length;
  $('#saveCount').textContent=saved.length;
  all('[data-save]').forEach(b=>{
    const selected=saved.includes(b.dataset.save);
    const title=(selected?'Remove from saved':'Save')+' · '+b.dataset.save;
    b.title=title;b.setAttribute('aria-label',title);b.setAttribute('aria-pressed',String(selected));
  });
}
function bookmark(key) {
  return `<button class="iconbutton save" data-save="${key}" aria-pressed="${saved.includes(key)}" aria-label="Save ${key}">${icon('bookmark',20)}</button>`;
}
function tier(key) {
  const rank=venues[key][1];
  return rank?`<span class="tier">CCF ${rank}</span>`:'';
}
function areaTag(key) {
  const a=venues[key][0];
  return `<span class="tag ${a}">${icon(areaIcons[a],15)}${areas[a]}</span>`;
}
function venue(c,withDate=true) {
  const shown=esc(c.dates).replace(new RegExp(", "+c.year+"$"),'<span class="venue-year">, '+c.year+'</span>');
  return `<div class="venue">${icon('map-pin',16)}<span>${esc(c.place||'Location TBA')}</span>${withDate&&c.dates?`<span class="dot"></span><span>${shown}</span>`:''}</div>`;
}
function liveTag(e,now,precise=false) {
  if(!e || !future(e,now,zone))return '';
  const color=!timed(e)?'notice':order(e,zone)-now<=10*day?'urgent':'normal';
  return `<span class="counter ${color}" ${timed(e)?`title="${esc(e.label)} · ${dateText(e,zone)} · ${eventTime(e,zone)}"`:''}>${icon('clock-3',precise?17:15)}<span data-until="${e.when}" data-precise="${precise}" data-approx="${!!e.approx}">${remaining(e,now,zone,precise)}</span></span>`;
}
function nextLabel(row) {
  const {r,next:e,state}=row;
  if(state==='pending')return 'Paper deadline';
  if(state==='closed')return e?.type==='decision'?'Decision':'Submissions closed';
  if(e.type==='abstract')return 'Abstract deadline';
  if(row.key==='VLDB' && e.type==='initial')return 'Reviews & initial decision';
  if(e.type==='paper'&&get(r,'abstract'))return 'Paper · abstract closed';
  return ({paper:e.label,initial:'Initial decision',response:'Response opens',stage:'First decision',end:'Response deadline',discussion:'Discussion opens',reviews:'Reviews released',meta:'Meta-reviews',commit:'Commitment deadline',close:'Discussion ends',decision:'Decision'})[e.type]||e.label;
}
function otherDates(row) {
  const {r,next:e,state}=row;
  const p=get(r,'paper'),result=get(r,'decision')||get(r,'initial');
  const score=get(r,'reviews')||get(r,'response')||get(r,'discussion')||get(r,'meta');
  const feedbackName=score?.type==='reviews'?'Reviews':score?.type==='meta'?'Meta-reviews':score?.type==='discussion'?'Discussion':'Response';
  const elements=[];
  const item=(label,ev)=>{
    if(e&&e===ev)return;
    const crossYear = ev && e && eventDate(ev,zone).slice(0,4)!==eventDate(e,zone).slice(0,4);
    const value=ev?dateText(ev,zone,false)+(crossYear?' ’'+eventDate(ev,zone).slice(2,4):''):'TBA';
    const title=ev?[ev.label,dateText(ev,zone),eventTime(ev,zone)].filter(Boolean).join(' · '):'Date not announced';
    elements.push(`<span title="${esc(title)}">${label} <strong>${value}</strong></span>`);
  };
  if(state==='pending'){
    item('Reviews',null);item('Decision',null);
  } else if(e?.type==='paper' && result?.type==='initial') {
    item('Reviews & initial decision',result);
  } else if(e?.type==='paper') {
    item(score?feedbackName:'Reviews',score);item('Decision',result);
  } else if(e?.type==='abstract') {
    item('Paper',p);item(result?.type==='initial'?'First decision':'Decision',result);
  } else if(e===result && row.key==='VLDB') {
    item('Paper',p);
  } else if(e===result) {
    item('Paper',p);item(score?feedbackName:'Reviews',score);
  } else {
    item('Paper',p);item('Decision',result);
  }
  return elements.join('<span class="dot"></span>');
}
function capText(c,r){
  const n=r.cap??c.cap;
  return n?n+' / '+(c.unit||'author'):'';
}
function footerMeta(c,r,index) {
  const n=capText(c,r);
  let label='';
  if(c.rounds.length>1){
    label=c.group==='cycle'&&c.rounds.length>4?c.rounds.length+' cycles':c.group==='track'?r.name:(c.group==='cycle'?'Cycle ':'Round ')+(index+1)+'/'+c.rounds.length;
  }
  return `<div class="meta">${label?`<span class="roundname" title="${esc(r.name)}">${icon('layers',15)}${esc(label)}</span>`:''}${n?`<span title="${esc(r.limit||c.limit)}">${icon('files',15)}${n}</span>`:''}${!n&&!label?`<span class="quiet">Limit TBA</span>`:''}</div>`;
}
function actions(c) {
  return `<div class="actions"><a class="iconbutton" title="Official website · ${shortName(c)}" href="${esc(c.url)}" aria-label="Official website for ${shortName(c)}" target="_blank" rel="noopener noreferrer">${icon('external-link',19)}</a>${bookmark(c.key)}</div>`;
}
const detailKey=(c,index)=>c.key+'-'+c.year+'-'+index;
function card(row,now) {
  const {c,key,r,index,next:e,state}=row;
  const time=eventTime(e,zone);
  const clock=state==='closed'?'<span class="counter off">Closed</span>':state==='pending'?'<span class="counter off">Pending</span>':liveTag(e,now);
  const date=e?dateText(e,zone):'To be announced';
  return `<article class="card ${state}" data-item="${detailKey(c,index)}">
      <div class="cardhead">
        <h2><button class="opener" data-open="${detailKey(c,index)}" aria-label="View details for ${shortName(c)}">${shortName(c)}</button></h2>
        ${tier(key)}${actions(c)}
      </div>
      ${venue(c)}
      <div class="milestone">
        <div class="milestone-head"><span>${esc(nextLabel(row))}</span>${clock}</div>
        <div class="date"><span>${date}</span>${time?`<span class="at">${time}</span>`:''}</div>
        <div class="secondary">${otherDates(row)}</div>
      </div>
      <div class="cardfoot">${areaTag(key)}${footerMeta(c,r,index)}</div>
    </article>`;
}
function listView(rows) {
  return `<div class="tablewrap"><table class="listing"><thead><tr><th>Conference</th><th>Next date</th><th>Paper</th><th>Reviews / response</th><th>Decision</th><th>Limit</th><th aria-label="Actions"></th></tr></thead><tbody>${rows.map(row=>{
    const {c,r,next:e,state,index}=row;
    const score=feedback.filter(t=>t!=='initial'||c.key==='VLDB').map(t=>get(r,t)).find(Boolean);
    const decision=get(r,'decision')||get(r,'initial');
    const cell=(ev,sub)=>`<td>${dateText(ev,zone)}${ev?`<small>${esc(sub||eventTime(ev,zone))}</small>`:''}</td>`;
    return `<tr data-item="${detailKey(c,index)}"><td><button class="listtitle" data-open="${detailKey(c,index)}">${shortName(c)} ${tier(c.key)}</button>${venue(c,false)}</td>
      <td>${state==='closed'?'Closed':state==='pending'?'Pending':dateText(e,zone)}<small>${state==='closed'?'':esc(nextLabel(row))}</small></td>
      ${cell(get(r,'paper'))}${cell(score,score?.label)}${cell(decision,decision?.approx?'Approximate':decision?.type==='initial'?'Initial':'')}
      <td>${capText(c,r)||'TBA'}</td><td>${actions(c)}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}
function emptyState() {
  const noSaved=page==='saved'&&!saved.length;
  return `<div class="empty">${icon(noSaved?'bookmark':'search',34)}<h2>${noSaved?'No saved conferences yet':'No matching conferences'}</h2>
    <p>${noSaved?'Select the bookmark on any conference to save it in this browser.':'Try a different name or clear the filters.'}</p>
    ${noSaved?'<a href="#conferences" class="button filled">Browse conferences</a>':'<button class="button filled" data-action="reset">Clear filters</button>'}</div>`;
}
function render(controls=true) {
  const now=Date.now();
  today=dateAt(now,zone);
  const cal=page==='calendar';
  all('[data-nav]').forEach(a=>a.dataset.nav===page?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  all('[data-zone]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.zone===zone)));
  $('#clock').title=zoneName[zone];
  $('#clock').setAttribute('aria-label',zoneName[zone]);
  $('#liveTime').textContent=clockAt(now,zone);
  $('#today').textContent=weekdayDate(today);
  $('#title').textContent=({calendar:'Deadline calendar',conferences:'Conference deadlines',saved:'Saved conferences'})[page];
  document.title=$('#title').textContent+' · Paperclock';
  $('#search').value=filters.search;
  $('#shortcut').hidden=!!filters.search;
  $('#clear').hidden=!filters.search;
  if(controls)toolbar();
  const rows=candidates(data,{...settings(),status:cal?'':filters.status},now,zone);
  $('#count').textContent=rows.length+' conference'+(rows.length===1?'':'s');
  $('#results').innerHTML=cal?calendar(now):!rows.length?emptyState():layout==='grid'?
    '<div class="grid">'+rows.map(row=>card(row,now)).join('')+'</div>':listView(rows);
  updateSaved();
  rollover=Math.min(Infinity,...data.flatMap(c=>c.rounds.flatMap(r=>r.events.filter(e=>timed(e)&&future(e,now,zone)).map(e=>order(e,zone)))));
}
function tick() {
  const now=Date.now();
  $('#liveTime').textContent=clockAt(now,zone);
  if(now>=rollover||dateAt(now,zone)!==today) {
    render();
    if(focusItem)showDetails(focusItem,true);
  }
  for(const el of all('[data-until]')) {
    const value=remaining({when:el.dataset.until,approx:el.dataset.approx==='true'},now,zone,el.dataset.precise==='true');
    if(el.textContent!==value)el.textContent=value;
  }
}

const shortEvent={abstract:'Abstract',paper:'Paper',registration:'Registration',checklist:'Checklist',fees:'Fee due',supplement:'Supplement',stage:'Phase 1',reviews:'Reviews',response:'Response',end:'Response due',discussion:'Discussion',close:'Discussion ends',meta:'Meta-reviews',commit:'Commitment',initial:'First decision',revision:'Revision',decision:'Decision',camera:'Camera-ready'};
const eventsNow=()=>eventList(data,settings(),Date.now(),zone);
function calendar(now) {
  const [y,m]=month.split('-').map(Number);
  const first=Date.UTC(y,m-1,1);
  const lead=(new Date(first).getUTCDay()+6)%7;
  const length=new Date(Date.UTC(y,m,0)).getUTCDate();
  const name=new Date(first).toLocaleString('en-US',{month:'long',year:'numeric',timeZone:'UTC'});
  const events=eventList(data,settings(),now,zone).filter(x=>x.date.startsWith(month));
  const cellCount=Math.ceil((length+lead)/7)*7;
  const cells=Array.from({length:cellCount},(_,i)=>{
    const date=new Date(first+(i-lead)*day).toISOString().slice(0,10);
    const current=date.startsWith(month);
    const group=events.filter(t=>t.date===date);
    const currentDay=date===today;
    return `<div class="cell${current?'':' outside'} ${currentDay?'today':''} ${date===selectedDate?'selected':''}">
      <button class="day" data-day="${date}" aria-label="${toDate(date)} · ${group.length} event${group.length===1?'':'s'}" ${currentDay?'aria-current="date"':''}>${Number(date.slice(-2))}</button>
      ${group.slice(0,3).map(({c,e,index})=>`<button class="cevent ${groupOf(e.type)}" title="${esc(shortName(c)+' · '+e.label+' '+eventTime(e,zone))}" data-open="${detailKey(c,index)}"><b>${c.key}</b> ${shortEvent[e.type]}</button>`).join('')}
      ${group.length>3?`<button class="more" data-day="${date}">+${group.length-3} more</button>`:''}
      <div class="minidots">${group.slice(0,4).map(({e})=>`<i class="${groupOf(e.type)}"></i>`).join('')}</div>
    </div>`;
  }).join('');
  const shown=events.filter(x=>!selectedDate||x.date===selectedDate);
  return `<section class="calendar">
    <div class="calhead">
      <h2>${name}</h2><div class="calnav">
        <button class="iconbutton" aria-label="Previous month" data-month="-1">${icon('chevron-left',20)}</button>
        <button data-month="0" class="button small">Today</button>
        <button class="iconbutton" aria-label="Next month" data-month="1">${icon('chevron-right',20)}</button>
      </div>
      <button class="button small download" data-action="export-month" ${events.length?'':'disabled'}>${icon('download',16)}<span>Export month</span></button>
    </div>
    <div class="week">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>`<div>${d}</div>`).join('')}</div>
    <div class="daygrid">${cells}</div>
    <div class="legend">${Object.entries(kinds).map(([key,label])=>`<span><i class="${key}"></i>${label}</span>`).join('')}</div>
    </section>
    <section class="agenda" id="agenda"><div class="section-title"><h2>${selectedDate?toDate(selectedDate):'This month'}</h2>${selectedDate?'<button class="foot-btn" data-action="show-month">Show whole month</button>':''}</div>
    ${shown.map(({c,r,index,e,date})=>`<button class="agenda-row" data-open="${detailKey(c,index)}"><time>${toDate(date,false)}</time><i class="${groupOf(e.type)}"></i><b>${shortName(c)}</b><span>${esc(e.label)}${c.rounds.length>1?' · '+esc(r.name):''}</span><span>${timed(e)?eventTime(e,zone):e.approx?'Approximate':'Date only'}</span></button>`).join('')||'<p class="muted">No matching events for this period.</p>'}</section>`;
}
function toggleSave(key) {
  const was=saved.includes(key);
  saved=was?saved.filter(x=>x!==key):[...saved,key];
  const held=store.set('saved',saved);
  updateSaved();
  if(page==='saved'||(page==='calendar'&&filters.onlySaved))render(false);
  if(!modal.open)notify(!held?'Saved changes apply to this session only.':key+(was?' removed from saved':' saved in this browser'));
}
function exportICS(list,file) {
  if(!list.length)return;
  const blob=new Blob([eventsICS(list,Date.now())],{type:'text/calendar;charset=utf-8'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download=file+'.ics';
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),15000);
}
const closeBtn=`<button class="iconbutton close" aria-label="Close" data-action="close">${icon('x',22)}</button>`;
const zoneSwitch=()=>`<div class="switch zones" role="group" aria-label="Time zone">${Object.keys(zoneName).map(k=>`<button data-zone="${k}" title="${zoneName[k]}" aria-pressed="${zone===k}">${k}</button>`).join('')}</div>`;
function roundNav(c,index) {
  if(c.rounds.length===1)return '';
  const h=c.group==='cycle'?'Cycle':c.group==='track'?'Track':'Round';
  return `<section class="roundblock">
    <div class="section-title"><h3>${h==='Track'?'Paper tracks':'Submission '+h.toLowerCase()+'s'}</h3><span class="muted">${zone}</span></div>
    <div class="round-table">
      <div class="round-row row-labels"><span>${h}</span><span>Abstract</span><span>Paper</span><span>${c.key==='VLDB'?'Initial decision':'Decision'}</span></div>
      <div class="rscroll">
        ${c.rounds.map((r,i)=>{
          const d=get(r,'decision')||get(r,'initial');
          const cell=e=>`<span title="${e?dateText(e,zone)+' '+eventTime(e,zone):'Not listed'}">${e?dateText(e,zone,false)+(Number(eventDate(e,zone).slice(0,4))!==c.year?" ’"+eventDate(e,zone).slice(2,4):''):'—'}</span>`;
          return `<button class="round-row" aria-pressed="${index===i}" data-round="${i}"><span>${esc(r.name)}</span>${cell(get(r,'abstract'))}${cell(get(r,'paper'))}${cell(d)}</button>`;
        }).join('')}
      </div>
    </div>
  </section>`;
}
function timeline(c,r,now) {
  if(!r.events.length)return '<p class="muted">The submission and decision schedule is pending.</p>';
  const next=r.events.find(e=>future(e,now,zone));
  const score=!!get(r,'reviews');
  return `<div class="timeline">
    ${r.events.map(e=>{
      const isNext=e===next;
      return `<div class="eventrow ${isNext?'upnext':!future(e,now,zone)?'past':''}">
        <span class="etype">${esc(e.label)}${e.feed?' *':''}</span>
        <span class="edate">${dateText(e,zone)} ${timed(e)?`<span>${eventTime(e,zone)}</span>`:e.approx?'<span>Approx.</span>':''}</span>
        ${isNext?`<div class="nexttimer">${liveTag(e,now,true)}</div>`:''}
      </div>`;
    }).join('')}</div>
    ${score||get(r,'initial')&&c.key==='VLDB'?'':`<p class="caption">${get(r,'response')||get(r,'discussion')?'The response or discussion window is shown. A separate score release time has not been confirmed.':'A separate review release date has not been confirmed.'}</p>`}`;
}
function showDetails(item,keep=false) {
  const [key,year,idx]=item.split('-');
  const c=data.find(x=>x.key===key&&x.year===Number(year));
  if(!c||!c.rounds[+idx])return false;
  const r=c.rounds[+idx],now=Date.now(),index=+idx;
  const editions=data.filter(x=>x.key===key).sort((a,b)=>b.year-a.year);
  const oldScroll=keep?$('.modalbody')?.scrollTop||0:0;
  const oldRounds=keep?$('.rscroll')?.scrollTop:undefined;
  focusItem=item;
  const labels=c.rounds.length>1?' · '+esc(r.name):'';
  const basicLimit=c.live?'Check the current call for the per-author limit.':c.pending||!r.events.length?'The organizers have yet to publish a submission limit.':'The listed call does not specify a numerical submission cap.';
  const sources={...c.sources,'CCFDDL':ccfURL(c.key,c.pending?'':c.year)};
  const policy=(title,text)=>text?`<div class="rule"><b>${title}</b><span>${esc(text)}</span></div>`:'';
  modal.innerHTML=`<div class="modalhead">
    <div class="modaltitle"><h2 id="modal-title">${shortName(c)}</h2>${tier(key)}</div>
    <div class="mod-tools">${bookmark(key)}${closeBtn}</div>
    </div>
    <div class="modalbody">
      <div class="fullname">${esc(venues[key][2])}</div>
      ${venue(c)}
      <div class="modactions">
        ${link(c.url,'Official site','button filled')}
        ${editions.length>1?selectControl('edition','',Object.fromEntries(editions.map(ed=>[ed.year,'Edition '+ed.year])),String(year),'','edition','Edition'):''}
        ${zoneSwitch()}
      </div>
      ${r.conflict?'<p class="warning">CCFDDL reports a different submission time. Check the official call before submitting.</p>':''}
      ${c.live?'<p class="warning">New dates from CCFDDL. Check the latest official call for changes and restrictions.</p>':''}
      ${roundNav(c,index)}
      <section class="policy">
        <h3>Submission rules${labels}</h3>
        ${policy('Author limit',r.limit||c.limit||basicLimit)}
        ${policy('Submission fee',r.fee||c.fee)}
        ${policy('Requirements',r.note||c.note)}
      </section>
      <section class="timing">
        <div class="section-title"><h3>Important dates</h3>${r.events.length?`<button class="foot-btn" data-action="ics" title="Download dates for this track or round">${icon('calendar-plus',17)}Add to calendar</button>`:''}</div>
        ${timeline(c,r,now)}
        ${c.detail?`<p class="caption">${esc(c.detail)}</p>`:''}
        ${c.live&&r.events.some(e=>e.feed)?'<p class="caption">* Added from the CCFDDL catalog.</p>':''}
      </section>
      <section class="sources"><h3>Sources</h3>
        <div class="linkset">${Object.entries(sources).map(([t,u])=>link(u,t)).join('')}</div>
        <p class="caption">${esc(zoneName[zone])}. Dates without a clock stay on the published day. ${c.live?'Includes CCFDDL updates.':'Checked '+toDate(c.checked||verified)+'.'}</p>
      </section>
    </div>`;
  if(!modal.open)modal.showModal();
  $('.modalbody').scrollTop=oldScroll;
  const container=$('.rscroll');
  if(container){
    const active=container.querySelector('[aria-pressed=true]');
    container.scrollTop=oldRounds??Math.max(0,active.offsetTop-(container.clientHeight-active.clientHeight)/2);
  }
  updateSaved();
  return true;
}
function showInfo() {
  focusItem=null;
  modal.innerHTML=`<div class="modalhead"><h2 id="modal-title">Dates &amp; sources</h2>${closeBtn}</div>
    <div class="modalbody info">
      <h3>Conference coverage</h3>
      <p>Paperclock covers the main research tracks of ${Object.keys(venues).length} conferences. The grid shows one edition per series, with upcoming submissions first. Pick another edition or round in the conference details. Conference dates can include tutorials and workshops.</p>
      <h3>Time zones</h3>
      <p>AoE means Anywhere on Earth (UTC−12). CST means China Standard Time (UTC+8). Deadlines with a time convert between the two. Dates without times stay on the day published by the organizers. A tilde (~) marks an approximate date.</p>
      <h3>Reviews and decisions</h3>
      <p>Some organizers only announce when authors can respond. A response opening, an ARR meta-review and a final acceptance decision are separate events. “TBA” means the information is unconfirmed. A missing limit or fee does not imply unlimited or free submissions.</p>
      <h3>Updates</h3>
      <p>${esc(scheduleStatus)} The calendar syncs on the first day of each month at noon AoE. We also check CCFDDL when you open this page. See each edition for its last review date and official sources.</p>
      <p>${esc(feedStatus)}</p>
      <div class="linkset">${link('https://ccfddl.com/','CCFDDL')}${link('https://aclrollingreview.org/dates','ARR schedule')}${link('https://aclrollingreview.org/sustainable-reviewing-2026','ARR limits')}</div>
      <h3>Saved conferences</h3><p>Bookmarks, time zone and layout preferences stay in this browser. Calendar downloads contain the selected dates at export time.</p>
    </div>`;
  modal.showModal();
}

function reset() {
  Object.assign(filters,{area:'',rank:'',status:'',search:'',sort:'next',kind:'',onlySaved:false});
  selectedDate='';
}
function route() {
  const [view,detail]=location.hash.slice(1).split('/');
  const nextPage=['conferences','saved','calendar'].includes(view)?view:'conferences';
  if(nextPage!==page){
    page=nextPage;reset();window.scrollTo(0,0);
  }
  render();
  if(detail && showDetails(detail))return;
  focusItem=null;
  if(modal.open)modal.close();
}
function openDetail(value,keep=false) {
  if(!showDetails(value,keep))return;
  const url='#'+page+'/'+value;
  if(keep)history.replaceState(history.state,'',url);
  else history.pushState({detail:true},'',url);
}
function closeDetail() {
  if(!focusItem){modal.close();return}
  const back=history.state?.detail;
  focusItem=null;
  modal.close();
  if(back)history.back();else history.replaceState(null,'','#'+page);
}
function selectZone(z) {
  if(z===zone)return;
  zone=z; store.set('zone',zone);
  render();
  if(focusItem)showDetails(focusItem,true);
  else notify(zoneName[zone]);
}
$('#info').onclick=showInfo;
$('#search').oninput=e=>{filters.search=e.target.value;render(false)};
$('#clear').onclick=()=>{filters.search='';render(false);$('#search').focus()};
modal.addEventListener('cancel',e=>{e.preventDefault();closeDetail()});
modal.addEventListener('click',e=>{
  if(e.target!==modal)return;
  const b=modal.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeDetail();
});
document.addEventListener('keydown',e=>{
  if(modal.open||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key==='/'&&document.activeElement!==$('#search')){
    e.preventDefault();$('#search').focus();
  }
  if(e.key==='Escape'&&document.activeElement===$('#search')){
    e.preventDefault();filters.search='';render(false);$('#search').blur();
  }
});
document.addEventListener('change',e=>{
  const id=e.target.dataset.select;
  if(!id)return;
  const value=e.target.value;
  if(id==='edition'){
    const key=focusItem.split('-')[0];
    const row=candidates(data.filter(c=>c.key===key&&c.year===Number(value)),{},Date.now(),zone)[0];
    if(row){openDetail(detailKey(row.c,row.index),true);$('.modalbody').scrollTop=0;}
  }else {
    filters[id]=value;selectedDate='';render();
    $('select[data-select="'+id+'"]')?.focus({preventScroll:true});
  }
});
document.addEventListener('click',event=>{
  const target=event.target.closest('a, button, [data-item]');
  if(!target)return;
  const d=target.dataset;
  if(target.tagName==='A'){
    if(target.classList.contains('brand')&&page==='conferences'){reset();render();window.scrollTo(0,0)}
    return;
  }
  if(d.zone)return selectZone(d.zone);
  if(d.save)return toggleSave(d.save);
  if(d.layout){
    layout=d.layout;store.set('layout',layout);render();
    return;
  }
  if(d.open||d.item)return openDetail(d.open||d.item);
  if(d.round!=null){
    openDetail(focusItem.replace(/-\d+$/,'-'+d.round),true);
    return;
  }
  if(d.month!=null) {
    const [y,m]=month.split('-').map(Number);
    month=+d.month?new Date(Date.UTC(y,m-1+Number(d.month),1)).toISOString().slice(0,7):today.slice(0,7);
    selectedDate='';render(false);return;
  }
  if(d.day){
    month=d.day.slice(0,7);selectedDate=d.day===selectedDate?'':d.day;render(false);
    if(selectedDate)$('#agenda').scrollIntoView({block:'nearest'});
    return;
  }
  switch(d.action) {
    case 'close':closeDetail();break;
    case 'reset':reset();render();break;
    case 'show-month':selectedDate='';render(false);break;
    case 'only':filters.onlySaved=!filters.onlySaved;selectedDate='';render();break;
    case 'ics':{
      const events=eventList(data,{},Date.now(),zone).filter(x=>detailKey(x.c,x.index)===focusItem);
      exportICS(events,'Paperclock-'+focusItem);break;
    }
    case 'export-month':exportICS(eventsNow().filter(x=>x.date.startsWith(month)),'Paperclock-'+month);break;
  }
});
async function syncCatalog() {
  let reviewed=snapshot;
  try {
    const catalog=await fetch(new URL('./catalog.json',import.meta.url),{cache:'no-cache',credentials:'omit',signal:AbortSignal.timeout(8000)});
    if(!catalog.ok)throw Error();
    const shared=await catalog.json();
    if(!Array.isArray(shared.editions)||!Object.keys(venues).every(k=>shared.editions.some(c=>c.key===k)))throw Error();
    reviewed=shared.editions;
    const entries=new Map([...reviewed,...shared.cached].map(c=>[c.key+'-'+c.year,c]));
    data=[...entries.values()];
    scheduleStatus=shared.ccfChecked?'Last CCFDDL sync on '+toDate(shared.ccfChecked)+' (AoE).':'Showing the reviewed calendar.';
    render(false);
    if(focusItem)showDetails(focusItem,true);
  } catch {
    scheduleStatus='Showing the backup calendar from '+toDate(verified)+'.';
  }
  try {
    const result=await fetch(catalogURL,{cache:'no-cache',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)});
    if(!result.ok)throw Error('Catalog unavailable');
    const enriched=fromFeed(await result.json(),reviewed);
    const changed=[...data,...enriched].some(c=>c.live||c.rounds.some(r=>r.conflict));
    data=enriched;
    feedStatus='CCFDDL checked on '+toDate(dateAt(Date.now(),'CST'))+' (CST).';
    if(changed){render(false);if(focusItem)showDetails(focusItem,true)}
  } catch {
    feedStatus='The live CCFDDL comparison is temporarily unavailable.';
  }
  if(modal.open&&!focusItem)showInfo();
}
window.addEventListener('hashchange',route);
window.addEventListener('pageshow',tick);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
route();setInterval(tick,1000);syncCatalog();
