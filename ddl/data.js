// Calendar dates stay in the organisers' calendar. Only deadlines with a stated time
// become instants. New CCFDDL records can supplement this reviewed snapshot.
export const verified = '2026-12-28';
export const areas = {nlp:'NLP',ml:'Machine Learning',db:'Databases',dm:'Data Mining',ai:'AI',mm:'Multimedia',other:'Other'};
export const venues = {
  ACL: ['nlp','A','Annual Meeting of the Association for Computational Linguistics'],
  EMNLP: ['nlp','B','Conference on Empirical Methods in Natural Language Processing'],
  NAACL: ['nlp','B','Conference of the North American Chapter of the Association for Computational Linguistics'],
  ICLR: ['ml','A','International Conference on Learning Representations'],
  NeurIPS: ['ml','A','Conference on Neural Information Processing Systems','NIPS'],
  ICML: ['ml','A','International Conference on Machine Learning'],
  ICDE: ['db','A','IEEE International Conference on Data Engineering'],
  VLDB: ['db','A','International Conference on Very Large Data Bases','PVLDB'],
  SIGMOD: ['db','A','ACM SIGMOD International Conference on Management of Data','PACMMOD'],
  WWW: ['dm','A','The ACM Web Conference','TheWebConf SIGWEB'],
  KDD: ['dm','A','ACM SIGKDD Conference on Knowledge Discovery and Data Mining','SIGKDD'],
  WSDM: ['dm','B','ACM International Conference on Web Search and Data Mining','SIGWEB SIGIR'],
  CIKM: ['dm','B','ACM International Conference on Information and Knowledge Management','SIGWEB SIGIR'],
  SIGIR: ['dm','A','International ACM SIGIR Conference on Research and Development in Information Retrieval'],
  ACMMM: ['mm','A','ACM International Conference on Multimedia','ACM MM SIGMM'],
  COLM: ['other','','Conference on Language Modeling'],
  WISE: ['other','B','International Conference on Web Information Systems Engineering'],
  DASFAA: ['other','B','International Conference on Database Systems for Advanced Applications'],
  AAAI: ['ai','A','AAAI Conference on Artificial Intelligence'],
  IJCAI: ['ai','B','International Joint Conference on Artificial Intelligence'],
  ECAI: ['ai','B','European Conference on Artificial Intelligence'],
  AAMAS: ['ai','B','International Conference on Autonomous Agents and Multiagent Systems']
};
export const catalogURL = 'https://ccfddl.com/conference/allconf.json';
export function ccfVenue(key) {
  const title = {KDD:'SIGKDD',ACMMM:'ACM MM'}[key] || key;
  const sub = key==='WWW' ? 'MX' : key==='ACMMM' ? 'CG' :
    ['db','dm'].includes(venues[key][0]) || ['WISE','DASFAA'].includes(key) ? 'DB' : 'AI';
  return {title,sub};
}
export function ccfURL(key, year='') {
  const {title,sub}=ccfVenue(key);
  const slug=title.toLowerCase().replaceAll(' ','-');
  return 'https://ccfddl.com/venues/'+sub.toLowerCase()+'/'+slug+(year?'-'+year:'')+'/';
}
export const labels = {
  abstract:'Abstract deadline',paper:'Paper deadline',registration:'Reviewer registration',checklist:'Responsible NLP checklist',
  fees:'Submission fee due',supplement:'Supplementary material',stage:'First-stage decision',reviews:'Reviews released',
  response:'Author response opens',end:'Author response closes',discussion:'Discussion opens',close:'Discussion ends',
  meta:'Meta-reviews released',commit:'Commitment deadline',initial:'Initial decision',revision:'Revision deadline',
  decision:'Decision',camera:'Camera-ready deadline'
};
const timed = new Set(['abstract','paper','registration','checklist','fees','supplement','end','close','commit','revision','camera']);
export const aoe = day => day+'T23:59:59-12:00';
export const pad = n => String(n).padStart(2,'0');
// PT is an IANA region. Re-evaluate the UTC offset at the candidate instant for DST.
export function pacific(day,clock='17:00:00') {
  const fmt = new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',timeZoneName:'longOffset'});
  let offset = '-08:00';
  for (let i=0;i<2;i++) {
    offset = fmt.formatToParts(new Date(day+'T'+clock+offset)).find(p=>p.type==='timeZoneName').value.slice(3);
  }
  return day+'T'+clock+offset;
}
export function round(name, dates={}, props={}) {
  const events = Object.entries(dates).filter(([,value])=>value).map(([type,value])=>{
    const approx = value.startsWith('~');
    let when = value.replace(/^~/,'');
    const dateOnly = when.startsWith('=');
    if (dateOnly) when = when.slice(1);
    if (!dateOnly && timed.has(type) && when.length===10) when=aoe(when);
    return {type,when,approx,label:props.labels?.[type]||labels[type]};
  });
  return {name,events,...props};
}
export function edition(key,year,place,dates,url,props={}) {
  return {key,year,place,dates,url,rounds:[round('Main track')],sources:{},...props};
}
const arrSources = {'ARR schedule':'https://aclrollingreview.org/dates','ARR limits':'https://aclrollingreview.org/sustainable-reviewing-2026'};
const arr = {
  cap:20, limit:'20 papers per author per ARR cycle, including at most 5 as first or joint first author.',
  note:'Each qualified service contributor can support up to two papers per cycle for guaranteed review. Commitment is a separate step after ARR review.'
};
const icml='https://icml.cc/Conferences/2027/';
const iclr='https://iclr.cc/Conferences/2027/';
const aamas='https://warwick.ac.uk/fac/sci/dcs/aamas2027/';
const sigir='https://sigir2027.org/';
const www='https://www2027.thewebconf.org/';
const wsdm='https://www.wsdm-conference.org/2027/';
const vldb='https://www.vldb.org/2027/';
const icde='https://icde2027.github.io/';
const ij='https://2027.ijcai.org/';
const main=(dates,opts)=>[round('Main track',dates,opts)];
function sigmodRound(year,idx,response,end,initial,revision,decision) {
  const month=year+'-'+pad(idx*3+1);
  return round('Round '+(idx+1),{abstract:month+'-10',paper:month+'-17',response,end,initial,revision,decision},
    {labels:{abstract:'Abstract & conflicts',response:'Author feedback opens',end:'Author feedback closes',initial:'Accept, reject or revise',decision:'Final decision'}});
}
const vldbRounds=Array.from({length:12},(_,i)=>{
  const m=3+i;
  const day=(diff,d)=>new Date(Date.UTC(2026,m+diff,d)).toISOString().slice(0,10);
  return round(new Date(day(0,1)).toLocaleString('en-US',{month:'short',year:'numeric',timeZone:'UTC'}),{
    abstract:pacific(day(-1,25)),paper:pacific(day(0,1)),initial:'~'+day(1,15)
  },{labels:{initial:'Reviews & initial decision'}});
});
export const snapshot = [
  edition('ACL',2027,'Kyoto, Japan','Aug 17–22, 2027','https://2027.aclweb.org/',{
    ...arr,sources:{'Call for papers':'https://2027.aclweb.org/calls/main/',...arrSources},
    rounds:[round('January ARR',{paper:'2027-01-04',registration:'2027-01-06',checklist:'2027-01-06',response:'2027-02-14',end:'2027-02-18',meta:'2027-03-09',commit:'2027-03-15',decision:'2027-05-07',camera:'2027-05-21'},
      {labels:{paper:'ARR paper deadline',meta:'Reviews & meta-reviews'}})],
    detail:'The main sessions run Aug 20–22. Feb 14 starts the response window. ARR lists Feb 6 as the reviewers’ internal deadline.'
  }),
  edition('NAACL',2027,'San Francisco, USA','Jun 1–5, 2027','https://2027.naacl.org/',{
    ...arr,sources:{'Call for papers':'https://2027.naacl.org/calls/main_conference_papers/',...arrSources},
    rounds:[round('October ARR',{paper:'2026-10-12',registration:'2026-10-14',response:'2026-11-24',end:'2026-11-30',meta:'2026-12-17',commit:'2026-12-23',decision:'2027-02-10',camera:'2027-03-03'},{labels:{paper:'ARR paper deadline'}})],
    detail:'The October cycle follows the ARR schedule for meta-reviews (Dec 17). The NAACL call lists Dec 18.'
  }),
  edition('EMNLP',2027,'Riviera Maya, Mexico','Nov 2–7, 2027','https://2027.emnlp.org/',{
    ...arr,sources:arrSources,
    rounds:[round('April ARR',{paper:'2027-04-05'},{labels:{paper:'ARR paper deadline'}})],
    detail:'The venue is Barceló Maya Riviera. The conference lists April 5 for ARR submission. Response, commitment and decision dates are pending.'
  }),
  edition('ICML',2027,'Rio de Janeiro, Brazil','Jul 31 – Aug 6, 2027',icml,{
    cap:20, limit:'20 papers per author, including coauthored submissions. Authors ineligible to review may appear on at most 2.',
    fee:'US$20 per paper. Eligible teams can request a US$10 rate or a waiver. Pay through OpenReview by Jan 28 AoE.',
    note:'Each author can be on only one paper without an eligible reviewer. Three or more submissions require program committee service.',
    detail:'The main conference runs Aug 2–4. April 7 is the discussion start. A separate review release date has yet to be confirmed.',
    sources:{'Call for papers':icml+'CallForPapers','Important dates':icml+'Dates','Review schedule':icml+'ReviewerInstructions'},
    rounds:main({abstract:'2027-01-14',paper:'2027-01-22',fees:'2027-01-28',stage:'2027-02-23',discussion:'2027-04-07',close:'=2027-04-13',decision:'2027-05-03'},{labels:{stage:'First-stage rejections'}})
  }),
  edition('ICLR',2027,'San Francisco, USA','Apr 26–30, 2027',iclr,{
    cap:20,limit:'20 papers per author. At most one may lack an eligible reciprocal reviewer.',
    note:'Authors on 3 or more papers must review unless exempt. Main sessions run Apr 26–28.',
    sources:{'Call for papers':iclr+'CallForPapers','Author guidelines':iclr+'AuthorGuidelines'},
    rounds:main({abstract:'2026-09-18',paper:'2026-09-25',reviews:'2026-11-05',discussion:'2026-11-05',close:'=2026-11-18',decision:'2026-12-16'})
  }),
  edition('NeurIPS',2027,'Europe · City TBA','','https://neurips.cc/Conferences/FutureMeetings',{
    pending:true,detail:'The future meetings page lists Europe. The city, full schedule and submission rules are pending.',
    sources:{'Conference series':'https://neurips.cc/','OpenReview update':'https://blog.neurips.cc/2026/12/15/our-continued-support-for-openreview/'}
  }),
  edition('NeurIPS',2026,'Sydney, Atlanta & Paris','Dec 2026','https://neurips.cc/Conferences/2026',{
    sources:{'Important dates':'https://neurips.cc/Conferences/2026/Dates','Call for papers':'https://neurips.cc/Conferences/2026/CallForPapers'},
    detail:'Main sessions ran Dec 8–10 in Sydney, Australia, and Dec 9–11 in Atlanta, USA and Paris, France.',
    rounds:main({abstract:'2026-05-04',paper:'2026-05-06',reviews:'2026-07-22',discussion:'2026-07-27',close:'=2026-08-03',decision:'2026-09-24'})
  }),
  edition('COLM',2027,'','','https://colm.cc/',{
    pending:true,detail:'The next call and venue are pending. COLM has no CCF A or B listing in the current catalog.'
  }),
  edition('COLM',2026,'San Francisco, USA','Oct 6–9, 2026','https://colm.cc/Conferences/2026',{
    cap:25,limit:'25 papers per author for the 2026 edition.',sources:{'Call for papers':'https://colm.cc/Conferences/2026/CallForPapers'},
    rounds:main({abstract:'2026-03-26',paper:'2026-03-31',response:'2026-05-22',end:'2026-06-08',decision:'2026-07-08'})
  }),
  edition('VLDB',2027,'Athens, Greece','Aug 23–27, 2027',vldb,{
    cap:2, unit:'month',limit:'2 papers per author per month and 12 across PVLDB volume 20. Withdrawn submissions do not count toward the annual total.',
    rounds:vldbRounds,group:'cycle',
    note:'An abstract is mandatory by the 25th of the preceding month. Submissions close at 17:00 Pacific time. Initial reviews usually arrive on the 15th of the following month.',
    detail:'The first decision can request a revision. Papers accepted after July 1, 2027 roll over to VLDB 2028.',
    sources:{'Submission guidelines':vldb+'submission-guidelines.html','Important dates':vldb+'important-dates.html','Research track':vldb+'call-for-research-track.html'}
  }),
  edition('VLDB',2028,'Marrakech, Morocco','Aug 28 – Sep 1, 2028','https://www.vldb.org/2028/',{
    sources:{'Important dates':'https://www.vldb.org/2028/important-dates.html'},
    detail:'The next volume’s deadlines and author limits are pending.'
  }),
  edition('ICDE',2027,'Copenhagen, Denmark','May 17–21, 2027',icde,{
    cap:5,unit:'round',limit:'5 papers per author per round, combining regular and EAB research papers.',
    note:'Deadlines use 17:00 Pacific time. Both notification dates are approximate. Rejected papers have a one-year wait before resubmission.',
    sources:{'Research track':icde+'cf-research-papers.html','Submission guidelines':icde+'submission-guidelines.html'},
    rounds:[round('Round 1',{paper:pacific('2026-06-11'),response:'2026-08-08',end:pacific('2026-08-15'),decision:'~2026-09-10'}),
      round('Round 2',{paper:pacific('2026-11-11'),response:'2027-01-08',end:pacific('2027-01-15'),decision:'~2027-02-10'})]
  }),
  edition('SIGMOD',2028,'Seoul, South Korea','Jun 17–23, 2028','https://2028.sigmod.org/',{
    cap:3,unit:'round',limit:'3 papers per author in any one round and 10 total across all four research rounds.',
    note:'Register the abstract and declare conflicts one week before the paper deadline. Authors with three submissions in a round may need to serve on the PC to keep their third paper eligible.',
    sources:{'Research call':'https://2028.sigmod.org/calls/sigmod-research/'},
    rounds:[
      sigmodRound(2027,0,'2027-03-16','2027-03-23','2027-04-25','2027-05-25','2027-06-18'),
      sigmodRound(2027,1,'2027-06-14','2027-06-25','2027-07-28','2027-08-27','2027-09-20'),
      sigmodRound(2027,2,'2027-09-13','2027-09-20','2027-10-23','2027-11-22','2027-12-16'),
      sigmodRound(2027,3,'2027-12-14','2027-12-21','2028-01-23','2028-02-22','2028-03-17')
    ]
  }),
  edition('SIGMOD',2027,'Huntington Beach, USA','Jun 13–18, 2027','https://2027.sigmod.org/',{
    cap:10,limit:'10 papers per author across the four research rounds in the 2027 edition.',
    sources:{'Research call':'https://2027.sigmod.org/calls_papers_sigmod_research.shtml','Important dates':'https://2027.sigmod.org/calls_papers_important_dates.shtml'},
    rounds:[
      sigmodRound(2026,0,'2026-03-10','2026-03-17','2026-04-19','2026-05-19','2026-06-12'),
      sigmodRound(2026,1,'2026-06-10','2026-06-17','2026-07-19','2026-08-19','2026-09-12'),
      sigmodRound(2026,2,'2026-09-10','2026-09-17','2026-10-19','2026-11-19','2026-12-12'),
      sigmodRound(2026,3,'2026-12-10','2026-12-17','2027-01-19','2027-02-19','2027-03-12')
    ]
  }),
  edition('KDD',2027,'San Jose, USA','Aug 1–5, 2027','https://kdd2027.kdd.org/',{
    unit:'cycle',group:'cycle',sources:{'Research call':'https://kdd2027.kdd.org/research-track-call-for-papers/','FAQ':'https://kdd2027.kdd.org/frequently-asked-questions/'},
    note:'The research track allows 8 content pages. A revision from the previous cycle needs a “Resubmit” decision and a summary of changes.',
    rounds:[
      round('Cycle 1',{abstract:'2026-07-19',paper:'2026-07-26',response:'2026-09-29',end:'2026-10-13',decision:'2026-11-14'},{cap:7,limit:'7 research submissions per author in Cycle 1.'}),
      round('Cycle 2',{abstract:'2027-01-18',paper:'2027-01-25',response:'2027-03-22',end:'2027-04-04',decision:'2027-05-03',camera:'2027-05-17'},{cap:5,limit:'5 papers per author in Cycle 2. Authors without a previous top-tier conference publication may submit only 1.'})
    ]
  }),
  edition('SIGIR',2027,'San Jose, USA','Jul 19–24, 2027',sigir,{
    group:'track',sources:{'Full papers':sigir+'pages/submit-full.html','Short papers':sigir+'pages/submit-short.html','Policies':sigir+'pages/policies.html'},
    detail:'Main sessions run Jul 20–22. The listed conference span includes workshops.',
    rounds:[
      round('Full papers',{abstract:'2027-01-14',paper:'2027-01-21',decision:'2027-04-05',camera:'2027-04-30'},{note:'9 content pages. Each paper nominates a qualified reviewer. A person can be nominated twice.'}),
      round('Short papers',{abstract:'2027-01-30',paper:'2027-02-04',decision:'2027-04-19',camera:'2027-05-14'},{note:'Up to 4 pages of content, excluding references.'})
    ]
  }),
  edition('WWW',2027,'Dublin, Ireland','May 10–14, 2027',www,{
    cap:7,unit:'type',group:'track',limit:'7 papers per author for each submission type. Long and short papers count separately.',
    sources:{'Research call':www+'research-track-papers/','Important dates':www+'important-dates/'},
    rounds:[
      round('Long papers',{abstract:'2026-10-18',paper:'2026-10-25',reviews:'2026-12-15',response:'2026-12-15',end:'2026-12-20',decision:'2027-01-04',camera:'2027-01-31'},{note:'Up to 8 content pages and 12 pages in total.'}),
      round('Short papers',{abstract:'2026-11-09',paper:'2026-11-16',decision:'2027-01-04',camera:'2027-01-31'},{note:'4 pages in total, including references and any appendix.'})
    ]
  }),
  edition('WSDM',2027,'Hong Kong, China','Feb 15–19, 2027',wsdm,{
    cap:10,unit:'type',group:'track',limit:'10 full papers and 10 short papers per author. The two limits are independent.',
    sources:{'Full papers':wsdm+'cffp.html','Short papers':wsdm+'cfsp.html'},
    rounds:[
      round('Full papers',{abstract:'2026-08-17',paper:'2026-08-24',decision:'2026-11-02'}),
      round('Short papers',{paper:'2026-11-17',decision:'2026-12-19',camera:'2027-01-03'},{note:'The short paper call moved notification from Dec 18 to Dec 19.'})
    ]
  }),
  edition('CIKM',2027,'Sydney, Australia','Nov 1–5, 2027','https://cikm2027.org/',{
    detail:'The conference will take place at the International Convention Centre Sydney. Research submission dates are pending.'
  }),
  edition('ACMMM',2027,'Hong Kong, China','Nov 8–12, 2027','https://2027.acmmm.org/',{
    checked:'2026-12-30',
    detail:'The conference will take place at AsiaWorld-Expo in Hong Kong. The 2026 submission rules apply only to that edition.',
    fee:'Not yet announced for 2027.',
    sources:{'ACM Multimedia 2027':'https://2027.acmmm.org/'}
  }),
  edition('ACMMM',2026,'Rio de Janeiro, Brazil','Nov 10–14, 2026','https://2026.acmmm.org/',{
    checked:'2026-12-30',cap:10,
    limit:'10 papers per author across the Technical, Brave New Ideas and Datasets tracks combined in 2026.',
    note:'Submissions after the first 10 by submission ID were desk-rejected, even if an earlier submission was rejected for another reason.',
    detail:'The official Important Dates page lists July 9 for notification. The original call listed July 7.',
    sources:{'Important dates':'https://2026.acmmm.org/site/important-dates.html','Technical paper rules':'https://2026.acmmm.org/site/cfp-guidelines.html'},
    rounds:main({abstract:'2026-03-25',paper:'2026-04-01',supplement:'2026-04-08',end:'=2026-06-04',decision:'2026-07-09',camera:'=2026-08-06'},
      {labels:{end:'Rebuttal deadline'}})
  }),
  edition('WISE',2027,'Hangzhou, China','Nov 1–5, 2027','https://www.wise-conferences.org/2027/',{
    detail:'The preliminary call lists Jun 30 for regular papers, Aug 15 for notification and Aug 22 for camera-ready copies. These dates are tentative and excluded from countdowns.',
    sources:{'Preliminary call':'https://conferences.sigappfr.org/wise2027/call-for-papers/'}
  }),
  edition('DASFAA',2027,'Shenyang, China','May 27–30, 2027','https://dasfaa2027.github.io/',{
    sources:{'Research track':'https://dasfaa2027.github.io/CallforResearchTrack/list.htm'},
    note:'Research papers can be up to 16 pages including references. The notification date moved from Jan 25 to Feb 4.',
    rounds:main({paper:'2026-11-25',decision:'2027-02-04',camera:'2027-02-20'})
  }),
  edition('IJCAI',2027,'Kyoto, Japan','Aug 7–13, 2027',ij,{
    cap:8,limit:'8 submissions per author across the main and special tracks combined.',
    fee:'US$100 per paper. The fee is waived when none of the authors appears on another IJCAI 2027 submission.',
    note:'An abstract is mandatory. Finalize author details by the paper deadline. The main track allows 7 content pages plus 2 for references.',
    detail:'The separate satellite event takes place Aug 15–17 in Hengqin, China.',
    sources:{'Main track':ij+'ijcai-2027-call-for-papers-main-track/','Submission rules':ij+'ijcai-2027-submission-process/','Fee policy':ij+'primary-paper-initiative/'},
    rounds:main({abstract:'2027-01-04',paper:'2027-01-11',fees:'2027-01-18',stage:'2027-02-25',response:'2027-03-30',end:'2027-04-02',decision:'2027-04-21',camera:'2027-05-07'},{labels:{stage:'Summary rejections'}})
  }),
  edition('AAAI',2027,'Montréal, Canada','Feb 16–23, 2027','https://aaai.org/conference/aaai/aaai-27/',{
    cap:10,limit:'10 technical-track papers per author. AI Alignment and AI for Social Impact are excluded from this count.',
    sources:{'Submission instructions':'https://aaai.org/conference/aaai/aaai-27/submission-instructions/'},
    rounds:main({abstract:'2026-07-21',paper:'2026-07-28',supplement:'2026-07-31',stage:'2026-09-24',response:'2026-10-24',end:'2026-10-31',decision:'2026-11-30'},{labels:{stage:'First-stage rejections'}})
  }),
  edition('ECAI',2027,'Athens, Greece','Oct 2–7, 2027','https://ecai2027.org/',{
    cap:5,limit:'At most 5 as a coauthor and at most 3 as the lead author.',
    note:'The main track permits 7 content pages and 2 pages of references. Main sessions run Oct 4–7.',
    sources:{'Main track':'https://ecai2027.org/calls/main-track.html'},
    rounds:main({abstract:'2027-04-26',paper:'2027-04-30',stage:'2027-06-11',response:'2027-06-26',end:'2027-06-30',decision:'2027-07-16'})
  }),
  edition('AAMAS',2027,'Hanoi, Vietnam','May 3–7, 2027',aamas,{
    group:'track',sources:{'Main track':aamas+'calls/call-for-main-track/','AAAI fast track':aamas+'calls/call-for-aaai-fast-track/','Review policy':aamas+'guidelines-and-policies/reciprocal-reviewer-policy/'},
    rounds:[
      round('Main track',{abstract:'2026-10-01',paper:'2026-10-08',response:'2026-11-20',end:'2026-11-24',decision:'2026-12-21',camera:'2027-01-25'},{note:'Nominate a qualified reviewer at abstract submission or claim an exemption.'}),
      round('AAAI fast track',{paper:'2026-12-11',decision:'2027-02-01',camera:'2027-02-11'},{note:'Restricted to eligible revised, unaccepted AAAI-27 main technical papers. All human scores must be 5 or higher.'})
    ]
  })
];
