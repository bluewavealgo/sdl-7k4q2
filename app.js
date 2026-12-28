(function(){
"use strict";
const APP_SRC=(document.currentScript&&document.currentScript.src)||location.href;
let APP_V="";try{APP_V=new URL(APP_SRC).searchParams.get("v")||"";}catch(e){}
/* ======================= config ======================= */
const FB_CONFIG={apiKey:"AIzaSyASOersv1lrvCSOvkk8w-BHsPcWJedCaHY",authDomain:"sea-days-ledger.firebaseapp.com",projectId:"sea-days-ledger",storageBucket:"sea-days-ledger.firebasestorage.app",messagingSenderId:"287279684615",appId:"1:287279684615:web:95ad2623d06f7d3aeedea2"};
const ADMIN_EMAIL="bluewavealgo@gmail.com";

/* ======================= helpers ======================= */
const $=id=>document.getElementById(id);
const DAY=86400000,pad=n=>String(n).padStart(2,"0");
const MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
function dn(s){if(!s)return null;const [y,m,d]=String(s).split("-").map(Number);if(!y||!m||!d)return null;return Math.round(Date.UTC(y,m-1,d)/DAY);}
function fmt(n){if(n==null)return "—";const d=new Date(n*DAY);return pad(d.getUTCDate())+" "+MON[d.getUTCMonth()]+" "+d.getUTCFullYear();}
const now0=new Date();const TODAY=Math.round(Date.UTC(now0.getFullYear(),now0.getMonth(),now0.getDate())/DAY);
function fyOf(n){const d=new Date(n*DAY);return d.getUTCMonth()>=3?d.getUTCFullYear():d.getUTCFullYear()-1;}
const fyStart=f=>Math.round(Date.UTC(f,3,1)/DAY),fyEnd=f=>Math.round(Date.UTC(f+1,2,31)/DAY);
const fyLabel=f=>f+"-"+String((f+1)%100).padStart(2,"0");
function span(y,m,d){const p=[];if(y)p.push(y+"y");if(m||y)p.push(m+"m");p.push(d+"d");return p.join(" ");}
function ymd(a,b){const s=new Date(a*DAY),e=new Date((b+1)*DAY);let y=e.getUTCFullYear()-s.getUTCFullYear(),m=e.getUTCMonth()-s.getUTCMonth(),d=e.getUTCDate()-s.getUTCDate();
  if(d<0){m--;d+=new Date(Date.UTC(e.getUTCFullYear(),e.getUTCMonth(),0)).getUTCDate();}if(m<0){y--;m+=12;}return span(y,m,d);}
const yrs=d=>(Math.max(0,d)/365).toFixed(2); /* sea time in decimal years: days ÷ 365 */
function approx(days){const y=Math.floor(days/365);const r=days-y*365;const m=Math.floor(r/30);return span(y,m,r-m*30);}
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const nf=n=>(n===""||n==null||isNaN(+n))?"":Number(n).toLocaleString("en-IN");
const uid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);
function lsGet(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function lsSet(k,v){try{localStorage.setItem(k,v);}catch(e){}}
function lsDel(k){try{localStorage.removeItem(k);}catch(e){}}
function lsJSON(k,d){try{const v=JSON.parse(lsGet(k));return v==null?d:v;}catch(e){return d;}}
const when=t=>new Date(t).toLocaleString(undefined,{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
const reduced=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
let toastT=null;function toast(m,ms){const t=$("toast");t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,ms||3800);}

/* ======================= reference lists ======================= */
const TYPES=["Oil Tanker (Crude)","Oil/Chem Product Tanker","Product Tanker","Chemical Tanker","LNG Carrier","LPG Carrier","Bulk Carrier","Container Ship","General Cargo","Car Carrier (PCTC)","Offshore / Other"];
const TYPE_COL={"Oil Tanker (Crude)":"var(--c0)","Oil/Chem Product Tanker":"var(--c1)","Product Tanker":"var(--c2)","Chemical Tanker":"var(--c3)","LNG Carrier":"var(--c4)","LPG Carrier":"var(--c5)","Bulk Carrier":"var(--c6)","Container Ship":"var(--c7)"};
const typeColor=t=>TYPE_COL[t]||"var(--cx)";
const RANKS={"Deck":["Master / Captain","Chief Officer","2nd Officer","3rd Officer","Junior Officer (Deck)","Deck Cadet / Trainee","Bosun","AB (Able Seaman)","OS (Ordinary Seaman)","Pumpman","Deck Fitter"],
 "Engine":["Chief Engineer","2nd Engineer","3rd Engineer","4th Engineer","Junior Engineer","Engine Cadet / TME","ETO (Electro-Technical Officer)","Electrical Officer","Gas Engineer","Motorman","Oiler","Wiper","Fitter"],
 "Catering":["Chief Cook","2nd Cook","Messman / Steward"]};
const ALLRANKS=[].concat(...Object.values(RANKS));
const FLAGS=["Panama","Liberia","Marshall Islands","Singapore","Malta","Bahamas","Hong Kong","Greece","Cyprus","Isle of Man","India","Norway","Denmark","United Kingdom","Japan","Portugal","Antigua and Barbuda","Belgium","Netherlands","Saudi Arabia","Qatar","United Arab Emirates"];
const TOPICS=["All","India & Seafarers","Tankers","LNG & Gas","Safety & Security","Markets & Trade","Regulation","General"];
/* news comes straight from public shipping feeds, fetched by this device only when Sync is pressed (no server, no Claude) */
const FEEDS=[
 {name:"Marine Insight",url:"https://www.marineinsight.com/feed/"},
 {name:"gCaptain",url:"https://gcaptain.com/feed/"},
 {name:"Splash247",url:"https://splash247.com/feed/"},
 {name:"SAFETY4SEA",url:"https://safety4sea.com/feed/"},
 {name:"Google News",url:"https://news.google.com/rss/search?q=%22DG+Shipping%22+OR+%22Indian+seafarers%22+OR+%22Indian+seafarer%22+when:14d&hl=en-IN&gl=IN&ceid=IN:en",gn:true},
 {name:"Google News",url:"https://news.google.com/rss/search?q=tanker+OR+%22LNG+carrier%22+OR+%22LPG+carrier%22+shipping+when:7d&hl=en-IN&gl=IN&ceid=IN:en",gn:true}];
const TOPIC_RULES=[["India & Seafarers",/\b(india|indian|dg shipping|dgs|dgma|directorate general of shipping|mumbai|jnpt|kandla|deendayal|chennai|kochi|cochin|vizag|paradip|mundra|seafarers?|crew change|crew welfare)\b/i],
 ["Safety & Security",/\b(pira(cy|tes?)|attack|houthi|hijack|collision|fire|explosion|sank|sink(ing|s)?|grounded|grounding|detain(ed|s)?|detention|spill|rescue|missing|casualt|seized|capsiz|accident|injur|killed|dead)/i],
 ["LNG & Gas",/\b(lng|lpg|gas carrier|ammonia carrier|vlgc)\b/i],
 ["Tankers",/\b(tankers?|vlcc|suezmax|aframax|lr2|mr tanker|crude|product tanker|chemical tanker|shadow fleet)\b/i],
 ["Regulation",/\b(imo|mepc|regulation|marpol|solas|stcw|mlc|eexi|cii|emission|sanction|flag state|port state|psc|rule)\b/i],
 ["Markets & Trade",/\b(rates?|freight|market|demand|charter|earnings|price|orderbook|newbuild|trade|exports?|imports?)\b/i]];
const topicOf=t=>{const hit=TOPIC_RULES.find(([,re])=>re.test(t));return hit?hit[0]:"General";};
const TOPIC_COL={"India & Seafarers":"var(--c1)","Tankers":"var(--c0)","LNG & Gas":"var(--c6)","Safety & Security":"var(--c7)","Markets & Trade":"var(--c2)","Regulation":"var(--c3)","General":"var(--cx)"};

/* ======================= state ======================= */
const EXAMPLE={v:2,example:true,settings:{edge:true},fy:{},deleted:[],updatedAt:0,contracts:[
 {id:"ex1",vessel:"MT Example Horizon",type:"Oil/Chem Product Tanker",company:"Example Shipmanagement",fleet:"Tanker Fleet 1",rank:"2nd Officer",flag:"Marshall Islands",on:"2025-04-14",off:"2025-09-20",left:"2025-04-12",arr:"2025-09-22",notes:"Example"},
 {id:"ex2",vessel:"LNG Example Aurora",type:"LNG Carrier",company:"Example Gas Carriers",fleet:"LNG Fleet",rank:"2nd Officer",flag:"Bahamas",on:"2025-12-06",off:"2026-05-10",left:"2025-12-05",arr:"2026-05-12",notes:"Example"},
 {id:"ex3",vessel:"MT Example Meridian",type:"Chemical Tanker",company:"Example Shipmanagement",fleet:"Tanker Fleet 2",rank:"Chief Officer",flag:"Panama",on:"2026-08-02",onIndia:true,onPort:"Mumbai (JNPT)",off:"2027-01-15",offPort:"Houston",arr:"2027-01-17",notes:"Example · sign-off planned"}]};
let S;
function adopt(o){S={v:2,example:false,settings:Object.assign({edge:true},o.settings||{}),fy:o.fy||{},contracts:(o.contracts||[]).map(c=>Object.assign({company:"",fleet:"",flag:"",registry:""},c)),deleted:Array.isArray(o.deleted)?o.deleted:[],certs:Array.isArray(o.certs)?o.certs:[],docs:Array.isArray(o.docs)?o.docs:[],folders:Array.isArray(o.folders)?o.folders:[],trips:Array.isArray(o.trips)?o.trips:[],updatedAt:+o.updatedAt||0};}
function snapshot(){return {v:2,app:"sea-days-ledger",settings:S.settings,fy:S.fy,contracts:S.contracts,certs:S.certs||[],docs:S.docs||[],folders:S.folders||[],trips:S.trips||[],deleted:S.deleted||[],updatedAt:S.updatedAt||0};}
let saveQ=Promise.resolve();
function saveLocal(){if(S.example)return;S.updatedAt=Date.now();const j=JSON.stringify(snapshot());saveQ=saveQ.then(()=>storeLedger(j)).catch(()=>{});updateSyncUI();}
/* the ledger is kept on the device only in encrypted form */
async function storeLedger(json){if(!MK)return;lsSet("sdlLedgerEnc",b64(await aesEnc(MK,TE.encode(json))));try{localStorage.removeItem("seaDaysLedger");}catch(e){}}
function loadLocal(){try{const o=JSON.parse(lsGet("seaDaysLedger"));if(o&&Array.isArray(o.contracts))return o;}catch(e){}return null;}
function leaveExample(){if(S.example)S={v:2,example:false,settings:{edge:S.settings.edge!==false},fy:{},contracts:[],certs:[],docs:[],folders:[],trips:[],deleted:[],updatedAt:0};}
/* combine another copy into S: newest edit of each contract wins, deletions carry over, nothing is wiped */
function merge(o){
  if(S.example)leaveExample();
  S.certs=S.certs||[];S.docs=S.docs||[];S.folders=S.folders||[];S.trips=S.trips||[];const before=JSON.stringify([S.contracts,S.fy,S.deleted,S.certs,S.docs,S.folders,S.trips]);
  const tomb={},tn={};(S.deleted||[]).concat(Array.isArray(o.deleted)?o.deleted:[]).forEach(d=>{if(d&&d.id){tomb[d.id]=Math.max(tomb[d.id]||0,+d.u||0);if(d.n)tn[d.id]=Math.max(tn[d.id]||0,+d.n);}});
  const m={};S.contracts.concat((o.contracts||[]).map(c=>Object.assign({company:"",fleet:"",flag:"",registry:""},c))).forEach(c=>{if(!c||!c.id)return;const p=m[c.id];if(!p||(+c.u||0)>(+p.u||0))m[c.id]=c;});
  S.contracts=Object.values(m).filter(c=>!(tomb[c.id]&&tomb[c.id]>=(+c.u||0)));
  const cm={};S.certs.concat(Array.isArray(o.certs)?o.certs:[]).forEach(c=>{if(!c||!c.id)return;const p=cm[c.id];if(!p||(+c.u||0)>(+p.u||0))cm[c.id]=c;});
  S.certs=Object.values(cm).filter(c=>!(tomb[c.id]&&tomb[c.id]>=(+c.u||0)));
  const dm={};S.docs.concat(Array.isArray(o.docs)?o.docs:[]).forEach(c=>{if(!c||!c.id)return;const p=dm[c.id];if(!p||(+c.u||0)>(+p.u||0)||((+c.u||0)===(+p.u||0)&&(c.chunks||0)>(p.chunks||0)))dm[c.id]=c;});
  S.docs=Object.values(dm).filter(c=>!(tomb[c.id]&&tomb[c.id]>=(+c.u||0)));
  const fm={};S.folders.concat(Array.isArray(o.folders)?o.folders:[]).forEach(c=>{if(!c||!c.id)return;const p=fm[c.id];if(!p||(+c.u||0)>(+p.u||0))fm[c.id]=c;});
  S.folders=Object.values(fm).filter(c=>!(tomb[c.id]&&tomb[c.id]>=(+c.u||0)));
  const tm={};S.trips.concat(Array.isArray(o.trips)?o.trips:[]).forEach(c=>{if(!c||!c.id)return;const p=tm[c.id];if(!p||(+c.u||0)>(+p.u||0))tm[c.id]=c;});
  S.trips=Object.values(tm).filter(c=>!(tomb[c.id]&&tomb[c.id]>=(+c.u||0)));
  S.deleted=Object.entries(tomb).map(([id,u])=>tn[id]?{id,u,n:tn[id]}:{id,u}).slice(-500);
  const newer=(+o.updatedAt||0)>(+S.updatedAt||0);
  Object.entries(o.fy||{}).forEach(([k,v])=>{S.fy[k]=newer?Object.assign({},S.fy[k],v):Object.assign({},v,S.fy[k]);});
  if(newer&&o.settings)S.settings=Object.assign({},S.settings,o.settings);
  return before!==JSON.stringify([S.contracts,S.fy,S.deleted,S.certs,S.docs,S.folders,S.trips]);
}

/* ======================= day-count engine ======================= */
function shipSpan(c){const on=dn(c.on);if(on==null)return null;const off=dn(c.off);return [on,off!=null?off:Math.max(TODAY,on)];}
function ranges(c,edge){
  const out=[],e1=edge?1:0;const on=dn(c.on),off=dn(c.off),left=dn(c.left),arr=dn(c.arr);
  const shipEnd=on!=null?(off!=null?off:Math.max(TODAY,on)):null;
  /* passport dates, when given, decide the stay; the CDC period still counts for an Indian-port voyage (Rule 126 / Rule 8) or when no passport date is entered */
  const hasPass=left!=null||arr!=null,eligible=!!(c.onIndia||c.offIndia);
  if(on!=null&&!c.coastal&&(!hasPass||eligible))out.push([on,shipEnd]);
  if(left!=null){const e=arr!=null?arr-e1:(off!=null?off:Math.max(TODAY,shipEnd!=null?shipEnd:TODAY));out.push([left+e1,e]);}
  else if(arr!=null){out.push([on!=null?on:arr,arr-e1]);}
  return out.filter(r=>r[1]>=r[0]);
}
/* a trip abroad that is not sea service (holiday, family visit): only its passport dates count, for days outside India */
function tripRange(t,edge){const l=dn(t.left),a=dn(t.arr),e1=edge?1:0;if(l==null)return null;const e=a!=null?a-e1:Math.max(TODAY,l);return e>=l+e1?[l+e1,e]:null;}
function overlap(a,b,s,e){const x=Math.max(a,s),y=Math.min(b,e);return y>=x?y-x+1:0;}
function shipDaysIn(c,f){const sp=shipSpan(c);if(!sp)return 0;return f!=null?overlap(sp[0],sp[1],fyStart(f),fyEnd(f)):sp[1]-sp[0]+1;}
function compute(){
  const edge=S.settings.edge!==false;let minD=Infinity,maxD=TODAY;
  S.contracts.forEach(c=>["left","on","off","arr"].forEach(k=>{const v=dn(c[k]);if(v!=null){minD=Math.min(minD,v);maxD=Math.max(maxD,v);}}));
  (S.trips||[]).forEach(t=>["left","arr"].forEach(k=>{const v=dn(t[k]);if(v!=null){minD=Math.min(minD,v);maxD=Math.max(maxD,v);}}));
  const fyset=new Set();let dataFrom=null,dataTo=null;
  if(minD!==Infinity){dataFrom=fyOf(minD);dataTo=Math.max(fyOf(maxD),fyOf(TODAY));for(let f=dataFrom;f<=dataTo;f++)fyset.add(f);}else fyset.add(fyOf(TODAY));
  Object.keys(S.fy).forEach(k=>{if(S.fy[k]&&S.fy[k].india!=null&&S.fy[k].india!=="")fyset.add(+k);});
  const fys=[...fyset].sort((a,b)=>a-b);
  const lo=Math.min(fyStart(fys[0]),minD),hi=fyEnd(fys[fys.length-1]),len=hi-lo+1;
  const out=new Uint8Array(len),ship=new Uint8Array(len);
  S.contracts.forEach(c=>{ranges(c,edge).forEach(([s,e])=>{for(let d=Math.max(s,lo);d<=Math.min(e,hi);d++)out[d-lo]=1;});
    const sp=c.coastal?null:shipSpan(c);if(sp)for(let d=Math.max(sp[0],lo);d<=Math.min(sp[1],hi);d++)ship[d-lo]=1;});
  (S.trips||[]).forEach(t=>{const r=tripRange(t,edge);if(r)for(let d=Math.max(r[0],lo);d<=Math.min(r[1],hi);d++)out[d-lo]=1;});
  const res={};
  fys.forEach(f=>{
    const s=fyStart(f),e=fyEnd(f),days=e-s+1,inData=dataFrom!=null&&f>=dataFrom&&f<=dataTo;
    let outside=0,outPlan=0,shipD=0,outToDate=0;const cells=[];
    for(let d=s;d<=e;d++){const o=out[d-lo];if(o){outside++;if(d>TODAY)outPlan++;else outToDate++;}if(ship[d-lo])shipD++;cells.push(o?(d>TODAY?"p":"o"):(d>TODAY?"u":"l"));}
    const elapsed=TODAY<s?0:Math.min(days,TODAY-s+1);
    const ov=S.fy[f]&&S.fy[f].india!=null&&S.fy[f].india!==""?+S.fy[f].india:null;
    res[f]={f,s,e,days,need:days-181,outside,outPlan,outToDate,shipD,elapsed,cells,inData,override:ov,india:ov!=null?ov:(inData?days-outside:null),indiaToDate:elapsed-outToDate,current:TODAY>=s&&TODAY<=e,future:TODAY<s};
  });
  const known=f=>res[f]?res[f].india:null,order=Object.keys(res).map(Number).sort((a,b)=>a-b),stat={};
  order.forEach(f=>{
    const r=res[f],o=S.fy[f]||{},D=r.india,flags=[];
    if(D==null){r.status="UNK";r.flags=[];return;}
    let p4=0,unk4=0;for(let k=1;k<=4;k++){const v=known(f-k);if(v==null){unk4++;p4+=365;}else p4+=v;}
    let route="",resident=false;
    if(D>=182){resident=true;route="182";}
    else if(o.inc15&&!o.leftEmp&&D>=120&&p4>=365){resident=true;route="120";if(unk4)flags.push("Earlier years are missing, so the 365-day test assumed a full year in India for each.");}
    if(resident&&route==="182"){
      let nr=0,unk10=0;for(let k=1;k<=10;k++){const st=stat[f-k];if(st==="NR")nr++;else if(st==null||st==="UNK")unk10++;}
      let d7=0,unk7=0;for(let k=1;k<=7;k++){const v=known(f-k);if(v==null){unk7++;d7+=365;}else d7+=v;}
      if(nr>=9||d7<=729)r.status="RNOR";else{r.status="ROR";if(unk10||unk7)flags.push("The RNOR test used incomplete history. Add earlier years below; you may qualify as RNOR.");}
    }else if(resident)r.status="RNOR";
    else if(o.inc15&&!o.abroadTax){r.status="RNOR";route="deemed";}
    else r.status="NR";
    r.route=route;r.flags=flags;stat[f]=r.status;
  });
  return {res,order,dataFrom};
}
/* passport dates count NRI days; flag contracts that still need exact dates */
/* back-to-back records on the same ship (e.g. promotion onboard) are one stay: one sign-on, one sign-off */
const PROMO="Onboard – promoted";
function sameShip(a,b){return a.imo&&b.imo?String(a.imo)===String(b.imo):normName(a.vessel)===normName(b.vessel);}
function chainOf(c){
  const on=dn(c.on),off=dn(c.off);
  const next=off==null?null:S.contracts.find(x=>x!==c&&sameShip(x,c)&&dn(x.on)!=null&&dn(x.on)-off>=0&&dn(x.on)-off<=1)||null;
  const prev=on==null?null:S.contracts.find(x=>x!==c&&sameShip(x,c)&&dn(x.off)!=null&&on-dn(x.off)>=0&&on-dn(x.off)<=1)||null;
  return {prev,next};}
function passIssue(c){
  const on=dn(c.on);if(on==null||on>TODAY)return "";
  const est=c.passEst||{},ch=chainOf(c);
  const needLeft=!ch.prev,needArr=!ch.next&&c.off&&dn(c.off)<=TODAY;
  if((needLeft&&!c.left)||(needArr&&!c.arr))return "missing";
  if((needLeft&&est.left)||(needArr&&est.arr))return "estimated";
  return "";
}
function fyPassIssues(f){const s=fyStart(f),e=fyEnd(f);let missing=0,estimated=0;S.contracts.forEach(c=>{const sp=shipSpan(c);if(!sp||!overlap(sp[0],sp[1],s,e))return;const k=passIssue(c);if(k==="missing")missing++;else if(k==="estimated")estimated++;});return {missing,estimated};}
function passNote(f,short){const p=fyPassIssues(f);if(!p.missing&&!p.estimated)return "";
  const parts=[];if(p.missing)parts.push(`${p.missing} contract${p.missing===1?" has":"s have"} no passport dates`);if(p.estimated)parts.push(`${p.estimated} use${p.estimated===1?"s":""} estimated dates`);
  return `<div class="warnline">Exact passport dates needed: ${parts.join(", ")}. ${short?"":"This result is an estimate from CDC dates until you add them. "}<a href="#complete">Pending details</a></div>`;}
const statusName=s=>({NR:"Non-Resident (NRI)",RNOR:"Resident but Not Ordinarily Resident",ROR:"Resident and Ordinarily Resident",UNK:"Not enough data"}[s]);
const stColor=s=>({NR:"var(--ok)",RNOR:"var(--warn)",ROR:"var(--bad)"}[s]||"var(--unk)");
function taxLine(r){
  if(r.status==="NR")return {h:"Sea salary: not taxable in India",items:["Salary for service on a foreign-going ship is outside your Indian income, even if credited to an NRE account (CBDT Circular 13/2017).","Indian income such as FD/NRO interest, rent and capital gains is still taxable."]};
  if(r.status==="RNOR")return {h:r.route==="deemed"?"Deemed resident (RNOR): sea salary taxable only if received in India":"Sea salary: taxable only if received in India",items:[r.route==="deemed"?"You are below the day limit, but Indian income over ₹15 lakh with no tax residence elsewhere makes you a deemed resident.":(r.route==="120"?"Your Indian income is above ₹15 lakh and you stayed 120+ days, so you are resident (RNOR).":"You crossed 182 days, but your past NRI years keep you RNOR."),"Salary paid into an Indian bank account counts as received in India and becomes taxable.","Check whether your NRE account needs redesignating under FEMA."]};
  if(r.status==="ROR")return {h:"Sea salary: taxable in India",items:["As ROR your worldwide income, including sea wages, is taxable in India.","Claim treaty relief or foreign tax credit if another country taxed the same income."]};
  return {h:"Add dates for this year",items:["Add contracts covering this year, or enter days in India under Earlier years."]};
}
const actLabel=f=>f>=2026?"Income-tax Act, 2025 · Rule 8 (crew)":"Income-tax Act, 1961 · Rule 126 (crew)";

/* ======================= routing ======================= */
const VIEWS=["dashboard","years","ships","upload","complete","certs","docs","sheet","notices","news","account","help","about"];
let VIEW="dashboard",noticesPrevSeen=0;
const BANK=["docs","certs","sheet"];
function show(v){
  if(v==="bank")v=lsGet("sdlBankView")||"docs";
  if(!VIEWS.includes(v))v="dashboard";VIEW=v;
  VIEWS.forEach(x=>{$("v-"+x).hidden=x!==v;});
  const inBank=BANK.includes(v);$("bankBar").hidden=!inBank;
  if(inBank){lsSet("sdlBankView",v);$("bankBar").querySelectorAll("[data-bv]").forEach(a=>{if(a.dataset.bv===v)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");});$("viewToggle").hidden=v==="sheet";syncLayoutBtns();}
  document.querySelectorAll(".nav a").forEach(a=>{if(a.dataset.v===v||(a.dataset.group==="bank"&&inBank))a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");});
  document.title=($("v-"+v).dataset.title)+" · Sea Days Ledger";
  if(v==="notices"){noticesPrevSeen=+(lsGet("sdlNoticesSeen")||0);lsSet("sdlNoticesSeen",String(Date.now()));renderNotices();}
  if(v==="upload")renderUploadState();
  if(v==="complete")renderComplete(true);
  if(v==="certs")renderCerts();
  if(v==="docs")renderDocs();
  if(v==="sheet")renderSheet();
  if(v==="news"){newsPrevSeen=+(lsGet("sdlNewsSeen")||0);lsSet("sdlNewsSeen",String(Date.now()));renderNews();}
  if(v==="account")renderAccount();
  topbarTitle();tabSync();
  window.scrollTo(0,0);
}
window.addEventListener("hashchange",()=>{const to=location.hash.slice(1);if(VIEW==="complete"&&to!=="complete"&&cdDirty.size){if(!okToLeave()){history.replaceState(null,"","#complete");return;}cdDirty.clear();}show(to);});

/* ======================= rendering ======================= */
function fillSelect(el,opts,keep){el.innerHTML=opts.map(o=>o.group?`<optgroup label="${esc(o.group)}">${o.items.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join("")}</optgroup>`:`<option value="${esc(o[0])}">${esc(o[1])}</option>`).join("");if(keep!=null&&[...el.options].some(x=>x.value==keep))el.value=keep;}
const uniq=k=>[...new Set(S.contracts.map(c=>(c[k]||"").trim()).filter(Boolean))].sort();
let C=null;
function render(){
  C=compute();
  const fyOpts=C.order.slice().reverse().map(f=>[f,"FY "+fyLabel(f)]);
  fillSelect($("dFY"),[["","All time"]].concat(fyOpts),$("dFY").value);
  fillSelect($("yFY"),[["","All years"]].concat(fyOpts),$("yFY").value);
  fillSelect($("fFY"),[["","All years"]].concat(fyOpts),$("fFY").value);
  fillSelect($("fType"),[["","All types"]].concat([...new Set(TYPES.concat(uniq("type")))].map(t=>[t,t])),$("fType").value);
  fillSelect($("fRank"),[["","All ranks"]].concat(uniq("rank").map(t=>[t,t])),$("fRank").value);
  fillSelect($("fCompany"),[["","All companies"]].concat(uniq("company").map(t=>[t,t])),$("fCompany").value);
  fillSelect($("fFleet"),[["","All fleets"]].concat(uniq("fleet").map(t=>[t,t])),$("fFleet").value);
  fillSelect($("fFlag"),[["","All flags"]].concat(uniq("flag").map(t=>[t,t])),$("fFlag").value);
  $("companyList").innerHTML=uniq("company").map(f=>`<option value="${esc(f)}">`).join("");
  $("fleetList").innerHTML=uniq("fleet").map(f=>`<option value="${esc(f)}">`).join("");
  $("flagList").innerHTML=[...new Set(uniq("flag").concat(FLAGS))].map(f=>`<option value="${esc(f)}">`).join("");
  $("edgeSet").checked=S.settings.edge!==false;
  $("exampleBanner").hidden=!S.example;
  $("exampleBanner").innerHTML=S.example?`<div class="banner example"><div><b>These are example voyages.</b> Upload your seafarer profile or add a contract, and the examples disappear.</div><div class="actions"><a class="btn btn-primary btn-sm" href="#upload">Upload profile</a><a class="btn btn-sm" href="#ships" id="exAdd">Add contract</a></div></div>`:"";
  if(!S.certs)S.certs=[];
  renderDashboard();renderYears();renderShips();renderHist();renderNotices();renderNews();updateSyncUI();renderCdBadge();renderCertBadge();if(VIEW==="certs")renderCerts();if(!S.docs)S.docs=[];if(!S.folders)S.folders=[];renderDocBadge();if(VIEW==="docs")renderDocs();if(VIEW==="sheet")renderSheet();renderStorage();
  fillSelect($("cdFY"),[["","All years"]].concat(fyOpts),$("cdFY").value);
  $("cdCompany").innerHTML=uniq("company").map(f=>`<option value="${esc(f)}">`).join("");$("cdFleet").innerHTML=uniq("fleet").map(f=>`<option value="${esc(f)}">`).join("");
  if(VIEW==="complete"&&!cdEditing)renderComplete();else renderCdProgress();
}

/* ---------- dashboard ---------- */
function renderDashboard(){
  renderHome();
  renderAlerts();renderRings();renderBars();renderDonuts();renderTimeline();
}
const P=(cx,cy,r,a)=>[cx+r*Math.sin(a),cy-r*Math.cos(a)];
function arcP(cx,cy,r,a0,a1){if(a1-a0>=Math.PI*2-1e-4)a1=a0+Math.PI*2-1e-3;const [x0,y0]=P(cx,cy,r,a0),[x1,y1]=P(cx,cy,r,a1);return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${a1-a0>Math.PI?1:0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;}
function sector(cx,cy,ro,ri,a0,a1){
  if(a1-a0>=Math.PI*2-1e-4)return `M${cx} ${cy-ro} A${ro} ${ro} 0 1 1 ${cx-0.01} ${cy-ro}Z M${cx} ${cy-ri} A${ri} ${ri} 0 1 0 ${cx-0.01} ${cy-ri}Z`;
  const L=a1-a0>Math.PI?1:0,[x0,y0]=P(cx,cy,ro,a0),[x1,y1]=P(cx,cy,ro,a1),[x2,y2]=P(cx,cy,ri,a1),[x3,y3]=P(cx,cy,ri,a0);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${ro} ${ro} 0 ${L} 1 ${x1.toFixed(2)} ${y1.toFixed(2)} L${x2.toFixed(2)} ${y2.toFixed(2)} A${ri} ${ri} 0 ${L} 0 ${x3.toFixed(2)} ${y3.toFixed(2)}Z`;}
function yearsTable(fys){return `<div class="tbl-wrap" style="grid-column:1/-1"><table class="mini"><thead><tr><th>Year</th><th class="n">Outside</th><th class="n">Needed</th><th class="n">In India</th><th>Status</th></tr></thead><tbody>${fys.map(f=>{const r=C.res[f],out=r.inData?r.outside:r.days-r.india,p=fyPassIssues(f);return `<tr><td>FY ${fyLabel(f)}${p.missing||p.estimated?' <span class="estag" title="Passport dates missing or estimated">EST</span>':""}</td><td class="n">${out}</td><td class="n">${r.need}</td><td class="n">${r.india}</td><td><span class="pill ${r.status}">${r.status}</span></td></tr>`;}).join("")}</tbody></table></div>`;}
function renderRings(){
  const fys=C.order.filter(f=>C.res[f].india!=null).slice(-6).reverse();
  if(!fys.length){$("chRings").innerHTML='<div class="empty">Add a contract to see your years.</div>';return;}
  if(CH.years==="table"){$("chRings").innerHTML=yearsTable(C.order.filter(f=>C.res[f].india!=null).slice().reverse());return;}
  const cx=110,cy=110;let g="";const lg=[];
  fys.forEach((f,i)=>{const r=C.res[f],rad=98-i*15,need=r.need,out=r.inData?r.outside:r.days-r.india,done=r.inData?r.outside-r.outPlan:out,col=stColor(r.status);
    const aDone=done/r.days*Math.PI*2,aAll=out/r.days*Math.PI*2,aNeed=need/r.days*Math.PI*2;
    g+=`<g class="mark" data-tip="${esc(`FY ${fyLabel(f)} · ${r.status}\n${out} days outside (${need} needed)${r.outPlan?`\n${r.outPlan} planned`:""}\n${r.india} days in India`)}"><circle cx="${cx}" cy="${cy}" r="${rad}" fill="none" stroke="var(--soft)" stroke-width="11"/>`;
    if(aDone>0)g+=`<path d="${arcP(cx,cy,rad,0,aDone)}" fill="none" stroke="${col}" stroke-width="11" stroke-linecap="round"/>`;
    if(aAll>aDone+0.001)g+=`<path d="${arcP(cx,cy,rad,aDone,aAll)}" fill="none" stroke="${col}" stroke-opacity=".4" stroke-width="11"/>`;
    const [t0x,t0y]=P(cx,cy,rad-7,aNeed),[t1x,t1y]=P(cx,cy,rad+7,aNeed);
    g+=`<line x1="${t0x.toFixed(1)}" y1="${t0y.toFixed(1)}" x2="${t1x.toFixed(1)}" y2="${t1y.toFixed(1)}" stroke="var(--ink)" stroke-width="2.5"/><circle cx="${cx}" cy="${cy}" r="${rad}" fill="none" stroke="transparent" stroke-width="15"/></g>`;
    lg.push(`<div class="li"><span class="sw" style="background:${col}"></span><span class="nm">FY ${fyLabel(f)} <span class="pill ${r.status}" style="padding:0 6px;font-size:.64rem">${r.status}</span></span><span class="v">${out} / ${need}</span></div>`);});
  const inner=98-(fys.length-1)*15-12,nr=fys.filter(f=>C.res[f].status==="NR").length;
  if(inner>24)g+=`<text x="${cx}" y="${cy+3}" text-anchor="middle" font-size="${inner>40?22:15}" fill="var(--ink)" font-weight="500">${nr}/${fys.length}</text><text x="${cx}" y="${cy+17}" text-anchor="middle" font-size="8" fill="var(--muted)" letter-spacing="1">NRI YEARS</text>`;
  $("chRings").innerHTML=`<svg viewBox="0 0 220 220" role="img" aria-label="Days outside India per financial year">${g}</svg><div class="lg"><div class="small muted">Outer ring = latest year · days outside / needed</div>${lg.join("")}</div>`;
}
function renderLine(fys){
  const padL=34,padR=14,padT=20,padB=26,H=220,W=Math.max(460,padL+padR+fys.length*64),plotW=W-padL-padR,plotH=H-padT-padB,x=i=>padL+(fys.length<2?plotW/2:i*plotW/(fys.length-1)),y=v=>padT+plotH*(1-v/366);let g="";
  [0,100,200,300].forEach(v=>{g+=`<line x1="${padL}" x2="${W-padR}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${padL-6}" y="${y(v)+3}" text-anchor="end" font-size="9" fill="var(--muted)">${v}</text>`;});
  g+=`<polyline fill="none" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="4 3" points="${fys.map((f,i)=>x(i)+","+y(C.res[f].need)).join(" ")}"/>`;
  g+=`<polyline fill="none" stroke="var(--sea)" stroke-width="2" points="${fys.map((f,i)=>{const r=C.res[f];return x(i)+","+y(r.inData?r.outside:r.days-r.india);}).join(" ")}"/>`;
  fys.forEach((f,i)=>{const r=C.res[f],out=r.inData?r.outside:r.days-r.india;g+=`<g class="mark" data-tip="${esc(`FY ${fyLabel(f)} · ${r.status}
${out} days outside, ${r.need} needed`)}"><circle cx="${x(i)}" cy="${y(out)}" r="12" fill="transparent"/><circle cx="${x(i)}" cy="${y(out)}" r="5.5" fill="${stColor(r.status)}" stroke="var(--paper)" stroke-width="2"/><text x="${x(i)}" y="${y(out)-10}" text-anchor="middle" font-size="10" fill="var(--ink)" font-weight="500">${out}</text><text x="${x(i)}" y="${H-8}" text-anchor="middle" font-size="9.5" fill="var(--muted)">${fyLabel(f)}</text></g>`;});
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="min-width:420px" role="img" aria-label="Days outside India per financial year, line">${g}</svg><div class="legend" style="margin-top:4px"><span><i style="background:var(--ok)"></i>NR</span><span><i style="background:var(--warn)"></i>RNOR</span><span><i style="background:var(--bad)"></i>ROR</span><span>– – days needed</span></div>`;}
function renderBars(){
  const fys=C.order.filter(f=>C.res[f].india!=null).slice(-8);
  if(!fys.length){$("chBars").innerHTML='<div class="empty">No years to chart yet.</div>';return;}
  if(CH.outside==="table"){$("chBars").innerHTML=yearsTable(fys.slice().reverse());return;}
  if(CH.outside==="line"){$("chBars").innerHTML=renderLine(fys);return;}
  const slot=70,padL=34,padB=26,padT=18,H=220,W=Math.max(460,padL+fys.length*slot+8),plotH=H-padB-padT,y=v=>padT+plotH*(1-v/366);let g="";
  [0,100,200,300].forEach(v=>{g+=`<line x1="${padL}" x2="${W-4}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${padL-6}" y="${y(v)+3}" text-anchor="end" font-size="9" fill="var(--muted)">${v}</text>`;});
  fys.forEach((f,i)=>{const r=C.res[f],need=r.need,out=r.inData?r.outside:r.days-r.india,done=r.inData?out-r.outPlan:out,plan=out-done,x=padL+i*slot+16,bw=slot-32,col=stColor(r.status);
    g+=`<g class="mark" data-tip="${esc(`FY ${fyLabel(f)} · ${r.status}\n${out} days outside, ${need} needed\n${out>=need?(out-need)+" to spare":(need-out)+" short"}`)}"><rect x="${x-10}" y="${padT}" width="${bw+20}" height="${plotH}" fill="transparent"/>`;
    if(done>0){const h=y(0)-y(done),k=Math.min(4,h);g+=`<path d="M${x} ${y(0)} V${y(done)+k} Q${x} ${y(done)} ${x+4} ${y(done)} H${x+bw-4} Q${x+bw} ${y(done)} ${x+bw} ${y(done)+k} V${y(0)}Z" fill="${col}"/>`;}
    if(plan>0){const top=y(out),bot=y(done)-2;if(bot>top)g+=`<rect x="${x}" y="${top}" width="${bw}" height="${bot-top}" rx="3" fill="${col}" fill-opacity=".4"/>`;}
    g+=`<line x1="${x-6}" x2="${x+bw+6}" y1="${y(need)}" y2="${y(need)}" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="4 3"/><text x="${x+bw/2}" y="${y(Math.max(out,need))-6}" text-anchor="middle" font-size="10" fill="var(--ink)" font-weight="500">${out}</text><text x="${x+bw/2}" y="${H-8}" text-anchor="middle" font-size="9.5" fill="var(--muted)">${fyLabel(f)}</text></g>`;});
  $("chBars").innerHTML=`<svg viewBox="0 0 ${W} ${H}" width="${W}" role="img" aria-label="Days outside India per financial year">${g}</svg><div class="legend" style="margin-top:4px"><span><i style="background:var(--ok)"></i>NR</span><span><i style="background:var(--warn)"></i>RNOR</span><span><i style="background:var(--bad)"></i>ROR</span><span><i style="background:var(--sea);opacity:.4"></i>Planned</span><span>– – days needed</span></div>`;
}
function donut(el,rows,label,mode){
  const total=rows.reduce((s,r)=>s+r.v,0);
  if(!total){el.innerHTML='<div class="empty">No sea time for this choice.</div>';return;}
  if(mode==="bars"){const max=Math.max(...rows.map(r=>r.v));el.innerHTML=`<div class="hbars" style="grid-column:1/-1">${rows.map(r=>`<div class="hbar mark" data-tip="${esc(r.l+"\n"+r.v+" days · "+approx(r.v))}"><span class="nm" title="${esc(r.l)}">${esc(r.l)}</span><span class="track"><i style="width:${r.v/max*100}%;background:${r.c}"></i></span><span class="v">${yrs(r.v)} yrs</span></div>`).join("")}<div class="small muted" style="margin-top:6px">Total ${yrs(total)} yrs · ${nf(total)} days</div></div>`;return;}
  if(mode==="table"){el.innerHTML=`<div class="tbl-wrap" style="grid-column:1/-1"><table class="mini"><thead><tr><th></th><th class="n">Years</th><th class="n">Days</th><th class="n">Share</th></tr></thead><tbody>${rows.map(r=>`<tr><td><span class="tchip" style="--tc:${r.c}">${esc(r.l)}</span></td><td class="n">${yrs(r.v)}</td><td class="n">${nf(r.v)}</td><td class="n">${Math.round(r.v/total*100)}%</td></tr>`).join("")}</tbody><tfoot><tr><td>Total</td><td class="n">${yrs(total)}</td><td class="n">${nf(total)}</td><td class="n">100%</td></tr></tfoot></table></div>`;return;}
  const cx=110,cy=110,ro=96,ri=64;let a=0,g="";
  rows.forEach(r=>{const a1=a+r.v/total*Math.PI*2;g+=`<path class="mark" d="${sector(cx,cy,ro,ri,a,a1)}" fill="${r.c}" stroke="var(--paper)" stroke-width="2" fill-rule="evenodd" data-tip="${esc(r.l+"\n"+yrs(r.v)+" yrs · "+r.v+" days · "+approx(r.v)+"\n"+Math.round(r.v/total*100)+"%")}"/>`;a=a1;});
  g+=`<text x="${cx}" y="${cy-2}" text-anchor="middle" font-size="24" fill="var(--ink)" font-weight="500">${yrs(total)}</text><text x="${cx}" y="${cy+14}" text-anchor="middle" font-size="9" fill="var(--muted)" letter-spacing="1">YEARS AT SEA</text><text x="${cx}" y="${cy+30}" text-anchor="middle" font-size="9" fill="var(--muted)">${nf(total)} days</text>`;
  el.innerHTML=`<svg viewBox="0 0 220 220" role="img" aria-label="${esc(label)}">${g}</svg><div class="lg">${rows.map(r=>`<div class="li"><span class="sw" style="background:${r.c}"></span><span class="nm" title="${esc(r.l)}">${esc(r.l)}</span><span class="v">${yrs(r.v)} yrs · ${Math.round(r.v/total*100)}%</span></div>`).join("")}</div>`;
}
let mixKey="rank";
function renderDonuts(){
  const fF=$("dFY").value?+$("dFY").value:null;
  document.querySelectorAll(".dScope").forEach(e=>e.textContent=fF!=null?`Days in FY ${fyLabel(fF)}`:"All time");
  const tm={};S.contracts.forEach(c=>{const d=shipDaysIn(c,fF);if(!d)return;const k=TYPE_COL[c.type]?c.type:"Other types";tm[k]=(tm[k]||0)+d;});
  donut($("chType"),Object.entries(tm).map(([l,v])=>({l,v,c:typeColor(l)})).sort((a,b)=>b.v-a.v),"Sea time by ship type",CH.type);
  const all={};S.contracts.forEach(c=>{const k=(c[mixKey]||"").trim()||"Not set";all[k]=(all[k]||0)+shipDaysIn(c,null);});
  const top=Object.entries(all).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,7).map(e=>e[0]);
  const mm={};S.contracts.forEach(c=>{const d=shipDaysIn(c,fF);if(!d)return;let k=(c[mixKey]||"").trim()||"Not set";if(!top.includes(k))k="Other";mm[k]=(mm[k]||0)+d;});
  donut($("chMix"),Object.entries(mm).map(([l,v])=>({l,v,c:l==="Other"?"var(--cx)":`var(--c${top.indexOf(l)})`})).sort((a,b)=>b.v-a.v),"Sea time by "+mixKey,CH.mix);
  $("chMixTitle").textContent="Sea time by "+mixKey;
}

/* ---------- years ---------- */
let yStatus="";
function renderYears(){
  const fF=$("yFY").value;let list=C.order.slice().reverse();
  if(fF)list=list.filter(f=>String(f)===fF);if(yStatus)list=list.filter(f=>C.res[f].status===yStatus);
  if(!list.length){$("fyList").innerHTML=`<div class="card empty">No financial year matches these filters.</div>`;return;}
  $("fyList").innerHTML=list.map(f=>{
    const r=C.res[f],o=S.fy[f]||{},st=r.status||"UNK",need=r.need,more=Math.max(0,need-r.outside),ind=r.india,t=taxLine(r);
    const opct=Math.min(100,r.outside/r.days*100);
    return `<article class="card fy ${st}" data-fy="${f}">
    <div class="fy-h"><div style="display:flex;align-items:baseline;gap:12px;flex-wrap:wrap"><h3>FY ${fyLabel(f)}</h3><span class="small muted">${fmt(r.s)} – ${fmt(r.e)} · ${r.days} days · ${actLabel(f)}</span></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">${r.current?'<span class="pill plan">In progress</span>':""}${r.outPlan?'<span class="pill plan">Includes planned dates</span>':""}<span class="pill ${st}">${st==="UNK"?"No data":st}</span></div></div>
    <div class="fy-b"><div>
      <div class="stats"><div class="stat hl"><b>${r.inData?r.outside:"—"}</b><span>days outside India</span></div><div class="stat"><b>${ind==null?"—":ind}</b><span>days in India${r.override!=null?" (entered)":(r.current||r.future?" (projected)":"")}</span></div><div class="stat"><b>${r.inData?r.shipD:"—"}</b><span>days on ship (CDC)${r.inData?" · "+yrs(r.shipD)+" yrs":""}</span></div><div class="stat"><b>${need}</b><span>days outside needed</span></div></div>
      ${r.inData?`<div class="meter" title="Days outside India against the ${need}-day target"><div class="fill" style="width:${opct}%;background:var(--${r.outside>=need?"ok":(r.outside>=need-20?"warn":"bad")})"></div><div class="thr" style="left:${need/r.days*100}%"></div></div>
      <div class="small muted" style="margin-top:4px">${r.outside>=need?`${r.outside-need} day${r.outside-need===1?"":"s"} to spare`:`${more} more day${more===1?"":"s"} outside needed`}</div>
      <div class="strip" role="img" aria-label="Each day of the year: outside or in India">${r.cells.map(c=>`<i class="${c}"></i>`).join("")}</div><div class="strip-marks">${"AMJJASONDJFM".split("").map(m=>`<span>${m}</span>`).join("")}</div>
      <div class="legend" style="margin-top:6px"><span><i style="background:var(--sea)"></i>Outside India</span><span><i style="background:var(--plan)"></i>Planned</span><span><i style="background:var(--land)"></i>In India</span></div>`:`<p class="small muted" style="margin-top:10px">${r.override!=null?"Days entered under Earlier years.":"No contracts in this year."}</p>`}
    </div>
    <div class="verdict">${passNote(f)}<b>${esc(t.h)}</b><ul>${t.items.map(i=>`<li>${esc(i)}</li>`).join("")}</ul>${(r.flags||[]).map(x=>`<div class="warnline">${esc(x)}</div>`).join("")}
      <div class="row-act"><button type="button" class="btn-sm" data-report="${f}">Report for your CA (PDF)</button>${fyDocs(f).length?`<button type="button" class="btn-sm" data-fydocs="${f}">Share this year's documents (${fyDocs(f).length} + report)</button>`:""}</div>
      <div class="fyopts">
        <label><input type="checkbox" data-o="inc15" ${o.inc15?"checked":""}><span>Indian income (excluding foreign income) above ₹15 lakh</span></label>
        <label><input type="checkbox" data-o="abroadTax" ${o.abroadTax?"checked":""}><span>Tax resident of another country this year</span></label>
        <label><input type="checkbox" data-o="leftEmp" ${o.leftEmp?"checked":""}><span>The year I first left India for employment</span></label>
      </div></div></div></article>`;}).join("");
}
function renderHist(){
  const cur=fyOf(TODAY),opts=[];for(let f=cur;f>=cur-15;f--)opts.push([f,"FY "+fyLabel(f)]);
  fillSelect($("hFY"),opts,$("hFY").value||String((C.dataFrom||cur)-1));
  const ent=Object.entries(S.fy).filter(([k,v])=>v&&v.india!=null&&v.india!=="").sort((a,b)=>b[0]-a[0]);
  $("hList").innerHTML=ent.length?ent.map(([k,v])=>`<span class="pill UNK" style="margin:0 6px 6px 0">FY ${fyLabel(+k)}: ${v.india} days <button type="button" data-hdel="${k}" style="border:0;background:none;padding:0 0 0 4px;color:inherit" aria-label="Remove FY ${fyLabel(+k)}">✕</button></span>`).join(""):'<span class="muted">No earlier years entered.</span>';
}

/* ---------- ships ---------- */
function filtered(){
  const fF=$("fFY").value,fT=$("fType").value,fR=$("fRank").value,fC=$("fCompany").value,fL=$("fFleet").value,fG=$("fFlag").value,q=$("fVessel").value.trim().toLowerCase(),qd=q.replace(/^imo\s*/,"").replace(/\D/g,"");
  return S.contracts.filter(c=>{
    if(fT&&c.type!==fT)return false;if(fR&&(c.rank||"").trim()!==fR)return false;if(fC&&(c.company||"").trim()!==fC)return false;
    if(fL&&(c.fleet||"").trim()!==fL)return false;if(fG&&(c.flag||"").trim()!==fG)return false;
    if(q&&!((c.vessel||"").toLowerCase().includes(q)||(qd&&String(c.imo||"").includes(qd))))return false;
    if(fF&&!shipDaysIn(c,+fF))return false;return true;
  }).sort((a,b)=>(dn(b.on)||0)-(dn(a.on)||0));
}
function partLine(c){const a=[];if(c.officialNo)a.push("Off. No. "+esc(c.officialNo));if(nf(c.gt))a.push("GT "+nf(c.gt));if(nf(c.propulsionKw))a.push(nf(c.propulsionKw)+" kW");if(c.tradeArea)a.push(esc(c.tradeArea));
  return (a.length?a.join(" · "):'<span class="muted">—</span>')+(c.watch?`<span class="sub">${esc(c.watch)}</span>`:"");}
let totKey="type";
function renderShips(){
  renderTrips();
  const fF=$("fFY").value?+$("fFY").value:null,list=filtered();
  const n=["fFY","fType","fRank","fCompany","fFleet","fFlag"].map(id=>$(id).value).concat($("fVessel").value.trim()).filter(Boolean).length;
  $("sFilterToggle").textContent=n?`Filters (${n})`:"More filters";
  const tot=list.reduce((a,c)=>a+shipDaysIn(c,fF),0),prop=list.reduce((a,c)=>a+(+c.propellingDays||0),0);
  $("shipTiles").innerHTML=`<div class="tile"><b>${list.length}${n?` <small class="muted" style="font-size:.7rem">of ${S.contracts.length}</small>`:""}</b><span>contracts${n?" match":""}</span></div><div class="tile"><b>${yrs(tot)} yrs</b><span>${nf(tot)} days at sea${fF!=null?` in FY ${fyLabel(fF)}`:""} · ${approx(tot)}</span></div><div class="tile"><b>${nf(prop)||"—"}</b><span>propelling days</span></div>`;
  if(!list.length){$("ctable").innerHTML=`<tbody><tr><td class="empty">${S.contracts.length?"No contracts match these filters.":"No contracts yet. Upload your seafarer profile or add a contract."}</td></tr></tbody>`;}
  else{
    const rows=list.map(c=>{const sp=shipSpan(c),d=sp?sp[1]-sp[0]+1:0,planned=["left","on","off","arr"].some(k=>{const v=dn(c[k]);return v!=null&&v>TODAY;}),pass=c.left||c.arr;
      return `<tr><td data-l="Vessel"><b>${esc(c.vessel)}</b>${planned?' <span class="pill plan">planned</span>':""}<span class="sub">${esc(c.rank||"")}${c.imo?" · IMO "+esc(c.imo):""}</span>${c.flag||c.registry?`<span class="sub">${esc(c.flag||"")}${c.flag&&c.registry?" · ":""}${c.registry?"Reg. "+esc(c.registry):""}</span>`:""}<div class="row-act" style="margin-top:6px"><button type="button" class="btn-sm" data-edit="${esc(c.id)}">Edit</button><button type="button" class="btn-sm" data-sdocs="${esc(c.id)}" aria-expanded="${SHIPOPEN.has(c.id)}">📎 Documents${shipDocs(c).length?` (${shipDocs(c).length})`:""}</button><button type="button" class="btn-sm btn-danger" data-del="${esc(c.id)}">Delete</button></div>${shipDocs(c).length?`<span class="dcount">${shipDocSummary(c)}</span>`:""}</td>
      <td data-l="Type · company"><span class="tchip" style="--tc:${typeColor(c.type)}">${esc(c.type)}</span><span class="sub">${esc(c.company||"—")}${c.fleet?" · "+esc(c.fleet):""}</span></td>
      <td data-l="Sign-on" class="mono">${fmt(dn(c.on))}<span class="sub">${chainOf(c).prev?PROMO:(c.onIndia?"Indian port":"Abroad")+(c.onPort?" · "+esc(c.onPort):"")}</span></td>
      <td data-l="Sign-off" class="mono">${c.off?fmt(dn(c.off)):'<span class="pill plan">onboard</span>'}<span class="sub">${c.off?(chainOf(c).next?PROMO:(c.offIndia?"Indian port":"Abroad")+(c.offPort?" · "+esc(c.offPort):"")):""}</span></td>
      <td data-l="Passport" class="mono">${pass?`${chainOf(c).prev?"(same stay)":fmt(dn(c.left))} → ${chainOf(c).next?"(continues)":fmt(dn(c.arr))}`:"—"}<span class="sub">${passIssue(c)==="estimated"?"Estimated dates":pass?"Counted by passport":"Needs passport dates"}</span></td>
      <td data-l="Days on ship" class="n">${d}<span class="sub">${yrs(d)} yrs</span><span class="sub">${sp?ymd(sp[0],sp[1]):""}</span></td>
      ${fF!=null?`<td data-l="In FY ${fyLabel(fF)}" class="n">${shipDaysIn(c,fF)}<span class="sub">${yrs(shipDaysIn(c,fF))} yrs</span></td>`:""}
      <td data-l="Ship particulars" class="wrap">${partLine(c)}${c.propellingDays!==""&&c.propellingDays!=null?`<span class="sub">${esc(c.propellingDays)} propelling days</span>`:""}</td>
</tr>${SHIPOPEN.has(c.id)?`<tr class="docpanel" data-for="${esc(c.id)}"><td colspan="${fF!=null?8:7}">${shipDocsHtml(c)}</td></tr>`:""}`;}).join("");
    $("ctable").innerHTML=`<thead><tr><th>Vessel</th><th>Type · company</th><th>Sign-on</th><th>Sign-off</th><th>Passport</th><th class="n">Days on ship</th>${fF!=null?`<th class="n">In FY ${fyLabel(fF)}</th>`:""}<th>Ship particulars</th></tr></thead><tbody>${rows}</tbody>`;
  }
  const m={};list.forEach(c=>{const k=(c[totKey]||"").trim()||"Not set";m[k]=m[k]||{d:0,n:0,p:0};m[k].d+=shipDaysIn(c,fF);m[k].n++;m[k].p+=(+c.propellingDays||0);});
  const rows=Object.entries(m).sort((a,b)=>b[1].d-a[1].d),max=Math.max(1,...rows.map(r=>r[1].d)),T=rows.reduce((s,r)=>s+r[1].d,0);
  const label={type:"Ship type",rank:"Rank",company:"Company",fleet:"Fleet",flag:"Flag"}[totKey];
  $("totTable").innerHTML=rows.length?`<thead><tr><th>${label}</th><th class="n">Contracts</th><th class="n">Years</th><th class="n">Days</th><th class="n">Y M D</th><th class="n">Propelling</th></tr></thead><tbody>${rows.map(([k,v])=>`<tr><td style="min-width:160px">${esc(k)}<div class="bar"><i style="width:${v.d/max*100}%;--tc:${totKey==="type"?typeColor(k):"var(--sea)"}"></i></div></td><td class="n">${v.n}</td><td class="n">${yrs(v.d)}</td><td class="n">${nf(v.d)}</td><td class="n">${approx(v.d)}</td><td class="n">${nf(v.p)||"—"}</td></tr>`).join("")}</tbody><tfoot><tr><td>Total</td><td class="n">${rows.reduce((s,r)=>s+r[1].n,0)}</td><td class="n">${yrs(T)}</td><td class="n">${nf(T)}</td><td class="n">${approx(T)}</td><td class="n">${nf(rows.reduce((s,r)=>s+r[1].p,0))||"—"}</td></tr></tfoot>`:`<tbody><tr><td class="empty">Nothing to total.</td></tr></tbody>`;
}


/* ======================= trips abroad (not sea service) ======================= */
let pendingTDel=null;
function tripDays(t){const r=tripRange(t,S.settings.edge!==false);return r?r[1]-r[0]+1:0;}
function renderTrips(){
  const T=(S.trips||[]).slice().sort((a,b)=>(dn(b.left)||0)-(dn(a.left)||0));
  $("tripTable").innerHTML=T.length?`<thead><tr><th>Trip</th><th>Left India</th><th>Back in India</th><th class="n">Days outside India</th><th></th></tr></thead><tbody>${T.map(t=>`<tr><td data-l="Trip"><b>🏝 ${esc(t.name||"Trip abroad")}</b><span class="sub">Not sea service${t.notes?" · "+esc(t.notes):""}</span></td><td data-l="Left India" class="mono">${fmt(dn(t.left))}</td><td data-l="Back in India" class="mono">${t.arr?fmt(dn(t.arr)):'<span class="pill plan">abroad</span>'}</td><td data-l="Days outside India" class="n">${tripDays(t)}</td><td><div class="row-act"><button type="button" class="btn-sm" data-tedit="${esc(t.id)}">Edit</button><button type="button" class="btn-sm btn-danger" data-tdel="${esc(t.id)}">${pendingTDel===t.id?"Tap again to delete":"Delete"}</button></div></td></tr>`).join("")}</tbody>`:`<tbody><tr><td class="empty">No trips yet. Add holidays or other travel outside India here.</td></tr></tbody>`;
}
function openTrip(t){$("tripForm").hidden=false;$("t_id").value=t?t.id:"";$("t_name").value=t?t.name||"":"";$("t_left").value=t?t.left||"":"";$("t_arr").value=t?t.arr||"":"";$("t_notes").value=t?t.notes||"":"";$("t_name").focus();}
$("tripAdd").addEventListener("click",()=>openTrip(null));
$("tripCancel").addEventListener("click",()=>{$("tripForm").hidden=true;});
$("tripForm").addEventListener("submit",e=>{e.preventDefault();
  const name=$("t_name").value.trim(),left=$("t_left").value,arr=$("t_arr").value;
  if(!name||!left){toast("Enter where you went and the date you left India.");return;}
  if(arr&&arr<left){toast("The date back in India is before the date you left.");return;}
  if(S.example)leaveExample();S.trips=S.trips||[];const id=$("t_id").value;let t=id&&S.trips.find(x=>x.id===id);
  if(!t){t={id:"trip-"+uid()};S.trips.push(t);}Object.assign(t,{name,left,arr,notes:$("t_notes").value.trim(),u:Date.now()});
  $("tripForm").hidden=true;saveLocal();render();toast("Trip saved. It counts as days outside India, not as sea service.");});
$("tripTable").addEventListener("click",e=>{const ed=e.target.closest("[data-tedit]"),del=e.target.closest("[data-tdel]");
  if(ed){openTrip((S.trips||[]).find(x=>x.id===ed.dataset.tedit));return;}
  if(del){const id=del.dataset.tdel;if(pendingTDel!==id){pendingTDel=id;renderTrips();setTimeout(()=>{if(pendingTDel===id){pendingTDel=null;renderTrips();}},4000);return;}
    pendingTDel=null;S.trips=(S.trips||[]).filter(x=>x.id!==id);(S.deleted=S.deleted||[]).push({id,u:Date.now()});saveLocal();render();toast("Trip deleted");}});

/* ======================= add from a CDC & passport data file ======================= */
let LIMP=null;
const LF=[["rank","Rank"],["imo","IMO"],["officialNo","Official no."],["flag","Flag"],["registry","Port of registry"],["on","Sign-on"],["onPort","Sign-on port"],["onIndia","Indian-port sign-on"],["off","Sign-off"],["offPort","Sign-off port"],["offIndia","Indian-port sign-off"],["left","Left India"],["arr","Back in India"],["tradeArea","Trade area"],["gt","GT"],["propulsionKw","kW"]];
const lval=(k,v)=>typeof v==="boolean"?(v?"Yes":"No"):(["on","off","left","arr"].includes(k)&&v?fmt(dn(v)):(v===""||v==null?"—":String(v)));
function lShip(a,b){return a.imo&&b.imo?String(a.imo)===String(b.imo):normName(a.vessel)===normName(b.vessel);}
function planLedger(){const used=new Set();
  const cons=LIMP.contracts.map(r=>{const on=dn(r.on);
    const ex=S.example?null:S.contracts.filter(c=>!used.has(c.id)&&lShip(c,r)&&dn(c.on)!=null&&on!=null&&Math.abs(dn(c.on)-on)<=3).sort((a,b)=>Math.abs(dn(a.on)-on)-Math.abs(dn(b.on)-on))[0]||null;
    if(!ex)return {r,ex:null,ch:[],status:"new"};used.add(ex.id);
    const ch=LF.filter(([k])=>r[k]!==undefined&&r[k]!==""&&r[k]!==null&&(typeof r[k]==="boolean"?!!ex[k]!==r[k]:String(ex[k]??"")!==String(r[k]))).map(([k,l])=>({k,l,from:ex[k],to:r[k]}));
    /* company and fleet: only filled in where the app has none, never overwritten */
    [["company","Company"],["fleet","Fleet"]].forEach(([k,l])=>{if(r[k]&&!String(ex[k]||"").trim())ch.push({k,l,from:"",to:r[k]});});
    return {r,ex,ch,status:ch.length?"update":"same"};});
  const trips=LIMP.trips.map(r=>{const ex=S.example?null:(S.trips||[]).find(t=>dn(t.left)!=null&&Math.abs(dn(t.left)-dn(r.left))<=1);
    if(!ex)return {r,ex:null,ch:[],status:"new"};const ch=[["name","Where"],["arr","Back in India"],["notes","Notes"]].filter(([k])=>r[k]&&String(ex[k]||"")!==String(r[k])).map(([k,l])=>({k,l,from:ex[k],to:r[k]}));return {r,ex,ch,status:ch.length?"update":"same"};});
  return {cons,trips};}
function renderLedgerImport(){
  const body=$("lImpBody");if(!LIMP){body.hidden=true;body.innerHTML="";return;}body.hidden=false;
  const P=planLedger(),all=P.cons.concat(P.trips),nNew=all.filter(x=>x.status==="new").length,nUp=all.filter(x=>x.status==="update").length,nSame=all.length-nNew-nUp;
  const pill=x=>x.status==="new"?'<span class="pill NR">New</span>':x.status==="update"?`<span class="pill RNOR">${x.ch.length} change${x.ch.length===1?"":"s"}</span>`:'<span class="pill UNK">Up to date</span>';
  const chl=x=>x.ch.length?`<div class="small" style="margin-top:4px">${x.ch.map(c=>`${esc(c.l)}: <span class="muted">${esc(lval(c.k,c.from))}</span> → <b>${esc(lval(c.k,c.to))}</b>`).join("<br>")}</div>`:"";
  body.innerHTML=`<div style="display:flex;flex-direction:column;gap:14px">
    <div><b>${LIMP.contracts.length} CDC contract${LIMP.contracts.length===1?"":"s"}</b>${LIMP.trips.length?` and <b>${LIMP.trips.length} trip${LIMP.trips.length===1?"":"s"} abroad</b>`:""} in ${esc(LIMP.name)}.</div>
    <div class="chips"><span class="pill NR">${nNew} new</span><span class="pill RNOR">${nUp} to update</span><span class="pill UNK">${nSame} already up to date</span></div>
    <div class="tbl-wrap"><table><thead><tr><th>CDC</th><th>Ship</th><th>Sign-on → sign-off</th><th>Passport</th><th>Result</th></tr></thead><tbody>
    ${P.cons.map(x=>`<tr><td class="mono">${esc(x.r.cdc||"")}</td><td><b>${esc(x.r.vessel)}</b><span class="sub">${esc(x.r.rank||"")}</span></td><td class="mono">${fmt(dn(x.r.on))} → ${x.r.off?fmt(dn(x.r.off)):"onboard"}<span class="sub">${esc(x.r.onPort||"")}${x.r.onIndia?" (India)":""} → ${esc(x.r.offPort||"")}</span></td><td class="mono">${x.r.left?fmt(dn(x.r.left)):"(same stay)"} → ${x.r.arr?fmt(dn(x.r.arr)):"(continues)"}</td><td>${pill(x)}${chl(x)}</td></tr>`).join("")}
    ${P.trips.map(x=>`<tr><td>🏝</td><td><b>${esc(x.r.name)}</b><span class="sub">Trip abroad · not sea service</span></td><td class="muted">—</td><td class="mono">${fmt(dn(x.r.left))} → ${x.r.arr?fmt(dn(x.r.arr)):"abroad"}</td><td>${pill(x)}${chl(x)}</td></tr>`).join("")}
    </tbody></table></div>
    <p class="small muted" style="margin:0">Matching: same ship and a sign-on within 3 days. CDC dates and passport dates in the file replace what's in the app for matched contracts. Company and fleet are only filled in where they're blank; ship type and documents you entered are kept.</p>
    <div class="actions"><button type="button" class="btn-primary" id="lImpGo"${nNew+nUp?"":" disabled"}>${nNew+nUp?`Save: ${[nNew?nNew+" new":"",nUp?nUp+" updated":""].filter(Boolean).join(", ")}`:"Nothing to change"}</button><button type="button" class="btn-ghost" id="lImpCancel">Close</button></div></div>`;
  $("lImpCancel").onclick=()=>{LIMP=null;renderLedgerImport();};
  $("lImpGo").onclick=()=>{if(S.example)leaveExample();const now=Date.now(),Q=planLedger();let nC=0,uC=0,nT=0,uT=0;
    Q.cons.forEach(x=>{const r=x.r;
      if(x.status==="new"){const c={id:"cdc-"+(r.imo||normName(r.vessel))+"-"+r.on,vessel:r.vessel,type:r.type||"",company:r.company||"",fleet:r.fleet||"",rank:r.rank||"",imo:r.imo||"",flag:r.flag||"",registry:r.registry||"",officialNo:r.officialNo||"",gt:r.gt||"",tradeArea:r.tradeArea||"",propulsionKw:r.propulsionKw||"",propellingDays:"",watch:"",on:r.on,off:r.off||"",left:r.left||"",arr:r.arr||"",onIndia:!!r.onIndia,offIndia:!!r.offIndia,onPort:r.onPort||"",offPort:r.offPort||"",coastal:false,notes:r.cdc?"CDC entry "+r.cdc:"",source:"CDC + passport file",u:now};
        S.contracts.push(c);nC++;}
      else if(x.status==="update"){x.ch.forEach(c=>{x.ex[c.k]=c.to;if((c.k==="left"||c.k==="arr")&&x.ex.passEst){delete x.ex.passEst[c.k];if(!Object.keys(x.ex.passEst).length)delete x.ex.passEst;}});x.ex.u=now;uC++;}});
    S.trips=S.trips||[];
    Q.trips.forEach(x=>{if(x.status==="new"){S.trips.push({id:"trip-"+x.r.left+"-"+uid().slice(0,4),name:x.r.name,left:x.r.left,arr:x.r.arr||"",notes:x.r.notes||"",u:now});nT++;}
      else if(x.status==="update"){x.ch.forEach(c=>x.ex[c.k]=c.to);x.ex.u=now;uT++;}});
    LIMP=null;saveLocal();render();renderLedgerImport();
    toast(`Saved: ${nC} contract${nC===1?"":"s"} added, ${uC} updated${nT+uT?`, ${nT+uT} trip${nT+uT===1?"":"s"} abroad`:""}. Press Sync to save to your account.`,8000);location.hash="ships";};
}
$("ledgerFile").addEventListener("change",async e=>{const file=e.target.files[0];e.target.value="";if(!file)return;
  try{const o=JSON.parse(await file.text());
    if(!o||o.app!=="sea-days-ledger-import"||!Array.isArray(o.contracts))throw new Error("format");
    const okD=v=>!v||/^\d{4}-\d{2}-\d{2}$/.test(v);
    const contracts=o.contracts.filter(c=>c&&c.vessel&&okD(c.on)&&c.on&&okD(c.off)&&okD(c.left)&&okD(c.arr));
    const trips=(Array.isArray(o.trips)?o.trips:[]).filter(t=>t&&t.name&&t.left&&okD(t.left)&&okD(t.arr));
    if(!contracts.length&&!trips.length)throw new Error("empty");
    LIMP={name:file.name,contracts,trips};renderLedgerImport();$("lImpBody").scrollIntoView({behavior:"smooth",block:"start"});
  }catch(err){LIMP=null;renderLedgerImport();toast("This isn't a Sea Days Ledger data file.",5000);}});

/* ---------- contract form ---------- */
fillSelect($("c_type"),[["","Select…"]].concat(TYPES.map(t=>[t,t])));
fillSelect($("c_rank"),[["","Select rank…"]].concat(Object.entries(RANKS).map(([g,items])=>({group:g+" department",items}))).concat([["__other","Other (type it)"]]));
const radio=n=>document.querySelector(`input[name=${n}]:checked`).value;
const setRadio=(n,v)=>{document.querySelector(`input[name=${n}][value=${v}]`).checked=true;};
const numOrBlank=id=>$(id).value===""?"":+$(id).value;
function readForm(){return {id:$("c_id").value||uid(),vessel:$("c_vessel").value.trim(),type:$("c_type").value,rank:$("c_rank").value==="__other"?$("c_rankOther").value.trim():$("c_rank").value,
  imo:$("c_imo").value.trim(),company:$("c_company").value.trim(),fleet:$("c_fleet").value.trim(),flag:$("c_flag").value.trim(),registry:$("c_registry").value.trim(),
  officialNo:$("c_officialNo").value.trim(),gt:numOrBlank("c_gt"),propulsionKw:numOrBlank("c_propulsionKw"),propellingDays:numOrBlank("c_propellingDays"),tradeArea:$("c_tradeArea").value,watch:$("c_watch").value.trim(),notes:$("c_notes").value.trim(),
  on:$("c_on").value,off:$("c_off").value,left:$("c_left").value,arr:$("c_arr").value,onIndia:radio("onIn")==="india",offIndia:radio("offIn")==="india",onPort:$("c_onport").value.trim(),offPort:$("c_offport").value.trim(),coastal:$("c_coastal").checked};}
function validate(c){
  if(!c.vessel)return "Enter the vessel name.";if(!c.type)return "Choose the type of ship.";if(!c.rank)return "Choose your rank.";if(!c.on)return "Enter the CDC sign-on date.";
  const L=dn(c.left),O=dn(c.on),X=dn(c.off),A=dn(c.arr);
  if(X!=null&&X<O)return "Sign-off is before sign-on.";if(L!=null&&O<L&&!c.onIndia)return "Sign-on abroad is before the date you left India.";
  if(A!=null&&X!=null&&A<X&&!c.offIndia)return "Arrival in India is before sign-off.";if(A!=null&&L!=null&&A<L)return "Arrival in India is before leaving India.";return "";}
function calcLine(){
  const c=readForm(),O=dn(c.on);if(O==null){$("calcline").innerHTML='<span class="muted">Enter the sign-on date to see days onboard.</span>';return;}
  const X=dn(c.off)!=null?dn(c.off):Math.max(TODAY,O),parts=[`<span>On ship: <b class="mono">${X-O+1}</b> days · <b class="mono">${yrs(X-O+1)}</b> yrs (${ymd(O,X)})${c.off?"":" so far"}</span>`],byF={};
  for(let d=O;d<=X;d++){const f=fyOf(d);byF[f]=(byF[f]||0)+1;}
  Object.entries(byF).forEach(([f,n])=>parts.push(`<span>FY ${fyLabel(+f)}: <b class="mono">${n}</b></span>`));
  parts.push(`<span class="muted">${c.left||c.arr?"Counted by passport dates":"Counted by CDC dates"}</span>`);
  $("calcline").innerHTML=parts.join("");}
function openForm(c){
  $("cform").reset();$("formErr").textContent="";setRadio("onIn","abroad");setRadio("offIn","abroad");$("rankOtherWrap").hidden=true;$("c_id").value="";
  if(c){["vessel","type","company","fleet","imo","flag","registry","officialNo","gt","propulsionKw","propellingDays","tradeArea","watch","notes","on","off","left","arr"].forEach(k=>{const el=$("c_"+k);if(el)el.value=c[k]==null?"":c[k];});
    $("c_onport").value=c.onPort||"";$("c_offport").value=c.offPort||"";$("c_coastal").checked=!!c.coastal;$("c_id").value=c.id;
    if(!c.rank)$("c_rank").value="";else if(ALLRANKS.includes(c.rank))$("c_rank").value=c.rank;else{$("c_rank").value="__other";$("c_rankOther").value=c.rank;$("rankOtherWrap").hidden=false;}
    setRadio("onIn",c.onIndia?"india":"abroad");setRadio("offIn",c.offIndia?"india":"abroad");}
  $("formTitle").textContent=c?"Edit "+c.vessel:"Add contract";$("saveBtn").textContent=c?"Save changes":"Save contract";
  $("formCard").hidden=false;calcLine();$("formCard").scrollIntoView({behavior:reduced()?"auto":"smooth",block:"start"});$("c_vessel").focus({preventScroll:true});}
function closeForm(){$("formCard").hidden=true;}
$("c_rank").addEventListener("change",()=>{$("rankOtherWrap").hidden=$("c_rank").value!=="__other";});
$("cform").addEventListener("input",calcLine);$("cform").addEventListener("change",calcLine);
$("cform").addEventListener("submit",e=>{e.preventDefault();const c=readForm(),err=validate(c);if(err){$("formErr").textContent=err;return;}
  if(S.example)leaveExample();c.u=Date.now();const ex=S.contracts.find(x=>x.id===c.id);
  if(ex){["source"].forEach(k=>{if(ex[k]!=null)c[k]=ex[k];});if(ex.passEst){const pe={};["left","arr"].forEach(k=>{if(ex.passEst[k]&&ex[k]===c[k])pe[k]=true;});if(Object.keys(pe).length)c.passEst=pe;}S.contracts=S.contracts.map(x=>x.id===c.id?c:x);}else S.contracts.push(c);
  saveLocal();closeForm();render();toast(ex?"Contract updated":"Contract saved on this device");});
$("addBtn").addEventListener("click",()=>openForm(null));
/* hand the ship list (CDC dates only) to BlueWave Finance through the clipboard — nothing else is copied */
$("bwfCopy")&&$("bwfCopy").addEventListener("click",async()=>{if(S.example){toast("Add your own contracts first");return;}
  const L=(S.contracts||[]).filter(c=>c.on).map(c=>({id:c.id,vessel:c.vessel||"",type:c.type||"",company:c.company||"",rank:c.rank||"",flag:c.flag||"",on:c.on,off:c.off||""})).sort((a,b)=>a.on.localeCompare(b.on));
  if(!L.length){toast("No contracts with a CDC sign-on date yet");return;}
  const t="BWF-SHIPS:1:"+btoa(unescape(encodeURIComponent(JSON.stringify(L))));
  try{await navigator.clipboard.writeText(t);toast(L.length+" ships copied. Now open BlueWave Finance → Me → Income → Paste ships.",6000);}catch(e){prompt("Copy this text and paste it in BlueWave Finance (Me → Income → Paste ships):",t);}});$("formClose").addEventListener("click",closeForm);$("cancelBtn").addEventListener("click",closeForm);
let pendingDel=null;
$("ctable").addEventListener("click",e=>{
  const ed=e.target.closest("[data-edit]");if(ed){openForm(S.contracts.find(x=>x.id===ed.dataset.edit));return;}
  const del=e.target.closest("[data-del]");if(!del)return;
  if(pendingDel===del.dataset.del){if(S.example)leaveExample();else{S.contracts=S.contracts.filter(x=>x.id!==del.dataset.del);(S.deleted=S.deleted||[]).push({id:del.dataset.del,u:Date.now()});}pendingDel=null;saveLocal();render();toast("Contract deleted");}
  else{pendingDel=del.dataset.del;del.textContent="Tap again to delete";setTimeout(()=>{if(pendingDel===del.dataset.del){pendingDel=null;del.textContent="Delete";}},4000);}
});
["fFY","fType","fRank","fCompany","fFleet","fFlag"].forEach(id=>$(id).addEventListener("change",renderShips));
$("fVessel").addEventListener("input",renderShips);
$("fReset").addEventListener("click",()=>{["fFY","fType","fRank","fCompany","fFleet","fFlag"].forEach(id=>$(id).value="");$("fVessel").value="";renderShips();});
$("sFilterToggle").addEventListener("click",()=>{const o=$("sFilters").classList.toggle("open");$("sFilterToggle").setAttribute("aria-expanded",String(o));});
$("totSeg").addEventListener("click",e=>{const b=e.target.closest("[data-k]");if(!b)return;totKey=b.dataset.k;$("totSeg").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));renderShips();});
$("dFY").addEventListener("change",renderDonuts);
$("mixSeg").addEventListener("click",e=>{const b=e.target.closest("[data-mix]");if(!b)return;mixKey=b.dataset.mix;$("mixSeg").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));renderDonuts();});
$("yFY").addEventListener("change",renderYears);
$("yStatus").addEventListener("click",e=>{const b=e.target.closest("[data-s]");if(!b)return;yStatus=b.dataset.s;$("yStatus").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));renderYears();});
$("fyList").addEventListener("change",e=>{const cb=e.target.closest("[data-o]");if(!cb)return;if(S.example)leaveExample();const f=cb.closest("[data-fy]").dataset.fy;S.fy[f]=Object.assign({},S.fy[f],{[cb.dataset.o]:cb.checked});saveLocal();render();});
$("edgeSet").addEventListener("change",e=>{S.settings.edge=e.target.checked;saveLocal();render();});
$("hAdd").addEventListener("click",()=>{const f=$("hFY").value,v=$("hDays").value;if(v===""||+v<0||+v>366){toast("Enter days in India between 0 and 366.");return;}if(S.example)leaveExample();S.fy[f]=Object.assign({},S.fy[f],{india:Math.round(+v)});$("hDays").value="";saveLocal();render();});
$("hList").addEventListener("click",e=>{const b=e.target.closest("[data-hdel]");if(!b)return;if(S.fy[b.dataset.hdel])delete S.fy[b.dataset.hdel].india;saveLocal();render();});

/* ---------- pending details ---------- */
let cdShow="todo",cdEditing=false;const cdDirty=new Set();
function cdMissing(c){
  const m=[],on=dn(c.on),past=on!=null&&on<=TODAY,offPast=c.off&&dn(c.off)<=TODAY,ch=chainOf(c);
  if(!ch.prev){if(past&&!c.left)m.push("left");if(!c.onPort)m.push("onPort");}
  if(!ch.next){if(offPast&&!c.arr)m.push("arr");if(c.off&&!c.offPort)m.push("offPort");}
  if(!c.company)m.push("company");if(!c.fleet)m.push("fleet");return m;}
function cdState(c){const ch=chainOf(c),est=Object.keys(c.passEst||{}).filter(k=>c.passEst[k]&&!(k==="left"&&ch.prev)&&!(k==="arr"&&ch.next));const m=cdMissing(c);return {m,est,done:!m.length&&!est.length};}
function renderCdBadge(){const n=S.example?0:S.contracts.filter(c=>!cdState(c).done).length;$("cdBadge").hidden=!n;$("cdBadge").textContent=n;}
const LBL={left:"left India",arr:"arrived India",onPort:"sign-on port",offPort:"sign-off port",company:"company",fleet:"fleet"};
function topCompanies(){const m={};S.contracts.forEach(c=>{const k=(c.company||"").trim();if(k)m[k]=(m[k]||0)+1;});return Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,6).map(e=>e[0]);}
function cdHead(c,dirty){const st=cdState(c),sp=shipSpan(c),ch=chainOf(c);
  return `<div class="t"><b>${esc(c.vessel)}</b> <span class="small muted">${esc(c.rank||"")}${c.imo?" · IMO "+esc(c.imo):""}</span><div class="small muted mono">CDC ${fmt(dn(c.on))} → ${c.off?fmt(dn(c.off)):"onboard"}${sp?` · ${sp[1]-sp[0]+1} days · ${yrs(sp[1]-sp[0]+1)} yrs`:""}</div>${ch.prev||ch.next?`<div class="small" style="color:var(--sea);margin-top:2px">One stay on this ship${ch.prev?` · continues from ${esc(ch.prev.rank||"previous record")}`:""}${ch.next?` · continues as ${esc(ch.next.rank||"next record")}`:""}</div>`:""}</div>
  <div>${dirty?'<span class="pill RNOR">Unsaved changes</span>':st.done?'<span class="pill NR">Complete</span>':`${st.m.length?`<span class="pill RNOR" title="${esc(st.m.map(k=>LBL[k]).join(", "))}">${st.m.length} missing</span>`:""}${st.est.length?` <span class="pill plan">${st.est.length} estimated</span>`:""}`}</div>`;}
function cdCard(c){const st=cdState(c),est=c.passEst||{},ch=chainOf(c),miss=k=>st.m.includes(k)?"missing":"",na=(c.fleet||"").toUpperCase()==="NA",tc=topCompanies().filter(x=>x!==c.company);
  const fixed=(label,text)=>`<div class="f"><span>${label}</span><input value="${esc(text)}" disabled></div>`;
  return `<article class="card cd ${st.done?"done":"todo"}" data-id="${esc(c.id)}"><div class="cd-h">${cdHead(c,false)}</div>
  <div class="fgrid">
    ${ch.prev?fixed("Left India (passport)","Not needed · same stay"):`<label class="f"><span>Left India (passport)${est.left?'<span class="estag">ESTIMATED</span>':""}</span><input type="date" data-k="left" class="${miss("left")}" value="${esc(c.left||"")}"></label>`}
    ${ch.next?fixed("Arrived India (passport)","Not needed · stay continues"):`<label class="f"><span>Arrived India (passport)${est.arr?'<span class="estag">ESTIMATED</span>':""}</span><input type="date" data-k="arr" class="${miss("arr")}" value="${esc(c.arr||"")}"></label>`}
    ${ch.prev?fixed("Sign-on port",PROMO):`<div class="f"><span>Sign-on port</span><div class="portrow"><input data-k="onPort" class="${miss("onPort")}" value="${esc(c.onPort||"")}" placeholder="e.g. Fujairah" autocomplete="off"><select data-k="onIndia"><option value="abroad" ${c.onIndia?"":"selected"}>Abroad</option><option value="india" ${c.onIndia?"selected":""}>Indian port</option></select></div></div>`}
    ${ch.next?fixed("Sign-off port",PROMO):`<div class="f"><span>Sign-off port</span><div class="portrow"><input data-k="offPort" class="${miss("offPort")}" value="${esc(c.offPort||"")}" placeholder="e.g. Singapore" autocomplete="off"><select data-k="offIndia"><option value="abroad" ${c.offIndia?"":"selected"}>Abroad</option><option value="india" ${c.offIndia?"selected":""}>Indian port</option></select></div></div>`}
    <div class="f"><span>Company</span><input data-k="company" list="cdCompany" class="${miss("company")}" value="${esc(c.company||"")}" placeholder="Type or tap a name below" autocomplete="off">${tc.length?`<div class="fillchips">${tc.map(n=>`<button type="button" class="btn-sm" data-fill="${esc(n)}">${esc(n)}</button>`).join("")}</div>`:""}</div>
    <div class="f"><span>Fleet</span><input data-k="fleet" list="cdFleet" class="${miss("fleet")}" value="${esc(na?"NA":c.fleet||"")}" ${na?"disabled":""} autocomplete="off"><label class="nachk"><input type="checkbox" data-na ${na?"checked":""}> Not known (NA)</label></div>
  </div>
  <div class="actions"><button type="button" class="btn-primary btn-sm" data-act="save" disabled>Save</button><button type="button" class="btn-sm btn-ghost" data-act="cancel" disabled>Cancel</button><button type="button" class="btn-sm" data-act="prev">Same company &amp; fleet as previous contract</button>${(!ch.prev&&!c.left&&c.on)||(!ch.next&&!c.arr&&c.off)?'<button type="button" class="btn-sm" data-act="est">Estimate passport dates</button>':""}</div></article>`;}
function cdList(){
  const fF=$("cdFY").value,q=$("cdQ").value.trim().toLowerCase(),qd=q.replace(/\D/g,"");
  return S.contracts.filter(c=>(cdShow==="all"||!cdState(c).done)&&(!fF||shipDaysIn(c,+fF))&&(!q||(c.vessel||"").toLowerCase().includes(q)||(qd&&String(c.imo||"").includes(qd)))).sort((a,b)=>(dn(b.on)||0)-(dn(a.on)||0));}
function renderCdProgress(){const all=S.example?[]:S.contracts,done=all.filter(c=>cdState(c).done).length,pct=all.length?Math.round(done/all.length*100):0;
  $("cdProgress").innerHTML=`<div class="prog"><div><b>${done} of ${all.length}</b> contract${all.length===1?"":"s"} complete${all.length-done?` · <b>${all.length-done}</b> pending`:""}</div><div class="pbar"><i style="width:${pct}%"></i></div></div>`;}
function renderComplete(force){
  renderCdProgress();$("cdShow").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.s===cdShow)));
  if(cdDirty.size&&!force)return;
  cdDirty.clear();
  if(S.example){$("cdList").innerHTML='<div class="card empty">Upload your seafarer profile first, then complete the pending details here.</div>';return;}
  const list=cdList();
  $("cdList").innerHTML=list.length?list.map(cdCard).join(""):`<div class="card empty">${cdShow==="todo"?"No pending details. Every contract is complete.":"No contracts match these filters."}</div>`;
}
function cdMarkDirty(card){const id=card.dataset.id,c=S.contracts.find(x=>x.id===id);if(!c)return;cdDirty.add(id);card.classList.add("dirty");card.querySelector(".cd-h").innerHTML=cdHead(c,true);card.querySelectorAll('[data-act=save],[data-act=cancel]').forEach(b=>b.disabled=false);}
function okToLeave(){return !cdDirty.size||confirm("You have unsaved changes in Pending details. Leave without saving?");}
function cdSaveCard(card){
  const c=S.contracts.find(x=>x.id===card.dataset.id);if(!c)return;const get=k=>card.querySelector(`[data-k="${k}"]`);
  const L=get("left"),A=get("arr");const lv=L?L.value:c.left,av=A?A.value:c.arr;
  if(lv&&av&&dn(av)<dn(lv)){toast("Arrival in India can't be before leaving India.");return;}
  c.passEst=Object.assign({},c.passEst||{});
  [["left",L],["arr",A]].forEach(([k,el])=>{if(!el)return;if(el.value!==(c[k]||""))delete c.passEst[k];if(el.dataset.est==="1"&&el.value===el.dataset.estv)c.passEst[k]=true;c[k]=el.value;});
  if(!Object.keys(c.passEst).length)delete c.passEst;
  ["onPort","offPort","company"].forEach(k=>{const el=get(k);if(el)c[k]=el.value.trim();});
  ["onIndia","offIndia"].forEach(k=>{const el=get(k);if(el)c[k]=el.value==="india";});
  const na=card.querySelector("[data-na]"),fl=get("fleet");c.fleet=na&&na.checked?"NA":(fl?fl.value.trim():c.fleet);
  c.u=Date.now();saveLocal();cdDirty.delete(c.id);cdEditing=true;try{render();}finally{cdEditing=false;}
  card.outerHTML=cdCard(c);
  /* refresh the other untouched cards so new company names appear as tap-to-fill buttons */
  document.querySelectorAll("#cdList .cd").forEach(el=>{if(cdDirty.has(el.dataset.id)||el.dataset.id===c.id)return;const x=S.contracts.find(y=>y.id===el.dataset.id);if(x)el.outerHTML=cdCard(x);});
  renderCdProgress();toast("Saved",1800);}
$("cdList").addEventListener("input",e=>{const card=e.target.closest(".cd");if(card&&e.target.closest("[data-k],[data-na]"))cdMarkDirty(card);});
$("cdList").addEventListener("change",e=>{const card=e.target.closest(".cd");if(!card)return;
  if(e.target.matches("[data-na]")){const fl=card.querySelector('[data-k="fleet"]');fl.disabled=e.target.checked;fl.value=e.target.checked?"NA":"";}
  if(e.target.closest("[data-k],[data-na]"))cdMarkDirty(card);});
const addDays=(s,n)=>{const d=dn(s);if(d==null)return "";const x=new Date((d+n)*DAY);return x.getUTCFullYear()+"-"+pad(x.getUTCMonth()+1)+"-"+pad(x.getUTCDate());};
function estimate(c){let ch=false;const cc=chainOf(c);c.passEst=c.passEst||{};
  if(!cc.prev&&!c.left&&c.on&&dn(c.on)<=TODAY){c.left=addDays(c.on,-1);c.passEst.left=true;ch=true;}
  if(!cc.next&&!c.arr&&c.off&&dn(c.off)<=TODAY){c.arr=addDays(c.off,1);c.passEst.arr=true;ch=true;}
  if(!Object.keys(c.passEst).length)delete c.passEst;return ch;}
$("cdList").addEventListener("click",e=>{
  const fill=e.target.closest("[data-fill]");if(fill){const card=fill.closest(".cd");card.querySelector('[data-k="company"]').value=fill.dataset.fill;cdMarkDirty(card);return;}
  const b=e.target.closest("[data-act]");if(!b)return;const card=b.closest(".cd"),c=S.contracts.find(x=>x.id===card.dataset.id);if(!c)return;
  if(b.dataset.act==="save"){cdSaveCard(card);return;}
  if(b.dataset.act==="cancel"){cdDirty.delete(c.id);card.outerHTML=cdCard(c);return;}
  if(b.dataset.act==="est"){const cc=chainOf(c);let n=0;
    const L=card.querySelector('[data-k="left"]'),A=card.querySelector('[data-k="arr"]');
    if(L&&!L.value&&c.on&&dn(c.on)<=TODAY){L.value=addDays(c.on,-1);L.dataset.est="1";L.dataset.estv=L.value;n++;}
    if(A&&!A.value&&c.off&&dn(c.off)<=TODAY){A.value=addDays(c.off,1);A.dataset.est="1";A.dataset.estv=A.value;n++;}
    if(n){cdMarkDirty(card);toast("Estimated dates filled in. Press Save to keep them.",3500);}else toast("No blank passport dates to estimate.");return;}
  if(b.dataset.act==="prev"){const o=dn(c.on)||0,cands=S.contracts.filter(x=>x!==c&&(x.company||x.fleet));
    const prev=cands.filter(x=>(dn(x.on)||0)<o).sort((a,b2)=>(dn(b2.on)||0)-(dn(a.on)||0))[0]||cands.filter(x=>(dn(x.on)||0)>=o).sort((a,b2)=>(dn(a.on)||0)-(dn(b2.on)||0))[0];
    if(!prev){toast("No other contract has a company or fleet yet.");return;}
    const co=card.querySelector('[data-k="company"]'),fl=card.querySelector('[data-k="fleet"]'),na=card.querySelector("[data-na]");
    if(prev.company)co.value=prev.company;
    if(prev.fleet){if(prev.fleet.toUpperCase()==="NA"){na.checked=true;fl.disabled=true;fl.value="NA";}else{na.checked=false;fl.disabled=false;fl.value=prev.fleet;}}
    cdMarkDirty(card);toast("Copied from "+prev.vessel+". Press Save to keep it.",3000);}
});
$("cdEstAll").addEventListener("click",()=>{if(S.example)return;if(cdDirty.size){toast("Save or cancel your open changes first.");return;}let n=0;S.contracts.forEach(c=>{if(estimate(c)){c.u=Date.now();n++;}});if(!n){toast("No blank passport dates to estimate.");return;}saveLocal();render();renderComplete(true);toast(`Estimated passport dates for ${n} contract${n===1?"":"s"}. They're marked ESTIMATED until you correct them.`,5000);});
$("cdShow").addEventListener("click",e=>{const b=e.target.closest("[data-s]");if(!b)return;if(!okToLeave())return;cdShow=b.dataset.s;renderComplete(true);});
$("cdFY").addEventListener("change",()=>{if(okToLeave())renderComplete(true);});$("cdQ").addEventListener("input",()=>{if(!cdDirty.size)renderComplete(true);});
addEventListener("beforeunload",e=>{if(cdDirty.size){e.preventDefault();e.returnValue="";}});

/* ---------- notices ---------- */
let NOTICES=lsJSON("sdlNotices",[]),nLevel="";noticesPrevSeen=+(lsGet("sdlNoticesSeen")||0);
function renderNoticeBadge(){const seen=+(lsGet("sdlNoticesSeen")||0),n=NOTICES.filter(x=>(+x.createdAt||0)>seen).length;$("noticeBadge").hidden=!n;$("noticeBadge").textContent=n;}
function renderNotices(){
  renderNoticeBadge();const admin=isAdmin(),list=NOTICES.filter(n=>!nLevel||n.level===nLevel),seen=noticesPrevSeen;
  $("composerCard").hidden=!admin;
  if(!list.length){$("noticeList").innerHTML=`<div class="empty">${NOTICES.length?"No notices at this level.":(lsGet("sdlSynced")?"No notices yet.":"Press Sync while online to load notices.")}</div>`;return;}
  $("noticeList").innerHTML=list.map(n=>{const lv=["info","important","urgent"].includes(n.level)?n.level:"info";
    return `<div class="notice ${lv}"><div class="lvl"></div><div class="nb"><div class="nt">${esc(n.title||"Update")}</div>${n.body?`<div class="nm">${esc(n.body)}</div>`:""}
    <div class="nd">${(+n.createdAt||0)>seen?'<span class="newtag">NEW</span>':""}<span>${lv==="info"?"Info":lv==="important"?"Important":"Urgent"}</span><span>· ${n.createdAt?when(+n.createdAt):""}</span>${admin?`<button type="button" class="btn-sm btn-danger" data-ndel="${esc(n.id)}">Delete</button>`:""}</div></div></div>`;}).join("");
}
$("nFilter").addEventListener("click",e=>{const b=e.target.closest("[data-l]");if(!b)return;nLevel=b.dataset.l;$("nFilter").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));renderNotices();});

/* ---------- news ---------- */
/* ======================= news: Maritime · India · Markets · Tech ======================= */
/* kept in the device's larger storage (IndexedDB); photos are downloaded only when you open a story, made small first, and kept for offline */
let NEWS={items:[]},newsTopic="All",newsShow="all",newsPrevSeen=+(lsGet("sdlNewsSeen")||0),newsSec=lsGet("sdlNewsSec")||"maritime";
let SAVED=lsJSON("sdlNewsSaved",{}); /* starred headlines, kept on this device even after they leave the 30-day window */
const SECS=[["maritime","⚓ Maritime"],["india","🇮🇳 India"],["markets","📈 Markets"],["tech","📱 Tech"]];
const SEC_TOPICS={maritime:["India & Seafarers","Tankers","LNG & Gas","Safety & Security","Markets & Trade","Regulation","General"],india:["Politics","Courts & Law","Economy","Weather & Disaster","General"],markets:["Stocks","IPO","Mutual funds","Commodities","Economy","General"],tech:["Cars","Bikes","Phones & gadgets","Other tech","Gadgets"]};
const TCOL={"Politics":"var(--c3)","Courts & Law":"var(--c6)","Economy":"var(--c2)","Weather & Disaster":"var(--c7)","Stocks":"var(--c0)","IPO":"var(--c1)","Mutual funds":"var(--c6)","Commodities":"var(--c3)","Cars":"var(--c0)","Bikes":"var(--c1)","Phones & gadgets":"var(--c6)","Gadgets":"var(--c6)"};
const secOf=n=>n.sec||"maritime";
const newsKey=n=>String(n.title||"").toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,70);
let nidbP=null;
function nidb(){if(!nidbP)nidbP=new Promise((res,rej)=>{const q=indexedDB.open("sdl-news",1);q.onupgradeneeded=()=>{q.result.createObjectStore("kv");q.result.createObjectStore("img");};q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);});return nidbP;}
async function nDo(store,mode,fn){const db=await nidb();return new Promise((res,rej)=>{const tx=db.transaction(store,mode),q=fn(tx.objectStore(store));tx.oncomplete=()=>res(q&&q.result);tx.onerror=()=>rej(tx.error);});}
const nGet=(s,k)=>nDo(s,"readonly",st=>st.get(k)),nPut=(s,k,v)=>nDo(s,"readwrite",st=>st.put(v,k)),nDel=(s,k)=>nDo(s,"readwrite",st=>st.delete(k)),nKeys=s=>nDo(s,"readonly",st=>st.getAllKeys());
async function loadNews(){try{const v=await nGet("kv","news");if(v&&Array.isArray(v.items))NEWS=v;else{const old=lsJSON("sdlNews",null);if(old&&Array.isArray(old.items)){NEWS=old;await nPut("kv","news",NEWS);}}try{localStorage.removeItem("sdlNews");}catch(e){}}catch(e){NEWS=lsJSON("sdlNews",{items:[]});}renderNews();}
function newsNewCount(sec){const seen=+(lsGet("sdlNewsSeen")||0);return (NEWS.items||[]).filter(n=>(+n.addedAt||0)>seen&&(!sec||secOf(n)===sec)).length;}
function renderNewsBadge(){const n=newsNewCount();$("newsBadge").hidden=!n;$("newsBadge").textContent=n>999?"999+":n;}
function relDate(s){const n=dn(s);if(n==null)return "";const d=TODAY-n;return d<=0?"Today":d===1?"Yesterday":d<7?d+" days ago":fmt(n);}
const fmtN=v=>v==null?"":Number(v).toLocaleString("en-IN",{maximumFractionDigits:2});
function mkLine(k,x){if(!x)return "";const up=(x.ch||x.pct||0)>0,dn2=(x.ch||x.pct||0)<0,arrow=up?"▲":dn2?"▼":"",col=up?"var(--ok)":dn2?"var(--bad)":"var(--muted)";
  return `<span class="mk"><b>${k}</b> ${x.v!=null?(x.approx?"≈ ":"")+fmtN(x.v):""} ${arrow?`<span style="color:${col}">${arrow} ${x.ch!=null?fmtN(Math.abs(x.ch))+" pts":""}${x.pct!=null?` (${Math.abs(x.pct)}%)`:""}</span>`:""}</span>`;}
function renderMarket(){const m=NEWS.market,el=$("marketLine");if(newsSec!=="markets"||!m||(!m.sensex&&!m.nifty)){el.hidden=true;return;}el.hidden=false;
  el.innerHTML=`<div class="ml-h">Market close · ${m.date?esc(fmt(dn(m.date))):""}</div><div class="ml-v">${mkLine("Sensex",m.sensex)}${mkLine("Nifty 50",m.nifty)}</div><div class="small muted">Read from a closing report: <a href="${esc(/^https:\/\//.test(m.url||"")?m.url:"#")}" target="_blank" rel="noopener noreferrer">${esc(m.source||"source")} ↗</a>. Check the exchange for exact figures.</div>`;}
const photoURL=u=>"https://wsrv.nl/?url="+encodeURIComponent(u)+"&w=640&h=420&fit=inside&we&q=55&output=webp";
function card(n,seen){const d=dn(n.date),dd=d!=null?new Date(d*DAY):null,safe=/^https:\/\//i.test(String(n.url||""))?n.url:"#",isNew=newsShow!=="saved"&&(+n.addedAt||0)>seen,k=newsKey(n),st=!!SAVED[k],pts=Array.isArray(n.points)?n.points:(n.summary?[n.summary]:[]),more=pts.length>1||n.img;
  return `<div class="news" data-k="${esc(k)}"><div class="dt">${dd?`<b>${dd.getUTCDate()}</b>${MON[dd.getUTCMonth()]}`:""}</div><div class="nbody">
    <button type="button" class="hl" data-more aria-expanded="false">${isNew?'<span class="newtag">NEW</span> ':""}${esc(n.title)}</button>${n.price?`<span class="price">${esc(n.price)}</span>`:""}
    ${pts.length?`<div class="kp1">${esc(pts[0])}</div>`:""}
    <div class="ndet" hidden>${pts.length>1?`<ul class="kp">${pts.slice(1).map(p=>`<li>${esc(p)}</li>`).join("")}</ul>`:""}${n.img?`<div class="nphoto" data-img="${esc(n.img)}"></div>`:""}</div>
    <div class="meta"><span class="tchip" style="--tc:${TOPIC_COL[n.topic]||TCOL[n.topic]||"var(--cx)"}">${esc(n.topic||"General")}</span><span>${esc(n.source||"")}</span><span>· ${esc(relDate(n.date))}</span>${more?`<button type="button" class="more" data-more>More ▾</button>`:""}<a class="opens" href="${esc(safe)}" target="_blank" rel="noopener noreferrer">Open article ↗</a></div>
  </div><button type="button" class="star" data-star="${esc(k)}" aria-pressed="${st}" aria-label="${st?"Remove from saved":"Save for later"}" title="${st?"Remove from saved":"Save for later"}">${st?"★":"☆"}</button></div>`;}
let NDAYS={};
function renderNews(){
  renderNewsBadge();if(VIEW==="dashboard")renderHomeNews();
  const all=NEWS.items||[],seen=newsPrevSeen,nSaved=Object.keys(SAVED).length;
  $("newsSecs").innerHTML=SECS.map(([k,l])=>{const c=all.filter(n=>secOf(n)===k).length,nn=newsNewCount(k);return `<a href="#news" data-sec="${k}" ${k===newsSec?'aria-current="page"':""}>${l} <small>${c}</small>${nn?`<b class="badge">${nn>99?"99+":nn}</b>`:""}</a>`;}).join("");
  const tops=SEC_TOPICS[newsSec]||[],present=new Set(all.filter(n=>secOf(n)===newsSec).map(n=>n.topic));if(newsTopic!=="All"&&!present.has(newsTopic))newsTopic="All";
  $("newsTopics").innerHTML=["All"].concat(tops.filter(t=>present.has(t))).map(t=>`<button type="button" aria-pressed="${t===newsTopic}" data-topic="${esc(t)}">${esc(t)}</button>`).join("");
  $("newsShow").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.show===newsShow)));
  $("savedCount").textContent=nSaved?` (${nSaved})`:"";
  $("newsSearch").placeholder={maritime:"e.g. tanker, DG Shipping",india:"e.g. Mumbai, election",markets:"e.g. Nifty, IPO, Reliance",tech:"e.g. Creta, Royal Enfield, iPhone"}[newsSec];
  $("newsUpdated").textContent=NEWS.updatedAt?`Last updated ${when(NEWS.updatedAt)} · keeps 30 days; older news is removed automatically. Sync downloads only headlines you don't have yet.`:"Press Sync while online to load the latest headlines.";
  renderMarket();
  const q=$("newsSearch").value.trim().toLowerCase();
  const pool=newsShow==="saved"?Object.values(SAVED):all;
  const items=pool.filter(n=>secOf(n)===newsSec&&(newsTopic==="All"||n.topic===newsTopic)&&(newsShow!=="new"||(+n.addedAt||0)>seen)&&(!q||(String(n.title)+" "+(n.points||[]).join(" ")+" "+String(n.summary||"")+" "+String(n.source||"")+" "+String(n.price||"")).toLowerCase().includes(q))).sort((a,b)=>(+b.ts||0)-(+a.ts||0)||String(a.title).localeCompare(String(b.title)));
  if(!items.length){$("newsList").innerHTML=`<div class="empty">${newsShow==="saved"?(nSaved?"No saved headlines here.":"Nothing saved yet. Tap ☆ on a headline to keep it."):all.length?(newsShow==="new"?"No new headlines in this section since your last visit.":"No headlines match."):"No news yet. Press Sync while online."}</div>`;return;}
  /* month folders → day folders; a day's stories are only drawn when its folder is open (fast with thousands of items) */
  const months=[],byM={};items.forEach(n=>{const k=String(n.date||"").slice(0,7)||"Undated";if(!byM[k]){byM[k]=[];months.push(k);}byM[k].push(n);});
  const searching=!!q,openM=k=>searching||NOPEN.has(newsSec+k)||(!NOPEN.size&&k===months[0])||(NOPEN.has("__"+newsSec)?false:k===months[0]&&![...NOPEN].some(x=>x.startsWith(newsSec)));NDAYS={};
  const FULL={Jan:"January",Feb:"February",Mar:"March",Apr:"April",May:"May",Jun:"June",Jul:"July",Aug:"August",Sep:"September",Oct:"October",Nov:"November",Dec:"December"};
  $("newsList").innerHTML=months.map(k=>{const list=byM[k],days=[],byD={};list.forEach(n=>{const dk=String(n.date||"").slice(0,10)||"Undated";if(!byD[dk]){byD[dk]=[];days.push(dk);}byD[dk].push(n);});
    const nn=list.filter(n=>newsShow!=="saved"&&(+n.addedAt||0)>seen).length,ml=/^\d{4}-\d{2}$/.test(k)?monthLbl(k).replace(/^(\w+)/,m=>FULL[m]||m):k;
    return `<details class="nmonth" data-m="${esc(k)}" ${openM(k)?"open":""}><summary><span>📁 ${esc(ml)}</span>${nn?`<span class="nnew">${nn} new</span>`:""}<span class="cnt">${list.length} headline${list.length===1?"":"s"}</span></summary>
      ${days.map((dk,i)=>{const dd=dn(dk),lbl=dd!=null?(TODAY-dd===0?"Today":TODAY-dd===1?"Yesterday":["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][new Date(dd*DAY).getUTCDay()]+" "+fmt(dd)):dk,dOpen=searching||DOPEN.has(newsSec+dk)||(i===0&&!DCLOSED.has(newsSec+dk));
        NDAYS[dk]=byD[dk];return `<details class="nday" data-d="${esc(dk)}" ${dOpen?"open":""}><summary><b>${esc(lbl)}</b> · ${byD[dk].length}</summary><div class="ndays">${dOpen?byD[dk].map(n=>card(n,seen)).join(""):""}</div></details>`;}).join("")}</details>`;}).join("");
}
const NOPEN=new Set(),DOPEN=new Set(),DCLOSED=new Set();
$("newsList").addEventListener("toggle",e=>{const el=e.target;
  if(el.classList.contains("nmonth")){const k=newsSec+el.dataset.m;el.open?NOPEN.add(k):NOPEN.delete(k);}
  if(el.classList.contains("nday")){const k=newsSec+el.dataset.d;if(el.open){DOPEN.add(k);DCLOSED.delete(k);const box=el.querySelector(".ndays");if(box&&!box.children.length)box.innerHTML=(NDAYS[el.dataset.d]||[]).map(n=>card(n,newsPrevSeen)).join("");}else{DOPEN.delete(k);DCLOSED.add(k);}}},true);
function toggleSave(k){
  if(SAVED[k]){delete SAVED[k];toast("Removed from saved");}
  else{const n=(NEWS.items||[]).find(x=>newsKey(x)===k);if(!n)return;SAVED[k]=Object.assign({},n,{savedAt:Date.now()});toast("Saved on this device");}
  lsSet("sdlNewsSaved",JSON.stringify(SAVED));renderNews();
}
/* photo: from this device's store if seen before, otherwise downloaded small (about 20–40 KB) — only now, when the story is opened */
async function showPhoto(box){const u=box.dataset.img;if(!u||box.dataset.done)return;box.dataset.done="1";
  try{let b=await nGet("img",u);
    if(!b){if(!navigator.onLine){box.innerHTML='<span class="small muted">Photo will load when you open this story online.</span>';delete box.dataset.done;return;}
      box.innerHTML='<span class="small muted">Loading photo…</span>';const r=await timed(photoURL(u),15000);if(!r.ok)throw new Error("img");b=await r.blob();if(!/^image\//.test(b.type))throw new Error("type");try{await nPut("img",u,b);}catch(e){}}
    const url=URL.createObjectURL(b);box.innerHTML=`<img src="${url}" alt="" loading="lazy"><span class="small muted">Photo · ${Math.max(1,Math.round(b.size/1024))} KB</span>`;}
  catch(e){box.innerHTML='<span class="small muted">Photo not available.</span>';}}
$("newsList").addEventListener("click",e=>{const b=e.target.closest("[data-star]");if(b){e.preventDefault();toggleSave(b.dataset.star);return;}
  const m=e.target.closest("[data-more]");if(!m)return;const card=m.closest(".news"),det=card.querySelector(".ndet"),open=det.hidden;det.hidden=!open;card.classList.toggle("open",open);
  card.querySelectorAll("[data-more]").forEach(x=>{x.setAttribute("aria-expanded",String(open));if(x.classList.contains("more"))x.textContent=open?"Less ▴":"More ▾";});
  if(open){const ph=card.querySelector(".nphoto");if(ph)photoSlot(ph);}});
/* a photo is downloaded only when its button is pressed; one already on this device is shown straight away (no data used) */
async function photoSlot(box){if(box.dataset.done)return;let have=null;try{have=await nGet("img",box.dataset.img);}catch(e){}
  if(have){showPhoto(box);return;}box.innerHTML='<button type="button" class="btn-sm" data-photo>📷 Show photo <span class="muted">(about 15–40 KB)</span></button>';}
$("newsList").addEventListener("click",e=>{const b=e.target.closest("[data-photo]");if(b){e.stopPropagation();showPhoto(b.closest(".nphoto"));}});
$("newsSecs").addEventListener("click",e=>{const a=e.target.closest("[data-sec]");if(!a)return;e.preventDefault();newsSec=a.dataset.sec;lsSet("sdlNewsSec",newsSec);newsTopic="All";$("newsSearch").value="";renderNews();window.scrollTo(0,0);});
$("newsTopics").addEventListener("click",e=>{const b=e.target.closest("[data-topic]");if(!b)return;newsTopic=b.dataset.topic;renderNews();});
$("newsShow").addEventListener("click",e=>{const b=e.target.closest("[data-show]");if(!b)return;newsShow=b.dataset.show;renderNews();});
let nsT=null;$("newsSearch").addEventListener("input",()=>{clearTimeout(nsT);nsT=setTimeout(renderNews,200);});

/* ======================= Firebase (loaded only when needed, online) ======================= */
let fb=null,fbUser=null;
function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement("script");s.src=src;s.onload=res;s.onerror=()=>rej(new Error("load"));document.head.appendChild(s);});}
async function fbReady(){
  if(fb)return fb;
  if(!navigator.onLine)throw Object.assign(new Error("offline"),{code:"offline"});
  if(!window.firebase){await loadScript("vendor/firebase-app-compat.js");await loadScript("vendor/firebase-auth-compat.js");await loadScript("vendor/firebase-firestore-compat.js");}
  const app=window.firebase.apps.length?window.firebase.app():window.firebase.initializeApp(FB_CONFIG);
  const auth=app.auth(),db=app.firestore();
  await new Promise(r=>{const un=auth.onAuthStateChanged(u=>{un();r(u);});});
  auth.onAuthStateChanged(u=>{const changed=(u&&u.uid)!==(fbUser&&fbUser.uid);fbUser=u;rememberUser(u);if(changed){renderAccount();renderNotices();updateSyncUI();}});
  fbUser=auth.currentUser;rememberUser(fbUser);fb={auth,db};return fb;
}
function rememberUser(u){if(u){lsSet("sdlUser",JSON.stringify({email:u.email,verified:!!u.emailVerified,uid:u.uid}));}else lsSet("sdlUser","");}
const savedUser=()=>lsJSON("sdlUser",null);
const isAdmin=()=>{const u=fbUser||savedUser();return !!(u&&u.email&&u.email.toLowerCase()===ADMIN_EMAIL&&(u.emailVerified||u.verified));};
function authMsg(e){const c=(e&&e.code)||"";return ({"auth/admin-restricted-operation":"New accounts are closed. This app is private.","auth/invalid-credential":"Email or password isn't right.","auth/invalid-email":"That email address doesn't look right.","auth/missing-password":"Enter your password.","auth/weak-password":"Use a password of at least 6 characters.","auth/email-already-in-use":"An account with this email already exists. Sign in instead.","auth/invalid-credential":"Email or password isn't right.","auth/wrong-password":"Email or password is wrong.","auth/user-not-found":"No account with this email. Create one first.","auth/too-many-requests":"Too many tries. Wait a few minutes and try again.","auth/network-request-failed":"No internet connection. Try again when you're online.","offline":"You're offline. Connect to the internet and try again."})[c]||"Something went wrong. Please try again.";}

/* ---------- account view ---------- */
function renderAccount(){
  const u=fbUser?{email:fbUser.email,verified:fbUser.emailVerified}:savedUser(),box=$("acctBox"),last=+(lsGet("sdlSynced")||0);
  if(u&&u.email){
    box.innerHTML=`<div class="eyebrow">Signed in</div><div style="font-size:1.1rem;font-weight:600">${esc(u.email)}</div>
      ${u.verified?'<span class="pill NR" style="align-self:flex-start">Email verified</span>':`<div class="banner warn"><div>Your email isn't verified yet. Open the link we emailed you${u.email.toLowerCase()===ADMIN_EMAIL?" (needed to post notices)":""}, then press Sync.</div></div><div class="actions"><button type="button" id="resendV" class="btn-sm">Send the link again</button></div>`}
      <p class="small muted">Last synced: ${last?when(last):"never"}. Press <b>Sync</b> on the left to combine this device's data with your account.</p>
      <div class="actions"><button type="button" id="acctSync" class="btn-primary">Sync now</button><button type="button" id="signOut" class="btn-ghost">Sign out</button></div>
      <p class="small muted">Signing out keeps your data on this device.</p>`;
    $("acctSync").onclick=syncAll;
    $("signOut").onclick=async()=>{try{const f=await fbReady();await f.auth.signOut();}catch(e){}fbUser=null;rememberUser(null);renderAccount();renderNotices();updateSyncUI();toast("Signed out. Your data stays on this device.");};
    const rv=$("resendV");if(rv)rv.onclick=async()=>{try{const f=await fbReady();if(f.auth.currentUser){await f.auth.currentUser.sendEmailVerification();toast("Verification email sent.");}}catch(e){toast(authMsg(e));}};
    return;
  }
  box.innerHTML=`<p class="small muted">Without signing in, your data is saved on this device only. Sign in to sync it to your phone, iPad and computer.</p>
    <form id="authForm" class="acct" novalidate>
      <label class="f"><span>Email</span><input id="aEmail" type="email" autocomplete="email" inputmode="email"></label>
      <label class="f"><span>Password</span><input id="aPass" type="password" autocomplete="current-password" minlength="6"></label>
      <div class="actions"><button type="submit" class="btn-primary" id="aIn">Sign in</button>${PRIVATE?"":'<button type="button" id="aUp">Create account</button>'}<button type="button" class="btn-ghost" id="aReset">Forgot password?</button></div>
      <span class="err" id="aErr"></span>
      <p class="small muted">${navigator.onLine?"":"You're offline. Signing in needs internet."}</p>
    </form>`;
  const go=async(kind)=>{const em=$("aEmail").value.trim(),pw=$("aPass").value;$("aErr").textContent="";
    if(!em){$("aErr").textContent="Enter your email.";return;}
    try{const f=await fbReady();
      if(kind==="reset"){await f.auth.sendPasswordResetEmail(em);$("aErr").textContent="";toast("Password reset email sent to "+em);return;}
      if(!pw){$("aErr").textContent="Enter your password.";return;}
      if(kind==="up"){const cr=await f.auth.createUserWithEmailAndPassword(em,pw);try{await cr.user.sendEmailVerification();}catch(e){}toast("Account created. We've emailed you a link to verify your address.",6000);}
      else{await f.auth.signInWithEmailAndPassword(em,pw);toast("Signed in. Press Sync to bring in your data.",5000);}
      fbUser=f.auth.currentUser;rememberUser(fbUser);renderAccount();renderNotices();updateSyncUI();
    }catch(e){$("aErr").textContent=authMsg(e);}};
  $("authForm").addEventListener("submit",e=>{e.preventDefault();go("in");});
  if($("aUp"))$("aUp").onclick=()=>go("up");$("aReset").onclick=()=>go("reset");
}

/* ---------- notices: post / delete (author only) ---------- */
$("composer").addEventListener("submit",async e=>{e.preventDefault();const t=$("nTitle").value.trim(),b=$("nBody").value.trim();
  if(!t&&!b){$("nErr").textContent="Write a title or message first.";return;}
  $("nErr").textContent="Posting…";
  try{const f=await fbReady();const u=f.auth.currentUser;if(!u)throw {code:"x"};await u.reload();await u.getIdToken(true);
    await f.db.collection("notices").add({title:t||"Update",body:b,level:$("nLevel").value,createdAt:Date.now()});
    $("nTitle").value="";$("nBody").value="";$("nErr").textContent="Posted";await fetchNotices();lsSet("sdlNoticesSeen",String(Date.now()));renderNotices();setTimeout(()=>$("nErr").textContent="",2500);}
  catch(err){$("nErr").textContent=err&&err.code==="offline"?"You're offline.":"Couldn't post. Check you're signed in with a verified email.";}
});
let pendingN=null;
$("noticeList").addEventListener("click",async e=>{const b=e.target.closest("[data-ndel]");if(!b)return;
  if(pendingN!==b.dataset.ndel){pendingN=b.dataset.ndel;b.textContent="Tap again to delete";setTimeout(()=>{if(pendingN===b.dataset.ndel){pendingN=null;b.textContent="Delete";}},4000);return;}
  pendingN=null;b.textContent="Deleting…";
  try{const f=await fbReady();await f.db.collection("notices").doc(b.dataset.ndel).delete();await fetchNotices();renderNotices();toast("Notice deleted");}catch(err){b.textContent="Couldn't delete";}
});
async function fetchNotices(){const f=await fbReady();const q=await f.db.collection("notices").orderBy("createdAt","desc").limit(40).get();NOTICES=q.docs.map(d=>Object.assign({id:d.id},d.data()));lsSet("sdlNotices",JSON.stringify(NOTICES));}
function timed(url,ms){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms||12000);return fetch(url,{signal:c.signal,cache:"no-store"}).finally(()=>clearTimeout(t));}
const plain=h=>{try{return (new DOMParser().parseFromString(String(h||""),"text/html").body.textContent||"").replace(/\s+/g," ").trim();}catch(e){return "";}};
const words=(t,n)=>{const w=t.split(" ");return w.length>n?w.slice(0,n).join(" ")+"…":t;};
/* built every 3 hours by a free GitHub job; read only when Sync is pressed.
   Sync reads a tiny index and downloads only the batches of headlines this device doesn't have. */
let NEWSBYTES=0;
async function getRaw(name){
  for(const u of ["https://raw.githubusercontent.com/bluewavealgo/sdl-7k4q2/main/"+name,name]){
    try{const r=await timed(u+"?ts="+Date.now(),15000);if(!r.ok)continue;const t=await r.text();NEWSBYTES+=t.length;pgAdd(t.length);return JSON.parse(t);}catch(e){}}
  return null;
}
async function fetchNews(){
  NEWSBYTES=0;const now=Date.now(),idx=await getRaw("news/index.json");if(!idx||!Array.isArray(idx.batches))throw new Error("news");
  const lastT=+(lsGet("sdlNewsBatch")||0),have=(NEWS.items||[]).length>0,v2=lsGet("sdlNewsV")==="2";
  const full=!have||!lastT||!v2||(+idx.since||Infinity)>lastT,todoB=idx.batches.filter(b=>full||+b.t>lastT).sort((a,b)=>a.t-b.t),todo=todoB.map(b=>+b.t);
  let fresh=[],ok=true,doneT=0,stopped=false;
  pgStep("news","News",0,todo.length);pgPlan("news",todoB.reduce((a,b)=>a+(+b.n||100),0)*1260);
  for(let i=0;i<todo.length;i+=6){if(PG.stop){stopped=true;break;}
    const part=todo.slice(i,i+6),got=await Promise.all(part.map(t=>getRaw("news/b-"+t+".json")));
    got.forEach((j,k)=>{if(j&&Array.isArray(j.items)){fresh=fresh.concat(j.items);if(ok)doneT=part[k];}else ok=false;});
    pgStep("news","News",Math.min(i+6,todo.length),todo.length);}
  pgPlanDone("news");
  if(todo.length||!NEWS.market){const m=await getRaw("news/market.json");if(m&&(m.sensex||m.nifty))NEWS.market=m;}
  const map=new Map((NEWS.items||[]).map(n=>[newsKey(n),n])),urls=new Set((NEWS.items||[]).map(n=>n.url));let added=0;
  fresh.forEach(n=>{if(!n||!n.title||!/^https:\/\//i.test(String(n.url||"")))return;const k=newsKey(n);
    if(map.has(k)){const o=map.get(k),ow=(o.points||[]).join(" ").length,nw=(n.points||[]).join(" ").length;
      if(nw>ow){Object.assign(o,{points:n.points,sec:n.sec||o.sec,topic:n.topic||o.topic});if(n.img)o.img=n.img;if(n.price)o.price=n.price;}return;}
    if(urls.has(n.url))return;map.set(k,Object.assign({},n,{addedAt:now}));urls.add(n.url);added++;});
  const cutoff=now-30*DAY;
  NEWS=Object.assign({},NEWS,{updatedAt:now,items:[...map.values()].filter(n=>(+n.ts||Date.parse(n.date)||+n.addedAt||now)>=cutoff).sort((a,b)=>(+b.ts||0)-(+a.ts||0))});
  try{await nPut("kv","news",NEWS);}catch(e){}
  lsSet("sdlNewsV","2");if(ok&&!stopped)lsSet("sdlNewsBatch",String(+idx.updatedAt||lastT));else if(doneT>lastT)lsSet("sdlNewsBatch",String(doneT));
  /* photos of stories that have left the 30 days (and aren't saved) are removed too */
  try{const keep=new Set((NEWS.items||[]).map(n=>n.img).concat(Object.values(SAVED).map(n=>n.img)).filter(Boolean));for(const k of await nKeys("img"))if(!keep.has(k))await nDel("img",k);}catch(e){}
  return {added,bytes:NEWSBYTES,left:stopped?todo.length-todo.filter(t=>t<=doneT).length:0};
}

/* ======================= Sync (only when pressed) ======================= */
let syncing=false;
function updateSyncUI(){
  const on=navigator.onLine,last=+(lsGet("sdlSynced")||0),btn=$("syncBtn"),pending=!S.example&&(+S.updatedAt||0)>last;
  $("netState").classList.toggle("on",on);$("netState").querySelector("span").textContent=on?"Online":"Offline";
  btn.classList.toggle("off",!on);btn.classList.toggle("spin",syncing);
  $("syncLbl").textContent=syncing?"Syncing…":(window.sdlUpdateReady&&on?"Sync · update ready":"Sync");
  $("syncWhen").textContent=!on?"Offline · saved on device":(last?"Last synced "+when(last):"Not synced yet");
  $("syncDot").hidden=!(pending||window.sdlUpdateReady);
  btn.title=pending?"You have changes on this device that aren't synced yet":"";
}
async function syncAll(){
  if(syncing)return;
  if(!navigator.onLine){toast("You're offline. Your data is saved on this device; press Sync when you're connected.");return;}
  syncing=true;updateSyncUI();const notes=[];pgStart();
  /* rough size of the document work, known before it starts, so the countdown covers it from the beginning */
  try{pgPlan("up",(S.docs||[]).filter(d=>!d.chunks&&d.enc).reduce((a,d)=>a+(+d.size||300000),0));pgPlan("dl",(S.docs||[]).filter(d=>d.chunks&&!LOCAL.has(d.id)).reduce((a,d)=>a+(+d.size||d.chunks*CHUNK),0));}catch(e){}
  if(fbUser||savedUser())pgPlan("data",60000);
  try{
    let nw=null;pgRow("news","run");try{nw=await fetchNews();}catch(e){notes.push("news");}
    if(nw&&nw.left)PG.left.news=nw.left;
    pgRow("news",!nw?"warn":nw.left?"warn":"ok",!nw?"Couldn't load. Try again shortly.":(nw.added?`${nw.added.toLocaleString("en-IN")} new headline${nw.added===1?"":"s"}`:"No new headlines")+` · ${pgMB(nw.bytes)}`+(nw.left?` · ${nw.left} pack${nw.left===1?"":"s"} left for the next Sync`:""));
    pgStep("notices","Notices");pgRow("notices","run");try{await fetchNotices();pgRow("notices","ok","Up to date");}catch(e){notes.push("notices");pgRow("notices","warn","Couldn't load. Try again shortly.");}
    let dataMsg="";
    if(fbUser||savedUser()){
      try{const f=await fbReady();const u=f.auth.currentUser;
        if(u){try{await u.reload();}catch(e){}rememberUser(f.auth.currentUser);}
        if(!u){dataMsg="Sign in again to sync your data.";pgRow("docs","warn","Sign in again to sync");pgRow("data","warn","Sign in again to sync");}
        else{pgStep("data","Your ledger");pgRow("data","run");const ref=f.db.collection("users").doc(u.uid);const snap=await ref.get({source:"server"});
          const cd=snap.exists?snap.data():{};
          if(cd.vault&&VAULT&&(+cd.vault.u||0)>(+VAULT.u||0)){VAULT=cd.vault;saveVault();}
          if(cd.enc){let o=null;try{o=await decJSON(cd.enc);}catch(e){}if(o)merge(o);else throw new Error("key");}
          if(cd.ledger){try{merge(JSON.parse(cd.ledger));}catch(e){}}
          let docNote="";pgRow("docs","run");try{docNote=await docsUpload(f,u);}catch(e){docNote="docs";}if(docNote)notes.push(docNote==="docs"?"some documents":docNote);
          if(!S.example){pgStep("data","Your ledger · saving");S.updatedAt=Date.now();await storeLedger(JSON.stringify(snapshot()));await ref.set({enc:await encJSON(snapshot()),vault:VAULT,updatedAt:S.updatedAt,email:u.email||""});}
          pgAdd(60000);pgPlanDone("data");pgRow("data",S.example?"skip":"ok",S.example?"Example voyages aren't saved":"Saved to your account");pgRow("docs","run");
          let dnNote="";try{dnNote=await docsDownload(f,u);if(dnNote)notes.push(dnNote);}catch(e){dnNote="x";notes.push("some documents");}
          {const bits=[];if(PG.upN)bits.push(`${PG.upN} uploaded`);if(PG.dnN)bits.push(`${PG.dnN} downloaded`);if(PG.left.docs)bits.push(`${PG.left.docs} left for the next Sync`);if(docNote||dnNote)bits.push("some couldn't sync, try again");
            pgRow("docs",(PG.left.docs||docNote||dnNote)?"warn":"ok",bits.length?bits.join(", "):"Nothing new");}
          dataMsg="Your data is synced.";}
      }catch(e){notes.push("your data");pgRow("data","warn","Couldn't sync. Try again shortly.");if(PG.row.docs&&PG.row.docs.s==="run")pgRow("docs","warn","Couldn't sync. Try again shortly.");}
    }else{dataMsg="Sign in under Account to sync your data between devices.";pgRow("docs","skip","Sign in to sync");pgRow("data","skip","Sign in to sync");}
    lsSet("sdlSynced",String(Date.now()));
    render();
    const stopped=PG.stop,secs=Math.max(1,Math.round((Date.now()-PG.t0)/1000)),mb=pgMB(PG.done);
    const bad=Object.values(PG.row).some(r=>r.s==="warn");
    pgEnd(stopped?`Stopped after ${pgDur(secs)} · ${mb}`:bad?`Synced in ${pgDur(secs)} · ${mb} · some items need another Sync`:`Synced in ${pgDur(secs)} · ${mb}`,stopped||bad);
    if(stopped)return; /* the summary panel lists what was kept and what is left */
    pgKeep();if(typeof window.sdlAppUpdate==="function"&&await window.sdlAppUpdate()){return;}
    /* safety net: if this device is still on an older version (no service worker, or a stuck one), clear the stored app files and load the new version; your data is kept */
    try{const vr=await timed("version.json?ts="+Date.now(),8000);const vj=vr.ok?await vr.json():null;
      if(vj&&vj.v&&APP_V&&vj.v>APP_V){toast("Installing the new version…",4000);
        try{if(navigator.serviceWorker){const regs=await navigator.serviceWorker.getRegistrations();await Promise.all(regs.map(x=>x.unregister()));}}catch(e){}
        try{if(window.caches){const ks=await caches.keys();await Promise.all(ks.map(k=>caches.delete(k)));}}catch(e){}
        location.replace(location.pathname+"?v="+vj.v+"#"+VIEW);return;}}catch(e){}
    const newsMsg=nw?(nw.added?` ${nw.added} new headline${nw.added===1?"":"s"} (${nw.bytes<1024?"under 1":Math.round(nw.bytes/1024)} KB).`:" No new headlines."):"";
    try{sessionStorage.removeItem("sdlSyncSum");}catch(e){}
    if(notes.length)toast(`Synced, but ${notes.join(" and ")} couldn't load. Try again shortly.`,6000);
  }finally{syncing=false;if(PG.on)pgEnd("");updateSyncUI();}
}

/* ======================= sync progress: step, count, bar, countdown, stop ======================= */
const PG={on:false,stop:false,t0:0,done:0,plan:{},step:"",label:"",i:0,n:0,left:{news:0,docs:0},tick:0,hide:0,row:{},upN:0,dnN:0,pin:false};
const PG_ROWS=[["news","News"],["notices","Notices"],["docs","Documents"],["data","Your ledger"]];
function pgStart(){Object.assign(PG,{on:true,stop:false,t0:Date.now(),done:0,plan:{},step:"",label:"Starting…",i:0,n:0,left:{news:0,docs:0},row:{},upN:0,dnN:0,pin:false});clearTimeout(PG.hide);
  PG_ROWS.forEach(([k])=>PG.row[k]={s:"wait",t:""});if(!(fbUser||savedUser())){PG.row.docs={s:"skip",t:"Sign in to sync"};PG.row.data={s:"skip",t:"Sign in to sync"};}
  const el=$("syncProg");el.hidden=false;el.classList.remove("done","warn","pinned");$("spStop").hidden=false;$("spStop").disabled=false;$("spStop").textContent="Stop";$("spClose").hidden=true;clearInterval(PG.tick);PG.tick=setInterval(pgRender,1000);pgRender();}
function pgPlan(k,b){PG.plan[k]={b:Math.max(0,+b||0),d:0};}
function pgPlanDone(k){if(PG.plan[k])PG.plan[k].fin=1;pgRender();}
function pgAdd(b){if(!PG.on)return;PG.done+=b;const p=PG.plan[PG.step];if(p)p.d+=b;pgRender();}
function pgStep(k,label,i,n){if(!PG.on)return;PG.step=k;PG.label=label;PG.i=i||0;PG.n=n||0;pgRender();}
function pgRow(k,s,t){if(!PG.row[k])return;PG.row[k]={s,t:t||""};pgList();}
const pgMB=b=>b<1048576?Math.max(1,Math.round((b||0)/1024))+" KB":(b/1048576).toFixed(1)+" MB";
const pgDur=s=>s<60?s+" s":Math.floor(s/60)+" min"+(s%60?" "+(s%60)+" s":"");
function pgTotals(){let tot=0,dn=0;for(const k in PG.plan){const p=PG.plan[k];const b=p.fin?p.d:Math.max(p.b,p.d);tot+=b;dn+=Math.min(p.d,b);}return {tot,dn};}
const PG_IC={wait:"○",run:"⟳",ok:"✓",warn:"!",skip:"–"};
function pgList(){const live=PG.on;$("spList").innerHTML=PG_ROWS.map(([k,l])=>{const r=PG.row[k]||{s:"wait",t:""};
  let t=r.t;if(live&&r.s==="run"){const cur=(PG.step==="news"&&k==="news")||((PG.step==="up"||PG.step==="dl")&&k==="docs")||(PG.step==="data"&&k==="data")||(PG.step==="notices"&&k==="notices");
    if(cur)t=(PG.step==="up"?"Uploading ":PG.step==="dl"?"Downloading ":k==="news"?"Downloading ":"")+(PG.n?`${Math.min(PG.i,PG.n)} / ${PG.n}`:"Working…");else t=t||"Working…";}
  if(r.s==="wait"&&!t)t="Waiting";
  return `<li class="sp-${r.s}"><i>${PG_IC[r.s]}</i><b>${l}</b><span>${esc(t)}</span></li>`;}).join("");}
let pgRaf=0;
function pgRender(){if(!PG.on||pgRaf)return;pgRaf=requestAnimationFrame(()=>{pgRaf=0;if(!PG.on)return;
  const {tot,dn}=pgTotals(),pct=tot?Math.min(99,Math.floor(dn/tot*100)):0,el=Date.now()-PG.t0;
  $("spStep").textContent=PG.stop?"Stopping…":"Syncing · "+pct+"%";
  $("spBar").style.width=pct+"%";$("spPct").textContent=pct+"%";$("spMB").textContent=pgMB(PG.done);
  let eta="Working out time left…";
  if(PG.stop)eta="Stopping after this item…";
  else if(el>3000&&dn>0){const left=Math.max(0,tot-dn)/(dn/el)/1000;eta=left<3?"Almost done":"About "+pgDur(Math.ceil(left))+" left";}
  $("spEta").textContent=eta;$("tbSyncTxt").textContent=pct+"% · Syncing";pgList();});}
function pgEnd(msg,warn){PG.on=false;clearInterval(PG.tick);const el=$("syncProg");
  if(!msg){el.hidden=true;return;}
  PG.endMsg=msg;PG.warn=!!warn;pgShowDone();}
function pgShowDone(){const el=$("syncProg");el.hidden=false;el.classList.add("done");el.classList.toggle("warn",!!PG.warn);
  $("spStep").textContent=(PG.warn?"":"✓ ")+PG.endMsg;$("spBar").style.width="100%";$("spStop").hidden=true;$("spClose").hidden=false;pgList();
  clearTimeout(PG.hide);if(!PG.pin)PG.hide=setTimeout(()=>{el.hidden=true;},15000);}
/* keep the summary if the app reloads to install an update */
function pgKeep(){try{sessionStorage.setItem("sdlSyncSum",JSON.stringify({at:Date.now(),msg:PG.endMsg,warn:PG.warn,row:PG.row}));}catch(e){}}
function pgRestore(){try{const j=JSON.parse(sessionStorage.getItem("sdlSyncSum")||"null");sessionStorage.removeItem("sdlSyncSum");if(!j||Date.now()-j.at>60000)return;
  PG.row=j.row||{};PG.endMsg=j.msg+" · app updated";PG.warn=j.warn;PG.pin=false;pgShowDone();}catch(e){}}
$("spStop").addEventListener("click",e=>{e.stopPropagation();if(!PG.on)return;PG.stop=true;$("spStop").disabled=true;$("spStop").textContent="Stopping…";pgRender();});
$("spClose").addEventListener("click",e=>{e.stopPropagation();clearTimeout(PG.hide);PG.pin=false;$("syncProg").hidden=true;});
$("syncProg").addEventListener("click",()=>{if(PG.on||PG.pin)return;PG.pin=true;clearTimeout(PG.hide);$("syncProg").classList.add("pinned");});
$("syncBtn").addEventListener("click",syncAll);
addEventListener("online",()=>{updateSyncUI();renderUploadState();});addEventListener("offline",()=>{updateSyncUI();renderUploadState();});
document.addEventListener("sdl-update",updateSyncUI);

/* ======================= theme ======================= */
const mq=matchMedia("(prefers-color-scheme: dark)");
function applyTheme(){const t=lsGet("sdlTheme"),dark=t?t==="dark":mq.matches;if(t)document.documentElement.setAttribute("data-theme",t);$("themeBtn").textContent=dark?"☾ Night":"☀ Day";$("themeBtn").setAttribute("aria-label",dark?"Switch to day mode":"Switch to night mode");}
$("themeBtn").addEventListener("click",()=>{const dark=$("themeBtn").textContent.includes("Night");lsSet("sdlTheme",dark?"light":"dark");applyTheme();});
if(mq.addEventListener)mq.addEventListener("change",()=>{if(!lsGet("sdlTheme"))applyTheme();});

/* ======================= DG Shipping profile upload ======================= */
/* shared DG Shipping profile parser (copied verbatim into the page) */
function sdlLinesFromItems(items){
  const rows=[];
  items.forEach(it=>{if(!it.str||!it.str.trim())return;const y=Math.round(it.transform[5]),x=it.transform[4];
    let row=rows.find(r=>Math.abs(r.y-y)<=2);if(!row){row={y,parts:[]};rows.push(row);}row.parts.push({x,s:it.str});});
  rows.sort((a,b)=>b.y-a.y);
  return rows.map(r=>r.parts.sort((a,b)=>a.x-b.x).map(p=>p.s).join(" ").replace(/\s+/g," ").trim());
}
const SDL_KEYS=[["vessel","Ship Name"],["flag","Flag"],["officialNo","Official No\\.?"],["registry","Port of Registry"],["imo","IMO Number"],["ptype","Ship Type"],["gt","\\bGT"],["tradeArea","Trade Area"],["rank","Rank"],["watch","Nature of watch ?keeping"],["on","Service From \\(Date\\)"],["off","Service To \\(Date\\)"],["artM","Article of Months"],["artD","Article Days"],["propulsionKw","Propulsion power ?\\(KW\\)"],["ptypeProp","Propulsion Type"],["propellingDays","Propelling days"],["remarks","Remarks"]];
function sdlParseProfile(text){
  const t=text.replace(/\r/g,"");
  const keyRe=new RegExp("("+SDL_KEYS.map(k=>k[1]).join("|")+")\\s*:","gi");
  const starts=[];const startRe=/\d+\s*\.\s*Ship Name\s*:/gi;let m;
  while((m=startRe.exec(t)))starts.push(m.index);
  const recs=[];
  starts.forEach((s,i)=>{
    let chunk=t.slice(s,i+1<starts.length?starts[i+1]:t.length);
    chunk=chunk.replace(/^\d+\s*\.\s*/,"");
    const cut=chunk.search(/Report generated on|Total no of record|Post Sea Training|Page \d+ of \d+/i);
    const hits=[];let k;keyRe.lastIndex=0;
    while((k=keyRe.exec(chunk)))hits.push({name:k[1],start:k.index,end:keyRe.lastIndex});
    const f={};
    hits.forEach((h,j)=>{
      const key=SDL_KEYS.find(x=>new RegExp("^"+x[1]+"$","i").test(h.name.trim()));if(!key||f[key[0]]!=null)return;
      let stop=j+1<hits.length?hits[j+1].start:chunk.length;
      if(cut>h.end&&cut<stop)stop=cut;
      f[key[0]]=chunk.slice(h.end,stop).replace(/\s+/g," ").trim();
    });
    if(!f.vessel||!f.on)return;
    const iso=d=>{const mm=String(d||"").match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/);return mm?`${mm[3]}-${mm[2].padStart(2,"0")}-${mm[1].padStart(2,"0")}`:"";};
    const num=v=>{const n=parseFloat(String(v||"").replace(/,/g,""));return isNaN(n)?"":n;};
    recs.push({vessel:f.vessel,flag:f.flag||"",officialNo:f.officialNo||"",registry:f.registry||"",imo:(String(f.imo||"").match(/\d{7}/)||[""])[0],
      ptype:f.ptype||"",gt:num(f.gt),tradeArea:f.tradeArea||"",rank:f.rank||"",watch:f.watch||"",on:iso(f.on),off:iso(f.off),
      propulsionKw:num(f.propulsionKw),propellingDays:num(f.propellingDays)});
  });
  return recs.filter(r=>r.on);
}

/* certificates, courses, endorsements, CoC and authorised documents (no personal details) */
function sdlParseCerts(text){
  const t=text.replace(/\r/g,"");
  const iso=d=>{const m=String(d||"").match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/);return m?`${m[3]}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`:"";};
  const out=[];
  /* keys: [canonical name, regex] */
  const grab=(chunk,keys)=>{const re=new RegExp("("+keys.map(k=>k[1]).join("|")+")\\s*:","gi");const hits=[];let m;
    while((m=re.exec(chunk))){const k=keys.find(x=>new RegExp("^"+x[1]+"$","i").test(m[1].trim()));if(k)hits.push({name:k[0],s:m.index,e:re.lastIndex});}
    const f={};hits.forEach((h,j)=>{if(f[h.name]!=null)return;let stop=j+1<hits.length?hits[j+1].s:chunk.length;const cut=chunk.slice(h.e,stop).search(/Report generated on|Total no of record|Page \d+ of \d+|Remarks\s*:|Suspended/i);if(cut>=0)stop=h.e+cut;f[h.name]=chunk.slice(h.e,stop).replace(/\s+/g," ").trim();});return f;};
  const sec=(name,next)=>{const a=t.indexOf(name);if(a<0)return "";let b=t.length;next.forEach(n=>{const i=t.indexOf(n,a+name.length);if(i>=0&&i<b)b=i;});return t.slice(a,b);};
  const split=(s,key)=>{const re=new RegExp("\\d+\\s*\\.\\s*"+key+"\\s*:","g");const idx=[];let m;while((m=re.exec(s)))idx.push(m.index);return idx.map((v,i)=>s.slice(v,i+1<idx.length?idx[i+1]:s.length));};
  split(sec("Modular Course Details",["Sea Going Service","Post Sea Training","Certificate of Endorsement","Certificate of Competency","Authorised Documents"]),"Course Name").forEach(ch=>{
    const f=grab(ch,[["name","Course Name"],["issuer","Training Institute"],["code","STCW Code"],["number","Certificate No\\.?"],["from","Attended From"],["to","Attended To"],["issued","Date of Issue"],["expires","Valid Upto"]]);if(!f.name)return;
    out.push({kind:"course",name:f.name,issuer:f.issuer||"",code:f.code||"",number:f.number||"",issued:iso(f.issued),expires:iso(f.expires)});});
  split(sec("Certificate of Endorsement",["Certificate of Competency","Authorised Documents","DECLARATION"]),"Endorsement").forEach(ch=>{
    const f=grab(ch,[["type","Endorsement Type"],["level","Level"],["number","Certificate No\\.?"],["issuer","Issued At"],["issued","Date of Issue"],["expires","Valid Upto \\(Date\\)"]]);if(!f.type)return;
    out.push({kind:"endorsement",name:titleCaseS(f.type)+(f.level?" · "+f.level:""),number:f.number||"",issuer:f.issuer||"",issued:iso(f.issued),expires:iso(f.expires)});});
  split(sec("Certificate of Competency",["Authorised Documents","DECLARATION"]),"Grade").forEach(ch=>{
    const f=grab(ch,[["grade","Grade"],["number","Certificate Number"],["ctype","Certificate Type"],["issuer","Issue At"],["country","Issuing Country"],["place","Place of Examination"],["issued","Issue Date"],["delivered","Certificate delivered"],["expires","Valid Upto \\(Date\\)"]]);if(!f.grade||!f.number)return;
    out.push({kind:"coc",name:"CoC · "+f.grade,number:f.number,issuer:f.issuer||"",issued:iso(f.issued),expires:iso(f.expires),note:f.ctype||""});});
  split(sec("Authorised Documents",["DECLARATION"]),"Document Type").forEach(ch=>{
    const f=grab(ch,[["type","Document Type"],["number","Document Number"],["issued","Issued Date"],["expires","Valid Upto"],["issuer","Issued At"]]);if(!f.type)return;
    out.push({kind:"document",name:f.type.replace(/\s*No\.?$/,""),number:f.number||"",issued:iso(f.issued),expires:iso(f.expires),issuer:f.issuer||""});});
  const seen=new Set();return out.filter(c=>{const k=[c.kind,c.name,c.number,c.issued].join("|");if(seen.has(k))return false;seen.add(k);return true;});
}
function titleCaseS(v){return String(v||"").toLowerCase().replace(/(^|\s)([a-z])/g,(m,a,b)=>a+b.toUpperCase()).replace(/\bDc\b/,"DC");}

const titleCase=v=>String(v||"").toLowerCase().replace(/(^|[\s\-\/(])([a-z])/g,(m,a,b)=>a+b.toUpperCase()).replace(/\bOf\b/g,"of").replace(/\bAnd\b/g,"and");
function normFlag(f){let v=titleCase(f.trim());if(/^marshall island$/i.test(v))v="Marshall Islands";if(/^isle of man$/i.test(v))v="Isle of Man";return v;}
function mapType(t){const x=String(t||"").toLowerCase();
  if(/lng/.test(x))return "LNG Carrier";if(/lpg|gas carrier/.test(x))return "LPG Carrier";if(/oil.*chem|chem.*oil/.test(x))return "Oil/Chem Product Tanker";if(/chemical/.test(x))return "Chemical Tanker";if(/product/.test(x))return "Product Tanker";
  if(/crude|oil tanker|^tanker/.test(x))return "Oil Tanker (Crude)";if(/bulk|ore/.test(x))return "Bulk Carrier";if(/container/.test(x))return "Container Ship";if(/general cargo|multi.?purpose/.test(x))return "General Cargo";if(/car carrier|pctc|pcc|ro.?ro/.test(x))return "Car Carrier (PCTC)";return "Offshore / Other";}
function defaultRank(r){const x=String(r||"").toLowerCase();if(ALLRANKS.some(a=>a.toLowerCase()===x))return ALLRANKS.find(a=>a.toLowerCase()===x);
  const R=[[/trainee marine engineer|\btme\b/,"Junior Engineer"],[/oicew|watch ?keeping engineer/,"4th Engineer"],[/chief engineer/,"Chief Engineer"],[/(2nd|second) engineer/,"2nd Engineer"],[/(3rd|third) engineer/,"3rd Engineer"],[/(4th|fourth) engineer/,"4th Engineer"],[/junior engineer/,"Junior Engineer"],[/electro|\beto\b/,"ETO (Electro-Technical Officer)"],[/electrical officer/,"Electrical Officer"],[/gas engineer/,"Gas Engineer"],[/master|captain/,"Master / Captain"],[/chief (mate|officer)/,"Chief Officer"],[/(2nd|second) (mate|officer)/,"2nd Officer"],[/(3rd|third) (mate|officer)|oicnw|navigational watch/,"3rd Officer"],[/deck cadet|trainee (navigat|deck)/,"Deck Cadet / Trainee"],[/engine cadet/,"Engine Cadet / TME"],[/bosun|boatswain/,"Bosun"],[/able|\bab\b/,"AB (Able Seaman)"],[/ordinary|\bos\b/,"OS (Ordinary Seaman)"],[/pump/,"Pumpman"],[/motorman/,"Motorman"],[/oiler/,"Oiler"],[/wiper/,"Wiper"],[/fitter/,"Fitter"],[/chief cook/,"Chief Cook"],[/cook/,"2nd Cook"],[/steward|messman/,"Messman / Steward"]];
  const hit=R.find(([re])=>re.test(x));return hit?hit[1]:r;}
const normName=v=>String(v||"").toUpperCase().replace(/[^A-Z0-9]/g,"").replace(/^(MV|MT|MS|LNGC|LPGC|SS)/,"");
let PIMP=null;
function findExisting(r){if(S.example)return null;const id="dgs-"+(r.imo||normName(r.vessel))+"-"+r.on;return S.contracts.find(c=>c.id===id||(r.imo&&c.imo===r.imo&&c.on===r.on)||(normName(c.vessel)===normName(r.vessel)&&c.on===r.on));}
const blank=v=>v===""||v==null;
function candidate(r){return {vessel:r.vessel,type:mapType(r.ptype),rank:PIMP.map[r.rank]!=null?PIMP.map[r.rank]:defaultRank(r.rank),imo:r.imo,flag:r.flag?normFlag(r.flag):"",registry:r.registry?titleCase(r.registry):"",officialNo:r.officialNo,gt:r.gt,tradeArea:r.tradeArea?titleCase(r.tradeArea):"",propulsionKw:r.propulsionKw,propellingDays:r.propellingDays,watch:r.watch,on:r.on,off:r.off};}
function planImport(){return PIMP.recs.map(r=>{const cand=candidate(r),ex=findExisting(r);if(!ex)return {cand,ex:null,fill:[],status:"new"};const fill=Object.keys(cand).filter(k=>blank(ex[k])&&!blank(cand[k]));return {cand,ex,fill,status:fill.length?"update":"same"};});}
function renderUploadState(){const on=navigator.onLine;$("upOnline").className="banner "+(on?"info":"warn");$("profilePdf").disabled=!on;$("pickLbl").style.opacity=on?"":"0.5";$("pickLbl").style.pointerEvents=on?"":"none";$("upState").textContent=on?"":"You're offline. Connect to the internet to upload your profile.";}
function renderImport(){
  const body=$("pImpBody");if(!PIMP){body.hidden=true;return;}body.hidden=false;
  const plan=planImport(),nCert=(PIMP.certs||[]).filter(x=>!(S.certs||[]).some(y=>y.id===certId(x))).length,nNew=plan.filter(p=>p.status==="new").length,nUp=plan.filter(p=>p.status==="update").length,ranks=[...new Set(PIMP.recs.map(r=>r.rank).filter(Boolean))];
  const opts=v=>`<option value="">(keep as written)</option>`+Object.entries(RANKS).map(([g,items])=>`<optgroup label="${g}">${items.map(i=>`<option ${i===v?"selected":""}>${esc(i)}</option>`).join("")}</optgroup>`).join("");
  body.innerHTML=`<div style="display:flex;flex-direction:column;gap:14px">
    <div><b>${PIMP.recs.length} sea-service record${PIMP.recs.length===1?"":"s"} found</b> in ${esc(PIMP.name)}.</div>
    <div class="chips"><span class="pill NR">${nNew} new</span><span class="pill RNOR">${nUp} to fill in</span><span class="pill UNK">${plan.length-nNew-nUp} already up to date</span></div>
    ${ranks.length?`<div><div class="eyebrow" style="margin-bottom:6px">Rank in the PDF → rank in the app</div><div class="fgrid">${ranks.map((rk,i)=>`<label class="f"><span>${esc(rk)}</span><select data-rk="${i}">${opts(PIMP.map[rk]!=null?PIMP.map[rk]:(ALLRANKS.includes(defaultRank(rk))?defaultRank(rk):""))}</select></label>`).join("")}</div></div>`:""}
    <div class="tbl-wrap"><table><thead><tr><th>Vessel</th><th>Type</th><th>Rank</th><th>Sign-on</th><th>Sign-off</th><th>Result</th></tr></thead><tbody>${plan.map(p=>`<tr><td><b>${esc(p.cand.vessel)}</b><span class="sub">${p.cand.imo?"IMO "+esc(p.cand.imo):""}</span></td><td>${esc(p.cand.type)}</td><td>${esc(p.cand.rank||"—")}</td><td class="mono">${fmt(dn(p.cand.on))}</td><td class="mono">${fmt(dn(p.cand.off))}</td><td>${p.status==="new"?'<span class="pill NR">New ship</span>':p.status==="update"?`<span class="pill RNOR">Fill ${p.fill.length} detail${p.fill.length===1?"":"s"}</span>`:'<span class="pill UNK">Up to date</span>'}</td></tr>`).join("")}</tbody></table></div>
    ${nCert?`<div><b>${nCert} new certificate${nCert===1?"":"s"}</b> found too. They'll be added to Document bank → Certificates.</div>`:`<div class="small muted">Certificates: all ${(PIMP.certs||[]).length} are already in the Certificates tab.</div>`}
    <label class="chk"><input type="checkbox" id="pKeep" checked> <span>Also keep this profile PDF in Document bank (folder "Seafarer profile")</span></label>
    <div class="actions"><button type="button" class="btn-primary" id="pImpGo">${nNew+nUp+nCert?[nNew?`Add ${nNew} new ship${nNew===1?"":"s"}`:"",nUp?`update ${nUp}`:"",nCert?`add ${nCert} certificate${nCert===1?"":"s"}`:""].filter(Boolean).join(", ").replace(/^./,m=>m.toUpperCase()):"Save the PDF only"}</button><button type="button" class="btn-ghost" id="pImpCancel">Close</button></div></div>`;
  body.querySelectorAll("[data-rk]").forEach(sel=>sel.addEventListener("change",()=>{PIMP.map[ranks[+sel.dataset.rk]]=sel.value||ranks[+sel.dataset.rk];renderImport();}));
  $("pImpCancel").onclick=()=>{PIMP=null;renderImport();};
  $("pImpGo").onclick=async()=>{if(S.example)leaveExample();const now=Date.now();let added=0,updated=0;const keep=$("pKeep").checked&&PIMP.file,pf=PIMP.file;
    planImport().forEach(p=>{if(p.status==="new"){S.contracts.push(Object.assign({id:"dgs-"+(p.cand.imo||normName(p.cand.vessel))+"-"+p.cand.on,company:"",fleet:"",left:"",arr:"",onIndia:false,offIndia:false,onPort:"",offPort:"",coastal:false,notes:"From DG Shipping profile",source:"DGS profile",u:now},p.cand));added++;}
      else if(p.status==="update"){p.fill.forEach(k=>p.ex[k]=p.cand[k]);p.ex.u=now;updated++;}});
    S.certs=S.certs||[];let certAdded=0;(PIMP.certs||[]).forEach(x=>{const id=certId(x);if(S.certs.some(y=>y.id===id))return;S.certs.push(Object.assign({id,source:"DGS profile",u:now},x));certAdded++;});
    if(certAdded)toast(`${certAdded} certificate${certAdded===1?"":"s"} added too.`,3000);
    S.settings.rankMap=Object.assign({},S.settings.rankMap||{},PIMP.map);PIMP=null;
    if(keep){try{const c=await compressPdf(pf);const d={id:"doc-"+uid(),name:"Seafarer profile – "+fmt(TODAY),cat:"Seafarer profile",type:"application/pdf",size:c.blob.size,pages:c.pages,added:new Date().toISOString().slice(0,10),u:Date.now(),chunks:0,enc:1,cz:1,cert:"",ship:"",notes:""};
      await blobPut(d.id,c.blob);S.docs=S.docs||[];S.docs.push(d);LOCAL.add(d.id);}catch(e){toast("Couldn't keep the PDF copy, but your ships and certificates were added.",5000);}}
    saveLocal();render();renderImport();
    const todo=S.contracts.filter(c=>!cdState(c).done).length;
    toast(`${added} ship${added===1?"":"s"} added, ${updated} updated.${todo?` ${todo} have pending details: fill them in here.`:""} Press Sync to save to your account.`,7000);location.hash=todo?"complete":"ships";};
}
$("profilePdf").addEventListener("change",async e=>{
  const file=e.target.files[0];e.target.value="";if(!file)return;
  if(!navigator.onLine){toast("You're offline. Connect to upload your profile.");return;}
  const body=$("pImpBody");body.hidden=false;body.innerHTML='<div class="muted">Reading your profile…</div>';
  try{
    if(!window.pdfjsLib){await loadScript("vendor/pdf.min.js");window.pdfjsLib.GlobalWorkerOptions.workerSrc="vendor/pdf.worker.min.js";}
    const pdf=await window.pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;let lines=[];
    for(let i=1;i<=pdf.numPages;i++){const pg=await pdf.getPage(i);const tc=await pg.getTextContent();lines=lines.concat(sdlLinesFromItems(tc.items));}
    const recs=sdlParseProfile(lines.join("\n")),certs=sdlParseCerts(lines.join("\n"));
    if(!recs.length&&!certs.length){body.innerHTML='<div class="err">No sea-service records were found. Use the “Seafarer Profile” PDF from the DG Shipping e-Governance portal; scanned or photographed copies can\'t be read.</div>';return;}
    const map={},saved=S.settings.rankMap||{};recs.forEach(r=>{if(r.rank&&map[r.rank]==null&&saved[r.rank]!=null)map[r.rank]=saved[r.rank];});
    PIMP={name:file.name,recs,map,certs,file};renderImport();
  }catch(err){body.innerHTML='<div class="err">This file couldn\'t be read. Check that it is the DG Shipping Seafarer Profile PDF and that you\'re online.</div>';}
});


/* ======================= chart style choices ======================= */
const CH=Object.assign({years:"rings",outside:"bars",type:"donut",mix:"donut"},lsJSON("sdlCharts",{}));
function syncSegs(){[["segYears","years"],["segOutside","outside"],["segType","type"],["segMix","mix"]].forEach(([id,k])=>$(id).querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.m===CH[k]))));}
[["segYears","years"],["segOutside","outside"],["segType","type"],["segMix","mix"]].forEach(([id,k])=>$(id).addEventListener("click",e=>{const b=e.target.closest("[data-m]");if(!b)return;CH[k]=b.dataset.m;lsSet("sdlCharts",JSON.stringify(CH));syncSegs();renderRings();renderBars();renderDonuts();}));

/* ======================= things to check ======================= */
function leaveByInfo(){
  const f=fyOf(TODAY),r=C.res[f];if(!r||r.india==null)return null;
  const more=Math.max(0,r.need-r.outside),edge=S.settings.edge!==false,e=fyEnd(f);
  const todayOutside=r.cells[TODAY-r.s]==="o";
  if(!more)return {kind:"ok",f,text:`NRI target met for FY ${fyLabel(f)}: ${r.outside} days outside India (${r.need} needed).`};
  if(todayOutside){const until=TODAY+more;return until<=e?{kind:"warn",f,text:`Stay outside India until at least <b>${fmt(until)}</b> to reach ${r.need} days outside in FY ${fyLabel(f)} (${more} more days).`}:{kind:"bad",f,text:`FY ${fyLabel(f)} can no longer reach ${r.need} days outside India.`};}
  const L=e-more+(edge?0:1);
  if(L>=TODAY)return {kind:"warn",f,text:`To stay NRI in FY ${fyLabel(f)}, leave India by <b>${fmt(L)}</b> and stay outside until 31 March ${f+1} (${more} more days outside needed).`};
  return {kind:"bad",f,text:`Not enough days left to reach ${r.need} days outside India in FY ${fyLabel(f)}. This year will count as resident unless your dates change.`};
}
function renderAlerts(){
  const items=[];
  if(STORE.persisted===false&&!lsGet("sdlStoreAck"))items.push({k:"warn",t:STORE.priv?"This looks like a private window. Everything here is erased when it closes. Press Sync before closing, and open the app from its installed icon instead.":"This browser hasn't agreed to keep Sea Days Ledger's data, so it may erase it (you would need to sign in and set your PIN again). Press Sync before closing.",a:["#storage-help","How to fix"]});
  if(S.example){$("alerts").innerHTML=`<div class="alerts-h"><h2>Needs attention</h2></div><div class="alert info"><span class="ai">i</span><p>Upload your seafarer profile to replace the example voyages with your own.</p><a class="btn btn-sm" href="#upload">Upload</a></div>`+items.map(i=>`<div class="alert ${i.k}"><span class="ai">!</span><p>${i.t}</p><a class="btn btn-sm" href="${i.a[0]}">${i.a[1]}</a></div>`).join("");return;}
  const lb=leaveByInfo();if(lb)items.push({k:lb.kind,t:lb.text,a:["#years","Year results"]});
  const miss=S.contracts.filter(c=>passIssue(c)==="missing").length,est=S.contracts.filter(c=>passIssue(c)==="estimated").length;
  if(miss)items.push({k:"warn",t:`${miss} contract${miss===1?" has":"s have"} no passport dates. NRI days are estimated from CDC dates until you add them.`,a:["#complete","Pending details"]});
  if(est)items.push({k:"info",t:`${est} contract${est===1?" uses":"s use"} estimated passport dates. Replace them with the real dates when you can.`,a:["#complete","Pending details"]});
  const pend=S.contracts.filter(c=>!cdState(c).done).length-est;if(pend>0&&!miss)items.push({k:"info",t:`${pend} contract${pend===1?" has":"s have"} other pending details (ports, company or fleet).`,a:["#complete","Pending details"]});
  const ca=certAttention();if(ca.expired)items.push({k:"bad",t:`${ca.expired} important certificate${ca.expired===1?" has":"s have"} expired.`,a:["#certs","Certificates"]});
  if(ca.soon)items.push({k:"warn",t:`${ca.soon} important certificate${ca.soon===1?" expires":"s expire"} within 6 months.`,a:["#certs","Certificates"]});
  const last=+(lsGet("sdlSynced")||0);if((+S.updatedAt||0)>last)items.push({k:"info",t:savedUser()?"You have changes that aren't in your account yet. Press Sync when you're online.":"Your data is only on this device. Create an account and press Sync to keep it safe.",a:savedUser()?null:["#account","Account"]});
  $("alerts").innerHTML=`<div class="alerts-h"><h2>Needs attention</h2><span class="small muted">${items.filter(i=>i.k!=="ok").length||"All clear"}${items.filter(i=>i.k!=="ok").length?" to look at":""}</span></div>`+(items.length?items.map(i=>`<div class="alert ${i.k}"><span class="ai">${i.k==="ok"?"✓":i.k==="bad"?"!":i.k==="warn"?"!":"i"}</span><p>${i.t}</p>${i.a?`<a class="btn btn-sm" href="${i.a[0]}">${i.a[1]}</a>`:"<span></span>"}</div>`).join(""):`<div class="alert ok"><span class="ai">✓</span><p>Nothing needs your attention right now.</p><span></span></div>`);
}

/* ======================= timeline ======================= */
function renderTimeline(){
  const n=+$("tlYears").value||6,fys=C.order.filter(f=>C.res[f].inData).slice(-n).reverse();
  if(!fys.length){$("chTimeline").innerHTML='<div class="empty">Add a contract to see your timeline.</div>';return;}
  const padL=70,padR=10,rowH=46,W=Math.max(640,padL+padR+365*1.6),dw=(W-padL-padR)/366,H=fys.length*rowH+30;let g="";
  "AMJJASONDJFM".split("").forEach((m,i)=>{const d=[0,30,61,91,122,153,183,214,244,275,306,334][i],x=padL+d*dw;g+=`<line x1="${x}" x2="${x}" y1="4" y2="${H-24}" stroke="var(--line)"/><text x="${x+3}" y="${H-10}" font-size="9" fill="var(--muted)">${"Apr May Jun Jul Aug Sep Oct Nov Dec Jan Feb Mar".split(" ")[i]}</text>`;});
  fys.forEach((f,i)=>{const r=C.res[f],y0=8+i*rowH;
    g+=`<g class="tl-row"><text x="${padL-8}" y="${y0+16}" text-anchor="end" font-size="11" fill="var(--ink)" font-weight="500">${fyLabel(f)}</text><text x="${padL-8}" y="${y0+30}" text-anchor="end" font-size="9" fill="${stColor(r.status)}">${r.status} · ${r.outside}d</text>`;
    let run=null;const flush=(end)=>{if(run){const col=run.c==="o"?"var(--sea)":run.c==="p"?"var(--plan)":run.c==="l"?"var(--land)":"var(--unk-bg)";g+=`<rect x="${padL+run.s*dw}" y="${y0+24}" width="${Math.max(1,(end-run.s)*dw)}" height="9" fill="${col}"/>`;}};
    r.cells.forEach((c,d)=>{if(!run||run.c!==c){flush(d);run={c,s:d};}});flush(r.cells.length);
    S.contracts.forEach(c=>{const sp=shipSpan(c);if(!sp)return;const a=Math.max(sp[0],r.s),b=Math.min(sp[1],r.e);if(b<a)return;const x=padL+(a-r.s)*dw,w=Math.max(2,(b-a+1)*dw);
      g+=`<g class="mark" data-tip="${esc(`${c.vessel} · ${c.rank||""}\nCDC ${fmt(dn(c.on))} → ${c.off?fmt(dn(c.off)):"onboard"}\n${b-a+1} days in this year`)}"><rect x="${x}" y="${y0+6}" width="${w}" height="14" rx="3" fill="${typeColor(c.type)}"/>${w>70?`<text x="${x+4}" y="${y0+16}" font-size="9" fill="#fff">${esc(String(c.vessel).slice(0,Math.floor(w/6)))}</text>`:""}</g>`;});
    (S.trips||[]).forEach(t=>{const l=dn(t.left),a2=dn(t.arr);if(l==null)return;const a=Math.max(l,r.s),b=Math.min(a2!=null?a2:TODAY,r.e);if(b<a)return;const x=padL+(a-r.s)*dw,w=Math.max(2,(b-a+1)*dw);
      g+=`<g class="mark" data-tip="${esc(`${t.name||"Trip abroad"} · not sea service\nPassport ${fmt(l)} → ${a2!=null?fmt(a2):"abroad"}`)}"><rect x="${x}" y="${y0+6}" width="${w}" height="14" rx="3" fill="#e2a33a" stroke="#b9791a" stroke-dasharray="3 2"/>${w>40?`<text x="${x+3}" y="${y0+16}" font-size="9" fill="#3b2500">${esc(String(t.name||"Trip").slice(0,Math.floor(w/6)))}</text>`:""}</g>`;});
    g+=`</g>`;});
  const T=TODAY;fys.forEach((f,i)=>{const r=C.res[f];if(T>=r.s&&T<=r.e){const x=padL+(T-r.s)*dw;g+=`<line x1="${x}" x2="${x}" y1="${8+i*rowH}" y2="${8+i*rowH+36}" stroke="var(--accent)" stroke-width="2"/><text x="${x+3}" y="${8+i*rowH+4}" font-size="8.5" fill="var(--accent)">today</text>`;}});
  $("chTimeline").innerHTML=`<svg viewBox="0 0 ${W} ${H}" width="100%" style="min-width:600px" role="img" aria-label="Timeline of contracts by financial year">${g}</svg><div class="legend" style="margin-top:6px"><span><i style="background:var(--sea)"></i>Outside India</span><span><i style="background:var(--plan)"></i>Planned outside</span><span><i style="background:var(--land)"></i>In India</span><span>Bars above = contracts, coloured by ship type</span><span><i style="background:#e2a33a"></i>Trip abroad (not sea service)</span></div>`;
}
$("tlYears").addEventListener("change",renderTimeline);

/* ======================= next-contract planner ======================= */
function planDefaults(){if(!$("pLeft").value){const d=TODAY+30,x=new Date(d*DAY);$("pLeft").value=x.getUTCFullYear()+"-"+pad(x.getUTCMonth()+1)+"-"+pad(x.getUTCDate());}}
$("pLeft").addEventListener("change",()=>{if($("pLeft").value&&!$("pOn").value)$("pOn").value=addDays($("pLeft").value,1);});
$("planForm").addEventListener("submit",e=>{e.preventDefault();
  const L=$("pLeft").value,On=$("pOn").value||(L?addDays(L,1):""),mo=+$("pMonths").value||0;
  if(!L||!On||!mo){$("planOut").innerHTML='<div class="err">Enter the date you leave India, the sign-on date and the contract length.</div>';return;}
  if(dn(On)<dn(L)){$("planOut").innerHTML='<div class="err">Sign-on can\'t be before you leave India.</div>';return;}
  const Off=addDays(On,Math.round(mo*30.44)-1),Arr=$("pArr").value||addDays(Off,1);
  if(dn(Arr)<dn(Off)){$("planOut").innerHTML='<div class="err">Back in India can\'t be before sign-off.</div>';return;}
  const before=C,tmp={id:"__plan",vessel:"Planned contract",type:"Offshore / Other",rank:"",on:On,off:Off,left:L,arr:Arr};
  S.contracts.push(tmp);let P;try{P=compute();}finally{S.contracts=S.contracts.filter(x=>x.id!=="__plan");}
  const fys=[...new Set([fyOf(dn(L)),fyOf(dn(Arr))])].sort();
  $("planOut").innerHTML=`<div class="plan-res"><div class="small muted">Leave India ${fmt(dn(L))} · sign on ${fmt(dn(On))} · sign off about ${fmt(dn(Off))} · back in India ${fmt(dn(Arr))}</div>${fys.map(f=>{const r=P.res[f];if(!r)return "";const diff=r.outside-r.need;
    return `<div class="pr"><div><b>FY ${fyLabel(f)}</b> · ${r.outside} days outside India (${r.need} needed)<div class="small muted">${diff>=0?`${diff} day${diff===1?"":"s"} to spare`:`${-diff} day${diff===-1?"":"s"} short`}</div></div><span class="pill ${r.status}">${r.status==="NR"?"NRI ✓":r.status}</span></div>`;}).join("")}<div class="small muted">Assumes you stay outside India from leaving until you're back, and that you're in India for the rest of each year unless other contracts are already entered. Change the dates and check again.</div></div>`;
});
$("pClear").addEventListener("click",()=>{["pLeft","pOn","pArr"].forEach(id=>$(id).value="");$("pMonths").value="6";$("planOut").innerHTML="";});

/* ======================= certificates ======================= */
const CERT_KIND={document:"ID document",coc:"CoC",endorsement:"Endorsement",course:"STCW course",medical:"Medical",other:"Other"};
const FAMILY=[["pst",/personal survival|\bpst\b/i],["fpff",/fire prevention|\bfpff\b/i],["aff",/advanced (training in )?fire fighting|\baff\b/i],["mfa",/medical first aid|\bmfa\b/i],["mc",/medical care/i],["pscrb",/survival craft|\bpscrb\b/i],["engref",/refresher and updating/i],["pssr",/personal safety/i],["efa",/elementary first aid/i]];
const KEY_FAMILIES=new Set(["pst","fpff","aff","mfa","mc","pscrb","engref","passport","cdc","coc"]);
function certFamily(c){const n=String(c.name||"");if(c.kind==="document")return n.toLowerCase().replace(/[^a-z]/g,"");if(c.kind==="coc")return "coc";if(c.kind==="endorsement")return "end-"+(n.split("·")[1]||"").trim().toLowerCase();if(c.kind==="medical")return "medical";const hit=FAMILY.find(([,re])=>re.test(n));return hit?hit[0]:n.toLowerCase();}
/* ---------- certificate groups: a course = its original certificate + its refreshers ---------- */
const COURSE_FAM=[["pst","PST","Personal Survival Techniques (PST)",/personal survival|\bpst\b/i],["pscrb","PSCRB","Survival Craft & Rescue Boats (PSCRB)",/survival craft|\bpscrb\b/i],["fpff","FPFF","Fire Prevention & Fire Fighting (FPFF)",/fire prevention|\bfpff\b/i],
  ["aff","AFF","Advanced Fire Fighting (AFF)",/advanced (training in )?fire|\baff\b/i],["mfa","MFA","Medical First Aid (MFA)",/medical first aid|\bmfa\b/i],["mc","Medical Care","Medical Care",/medical care/i],["efa","EFA","Elementary First Aid (EFA)",/elementary first aid|\befa\b/i],
  ["pssr","PSSR","Personal Safety & Social Responsibilities (PSSR)",/personal safety|\bpssr\b/i],["stsdsd","STSDSD","Security Duties (STSDSD)",/security duties|designated security|\bstsdsd\b/i],["ssa","Security Awareness","Security Awareness",/security awareness/i]];
const isRefresher=c=>c.kind==="course"&&/refresher|updating/i.test(String(c.name));
function groupInfo(c){
  const n=String(c.name||"");
  if(c.kind==="course"){const f=COURSE_FAM.find(x=>x[3].test(n));if(f)return {key:"c:"+f[0],label:f[2],short:f[1]};
    const base=n.replace(/^refresher training (for|in)( proficiency in)?\s*/i,"").trim()||n;return {key:"c:"+base.toLowerCase().replace(/[^a-z0-9]+/g," ").trim(),label:base,short:base.length>28?base.slice(0,28)+"…":base};}
  if(c.kind==="coc")return {key:"coc",label:"Certificate of Competency (CoC)",short:"CoC"};
  if(c.kind==="medical")return {key:"medical",label:"Medical fitness",short:"Medical"};
  if(c.kind==="endorsement")return {key:certFamily(c),label:n.replace(/\s*·.*$/,"")+(n.includes("·")?" · "+n.split("·")[1].trim():""),short:n.slice(0,28)};
  return {key:certFamily(c)||n.toLowerCase(),label:n,short:n.slice(0,28)};
}
function certGroups(list){
  const m={};list.forEach(c=>{const g=groupInfo(c);(m[g.key]=m[g.key]||{key:g.key,label:g.label,short:g.short,kind:c.kind,all:[]}).all.push(c);});
  Object.values(m).forEach(g=>{const live=g.all.filter(c=>!c.hidden),by=(a,b)=>String(a.issued||"").localeCompare(String(b.issued||""));
    g.orig=live.filter(c=>!isRefresher(c)).sort(by);g.ref=live.filter(isRefresher).sort(by);
    g.gov=g.kind==="course"&&g.ref.length?g.ref[g.ref.length-1]:live.slice().sort(by).pop()||null;
    if(g.gov&&g.kind==="course"&&!isRefresher(g.gov)&&g.orig.length>1)g.gov=g.orig[g.orig.length-1];
    g.label=g.kind==="course"&&!g.orig.length&&g.ref.length&&!COURSE_FAM.some(f=>"c:"+f[0]===g.key)?g.label:g.label;});
  return Object.values(m);
}
let GCACHE=null,GKEY="";
function groupFor(c){const k=(S.certs||[]).length+"|"+(S.certs||[]).reduce((a,x)=>a+(+x.u||0)+(x.hidden?1:0),0);if(!GCACHE||GKEY!==k){GCACHE={};certGroups(S.certs||[]).forEach(g=>g.all.forEach(x=>GCACHE[x.id]=g));GKEY=k;}return GCACHE[c.id]||{gov:c,ref:[],orig:[c],all:[c]};}
function expStatus(x){if(!x||!x.expires)return "noexp";const d=dn(x.expires)-TODAY;return d<0?"expired":d<=183?"soon":"valid";}
function certStatus(c){
  if(c.hidden)return "hiddenc";
  const g=groupFor(c);
  if(g.gov&&g.gov!==c){if(c.kind==="course"&&!isRefresher(c)&&g.ref.length)return "original";return "replaced";}
  return expStatus(c);}
function isKeyCert(c){const f=certFamily(c);return KEY_FAMILIES.has(f)||c.kind==="endorsement"||c.kind==="medical";}
function certAttention(){let expired=0,soon=0;(S.certs||[]).forEach(c=>{if(!isKeyCert(c))return;const s=certStatus(c);if(s==="expired")expired++;else if(s==="soon")soon++;});
  (S.docs||[]).forEach(d=>{if(d.cert||!d.expires)return;const s=expStatus(d);if(s==="expired")expired++;else if(s==="soon")soon++;});return {expired,soon};}
function renderCertBadge(){const a=S.example?{expired:0,soon:0}:certAttention(),n=a.expired+a.soon;["certBadge","bankBadge"].forEach(id=>{$(id).hidden=!n;$(id).textContent=n;});}
let certType="",certShow="current";
const STLBL={valid:"Valid",soon:"Expires soon",expired:"Expired",noexp:"No expiry date",replaced:"Superseded",original:"Original · valid for life",hiddenc:"Hidden"};
const STPILL={valid:"NR",soon:"RNOR",expired:"ROR",original:"NR"};
function relDays(d){const n=d-TODAY,a=Math.abs(n);const t=a<45?a+" day"+(a===1?"":"s"):a<730?Math.round(a/30.44)+" months":(a/365).toFixed(1)+" years";return n>=0?"in "+t:t+" ago";}
function maskNo(n){n=String(n||"");return n.length>4?"•••• "+n.slice(-4):n;}
function renderCerts(){
  const all=S.example?[]:(S.certs||[]),showAll=certShow==="all",L=LAYOUT.certs;
  const groups=certGroups(showAll?all:all.filter(c=>!c.hidden)).filter(g=>g.all.length);
  const gst=g=>g.gov?expStatus(g.gov):"hiddenc",scanN=g=>g.all.reduce((a,c)=>a+scansOf(c).length,0);
  const cnt={valid:0,soon:0,expired:0,noexp:0};groups.forEach(g=>{const s=gst(g);if(cnt[s]!=null)cnt[s]++;});
  $("certTiles").innerHTML=`<div class="tile"><b style="color:var(--ok)">${cnt.valid}</b><span>valid</span></div><div class="tile"><b style="color:var(--warn)">${cnt.soon}</b><span>expire within 6 months</span></div><div class="tile"><b style="color:var(--bad)">${cnt.expired}</b><span>expired</span></div><div class="tile"><b>${cnt.noexp}</b><span>no expiry date</span></div>`;
  const noScan=groups.filter(g=>!scanN(g)).length;$("certNoScan").textContent=`Missing scan (${noScan})`;
  $("certType").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.t===certType)));$("certShow").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.s===certShow)));
  const q=$("certQ").value.trim().toLowerCase();
  const list=groups.filter(g=>{const k=g.kind;
    if(certType==="coc"&&!(k==="coc"||k==="endorsement"))return false;if(certType==="other"&&!(k==="medical"||k==="other"))return false;if(certType&&certType!=="coc"&&certType!=="other"&&k!==certType)return false;
    const s=gst(g);if(certShow==="attention"&&!(s==="expired"||s==="soon"))return false;if(certShow==="noscan"&&scanN(g))return false;
    if(q&&!(g.label+" "+g.all.map(c=>c.name+" "+(c.issuer||"")+" "+(c.number||"")).join(" ")).toLowerCase().includes(q))return false;return true;})
   .sort((a,b)=>{const o={expired:0,soon:1,valid:2,noexp:3,hiddenc:4};return o[gst(a)]-o[gst(b)]||String(a.label).localeCompare(String(b.label));});
  if(!all.length){$("certList").innerHTML='<div class="card empty">No certificates yet. Upload your seafarer profile or add one.</div>';return;}
  if(!list.length){$("certList").innerHTML=`<div class="card empty">${certShow==="attention"?"Nothing has expired or is expiring soon.":certShow==="noscan"?"Every certificate has a scan.":"No certificates match these filters."}</div>`;return;}
  const KC={document:"var(--c0)",coc:"var(--c6)",endorsement:"var(--c6)",course:"var(--c2)",medical:"var(--c7)",other:"var(--cx)"};
  const mem=(c,lbl,solo)=>{const s=certStatus(c),e=dn(c.expires),sc=scansOf(c);
    return `<div class="cmem cert ${s==="replaced"?"super":""} ${solo?"solo":""}" data-id="${esc(c.id)}"><div>${solo?"":`<div class="ml">${lbl}</div><div class="mn">${esc(c.name)}${sc.length?` <span class="clip">📎 ${sc.length>1?sc.length+" scans":"scan"}</span>`:""}</div>`}
      <div class="mm">${c.number?`<span>No. <span class="num" data-num="${esc(c.number)}">${esc(c.kind==="document"?maskNo(c.number):c.number)}</span>${c.kind==="document"&&String(c.number).length>4?' <button type="button" class="reveal" data-reveal>Show</button>':""}</span>`:""}${c.issuer?`<span>${esc(c.issuer)}</span>`:""}${c.issued?`<span>Issued ${fmt(dn(c.issued))}</span>`:""}</div>${c.notes?`<div class="mm">${esc(c.notes)}</div>`:""}</div>
      <div class="mr">${sc.length?`<button type="button" class="cthumb" data-cscan aria-label="View scan of ${esc(c.name)}" data-th="${esc(sc[0].id)}">📎</button>`:""}${solo?"":`<span class="pill ${STPILL[s]||"UNK"}">${STLBL[s]}</span>${e!=null&&s!=="original"?`<div class="exp">${s==="expired"?"Expired":"Expires"} ${fmt(e)}</div>`:""}`}</div>
      <div class="row-act">${sc.length?'<button type="button" class="btn-sm btn-primary scan" data-cscan>View scan</button>':""}<button type="button" class="btn-sm" data-cattach>${sc.length?"Add scan":"Attach scan"}</button><button type="button" class="btn-sm" data-cedit>Edit</button><button type="button" class="btn-sm" data-chide>${c.hidden?"Unhide":"Hide"}</button><button type="button" class="btn-sm btn-danger" data-cdel>Delete</button></div></div>`;};
  $("certList").className="cgroups "+L;
  $("certList").innerHTML=list.map(g=>{const s=gst(g),gov=g.gov,e=gov&&dn(gov.expires),hid=g.all.filter(c=>c.hidden);let rows="",older=[];
    if(g.kind==="course"&&g.all.filter(c=>!c.hidden).length===1&&gov&&gov.name.trim()===g.label.trim()){rows+=mem(gov,"",true);}
    else if(g.kind==="course"){g.orig.forEach((c,i)=>{if(g.ref.length||c===gov)rows+=mem(c,g.ref.length?"Original course":"Course certificate");else older.push(c);});
      if(g.ref.length){rows+=mem(gov,"Latest refresher · decides validity");older=older.concat(g.ref.slice(0,-1).reverse());}}
    else if(g.all.filter(c=>!c.hidden).length===1&&gov&&gov.name.trim()===g.label.trim()){rows+=mem(gov,"",true);}
    else{if(gov)rows+=mem(gov,"Current");older=g.all.filter(c=>!c.hidden&&c!==gov).sort((a,b)=>String(b.issued||"").localeCompare(String(a.issued||"")));}
    return `<div class="cgroup ${s}"><div class="cg-head"><div class="cg-t"><span class="tchip" style="--tc:${KC[g.kind]||"var(--cx)"}">${esc(CERT_KIND[g.kind]||"Other")}</span><b>${esc(g.label)}</b>${scanN(g)?`<span class="small muted">📎 ${scanN(g)} scan${scanN(g)>1?"s":""}</span>`:""}</div>
      <div class="cg-s"><span class="pill ${STPILL[s]||"UNK"}">${s==="noexp"?"No expiry":STLBL[s]}</span>${e!=null?`<div>${s==="expired"?"expired":"until"} ${fmt(e)}</div><div class="muted">${relDays(e)}</div>`:""}</div></div>
      ${rows}${older.length?`<details><summary>${(()=>{const av=g.kind==="course"?0:older.filter(c=>["valid","soon"].includes(expStatus(c))).length,old=older.length-av;return [av?`${av} more valid`:"",old?`${old} older ${g.kind==="course"?"refresher"+(old>1?"s":""):"certificate"+(old>1?"s":"")} (superseded)`:""].filter(Boolean).join(" · ");})()}</summary>${older.map(c=>mem(c,c.kind!=="course"&&["valid","soon"].includes(expStatus(c))?"Also valid":"Older · superseded")).join("")}</details>`:""}
      ${hid.length?`<details><summary>${hid.length} hidden</summary>${hid.map(c=>mem(c,"Hidden")).join("")}</details>`:""}</div>`;}).join("");
  fillCertThumbs();
}
function scansOf(c){return (S.docs||[]).filter(d=>d.cert===c.id);}
async function fillCertThumbs(){await refreshLocal();for(const b of [...$("certList").querySelectorAll("[data-th]")]){const d=(S.docs||[]).find(x=>x.id===b.dataset.th);if(!d||!LOCAL.has(d.id))continue;try{const t=await thumbFor(d);if(t&&b.isConnected)b.innerHTML=`<img src="${t}" alt="">`;}catch(e){}}}
function certId(c){const s=[c.kind,c.name,c.number||"",c.issued||""].join("|");let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return "cert-"+(h>>>0).toString(36);}
function openCertForm(c){$("certForm").reset();$("ceErr").textContent="";$("ce_id").value=c?c.id:"";["name","kind","number","issuer","issued","expires","notes"].forEach(k=>{if(c)$("ce_"+k).value=c[k]||(k==="kind"?"other":"");});
  $("certFormTitle").textContent=c?"Edit certificate":"Add certificate";$("certFormCard").hidden=false;$("certFormCard").scrollIntoView({behavior:reduced()?"auto":"smooth",block:"start"});$("ce_name").focus({preventScroll:true});}
$("certAdd").addEventListener("click",()=>openCertForm(null));$("certFormClose").addEventListener("click",()=>$("certFormCard").hidden=true);$("ceCancel").addEventListener("click",()=>$("certFormCard").hidden=true);
$("certForm").addEventListener("submit",e=>{e.preventDefault();const name=$("ce_name").value.trim();if(!name){$("ceErr").textContent="Enter the certificate name.";return;}
  const iss=$("ce_issued").value,exp=$("ce_expires").value;if(iss&&exp&&exp<iss){$("ceErr").textContent="Expiry can't be before the issue date.";return;}
  if(S.example)leaveExample();S.certs=S.certs||[];const id=$("ce_id").value,ex=S.certs.find(x=>x.id===id);
  const c=Object.assign(ex||{source:"manual"},{name,kind:$("ce_kind").value,number:$("ce_number").value.trim(),issuer:$("ce_issuer").value.trim(),issued:iss,expires:exp,notes:$("ce_notes").value.trim(),u:Date.now()});
  if(!ex){c.id="cert-m"+uid();S.certs.push(c);}saveLocal();$("certFormCard").hidden=true;render();renderCerts();toast(ex?"Certificate updated":"Certificate added");});
/* ---------- add certificates from an Excel list (read on this device only) ---------- */
let CX=null;
const nNo=v=>String(v||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
function xDate(v,X){if(v==null||v==="")return "";if(typeof v==="number"){const d=X.SSF.parse_date_code(v);return d?`${d.y}-${String(d.m).padStart(2,"0")}-${String(d.d).padStart(2,"0")}`:"";}
  const t=String(v).trim();if(/^(na|n\/a|-|nil|none)$/i.test(t))return "";let m=t.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return m[0];m=t.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/);return m?`${m[3]}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`:"";}
function cxClassify(name,sheet){const n=String(name).trim();
  if(/vships|v\.ships/i.test(sheet))return {kind:"course",name:n};
  if(/\bdce\b/i.test(n))return {kind:"endorsement",name:"DC Endorsement "+n.replace(/^dce\s*/i,"").replace(/\s*-\s*/," ")+" · Management"};
  const flag=/marshall/i.test(n)?"Marshall Islands":/panama/i.test(n)?"Panama":"";
  if(flag&&/endorsement/i.test(n)){const what=(n.match(/-\s*(.+?)\s*endorsement/i)||[,"STCW"])[1];return {kind:"endorsement",name:`Flag-state endorsement · ${flag} – ${what}`};}
  if(flag&&/\bcdc\b/i.test(n))return {kind:"document",name:`${flag} CDC${/operational/i.test(n)?" (Operational level)":""}`};
  if(/passport|\bcdc\b|indos|\bsid\b|seafarer.?s? identity|visa|yellow fever|vaccin/i.test(n))return {kind:"document",name:n==="SID"?"SID (Seafarer Identity Document)":n};
  if(/\bcoc\b|competency/i.test(n))return {kind:"coc",name:n};
  if(/medical (certificate|fitness)|\bmedical\b$/i.test(n))return {kind:"medical",name:n};
  const FULL={PST:"Personal Survival Techniques (PST)",FPFF:"Fire Prevention & Fire Fighting (FPFF)",AFF:"Advanced Training in Fire Fighting (AFF)",MFA:"Medical First Aid (MFA)",PSCRB:"Proficiency in Survival Craft & Rescue Boats (PSCRB)",PSSR:"Personal Safety & Social Responsibilities (PSSR)",EFA:"Elementary First Aid (EFA)",STSDSD:"Security Training for Designated Security Duties (STSDSD)"};
  if(FULL[n.toUpperCase()])return {kind:"course",name:FULL[n.toUpperCase()]};
  return {kind:"course",name:n.replace(/^refresher\s*[-–:]\s*/i,"Refresher Training for ")};}
function cxMatch(r){const a=nNo(r.number);
  return (S.certs||[]).find(c=>{const b=nNo(c.number);return a.length>=5&&b.length>=5&&(a===b||(a.length>=6&&b.length>=6&&(a.endsWith(b)||b.endsWith(a))));})||null;}
function planCx(){return CX.rows.map(r=>{const ex=S.example?null:cxMatch(r);if(!ex)return {r,ex:null,ch:[],kept:[],status:"new"};
  const ch=[],kept=[];
  [["issuer","Issued by"],["issued","Issued"],["expires","Expires"]].forEach(([k,l])=>{const v=r[k];if(!v)return;const cur=ex[k]||"";
    if(!cur)ch.push({k,l,from:"",to:v});
    else if(k==="expires"&&v>cur){ch.push({k,l,from:cur,to:v});if(r.issued&&r.issued>(ex.issued||""))ch.push({k:"issued",l:"Issued",from:ex.issued,to:r.issued});}
    else if(cur!==v&&k!=="issuer")kept.push({l,app:cur,file:v});});
  const seen=new Set();const ch2=ch.filter(c=>!seen.has(c.k)&&seen.add(c.k));
  return {r,ex,ch:ch2,kept,status:ch2.length?"update":"same"};});}
function renderCx(){const body=$("cxBody");if(!CX){body.hidden=true;body.innerHTML="";return;}body.hidden=false;
  const P=planCx(),nN=P.filter(x=>x.status==="new").length,nU=P.filter(x=>x.status==="update").length,nS=P.length-nN-nU;
  const dv=(k,v)=>["issued","expires"].includes(k)?(v?fmt(dn(v)):"—"):(v||"—");
  const st=r=>{const s=expStatus({expires:r.expires});return s==="expired"?'<span class="pill ROR">Expired</span>':s==="soon"?'<span class="pill RNOR">Expires soon</span>':s==="noexp"?'<span class="pill UNK">No expiry</span>':'<span class="pill NR">Valid</span>';};
  body.innerHTML=`<div style="display:flex;flex-direction:column;gap:12px">
   <div><b>${P.length} document${P.length===1?"":"s"}</b> in ${esc(CX.name)}. Read on this device only.</div>
   <div class="chips"><span class="pill NR">${nN} new</span><span class="pill RNOR">${nU} to update</span><span class="pill UNK">${nS} already up to date</span></div>
   <div class="tbl-wrap"><table><thead><tr><th>Document</th><th>Number</th><th>Issued → expires</th><th>Status</th><th>Result</th></tr></thead><tbody>
   ${P.map(x=>`<tr><td><b>${esc(x.r.name)}</b><span class="sub">${esc(CERT_KIND[x.r.kind]||"")}${x.ex&&x.ex.name!==x.r.name?" · matches “"+esc(x.ex.name)+"”":""}</span></td><td class="mono">${esc(x.r.number?(x.r.kind==="document"?maskNo(x.r.number):x.r.number):"—")}</td><td class="mono">${dv("issued",x.r.issued)} → ${x.r.expires?dv("expires",x.r.expires):"no expiry"}</td><td>${st(x.r)}</td>
     <td>${x.status==="new"?'<span class="pill NR">New</span>':x.status==="update"?`<span class="pill RNOR">${x.ch.length} change${x.ch.length===1?"":"s"}</span>`:'<span class="pill UNK">Up to date</span>'}${x.ch.length?`<div class="small" style="margin-top:4px">${x.ch.map(c=>`${c.l}: <span class="muted">${esc(dv(c.k,c.from))}</span> → <b>${esc(dv(c.k,c.to))}</b>`).join("<br>")}</div>`:""}${x.kept.length?`<div class="small muted" style="margin-top:4px">${x.kept.map(c=>`${c.l} differs: app ${esc(dv(c.l==="Issued"?"issued":"expires",c.app))}, file ${esc(dv(c.l==="Issued"?"issued":"expires",c.file))} (kept app)`).join("<br>")}</div>`:""}</td></tr>`).join("")}
   </tbody></table></div>
   <p class="small muted" style="margin:0">Matched by certificate number. For matched certificates only blank details are filled in, and the expiry is moved forward when your file has a later one (a renewal). Refreshers are grouped with their original course automatically.</p>
   <div class="actions"><button type="button" class="btn-primary" id="cxGo"${nN+nU?"":" disabled"}>${nN+nU?`Save: ${[nN?nN+" new":"",nU?nU+" updated":""].filter(Boolean).join(", ")}`:"Nothing to change"}</button><button type="button" class="btn-ghost" id="cxClose">Close</button></div></div>`;
  $("cxClose").onclick=()=>{CX=null;renderCx();};
  $("cxGo").onclick=()=>{if(S.example)leaveExample();S.certs=S.certs||[];const now=Date.now();let a=0,u=0;
    planCx().forEach(x=>{if(x.status==="new"){const c={kind:x.r.kind,name:x.r.name,number:x.r.number,issuer:x.r.issuer,issued:x.r.issued,expires:x.r.expires,notes:x.r.notes||"",source:"Excel list",u:now};c.id=certId(c);if(S.certs.some(y=>y.id===c.id))c.id="cert-x"+uid();S.certs.push(c);a++;}
      else if(x.status==="update"){x.ch.forEach(c=>x.ex[c.k]=c.to);x.ex.u=now;u++;}});
    CX=null;GCACHE=null;saveLocal();render();renderCerts();renderCx();toast(`Saved: ${a} certificate${a===1?"":"s"} added, ${u} updated. Press Sync to save to your account.`,7000);};}
$("certXlsx").addEventListener("change",async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;
  try{if(!window.XLSX)await loadScript("vendor/xlsx.mini.min.js");const X=window.XLSX,wb=X.read(await f.arrayBuffer(),{type:"array"});const rows=[];
    wb.SheetNames.forEach(sn=>{const A=X.utils.sheet_to_json(wb.Sheets[sn],{header:1,raw:true,defval:""});const hi=A.findIndex(r=>r.some(v=>/document name|certificate name/i.test(String(v))));if(hi<0)return;
      const H=A[hi].map(v=>String(v).toLowerCase()),col=re=>H.findIndex(h=>re.test(h));
      const cN=col(/document name|certificate name/),cNo=col(/certificate n|number|cert\.? no/),cI=col(/issue/),cE=col(/expir|valid/),cP=col(/place/),cB=col(/issued by|issuer|authority/);
      A.slice(hi+1).forEach(r=>{const name=String(r[cN]||"").trim();if(!name)return;const cls=cxClassify(name,sn);const by=cB>=0?String(r[cB]||"").trim():"",pl=cP>=0?String(r[cP]||"").trim():"";
        rows.push(Object.assign(cls,{number:cNo>=0?String(r[cNo]||"").trim():"",issued:xDate(r[cI],X),expires:xDate(r[cE],X),issuer:by&&pl&&!by.toLowerCase().includes(pl.toLowerCase())?`${by} (${pl})`:(by||pl)}));});});
    if(!rows.length)throw new Error("none");CX={name:f.name,rows};renderCx();$("cxBody").scrollIntoView({behavior:"smooth",block:"start"});
  }catch(err){CX=null;renderCx();toast("Couldn't read a document list from this file. It needs a “Document Name” column.",6000);}});
let pendingCDel=null;
$("certList").addEventListener("click",e=>{const row=e.target.closest(".cert");if(!row)return;const c=(S.certs||[]).find(x=>x.id===row.dataset.id);if(!c)return;
  if(e.target.closest("[data-reveal]")){const n=row.querySelector("[data-num]"),b=e.target.closest("[data-reveal]");const shown=b.textContent==="Hide";n.textContent=shown?maskNo(n.dataset.num):n.dataset.num;b.textContent=shown?"Show":"Hide";return;}
  if(e.target.closest("[data-cedit]")){openCertForm(c);return;}
  if(e.target.closest("[data-cattach]")){ATTACH=c;$("certFile").click();return;}
  if(e.target.closest("[data-cscan]")){const l=S.docs.filter(x=>x.cert===c.id);if(l.length)refreshLocal().then(()=>viewList(l.filter(x=>LOCAL.has(x.id)),l[0]));return;}
  if(e.target.closest("[data-chide]")){c.hidden=!c.hidden;c.u=Date.now();saveLocal();render();renderCerts();return;}
  const d=e.target.closest("[data-cdel]");if(d){if(pendingCDel!==c.id){pendingCDel=c.id;d.textContent="Tap again to delete";setTimeout(()=>{if(pendingCDel===c.id){pendingCDel=null;d.textContent="Delete";}},4000);return;}
    pendingCDel=null;S.certs=S.certs.filter(x=>x.id!==c.id);(S.deleted=S.deleted||[]).push({id:c.id,u:Date.now()});saveLocal();render();renderCerts();toast("Certificate deleted");}});
$("certType").addEventListener("click",e=>{const b=e.target.closest("[data-t]");if(!b)return;certType=b.dataset.t;renderCerts();});
$("certShow").addEventListener("click",e=>{const b=e.target.closest("[data-s]");if(!b)return;certShow=b.dataset.s;renderCerts();});
$("certQ").addEventListener("input",renderCerts);


/* ======================= my documents (scans) ======================= */
/* files live in IndexedDB on the device; metadata travels with the ledger; the file itself is stored in the
   user's private Firestore area in pieces of up to 700 KB (users/{uid}/files/{docId}_{n}) when Sync is pressed */
const DOC_CATS=["Passport","CDC","CoC","Endorsement","STCW course","Medical","Visa","Contract letter","Salary slip","Seafarer profile","Other"];
const SHIPCATS=["Contract letter","Salary slip"];
const CHUNK=700000,PDF_MAX=8*1024*1024,PDF_IN_MAX=40*1024*1024;
let idbP=null;
function idb(){if(!idbP)idbP=new Promise((res,rej)=>{const q=indexedDB.open("sdl-docs",1);q.onupgradeneeded=()=>q.result.createObjectStore("files");q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);});return idbP;}
async function idbDo(mode,fn){const db=await idb();return new Promise((res,rej)=>{const tx=db.transaction("files",mode),st=tx.objectStore("files");const q=fn(st);tx.oncomplete=()=>res(q&&q.result);tx.onerror=()=>rej(tx.error);});}
const rawGet=id=>idbDo("readonly",st=>st.get(id)),rawPut=(id,b)=>idbDo("readwrite",st=>st.put(b,id)),blobDel=id=>idbDo("readwrite",st=>st.delete(id)),blobKeys=()=>idbDo("readonly",st=>st.getAllKeys());
/* files are stored encrypted; these two give back / take the readable file */
async function blobGet(id){const raw=await rawGet(id);if(!raw)return null;const d=(S.docs||[]).find(x=>x.id===id);if(!d||!d.enc)return raw;
  return new Blob([await aesDec(MK,new Uint8Array(await raw.arrayBuffer()))],{type:d.type});}
async function blobPut(id,b){await rawPut(id,new Blob([await aesEnc(MK,new Uint8Array(await b.arrayBuffer()))],{type:"application/octet-stream"}));}
/* older, unencrypted files on this device are encrypted and given a new id; the old copy in the account is removed on the next Sync */
async function migrateDocs(){if(!MK)return 0;let n=0;const now=Date.now();
  for(const d of (S.docs||[])){if(d.enc)continue;const raw=await rawGet(d.id);if(!raw)continue;
    const nid="doc-"+uid();await rawPut(nid,new Blob([await aesEnc(MK,new Uint8Array(await raw.arrayBuffer()))],{type:"application/octet-stream"}));await blobDel(d.id);
    (S.deleted=S.deleted||[]).push({id:d.id,u:now,n:d.chunks||0});if(THUMBS[d.id])delete THUMBS[d.id];d.id=nid;d.enc=1;d.chunks=0;d.u=now;n++;}
  if(n){S.updatedAt=now;await storeLedger(JSON.stringify(snapshot()));}return n;}
let LOCAL=new Set();async function refreshLocal(){try{LOCAL=new Set(await blobKeys());}catch(e){LOCAL=new Set();}}
const mb=n=>!n?"0 KB":n>=1048576?(n/1048576).toFixed(1)+" MB":Math.max(1,Math.round(n/1024))+" KB";
function renderDocBadge(){const n=S.example?0:(S.docs||[]).filter(d=>!d.chunks).length;$("docBadge").hidden=!n||!savedUser();$("docBadge").textContent=n;$("docBadge").title="Waiting to sync";}
/* ---------- compression: every file is made as small as possible while staying sharp ---------- */
const IMG_MAX=2400,IMG_TARGET=850000,PDF_DPI=200;
async function imgToJpeg(file,max){
  const url=URL.createObjectURL(file);try{const im=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=url;});
    let side=Math.min(max||IMG_MAX,Math.max(im.naturalWidth,im.naturalHeight)),b,w,h;
    for(let pass=0;pass<4;pass++){const k=side/Math.max(im.naturalWidth,im.naturalHeight);w=Math.round(im.naturalWidth*k);h=Math.round(im.naturalHeight*k);
      const cv=document.createElement("canvas");cv.width=w;cv.height=h;const cx=cv.getContext("2d");cx.fillStyle="#fff";cx.fillRect(0,0,w,h);cx.imageSmoothingQuality="high";cx.drawImage(im,0,0,w,h);
      let q=.86;do{b=await new Promise(r=>cv.toBlob(r,"image/jpeg",q));q-=.06;}while(b&&b.size>IMG_TARGET&&q>.66);cv.width=cv.height=0;
      if(b.size<=IMG_TARGET*1.4)break;side=Math.round(side*.85);}
    if(file.type==="image/jpeg"&&file.size<=b.size)return {blob:file,w,h,kept:true}; /* already smaller than we could make it */
    return {blob:b,w,h};}
  finally{URL.revokeObjectURL(url);}
}
async function pdfLib(){if(!window.pdfjsLib){await loadScript("vendor/pdf.min.js");window.pdfjsLib.GlobalWorkerOptions.workerSrc="vendor/pdf.worker.min.js";}if(!window.jspdf)await loadScript("vendor/jspdf.umd.min.js");}
/* a scanned PDF is rebuilt page by page at print quality; if that isn't clearly smaller (text PDFs usually are small already) the original is kept */
async function compressPdf(file,onp){
  await pdfLib();const pdf=await window.pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;const {jsPDF}=window.jspdf;let out=null;
  try{for(let i=1;i<=pdf.numPages;i++){const pg=await pdf.getPage(i),v1=pg.getViewport({scale:1}),k=Math.min(PDF_DPI/72,IMG_MAX/Math.max(v1.width,v1.height)),vp=pg.getViewport({scale:k});
      const cv=document.createElement("canvas");cv.width=Math.round(vp.width);cv.height=Math.round(vp.height);const cx=cv.getContext("2d");cx.fillStyle="#fff";cx.fillRect(0,0,cv.width,cv.height);
      await pg.render({canvasContext:cx,viewport:vp}).promise;const jpg=await new Promise(r=>cv.toBlob(r,"image/jpeg",.8));cv.width=cv.height=0;
      const o=v1.width>v1.height?"l":"p";if(!out)out=new jsPDF({unit:"pt",format:[v1.width,v1.height],orientation:o,compress:true});else out.addPage([v1.width,v1.height],o);
      out.addImage(new Uint8Array(await jpg.arrayBuffer()),"JPEG",0,0,v1.width,v1.height,undefined,"NONE");pg.cleanup();if(onp)onp(i,pdf.numPages);}
    const pages=pdf.numPages,b=out.output("blob");return b.size<file.size*.9?{blob:b,pages}:{blob:file,pages,kept:true};}
  finally{try{pdf.destroy();}catch(e){}}
}
async function photosToPdf(files,onp){await pdfLib();const {jsPDF}=window.jspdf;let pdf=null,i=0;
  for(const f of files){const {blob,w,h}=await imgToJpeg(f,2000);const o=w>h?"l":"p",W=w*.75,H=h*.75; /* 96 dpi px → pt */
    if(!pdf)pdf=new jsPDF({unit:"pt",format:[W,H],orientation:o,compress:true});else pdf.addPage([W,H],o);pdf.addImage(new Uint8Array(await blob.arrayBuffer()),"JPEG",0,0,W,H,undefined,"NONE");if(onp)onp(++i,files.length);}
  return pdf.output("blob");}
let PEND=[];
/* ---------- which certificate does a document belong to? ---------- */
const CABBR=[["pst",/personal survival/i],["fpff",/fire prevention/i],["aff",/advanced (training in )?fire|advanced fire/i],["mfa",/medical first aid/i],["mc",/medical care/i],["pscrb",/survival craft|proficiency in survival/i],["pssr",/personal safety/i],["efa",/elementary first aid/i],["stsdsd",/security duties|security awareness/i],["erm",/engine ?room resource/i],["hv",/high voltage/i],["bst",/basic safety/i],["tasco",/tanker|oil.*chemical|chemical tanker|oil tanker/i],["gmdss",/gmdss/i]];
function suggestCert(name,cat){
  const cs=(S.certs||[]).filter(c=>!c.hidden&&certStatus(c)!=="replaced"),n=String(name||"").toLowerCase();
  const pick=l=>l.slice().sort((a,b)=>String(b.issued||"").localeCompare(String(a.issued||"")))[0]||null;
  const by=(re,kind)=>pick(cs.filter(c=>(!kind||c.kind===kind)&&re.test(c.name)));
  if(/passport/.test(n)||(cat==="Passport"&&!n.trim()))return by(/passport/i,"document");
  if(/\bcdc\b|discharge/.test(n))return by(/cdc|discharge/i,"document");
  if(/indos/.test(n))return by(/indos/i);
  if(/\bcoc\b|competen/.test(n))return pick(cs.filter(c=>c.kind==="coc"));
  if(/endorse|\bdce\b|dangerous cargo/.test(n))return pick(cs.filter(c=>c.kind==="endorsement"));
  for(const [ab,re] of CABBR)if(new RegExp("\\b"+ab+"\\b").test(n)||re.test(n)){const m=by(new RegExp(re.source+"|\\b"+ab+"\\b","i"));if(m)return m;}
  const stop=new Set(["certificate","certificates","scan","scanned","copy","page","pages","front","back","training","course","document","photo","image","valid","with","from"]);
  const words=n.split(/[^a-z0-9]+/).filter(w=>w.length>3&&!stop.has(w));
  if(words.length){let best=null,bs=0;cs.forEach(c=>{const cn=String(c.name).toLowerCase(),sc=words.filter(w=>cn.includes(w)).length/words.length;if(sc>bs){bs=sc;best=c;}});if(bs>=0.5)return best;}
  if(cat==="Passport")return by(/passport/i,"document");if(cat==="CDC")return by(/cdc|discharge/i,"document");if(cat==="CoC")return pick(cs.filter(c=>c.kind==="coc"));if(cat==="Endorsement")return pick(cs.filter(c=>c.kind==="endorsement"));
  if(cat==="Medical")return pick(cs.filter(c=>c.kind==="medical"));
  return null;
}
function catForCert(c){if(!c)return "Other";if(c.kind==="document")return /passport/i.test(c.name)?"Passport":/cdc|discharge/i.test(c.name)?"CDC":"Other";return {coc:"CoC",endorsement:"Endorsement",course:"STCW course",medical:"Medical"}[c.kind]||"Other";}
let certTouched=false,nameAuto=false;
function shipOpts(sel){return `<option value="">— none —</option>`+S.contracts.slice().sort((a,b)=>(dn(b.on)||0)-(dn(a.on)||0)).map(c=>`<option value="${esc(c.id)}" ${c.id===sel?"selected":""}>${esc(c.vessel)} · ${fmt(dn(c.on))}</option>`).join("");}
const monthLbl=m=>{if(!/^\d{4}-\d{2}$/.test(m||""))return "";const [y,mo]=m.split("-").map(Number);return MON[mo-1]+" "+y;};
function slipName(){const c=S.contracts.find(x=>x.id===$("dc_ship").value),m=monthLbl($("dc_month").value);return "Salary slip"+(m?" "+m:"")+(c?" – "+c.vessel:"");}
function syncFormBits(){const slip=$("dc_cat").value==="Salary slip";$("dcMonthRow").hidden=!slip;
  if(nameAuto||!$("dc_name").value.trim()){if(slip){$("dc_name").value=slipName();nameAuto=true;}else if($("dc_cat").value==="Contract letter"){const c=S.contracts.find(x=>x.id===$("dc_ship").value);if(c){$("dc_name").value="Contract letter – "+c.vessel;nameAuto=true;}}}}
$("dc_cat").addEventListener("change",syncFormBits);$("dc_ship").addEventListener("change",syncFormBits);$("dc_month").addEventListener("change",syncFormBits);
$("dc_name").addEventListener("input",()=>{nameAuto=false;});
function suggestInForm(){if(certTouched||$("dc_id").value)return;const c=suggestCert($("dc_name").value,$("dc_cat").value);$("dc_cert").innerHTML=docCertOpts(c?c.id:"");$("dcHint").textContent=c?"Suggested from the name. Change it if it's not right.":"";}
$("dc_name").addEventListener("input",suggestInForm);$("dc_cat").addEventListener("change",suggestInForm);
$("dc_cert").addEventListener("change",()=>{certTouched=true;$("dcHint").textContent="";syncDetails();});
function syncDetails(){$("dcDetails").hidden=!!$("dc_cert").value;}
function resetDetails(d){["number","issuer","issued","expires"].forEach(k=>$("dc_"+k).value=d&&d[k]||"");}
/* attach a scan straight from a certificate: the add form opens inside the Certificates tab, already linked */
let ATTACH=null,SHIPATTACH=null;const formHome=$("docFormCard").parentNode,formNext=$("docFormCard").nextSibling;
function formBackHome(){if($("docFormCard").parentNode!==formHome)formHome.insertBefore($("docFormCard"),formNext);ATTACH=null;SHIPATTACH=null;}
$("certFile").addEventListener("change",()=>{const files=[...$("certFile").files];$("certFile").value="";if(!files.length||!ATTACH)return;
  const c=ATTACH,row=$("certList").querySelector(`.cert[data-id="${CSS.escape(c.id)}"]`),grp=row&&row.closest(".cgroup");(grp||row||$("certList")).after($("docFormCard"));
  startDocAdd(files,{name:c.name,cat:catForCert(c),cert:c.id});});

const docCertOpts=sel=>{const cs=(S.certs||[]).filter(c=>!c.hidden),cur=cs.filter(c=>certStatus(c)!=="replaced"),old=cs.filter(c=>certStatus(c)==="replaced"),o=c=>`<option value="${esc(c.id)}" ${c.id===sel?"selected":""}>${esc(c.name)}${c.expires?" · exp "+fmt(dn(c.expires)):""}</option>`,srt=l=>l.slice().sort((a,b)=>String(a.name).localeCompare(String(b.name)));
  return `<option value="">— none —</option><optgroup label="Current">${srt(cur).map(o).join("")}</optgroup>${old.length?`<optgroup label="Older (replaced)">${srt(old).map(o).join("")}</optgroup>`:""}`;};
function normCat(c){return c==="Contract / letter"?"Contract letter":DOC_CATS.includes(c)?c:"Other";}
function guessCat(n){n=n.toLowerCase();if(/salary|pay ?slip|wage/.test(n))return "Salary slip";if(/contract|appointment|offer letter/.test(n))return "Contract letter";if(/seafarer.?profile|dgs/.test(n))return "Seafarer profile";return /passport/.test(n)?"Passport":/cdc|discharge/.test(n)?"CDC":/coc|competency/.test(n)?"CoC":/endorse/.test(n)?"Endorsement":/medical|fitness/.test(n)?"Medical":/visa/.test(n)?"Visa":/stcw|course|fire|survival|first aid/.test(n)?"STCW course":"Other";}
$("docAddLbl").addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();$("docFile").click();}});
$("docFile").addEventListener("change",()=>{const files=[...$("docFile").files];$("docFile").value="";if(files.length){formBackHome();startDocAdd(files);}});
function startDocAdd(files,preset){
  const bad=files.filter(f=>!(/^image\//.test(f.type)||f.type==="application/pdf"));if(bad.length){toast("Only photos and PDF files can be added.");return;}
  const big=files.find(f=>f.type==="application/pdf"&&f.size>PDF_IN_MAX);if(big){toast(`${big.name} is larger than 40 MB. Please use a smaller PDF.`,5000);return;}
  PEND=files;$("docForm").reset();$("dc_id").value="";$("dcErr").textContent="";$("docFormTitle").textContent=files.length>1?`Add ${files.length} files`:"Add document";
  const imgs=files.filter(f=>/^image\//.test(f.type));$("dcCombineRow").hidden=!(imgs.length>1&&imgs.length===files.length);
  const base=files[0].name.replace(/\.[^.]+$/,"").replace(/[_-]+/g," ").trim();certTouched=false;nameAuto=false;$("dcHint").textContent="";$("dc_ship").innerHTML=shipOpts(preset&&preset.ship||"");$("dc_month").value=preset&&preset.month||"";
  if(preset&&preset.ship){$("dc_cat").value=preset.cat;$("dc_cert").innerHTML=docCertOpts("");certTouched=true;$("dc_name").value=preset.name||"";nameAuto=true;$("docFormTitle").textContent="Add "+preset.cat.toLowerCase();syncFormBits();}
  else if(preset){$("dc_name").value=preset.name;$("dc_cat").value=preset.cat;$("dc_cert").innerHTML=docCertOpts(preset.cert);certTouched=true;$("docFormTitle").textContent="Attach scan";$("dcHint").textContent="Linked to this certificate.";}
  else{$("dc_name").value=files.length>1&&$("dcCombineRow").hidden?"":base;$("dc_cat").value=guessCat(base);suggestInForm();}
  if(!(preset&&preset.ship))syncFormBits();
  resetDetails(null);$("dc_folder").innerHTML=folderOpts(preset||!CUR?"__auto":CUR,{auto:true});syncDetails();
  $("docPrev").innerHTML=files.map((f,i)=>`<div class="pv" data-i="${i}">${/^image\//.test(f.type)?"":"PDF<br>"+esc(f.name.slice(0,24))}</div>`).join("");
  files.forEach((f,i)=>{if(/^image\//.test(f.type)){const u=URL.createObjectURL(f),im=new Image();im.onload=()=>setTimeout(()=>URL.revokeObjectURL(u),1000);im.src=u;$("docPrev").querySelector(`[data-i="${i}"]`).appendChild(im);}});
  $("docFormCard").hidden=false;$("docFormCard").scrollIntoView({behavior:reduced()?"auto":"smooth",block:"start"});
}
function openDocForm(d){formBackHome();PEND=[];$("dcHint").textContent="";certTouched=true;$("docForm").reset();$("dcErr").textContent="";$("dc_id").value=d.id;$("docFormTitle").textContent="Edit document";$("dcCombineRow").hidden=true;$("docPrev").innerHTML="";
  resetDetails(d);$("dc_folder").innerHTML=folderOpts(d.fauto||d.folder===undefined?"__auto":(d.folder||""),{auto:true});
  $("dc_name").value=d.name;$("dc_cat").value=normCat(d.cat);$("dc_ship").innerHTML=shipOpts(d.ship||"");$("dc_month").value=d.month||"";nameAuto=false;$("dcMonthRow").hidden=$("dc_cat").value!=="Salary slip";$("dc_cert").innerHTML=docCertOpts(d.cert||"");$("dc_notes").value=d.notes||"";syncDetails();$("docFormCard").hidden=false;$("docFormCard").scrollIntoView({behavior:reduced()?"auto":"smooth",block:"start"});}
const closeDocForm=()=>{$("docFormCard").hidden=true;PEND=[];formBackHome();};
$("docFormClose").addEventListener("click",closeDocForm);$("dcCancel").addEventListener("click",closeDocForm);
$("docForm").addEventListener("submit",async e=>{e.preventDefault();
  const name=$("dc_name").value.trim(),meta={cat:$("dc_cat").value,cert:$("dc_cert").value,ship:$("dc_ship").value,month:$("dc_cat").value==="Salary slip"?$("dc_month").value:"",notes:$("dc_notes").value.trim()};
  const linked=!!meta.cert;["number","issuer","issued","expires"].forEach(k=>meta[k]=linked?"":$("dc_"+k).value.trim());
  if(meta.issued&&meta.expires&&meta.expires<meta.issued){$("dcErr").textContent="Expiry can't be before the issue date.";return;}
  const fsel=$("dc_folder").value;if(fsel==="__auto"){meta.fauto=true;meta.folder=undefined;}else{meta.fauto=false;meta.folder=fsel;}
  if(!name&&!(PEND.length>1&&$("dcCombineRow").hidden)){$("dcErr").textContent="Enter a name for the document.";return;}
  const id=$("dc_id").value;
  if(id){const d=S.docs.find(x=>x.id===id);if(d){Object.assign(d,meta,{name,u:Date.now()});if(d.fauto)delete d.folder;autoFileAll();saveLocal();render();renderDocs();}closeDocForm();toast("Document updated");return;}
  const addSize=PEND.reduce((a,f)=>a+(/^image\//.test(f.type)?500000:f.size),0);
  if(storageInfo().used+addSize*4/3>docLimit()){$("dcErr").textContent=`This would go over the ${mb(docLimit())} document space for your account. Delete old or replaced documents first.`;return;}
  $("dcSave").disabled=true;$("dcSave").textContent="Compressing…";const prog=m=>$("dcProg").textContent=m;
  try{
    if(S.example)leaveExample();S.docs=S.docs||[];
    let items=[];
    if(PEND.length>1&&!$("dcCombineRow").hidden&&$("dc_combine").checked){
      const before=PEND.reduce((a,f)=>a+f.size,0),blob=await photosToPdf(PEND,(i,n)=>prog(`Compressing photo ${i} of ${n}…`));
      items.push({name,blob,type:"application/pdf",pages:PEND.length,before});
    }else{
      for(let i=0;i<PEND.length;i++){const f=PEND[i];const nm=name?(PEND.length>1?`${name} (${i+1})`:name):f.name.replace(/\.[^.]+$/,"");
        prog(PEND.length>1?`Compressing file ${i+1} of ${PEND.length}…`:"Compressing…");
        if(/^image\//.test(f.type)){const {blob}=await imgToJpeg(f,IMG_MAX);items.push({name:nm,blob,type:"image/jpeg",before:f.size});}
        else{const c=await compressPdf(f,(p,n)=>prog(`Compressing page ${p} of ${n}…`));if(c.blob.size>PDF_MAX)throw Object.assign(new Error("big"),{code:"big",nm:f.name});items.push({name:nm,blob:c.blob,type:"application/pdf",pages:c.pages,before:f.size});}}
    }
    for(const it of items){const d=Object.assign({id:"doc-"+uid(),name:it.name,type:it.type,size:it.blob.size,added:new Date().toISOString().slice(0,10),u:Date.now(),chunks:0,enc:1,cz:1},meta);if(it.pages)d.pages=it.pages;
      if(d.fauto)delete d.folder;await blobPut(d.id,it.blob);LOCAL.add(d.id);S.docs.push(d);}
    autoFileAll();
    const fromCert=!!ATTACH,fromShip=!!SHIPATTACH;saveLocal();closeDocForm();render();renderDocs();if(fromCert)renderCerts();
    const b0=items.reduce((a,it)=>a+(it.before||it.blob.size),0),b1=items.reduce((a,it)=>a+it.blob.size,0),saved=b0>b1?` Compressed ${mb(b0)} → ${mb(b1)}.`:"";
    toast((items.length===1?"Document saved.":`${items.length} documents saved.`)+saved+(savedUser()?" Press Sync to keep it in your account.":""),6000);
  }catch(err){$("dcErr").textContent=err&&err.code==="big"?`${err.nm} is still larger than 8 MB after compressing. Split it into smaller PDFs.`:"Couldn't save this file. "+(err&&err.name==="QuotaExceededError"?"This device is out of storage.":"Please try again.");}
  finally{$("dcSave").disabled=false;$("dcSave").textContent="Save";$("dcProg").textContent="";}
});
let docCat="",THUMBS={};
async function thumbFor(d){
  if(THUMBS[d.id])return THUMBS[d.id];const b=await blobGet(d.id);if(!b)return null;
  if(d.type!=="application/pdf"){THUMBS[d.id]=URL.createObjectURL(b);return THUMBS[d.id];}
  try{if(!window.pdfjsLib){await loadScript("vendor/pdf.min.js");window.pdfjsLib.GlobalWorkerOptions.workerSrc="vendor/pdf.worker.min.js";}
    const pdf=await window.pdfjsLib.getDocument({data:new Uint8Array(await b.arrayBuffer())}).promise,pg=await pdf.getPage(1),vp0=pg.getViewport({scale:1}),vp=pg.getViewport({scale:320/vp0.width});
    const cv=document.createElement("canvas");cv.width=vp.width;cv.height=vp.height;await pg.render({canvasContext:cv.getContext("2d"),viewport:vp}).promise;if(!d.pages){d.pages=pdf.numPages;}
    THUMBS[d.id]=cv.toDataURL("image/jpeg",.7);pdf.destroy&&pdf.destroy();return THUMBS[d.id];}catch(e){return null;}
}
async function renderDocs(){
  await refreshLocal();
  const all=S.example?[]:(S.docs||[]),total=all.reduce((a,d)=>a+(d.size||0),0),waiting=all.filter(d=>!d.chunks).length,away=all.filter(d=>!LOCAL.has(d.id)).length;
  $("docTiles").innerHTML=`<div class="tile"><b>${all.length}</b><span>documents</span></div><div class="tile"><b>${mb(storageInfo().used)}</b><span>of ${mb(docLimit())} cloud space used</span></div><div class="tile"><b style="color:${waiting?"var(--warn)":"var(--ok)"}">${savedUser()?waiting:"—"}</b><span>${savedUser()?"waiting to sync":"sign in to back up"}</span></div>${away?`<div class="tile"><b>${away}</b><span>in your account, not on this device yet</span></div>`:""}`;
  all.forEach(d=>{if(d.cat==="Contract / letter")d.cat="Contract letter";});autoFileAll();
  if(CUR&&!fById(CUR))CUR="";
  const q=$("docQ").value.trim().toLowerCase(),path=fPath(CUR);
  $("docCrumbs").innerHTML=`<button type="button" data-fid="" ${CUR?"":'aria-current="page"'}>📁 All folders</button>`+path.map((f,i)=>`<span class="sep">›</span><button type="button" data-fid="${esc(f.id)}" ${i===path.length-1?'aria-current="page"':""}>${esc(f.name)}</button>`).join("");
  ["fRename","fMoveF","fDelete"].forEach(id=>$(id).hidden=!CUR);
  let fbox=$("docFolders");if(!fbox){fbox=document.createElement("div");fbox.id="docFolders";$("docList").before(fbox);}
  const subs=q?[]:kids(CUR);fbox.className="folders "+LAYOUT.docs;fbox.hidden=!subs.length;
  fbox.innerHTML=subs.map(f=>{const n=countIn(f.id),k=kids(f.id).length;return `<button type="button" class="folder" data-fid="${esc(f.id)}"><span class="fi">📁</span><span><b>${esc(f.name)}</b><small>${n} file${n===1?"":"s"}${k?` · ${k} folder${k===1?"":"s"}`:""}</small></span></button>`;}).join("");
  const shipName=d=>{const c=d.ship&&S.contracts.find(x=>x.id===d.ship);return c?c.vessel:"";};
  setTimeout(setViewAllCount,0);
  const list=all.filter(d=>(q?(d.name+" "+d.cat+" "+(d.notes||"")+" "+shipName(d)+" "+(d.number||"")+" "+fPathName(d.folder)).toLowerCase().includes(q):(d.folder||"")===CUR)).sort((a,b)=>DOC_CATS.indexOf(a.cat)-DOC_CATS.indexOf(b.cat)||String(a.name).localeCompare(String(b.name)));
  if(!all.length){$("docList").innerHTML='<div class="card empty" style="grid-column:1/-1">No documents yet. Tap <b>+ Add document</b> to take a photo or choose a scan or PDF.</div>';renderDocBadge();return;}
  $("docList").className="doc-grid "+LAYOUT.docs+(SELECTING?" selecting":"");
  if(!list.length){$("docList").innerHTML=q?'<div class="card empty" style="grid-column:1/-1">No documents match.</div>':subs.length?"":'<div class="card empty" style="grid-column:1/-1">This folder is empty. Tap <b>+ Add document</b> to add a file here, or make a folder inside it.</div>';renderSelBar();return;}
  $("docList").innerHTML=list.map(d=>{const here=LOCAL.has(d.id),cert=d.cert&&(S.certs||[]).find(c=>c.id===d.cert),xs=cert?docExp(cert):(d.expires?docExp(d):null),cs=!here?["away","In account · download on Sync"]:d.chunks?["ok","✓ In your account"]:savedUser()?["wait","Waiting to sync"]:["away","On this device only"];
    return `<div class="doc ${xs?xs.k:""} ${PICKED.has(d.id)?"picked":""}" data-id="${esc(d.id)}"><span class="pick" aria-hidden="true">✓</span><button type="button" class="thumb" data-open aria-label="Open ${esc(d.name)}"><span class="ph">${here?"…":"Not on this device yet"}</span></button>
    <div class="db"><div class="dn">${esc(d.name)}</div><div class="dm"><span class="ftype">${d.type==="application/pdf"?"PDF":"JPG"}</span><span>${esc(d.cat||"Other")}</span><span>${mb(d.size||0)}</span>${d.pages>1?`<span>${d.pages} pages</span>`:""}</div>
    ${q?`<div class="fpath">📁 ${esc(fPathName(d.folder))}</div>`:""}${cert?`<div class="dm">Linked: ${esc(cert.name)}</div>`:""}${!cert&&d.number?`<div class="dm">No. ${esc(d.number)}</div>`:""}${shipName(d)?`<div class="dm">🚢 ${esc(shipName(d))}${d.month?" · "+monthLbl(d.month):""}</div>`:""}${xs?`<div class="dm"><span class="xs ${xs.k}">${xs.t}</span></div>`:""}${d.notes?`<div class="dm">${esc(d.notes)}</div>`:""}
    <div class="dm"><span class="cs ${cs[0]}">${cs[1]}</span></div>
    <div class="row-act">${here?'<button type="button" class="btn-sm btn-primary" data-open>View</button><button type="button" class="btn-sm" data-share>Share</button><button type="button" class="btn-sm" data-save>Save</button>':""}<button type="button" class="btn-sm" data-dedit>Edit</button><button type="button" class="btn-sm btn-danger" data-ddel>Delete</button></div></div></div>`;}).join("");
  renderDocBadge();renderSelBar();renderLinkBtn();$("docShrink").hidden=!all.some(d=>!d.cz&&LOCAL.has(d.id));
  for(const d of list){if(!LOCAL.has(d.id))continue;const t=await thumbFor(d);const el=$("docList").querySelector(`.doc[data-id="${CSS.escape(d.id)}"] .thumb`);if(el)el.innerHTML=t?`<img src="${t}" alt="">`:'<span class="ph">PDF</span>';}
}
$("v-docs").addEventListener("click",e=>{const b=e.target.closest("#docFolders [data-fid]");if(b)goFolder(b.dataset.fid);});
$("docQ").addEventListener("input",renderDocs);
function fileName(d){const ext=d.type==="application/pdf"?".pdf":".jpg";return (String(d.name).normalize("NFKD").replace(/[\u2010-\u2015]/g,"-").replace(/[^\x20-\x7E]/g,"").replace(/[\\/:*?"<>|]+/g," ").replace(/\s+/g," ").trim()||"document")+ext;}
async function docFile(d){const b=await blobGet(d.id);if(!b)throw new Error("missing");return new File([b],fileName(d),{type:d.type});}
async function shareDoc(d){
  let f;try{f=await docFile(d);}catch(e){toast("This file isn't on this device yet. Press Sync while online.");return;}
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:d.name});}catch(e){if(!(e&&e.name==="AbortError"))saveDoc(d,f);}return;}
  saveDoc(d,f,true);
}
async function saveDoc(d,f,fromShare){
  try{f=f||await docFile(d);}catch(e){toast("This file isn't on this device yet. Press Sync while online.");return;}
  const url=URL.createObjectURL(f),a=document.createElement("a");a.href=url;a.download=f.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),8000);
  toast(fromShare?`This browser can't share files directly, so ${f.name} was saved. Attach it in WhatsApp or your email.`:`Saved: ${f.name}`,6000);
}
let VIEWING=null,VLIST=[],VIDX=0;
function shownDocs(){return [...$("docList").querySelectorAll(".doc")].map(c=>(S.docs||[]).find(x=>x.id===c.dataset.id)).filter(d=>d&&LOCAL.has(d.id));}
function viewList(list,d){VLIST=list.length?list:[d];VIDX=Math.max(0,VLIST.indexOf(d));openDoc(VLIST[VIDX],true);}
function stepView(n){if(VLIST.length<2)return;VIDX=(VIDX+n+VLIST.length)%VLIST.length;openDoc(VLIST[VIDX],true);}
$("dvPrev").addEventListener("click",()=>stepView(-1));$("dvNext").addEventListener("click",()=>stepView(1));
document.addEventListener("keydown",e=>{if($("docViewer").hidden)return;if(e.key==="ArrowLeft")stepView(-1);if(e.key==="ArrowRight")stepView(1);});
let tx0=null;$("dvBody").addEventListener("touchstart",e=>{tx0=e.touches.length===1?e.touches[0].clientX:null;},{passive:true});
$("dvBody").addEventListener("touchend",e=>{if(tx0==null)return;const dx=e.changedTouches[0].clientX-tx0;tx0=null;if(Math.abs(dx)>70&&$("dvBody").scrollWidth<=$("dvBody").clientWidth+4)stepView(dx<0?1:-1);},{passive:true});
/* View all: every file here and in the folders below, in the same order as the screen */
const docSort=(a,b)=>DOC_CATS.indexOf(a.cat)-DOC_CATS.indexOf(b.cat)||String(a.name).localeCompare(String(b.name));
function viewAllList(){const q=$("docQ").value.trim(),ok=d=>LOCAL.has(d.id)||d.chunks;
  if(q)return [...$("docList").querySelectorAll(".doc")].map(c=>(S.docs||[]).find(x=>x.id===c.dataset.id)).filter(d=>d&&ok(d));
  const out=[],walk=fid=>{(S.docs||[]).filter(d=>(d.folder||"")===fid&&ok(d)).sort(docSort).forEach(d=>out.push(d));kids(fid).forEach(f=>walk(f.id));};walk(CUR||"");return out;}
function setViewAllCount(){const n=S.example?0:viewAllList().length;$("docViewAll").textContent=n?`View all (${n})`:"View all";$("docViewAll").disabled=!n;}
$("docViewAll").addEventListener("click",async()=>{await refreshLocal();const l=viewAllList();if(!l.length){toast("No documents here yet.");return;}viewList(l,l[0]);});
async function fetchDocNow(d){const f=await fbReady(),u=f.auth.currentUser;if(!u)throw new Error("signin");const col=f.db.collection("users").doc(u.uid).collection("files"),parts=[];
  for(let i=0;i<d.chunks;i++){const sn=await col.doc(d.id+"_"+i).get();if(!sn.exists)throw new Error("part");parts.push(unb64(sn.data().d));if(VIEWING===d)dvMsg(`Downloading ${d.name} from your account… ${Math.round((i+1)/d.chunks*100)}%`,true);}
  await rawPut(d.id,new Blob(parts,{type:d.enc?"application/octet-stream":d.type}));LOCAL.add(d.id);}
function dvMsg(t,spin){$("dvBody").innerHTML=`<div class="dv-msg">${spin?'<div class="sp"></div>':""}<div>${esc(t)}</div></div>`;}
function renderDvList(){const q=($("dvQ").value||"").trim().toLowerCase();let last=null,html="";
  VLIST.forEach((d,i)=>{if(q&&!(d.name+" "+(d.cat||"")+" "+fPathName(d.folder)).toLowerCase().includes(q))return;const fp=fPathName(d.folder)||"Top level";
    if(fp!==last){html+=`<div class="dv-folder">📁 ${esc(fp)}</div>`;last=fp;}
    html+=`<button type="button" class="dv-it ${i===VIDX?"on":""} ${LOCAL.has(d.id)?"":"away"}" data-vi="${i}"><b>${esc(d.name)}</b><small>${esc(d.cat||"")}${d.pages?` · ${d.pages} page${d.pages>1?"s":""}`:""}</small></button>`;});
  $("dvItems").innerHTML=html||'<div class="dv-msg">No file matches.</div>';const on=$("dvItems").querySelector(".on");if(on)on.scrollIntoView({block:"nearest"});}
function showDvList(show){$("dvList").hidden=!show;$("dvFiles").setAttribute("aria-expanded",String(show));if(show)renderDvList();}
$("dvFiles").addEventListener("click",()=>showDvList($("dvList").hidden));
$("dvQ").addEventListener("input",renderDvList);
$("dvItems").addEventListener("click",e=>{const b=e.target.closest("[data-vi]");if(!b)return;VIDX=+b.dataset.vi;if(matchMedia("(max-width:760px)").matches)showDvList(false);openDoc(VLIST[VIDX],true);});
async function openDoc(d,inList){if(!inList){VLIST=[d];VIDX=0;}
  const first=$("docViewer").hidden;
  $("dvBody").querySelectorAll("img").forEach(i=>URL.revokeObjectURL(i.src));
  VIEWING=d;$("dvTitle").textContent=d.name;const many=VLIST.length>1;$("dvPrev").hidden=$("dvNext").hidden=$("dvFiles").hidden=!many;$("dvCount").textContent=many?`${VIDX+1} / ${VLIST.length}`:"";
  $("docViewer").hidden=false;document.body.style.overflow="hidden";
  if(first){showDvList(many&&!matchMedia("(max-width:760px)").matches);$("dvClose").focus();}else if(!$("dvList").hidden)renderDvList();
  dvMsg(`Opening ${d.name}…`,true);
  let b=await blobGet(d.id);
  if(!b&&d.chunks){if(!navigator.onLine){dvMsg(`${d.name} is in your account but not on this device yet. Connect to the internet and press Sync, or open it again when online.`);return;}
    try{dvMsg(`Downloading ${d.name} from your account…`,true);await fetchDocNow(d);if(VIEWING!==d)return;b=await blobGet(d.id);if(!$("dvList").hidden)renderDvList();}catch(e){if(VIEWING===d)dvMsg(`Couldn't download ${d.name} right now. Press Sync while online, then try again.`);return;}}
  if(!b){dvMsg(`${d.name} isn't on this device yet. Press Sync while online.`);return;}
  if(VIEWING!==d)return;
  if(d.type!=="application/pdf"){const u=URL.createObjectURL(b);$("dvBody").innerHTML=`<img src="${u}" alt="${esc(d.name)}">`;return;}
  try{if(!window.pdfjsLib){await loadScript("vendor/pdf.min.js");window.pdfjsLib.GlobalWorkerOptions.workerSrc="vendor/pdf.worker.min.js";}
    const pdf=await window.pdfjsLib.getDocument({data:new Uint8Array(await b.arrayBuffer())}).promise;if(VIEWING!==d)return;
    const wrap=document.createElement("div"),st=document.createElement("div");wrap.className="pg";st.className="dv-status";$("dvBody").innerHTML="";$("dvBody").appendChild(wrap);
    const N=pdf.numPages;if(N>1){wrap.appendChild(st);}
    const W=Math.min(900,$("dvBody").clientWidth-20)*(devicePixelRatio||1);
    for(let i=1;i<=N&&VIEWING===d;i++){st.textContent=`Opening ${d.name} · page ${i} of ${N}…`;const pg=await pdf.getPage(i),v0=pg.getViewport({scale:1}),vp=pg.getViewport({scale:W/v0.width}),cv=document.createElement("canvas");cv.width=vp.width;cv.height=vp.height;wrap.appendChild(cv);await pg.render({canvasContext:cv.getContext("2d"),viewport:vp}).promise;}
    if(VIEWING===d)st.remove();
  }catch(e){if(VIEWING===d)dvMsg("Couldn't show this PDF here. Use Save to device to open it.");}
}
function closeViewer(){$("docViewer").hidden=true;document.body.style.overflow="";$("dvBody").querySelectorAll("img").forEach(i=>URL.revokeObjectURL(i.src));$("dvBody").innerHTML="";VIEWING=null;}
$("dvClose").addEventListener("click",closeViewer);$("dvShare").addEventListener("click",()=>VIEWING&&shareDoc(VIEWING));$("dvSave").addEventListener("click",()=>VIEWING&&saveDoc(VIEWING));
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("docViewer").hidden)closeViewer();});
let pendingDDel=null;
$("docList").addEventListener("click",async e=>{const card=e.target.closest(".doc");if(!card)return;const d=(S.docs||[]).find(x=>x.id===card.dataset.id);if(!d)return;
  if(SELECTING){e.preventDefault();if(!LOCAL.has(d.id)){toast("This file isn't on this device yet. Press Sync while online.");return;}PICKED.has(d.id)?PICKED.delete(d.id):PICKED.add(d.id);card.classList.toggle("picked",PICKED.has(d.id));renderSelBar();return;}
  if(e.target.closest("[data-open]")){viewList(shownDocs(),d);return;}
  if(e.target.closest("[data-share]")){shareDoc(d);return;}
  if(e.target.closest("[data-save]")){saveDoc(d);return;}
  if(e.target.closest("[data-dedit]")){openDocForm(d);return;}
  const b=e.target.closest("[data-ddel]");if(b){if(pendingDDel!==d.id){pendingDDel=d.id;b.textContent="Tap again to delete";setTimeout(()=>{if(pendingDDel===d.id){pendingDDel=null;b.textContent="Delete";}},4000);return;}
    pendingDDel=null;S.docs=S.docs.filter(x=>x.id!==d.id);(S.deleted=S.deleted||[]).push({id:d.id,u:Date.now(),n:d.chunks||0});try{await blobDel(d.id);}catch(err){}if(THUMBS[d.id]&&THUMBS[d.id].startsWith("blob:"))URL.revokeObjectURL(THUMBS[d.id]);delete THUMBS[d.id];
    saveLocal();render();renderDocs();toast(d.chunks?"Document deleted. It will be removed from your account on the next Sync.":"Document deleted");}});
function b64(buf){let s="";const a=new Uint8Array(buf);for(let i=0;i<a.length;i+=0x8000)s+=String.fromCharCode.apply(null,a.subarray(i,i+0x8000));return btoa(s);}
function unb64(s){const bin=atob(s),a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);return a;}
/* during Sync: send new files, remove deleted ones */
async function docsUpload(f,u){
  await migrateDocs();
  const col=f.db.collection("users").doc(u.uid).collection("files");let failed=0;
  const up=(S.docs||[]).filter(d=>!d.chunks&&d.enc);let k=0;pgPlan("up",up.reduce((a,d)=>a+(+d.size||300000),0));
  for(const d of up){if(PG.stop){PG.left.docs++;continue;}pgStep("up","Documents · uploading",++k,up.length);const b=await rawGet(d.id);if(!b){pgAdd(+d.size||300000);continue;}
    try{const buf=await b.arrayBuffer(),n=Math.max(1,Math.ceil(buf.byteLength/CHUNK));
      for(let i=0;i<n;i++){const sl=buf.slice(i*CHUNK,(i+1)*CHUNK);await col.doc(d.id+"_"+i).set({d:b64(sl),i,n,e:true});pgAdd(sl.byteLength);}
      d.chunks=n;PG.upN++;}catch(e){failed++;}}
  if(up.length)pgStep("up","Documents · uploading",k,up.length);pgPlanDone("up");
  const done=new Set(lsJSON("sdlDocPurged",[]));
  for(const t of (S.deleted||[])){if(!String(t.id).startsWith("doc-")||!t.n||done.has(t.id))continue;
    try{for(let i=0;i<t.n;i++)await col.doc(t.id+"_"+i).delete();done.add(t.id);}catch(e){}}
  lsSet("sdlDocPurged",JSON.stringify([...done]));
  if(failed)return failed===1?"one document":failed+" documents";return "";
}
/* during Sync: fetch files added on other devices; tidy files deleted elsewhere */
async function docsDownload(f,u){
  await refreshLocal();const col=f.db.collection("users").doc(u.uid).collection("files"),ids=new Set((S.docs||[]).map(d=>d.id));let failed=0;
  for(const k of LOCAL){if(!ids.has(k)){try{await blobDel(k);}catch(e){}}}
  const dl=(S.docs||[]).filter(d=>!LOCAL.has(d.id)&&d.chunks);let k=0;pgPlan("dl",dl.reduce((a,d)=>a+(+d.size||d.chunks*CHUNK),0));
  for(const d of dl){if(PG.stop){PG.left.docs++;continue;}pgStep("dl","Documents · downloading",++k,dl.length);
    try{const parts=[];for(let i=0;i<d.chunks;i++){const sn=await col.doc(d.id+"_"+i).get();if(!sn.exists)throw new Error("part");const pt=unb64(sn.data().d);pgAdd(pt.byteLength||pt.length||0);parts.push(pt);}
      await rawPut(d.id,new Blob(parts,{type:d.enc?"application/octet-stream":d.type}));LOCAL.add(d.id);PG.dnN++;}catch(e){failed++;}}
  if(dl.length)pgStep("dl","Documents · downloading",k,dl.length);pgPlanDone("dl");
  await migrateDocs();
  if(VIEW==="docs")renderDocs();
  return failed?(failed===1?"one document":failed+" documents"):"";
}




/* ======================= documents for each ship ======================= */
const SHIPOPEN=new Set();
function shipDocs(c){return (S.docs||[]).filter(d=>d.ship===c.id);}
function shipDocSummary(c){const l=shipDocs(c),n=k=>l.filter(d=>d.cat===k).length,a=n("Contract letter"),b=n("Salary slip"),o=l.length-a-b;
  return "📎 "+[a?a+" contract"+(a>1?"s":""):"",b?b+" salary slip"+(b>1?"s":""):"",o?o+" other":""].filter(Boolean).join(" · ");}
function shipMonths(c){const s=dn(c.on),e=c.off?dn(c.off):TODAY;if(s==null)return [];const out=[];let d=new Date(s*DAY);d=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1));
  while(d.getTime()/DAY<=e&&out.length<60){out.push(d.getUTCFullYear()+"-"+pad(d.getUTCMonth()+1));d=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1));}return out;}
function nextSlipMonth(c){const have=new Set(shipDocs(c).filter(d=>d.cat==="Salary slip").map(d=>d.month)),ms=shipMonths(c);return ms.find(m=>!have.has(m))||ms[ms.length-1]||"";}
function shipDocsHtml(c){
  const l=shipDocs(c),grp=(t,list)=>list.length?`<div class="sd-group"><h4>${t} (${list.length})</h4><div class="sd-items">${list.map(d=>`<div class="sd-item" data-doc="${esc(d.id)}"><span class="nm" title="${esc(d.name)}">${esc(d.name)}</span><span class="sz">${mb(d.size||0)}</span><button type="button" class="btn-sm btn-primary" data-sview>View</button><button type="button" class="btn-sm" data-sshare>Share</button></div>`).join("")}</div></div>`:"";
  const slips=l.filter(d=>d.cat==="Salary slip").sort((a,b)=>String(a.month||"").localeCompare(String(b.month||""))),ms=shipMonths(c),missing=ms.filter(m=>!slips.some(d=>d.month===m));
  return `<div class="shipdocs"><div class="sd-head"><b>Documents for ${esc(c.vessel)}</b><span class="sp" style="flex:1"></span>
    <button type="button" class="btn-sm" data-sadd="Contract letter">+ Contract letter</button><button type="button" class="btn-sm" data-sadd="Salary slip">+ Salary slip</button><button type="button" class="btn-sm" data-sadd="Other">+ Other document</button>${l.length?'<button type="button" class="btn-sm" data-sall>Share all</button>':""}</div>
    ${l.length?"":'<div class="small muted">No documents for this ship yet. Add the contract letter, salary slips, or anything else for this contract.</div>'}
    ${grp("Contract letter",l.filter(d=>d.cat==="Contract letter"))}${grp("Salary slips",slips)}${grp("Other",l.filter(d=>!SHIPCATS.includes(d.cat)))}
    ${slips.length&&missing.length?`<div class="small muted">Salary slips not added yet: ${missing.slice(0,6).map(monthLbl).join(", ")}${missing.length>6?` and ${missing.length-6} more`:""}</div>`:""}<div class="sd-form"></div></div>`;}
async function filesOfDocs(list){await refreshLocal();const out=[];for(const d of list){if(!LOCAL.has(d.id))continue;try{out.push(await docFile(d));}catch(e){}}return out;}
async function shareFiles(files,title){if(!files.length){toast("These files aren't on this device yet. Press Sync while online.");return;}
  if(navigator.canShare&&navigator.canShare({files})){try{await navigator.share({files,title});}catch(e){if(!(e&&e.name==="AbortError"))saveFiles(files);}return;}saveFiles(files,true);}
$("ctable").addEventListener("click",async e=>{
  const t=e.target.closest("[data-sdocs]");if(t){const id=t.dataset.sdocs;SHIPOPEN.has(id)?SHIPOPEN.delete(id):SHIPOPEN.add(id);formBackHome();$("docFormCard").hidden=true;renderShips();return;}
  const panel=e.target.closest("tr.docpanel");if(!panel)return;const c=S.contracts.find(x=>x.id===panel.dataset.for);if(!c)return;
  const add=e.target.closest("[data-sadd]");if(add){SHIPATTACH={ship:c.id,cat:add.dataset.sadd};$("shipFile").click();return;}
  if(e.target.closest("[data-sall]")){shareFiles(await filesOfDocs(shipDocs(c)),"Documents – "+c.vessel);return;}
  const it=e.target.closest(".sd-item");if(!it)return;const d=(S.docs||[]).find(x=>x.id===it.dataset.doc);if(!d)return;
  if(e.target.closest("[data-sview]")){await refreshLocal();viewList(shipDocs(c).filter(x=>LOCAL.has(x.id)),d);return;}
  if(e.target.closest("[data-sshare]")){shareDoc(d);return;}
});
$("shipFile").addEventListener("change",()=>{const files=[...$("shipFile").files];$("shipFile").value="";if(!files.length||!SHIPATTACH)return;const a=SHIPATTACH,c=S.contracts.find(x=>x.id===a.ship);if(!c)return;
  const slot=$("ctable").querySelector(`tr.docpanel[data-for="${CSS.escape(c.id)}"] .sd-form`);if(slot)slot.appendChild($("docFormCard"));SHIPATTACH=a;
  const base=files[0].name.replace(/\.[^.]+$/,"").replace(/[_-]+/g," ").trim();
  startDocAdd(files,{ship:c.id,cat:a.cat,month:a.cat==="Salary slip"?nextSlipMonth(c):"",name:a.cat==="Contract letter"?"Contract letter – "+c.vessel:a.cat==="Other"?base+" – "+c.vessel:""});});


/* ======================= folders (any depth) ======================= */
const LAYOUT=Object.assign({docs:"grid",certs:"grid"},lsJSON("sdlLayout",{}));
function syncLayoutBtns(){const v=VIEW==="certs"?"certs":"docs";$("viewToggle").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.l===LAYOUT[v])));}
$("viewToggle").addEventListener("click",e=>{const b=e.target.closest("[data-l]");if(!b)return;const v=VIEW==="certs"?"certs":"docs";LAYOUT[v]=b.dataset.l;lsSet("sdlLayout",JSON.stringify(LAYOUT));syncLayoutBtns();v==="certs"?renderCerts():renderDocs();});
let CUR=lsGet("sdlFolder")||"",FMODE="";
const FL=()=>S.folders||(S.folders=[]),fById=id=>id?FL().find(f=>f.id===id):null;
const kids=pid=>FL().filter(f=>(f.parent||"")===(pid||"")).sort((a,b)=>String(a.name).localeCompare(String(b.name),undefined,{numeric:true}));
function fPath(id){const out=[];let f=fById(id),g=0;while(f&&g++<60){out.unshift(f);f=fById(f.parent);}return out;}
const fPathName=id=>fPath(id).map(f=>f.name).join(" › ")||"Top level";
function descendants(id){const out=new Set([id]);let grew=true;while(grew){grew=false;FL().forEach(f=>{if(out.has(f.parent)&&!out.has(f.id)){out.add(f.id);grew=true;}});}return out;}
function countIn(id){const set=descendants(id);return (S.docs||[]).filter(d=>set.has(d.folder)).length;}
function hashKey(t){let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return (h>>>0).toString(36);}
/* automatic folders get a fixed id from their key, so two devices make the same folder */
function ensureFolder(segs){let parent="";for(const sg of segs){let f=FL().find(x=>x.auto===sg.key);
    if(!f){f={id:"fld-a-"+hashKey(sg.key),name:sg.name,parent,auto:sg.key,u:Date.now()};const dead=(S.deleted||[]).some(t=>t.id===f.id);if(dead){f.id="fld-a-"+hashKey(sg.key)+"-"+uid().slice(0,4);}FL().push(f);}
    parent=f.id;}return parent;}
function autoSegs(d){
  if(d.ship){const c=S.contracts.find(x=>x.id===d.ship);if(c)return [{key:"ships",name:"Ships"},{key:"ship:"+c.id,name:c.vessel+(c.on?" ("+String(c.on).slice(0,4)+")":"")}];}
  const c=d.cert&&(S.certs||[]).find(x=>x.id===d.cert);
  if(c){if(c.kind==="document")return [{key:"identity",name:"Identity"}];if(c.kind==="coc"||c.kind==="endorsement")return [{key:"coc",name:"CoC & Endorsements"}];if(c.kind==="medical")return [{key:"medical",name:"Medical"}];
    if(c.kind==="course"){const g=groupInfo(c);return [{key:"stcw",name:"STCW courses"},{key:"course:"+g.key,name:g.short}];}}
  return ({Passport:[{key:"identity",name:"Identity"}],CDC:[{key:"identity",name:"Identity"}],CoC:[{key:"coc",name:"CoC & Endorsements"}],Endorsement:[{key:"coc",name:"CoC & Endorsements"}],"STCW course":[{key:"stcw",name:"STCW courses"}],
    Medical:[{key:"medical",name:"Medical"}],Visa:[{key:"visas",name:"Visas"}],"Seafarer profile":[{key:"profile",name:"Seafarer profile"}],"Contract letter":[{key:"ships",name:"Ships"}],"Salary slip":[{key:"ships",name:"Ships"}]})[normCat(d.cat)]||null;}
function autoFileAll(){if(S.example)return;let ch=false;(S.docs||[]).forEach(d=>{if(d.folder!==undefined&&!d.fauto)return;const sg=autoSegs(d),fid=sg?ensureFolder(sg):"";if(d.folder!==fid||!d.fauto){d.folder=fid;d.fauto=true;d.u=Date.now();ch=true;}});if(ch)saveLocal();}
function folderOpts(sel,opts){opts=opts||{};const ex=opts.exclude||new Set();let out=opts.auto?`<option value="__auto" ${sel==="__auto"?"selected":""}>Automatic (by type)</option>`:"";out+=`<option value="" ${sel===""?"selected":""}>Top level</option>`;
  const walk=(pid,depth)=>kids(pid).forEach(f=>{if(ex.has(f.id))return;out+=`<option value="${esc(f.id)}" ${f.id===sel?"selected":""}>${"  ".repeat(depth)}${depth?"└ ":""}${esc(f.name)}</option>`;walk(f.id,depth+1);});walk("",0);return out;}
function goFolder(id){CUR=id||"";lsSet("sdlFolder",CUR);$("docQ").value="";FMODE="";$("fForm").hidden=true;$("movePanel").hidden=true;renderDocs();}
$("docCrumbs").addEventListener("click",e=>{const b=e.target.closest("[data-fid]");if(b)goFolder(b.dataset.fid);});
$("fNew").addEventListener("click",()=>{FMODE="new";$("fForm").hidden=false;$("fName").value="";$("fSave").textContent="Create";$("fErr").textContent="";$("fName").focus();});
$("fRename").addEventListener("click",()=>{const f=fById(CUR);if(!f)return;FMODE="rename";$("fForm").hidden=false;$("fName").value=f.name;$("fSave").textContent="Rename";$("fErr").textContent="";$("fName").select();});
$("fCancel").addEventListener("click",()=>{$("fForm").hidden=true;FMODE="";});
$("fForm").addEventListener("submit",e=>{e.preventDefault();const n=$("fName").value.trim().replace(/\s+/g," ");if(!n){$("fErr").textContent="Type a name.";return;}
  const parent=FMODE==="rename"?((fById(CUR)||{}).parent||""):CUR;if(kids(parent).some(f=>f.name.toLowerCase()===n.toLowerCase()&&f.id!==(FMODE==="rename"?CUR:""))){$("fErr").textContent="A folder with this name is already here.";return;}
  if(S.example)leaveExample();
  if(FMODE==="rename"){const f=fById(CUR);f.name=n;f.u=Date.now();toast("Folder renamed.");}else{FL().push({id:"fld-"+uid(),name:n,parent:CUR,auto:"",u:Date.now()});toast(`Folder "${n}" created.`);}
  $("fForm").hidden=true;FMODE="";saveLocal();renderDocs();});
$("fDelete").addEventListener("click",e=>{const f=fById(CUR);if(!f)return;const b=e.currentTarget;
  if(!b.dataset.c){b.dataset.c="1";b.textContent="Tap again: delete folder (files move up)";setTimeout(()=>{delete b.dataset.c;b.textContent="Delete folder";},5000);return;}
  delete b.dataset.c;b.textContent="Delete folder";const now=Date.now(),up=f.parent||"";
  (S.docs||[]).forEach(d=>{if(d.folder===f.id){d.folder=up;d.fauto=false;d.u=now;}});FL().forEach(x=>{if(x.parent===f.id){x.parent=up;x.u=now;}});
  S.folders=FL().filter(x=>x.id!==f.id);(S.deleted=S.deleted||[]).push({id:f.id,u:now});saveLocal();toast(`Folder "${f.name}" deleted. Its files and folders moved up one level.`,5000);goFolder(up);});
/* move files (selection) or the current folder */
let MOVE=null;
function openMove(kind){MOVE=kind;const ex=kind==="folder"?descendants(CUR):new Set(),title=kind==="folder"?`Move folder "${(fById(CUR)||{}).name}" to…`:`Move ${PICKED.size} document${PICKED.size===1?"":"s"} to…`;
  let rows=`<button type="button" data-mv="">📁 Top level</button>`;const walk=(pid,depth)=>kids(pid).forEach(f=>{if(ex.has(f.id))return;rows+=`<button type="button" data-mv="${esc(f.id)}" style="padding-left:${14+depth*18}px">📁 ${esc(f.name)}</button>`;walk(f.id,depth+1);});walk("",0);
  $("movePanel").innerHTML=`<div class="card-h"><h2>${esc(title)}</h2><button type="button" class="btn-ghost btn-sm" data-mvclose>Cancel</button></div><div class="movelist">${rows}</div>`;$("movePanel").hidden=false;$("movePanel").scrollIntoView({behavior:reduced()?"auto":"smooth",block:"nearest"});}
$("docSelMove").addEventListener("click",()=>{if(PICKED.size)openMove("files");});
$("fMoveF").addEventListener("click",()=>{if(CUR)openMove("folder");});
$("movePanel").addEventListener("click",e=>{if(e.target.closest("[data-mvclose]")){$("movePanel").hidden=true;return;}const b=e.target.closest("[data-mv]");if(!b)return;const to=b.dataset.mv,now=Date.now();
  if(MOVE==="folder"){const f=fById(CUR);if(f){f.parent=to;f.u=now;toast(`Moved to ${fPathName(to)}.`);}}
  else{let n=0;PICKED.forEach(id=>{const d=(S.docs||[]).find(x=>x.id===id);if(d){d.folder=to;d.fauto=false;d.u=now;n++;}});PICKED.clear();SELECTING=false;toast(`${n} document${n===1?"":"s"} moved to ${fPathName(to)}.`);}
  $("movePanel").hidden=true;saveLocal();renderDocs();});

/* ---------- compress documents added before compression was stronger ---------- */
async function shrinkAll(btn){
  await refreshLocal();const list=(S.docs||[]).filter(d=>LOCAL.has(d.id)&&!d.cz);if(!list.length){toast("All documents are already compressed.");renderDocs();return;}
  btn.disabled=true;let b0=0,b1=0,changed=0,i=0;const now=Date.now();
  try{for(const d of list){i++;btn.textContent=`Compressing ${i} of ${list.length}…`;
      let plain;try{plain=await blobGet(d.id);}catch(e){continue;}if(!plain)continue;const f=new File([plain],fileName(d),{type:d.type});let nb=null;
      try{if(d.type==="application/pdf"){const c=await compressPdf(f);if(!c.kept)nb=c.blob;d.pages=c.pages;}else{const c=await imgToJpeg(f,IMG_MAX);if(!c.kept&&c.blob.size<f.size*.9)nb=c.blob;}}catch(e){}
      b0+=f.size;
      if(nb){const nid="doc-"+uid();await blobPut(nid,nb);await blobDel(d.id);(S.deleted=S.deleted||[]).push({id:d.id,u:now,n:d.chunks||0});if(THUMBS[d.id])delete THUMBS[d.id];
        d.id=nid;d.size=nb.size;d.chunks=0;d.type=d.type==="application/pdf"?"application/pdf":"image/jpeg";changed++;b1+=nb.size;}else b1+=f.size;
      d.cz=1;d.u=now;}
    saveLocal();render();renderDocs();
    toast(changed?`${changed} document${changed===1?"":"s"} compressed: ${mb(b0)} → ${mb(b1)}. Press Sync to replace the copies in your account.`:"Your documents were already as small as they can be without losing quality.",8000);
  }finally{btn.disabled=false;btn.textContent="Compress my documents";}
}
$("docShrink").addEventListener("click",e=>shrinkAll(e.currentTarget));

/* ---------- link documents you already have ---------- */
function linkCandidates(){return (S.example?[]:(S.docs||[])).filter(d=>!d.cert||!(S.certs||[]).some(c=>c.id===d.cert)).map(d=>({d,c:suggestCert(d.name,d.cat)}));}
function renderLinkBtn(){const l=linkCandidates(),n=l.filter(x=>x.c).length;$("docLinkBtn").hidden=!l.length||!(S.certs||[]).length;$("docLinkBtn").textContent=n?`Link to certificates (${n} suggested)`:"Link to certificates";}
function renderLinkCard(){const l=linkCandidates();
  if(!l.length){$("linkCard").innerHTML=`<div class="card-h"><h2>Link to certificates</h2><button type="button" class="btn-ghost btn-sm" data-lclose>Close</button></div><div class="card-b small muted">All your documents are linked.</div>`;return;}
  $("linkCard").innerHTML=`<div class="card-h"><h2>Link to certificates</h2><button type="button" class="btn-ghost btn-sm" data-lclose>Close</button></div>
   <div class="card-b small muted" style="padding-bottom:6px">Ticked rows have a suggested certificate. Check each one, change it if needed, then tap Link.</div>
   ${l.map(({d,c})=>`<div class="link-row" data-id="${esc(d.id)}"><input type="checkbox" ${c?"checked":""} aria-label="Link ${esc(d.name)}"><div><div class="nm">${esc(d.name)}</div><div class="small muted">${esc(d.cat||"Other")}</div></div><select aria-label="Certificate for ${esc(d.name)}">${docCertOpts(c?c.id:"")}</select></div>`).join("")}
   <div class="card-b actions" style="border-top:1px solid var(--line)"><button type="button" class="btn-primary" data-ldo>Link ticked documents</button><button type="button" class="btn-ghost" data-lclose>Cancel</button></div>`;}
$("docLinkBtn").addEventListener("click",()=>{renderLinkCard();$("linkCard").hidden=false;$("linkCard").scrollIntoView({behavior:reduced()?"auto":"smooth",block:"start"});});
$("linkCard").addEventListener("change",e=>{if(e.target.tagName==="SELECT"){const cb=e.target.closest(".link-row").querySelector("input");cb.checked=!!e.target.value;}});
$("linkCard").addEventListener("click",e=>{if(e.target.closest("[data-lclose]")){$("linkCard").hidden=true;return;}
  if(e.target.closest("[data-ldo]")){let n=0;$("linkCard").querySelectorAll(".link-row").forEach(row=>{const cb=row.querySelector("input"),sel=row.querySelector("select");if(!cb.checked||!sel.value)return;const d=S.docs.find(x=>x.id===row.dataset.id);if(d){d.cert=sel.value;d.u=Date.now();n++;}});
    if(n){saveLocal();render();renderDocs();}$("linkCard").hidden=true;toast(n?`${n} document${n===1?"":"s"} linked. Open Certificates to see them.`:"Nothing was ticked.",5000);}});

/* expiry of the linked certificate, shown on the document card */
function docExp(c){if(!c||!c.expires)return null;const e=dn(c.expires),n=e-TODAY;
  if(n<0)return {k:"expired",t:"Expired "+fmt(e)};if(n<=183)return {k:"soon",t:"Expires "+fmt(e)+" · "+relDays(e)};return {k:"valid",t:"Valid until "+fmt(e)};}
/* choose several documents and share or save them together */
let SELECTING=false;const PICKED=new Set();
function renderSelBar(){const n=PICKED.size,all=(S.docs||[]).length;$("docSelBar").hidden=!all||S.example;$("docSelBar").classList.toggle("on",SELECTING);
  $("docSelToggle").textContent=SELECTING?"Done":"Select several";["docSelAll","docSelShare","docSelSave","docSelMove"].forEach(id=>$(id).hidden=!SELECTING);
  $("docSelShare").disabled=$("docSelSave").disabled=$("docSelMove").disabled=!n;$("docSelShare").textContent=n?`Share ${n}`:"Share";$("docSelSave").textContent=n?`Save ${n}`:"Save";
  const size=[...PICKED].reduce((a,id)=>{const d=S.docs.find(x=>x.id===id);return a+(d?d.size||0:0);},0);
  $("docSelInfo").textContent=SELECTING?(n?`${n} selected · ${mb(size)}`:"Tap documents to select them"):"";}
$("docSelToggle").addEventListener("click",()=>{SELECTING=!SELECTING;PICKED.clear();renderDocs();});
$("docSelAll").addEventListener("click",()=>{const cards=[...$("docList").querySelectorAll(".doc")].map(c=>c.dataset.id).filter(id=>LOCAL.has(id));const allOn=cards.every(id=>PICKED.has(id));cards.forEach(id=>allOn?PICKED.delete(id):PICKED.add(id));renderDocs();});
async function pickedFiles(){const out=[];for(const id of PICKED){const d=S.docs.find(x=>x.id===id);if(!d)continue;try{out.push(await docFile(d));}catch(e){}}
  const seen={};out.forEach((f,i)=>{const k=f.name.toLowerCase();if(seen[k]){const n=++seen[k];out[i]=new File([f],f.name.replace(/(\.[^.]+)$/,` (${n})$1`),{type:f.type});}else seen[k]=1;});return out;}
async function saveFiles(files,fromShare){for(const f of files){const url=URL.createObjectURL(f),a=document.createElement("a");a.href=url;a.download=f.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),8000);await new Promise(r=>setTimeout(r,350));}
  toast(fromShare?`This browser can't share files directly, so ${files.length} file${files.length===1?" was":"s were"} saved. Attach them in WhatsApp or your email.`:`${files.length} file${files.length===1?"":"s"} saved.`,6000);}
$("docSelShare").addEventListener("click",async()=>{const files=await pickedFiles();if(!files.length)return;
  if(navigator.canShare&&navigator.canShare({files})){try{await navigator.share({files,title:files.length+" documents"});}catch(e){if(!(e&&e.name==="AbortError"))saveFiles(files);}return;}
  saveFiles(files,true);});
$("docSelSave").addEventListener("click",async()=>{const files=await pickedFiles();if(files.length)saveFiles(files);});
/* storage used: the cloud copy is about a third bigger than the file itself */
/* the owner account can use the whole free space (kept a little under 1 GB for the ledger and notices); other accounts get a fair share */
const OWNER_SPACE=900*1048576,USER_SPACE=50*1048576;
function docLimit(){const u=fbUser||savedUser();return u&&u.email&&u.email.toLowerCase()===ADMIN_EMAIL?OWNER_SPACE:USER_SPACE;}
function storageInfo(){const docs=S.example?[]:(S.docs||[]),file=docs.reduce((a,d)=>a+(d.size||0),0),cloud=docs.filter(d=>d.chunks).reduce((a,d)=>a+Math.ceil((d.size||0)*4/3)+200*(d.chunks||1),0),pend=docs.filter(d=>!d.chunks).reduce((a,d)=>a+Math.ceil((d.size||0)*4/3),0);return {n:docs.length,file,cloud,pend,used:cloud+pend};}
function renderStorage(){const s=storageInfo(),pct=Math.min(100,s.used/docLimit()*100),col=pct>=90?"var(--bad)":pct>=70?"var(--warn)":"var(--ok)";
  $("storeCard").innerHTML=`<h2 style="margin-bottom:4px">Document storage</h2><p class="small muted">${docLimit()===OWNER_SPACE?"Your account can use the whole free document space.":`Each account can keep up to ${mb(docLimit())} of documents in the cloud, so the free space is shared fairly between all seafarers using the app.`}</p>
   <div class="meter" role="meter" aria-valuemin="0" aria-valuemax="${docLimit()}" aria-valuenow="${s.used}" aria-label="Document storage used"><i style="width:${Math.max(pct,s.used?2:0)}%;background:${col}"></i></div>
   <div class="small"><b>${mb(s.used)}</b> of ${mb(docLimit())} used · ${s.n} document${s.n===1?"":"s"}${s.pend?` · ${mb(s.pend)} waiting to sync`:""}</div>
   ${pct>=90?'<p class="small" style="color:var(--bad);margin-top:6px">Almost full. Delete old or replaced documents to make room.</p>':""}<p class="small muted" style="margin-top:6px">On this device: ${mb(s.file)}. Photos are made smaller when you add them.</p><div style="margin-top:8px"><a class="btn btn-sm" href="#docs">Open Document bank</a></div>`;}


/* ======================= Sheet: every certificate and document in one table ======================= */
const SHCOLS=[["name","Certificate / document","text"],["type","Type","pick"],["group","Course / group","pick"],["number","Number","text"],["issued","Issue date","date"],["expires","Expiry date","date"],["status","Status","pick"],["issuer","Issued by","text"],["folder","Folder","pick"],["scan","Scan","pick"]];
const SH={sort:"",dir:1,f:{},edit:false};
const EDITABLE=new Set(["name","number","issued","expires","issuer"]);
function sheetRows(){
  const rows=[],ex=S.example;if(ex)return rows;
  (S.certs||[]).filter(c=>!c.hidden).forEach(c=>{const g=groupFor(c),st=certStatus(c),sc=scansOf(c);
    rows.push({ref:c,kind:"cert",name:c.name,type:CERT_KIND[c.kind]||"Other",group:(g.label&&g.all&&g.all.length>1)||c.kind==="course"?groupInfo(c).label:"",number:c.number||"",issued:c.issued||"",expires:c.expires||"",status:STLBL[st]||"",issuer:c.issuer||"",folder:sc.length?fPathName(sc[0].folder):"",scan:sc.length?"✓ "+sc.length:"–"});});
  (S.docs||[]).filter(d=>!d.cert&&!["Salary slip","Contract letter","Seafarer profile"].includes(normCat(d.cat))).forEach(d=>{const st=expStatus(d);
    rows.push({ref:d,kind:"doc",name:d.name,type:normCat(d.cat),group:"",number:d.number||"",issued:d.issued||"",expires:d.expires||"",status:d.expires?STLBL[st]:"No expiry date",issuer:d.issuer||"",folder:fPathName(d.folder),scan:"✓"});});
  return rows;
}
const shText=(r,k)=>k==="issued"||k==="expires"?(r[k]?fmt(dn(r[k])):(k==="expires"?"Not available":"")):String(r[k]||"");
function sheetView(){
  let rows=sheetRows();
  SHCOLS.forEach(([k,,t])=>{const v=SH.f[k];if(!v)return;rows=rows.filter(r=>t==="pick"?String(r[k]||"(blank)")===v:shText(r,k).toLowerCase().includes(v.toLowerCase()));});
  if(SH.sort){const k=SH.sort;rows.sort((a,b)=>{const A=k==="issued"||k==="expires"?(a[k]||"9999"):shText(a,k).toLowerCase(),B=k==="issued"||k==="expires"?(b[k]||"9999"):shText(b,k).toLowerCase();return (A<B?-1:A>B?1:0)*SH.dir;});}
  else rows.sort((a,b)=>String(a.type).localeCompare(String(b.type))||String(a.group).localeCompare(String(b.group))||String(a.issued).localeCompare(String(b.issued)));
  return rows;
}
function renderSheet(){
  const all=sheetRows(),rows=sheetView();
  const opts=k=>[...new Set(all.map(r=>String(r[k]||"(blank)")))].sort();
  $("shEdit").setAttribute("aria-pressed",String(SH.edit));$("shEdit").textContent=SH.edit?"✓ Done editing":"✎ Edit cells";
  $("shInfo").textContent=`${rows.length} of ${all.length} rows${Object.values(SH.f).some(Boolean)?" (filtered)":""}. Expiry shows "Not available" when a certificate has none.`+(SH.edit?" Editing: changes save as you leave each cell.":"");
  const head=`<thead><tr>${SHCOLS.map(([k,l])=>`<th data-sort="${k}" title="Sort">${esc(l)} ${SH.sort===k?`<span class="ar">${SH.dir>0?"▲":"▼"}</span>`:""}</th>`).join("")}</tr>
    <tr class="flt">${SHCOLS.map(([k,l,t])=>`<th>${t==="pick"?`<select data-f="${k}" aria-label="Filter ${esc(l)}"><option value="">All</option>${opts(k).map(o=>`<option ${SH.f[k]===o?"selected":""}>${esc(o)}</option>`).join("")}</select>`:`<input data-f="${k}" value="${esc(SH.f[k]||"")}" placeholder="Filter" aria-label="Filter ${esc(l)}">`}</th>`).join("")}</tr></thead>`;
  const body=rows.length?rows.map((r,i)=>`<tr data-i="${i}">${SHCOLS.map(([k])=>{const v=shText(r,k);
      if(SH.edit&&EDITABLE.has(k))return `<td><input data-e="${k}" ${k==="issued"||k==="expires"?'type="date"':""} value="${esc(r[k]||"")}" aria-label="${esc(k)}"></td>`;
      return `<td class="${k==="expires"&&!r.expires?"na":""}" title="${esc(v)}">${k==="status"?`<span class="pill ${{Valid:"NR","Expires soon":"RNOR",Expired:"ROR","Original · valid for life":"NR"}[v]||"UNK"}">${esc(v)}</span>`:esc(v)}</td>`;}).join("")}</tr>`).join(""):`<tr><td colspan="${SHCOLS.length}" class="empty">No rows match these filters.</td></tr>`;
  $("sheet").innerHTML=head+`<tbody>${body}</tbody>`;SHROWS=rows;
}
let SHROWS=[];
$("sheet").addEventListener("click",e=>{const th=e.target.closest("th[data-sort]");if(!th)return;const k=th.dataset.sort;if(SH.sort===k)SH.dir=-SH.dir;else{SH.sort=k;SH.dir=1;}renderSheet();});
$("sheet").addEventListener("change",e=>{const f=e.target.closest("select[data-f]");if(f){SH.f[f.dataset.f]=f.value;renderSheet();return;}
  const inp=e.target.closest("input[data-e]");if(!inp)return;const r=SHROWS[+inp.closest("tr").dataset.i];if(!r)return;const k=inp.dataset.e,v=inp.value.trim();
  if(k==="name"&&!v){inp.value=r.ref.name;toast("The name can't be empty.");return;}
  const o=r.ref;if(k==="expires"&&v&&o.issued&&v<o.issued){inp.value=o.expires||"";toast("Expiry can't be before the issue date.");return;}if(k==="issued"&&v&&o.expires&&o.expires<v){inp.value=o.issued||"";toast("Issue date can't be after the expiry.");return;}
  o[k]=v;o.u=Date.now();r[k]=v;saveLocal();renderCertBadge();});
let shT=null;$("sheet").addEventListener("input",e=>{const f=e.target.closest("input[data-f]");if(!f)return;SH.f[f.dataset.f]=f.value;clearTimeout(shT);shT=setTimeout(()=>{const pos=f.selectionStart,k=f.dataset.f;renderSheet();const n=$("sheet").querySelector(`input[data-f="${k}"]`);if(n){n.focus();try{n.setSelectionRange(pos,pos);}catch(err){}}},250);});
$("shEdit").addEventListener("click",()=>{SH.edit=!SH.edit;if(!SH.edit)render();renderSheet();});
$("shClear").addEventListener("click",()=>{SH.f={};SH.sort="";renderSheet();});
$("shXlsx").addEventListener("click",async e=>{const b=e.currentTarget;b.disabled=true;
  try{if(!window.XLSX)await loadScript("vendor/xlsx.mini.min.js");const rows=sheetView(),X=window.XLSX;
    const aoa=[SHCOLS.map(c=>c[1])].concat(rows.map(r=>SHCOLS.map(([k])=>k==="issued"||k==="expires"?(r[k]?new Date(dn(r[k])*DAY):(k==="expires"?"Not available":"")):String(r[k]||""))));
    const ws=X.utils.aoa_to_sheet(aoa,{cellDates:true,dateNF:"dd-mmm-yyyy"});ws["!cols"]=[{wch:48},{wch:16},{wch:34},{wch:22},{wch:13},{wch:13},{wch:22},{wch:30},{wch:30},{wch:7}];
    ws["!autofilter"]={ref:X.utils.encode_range({s:{r:0,c:0},e:{r:aoa.length-1,c:SHCOLS.length-1}})};ws["!freeze"]={xSplit:1,ySplit:1};
    Object.keys(ws).forEach(a=>{if(a[0]!=="!"&&ws[a].t==="d")ws[a].z="dd-mmm-yyyy";});
    const wb=X.utils.book_new();X.utils.book_append_sheet(wb,ws,"Certificates");const out=X.write(wb,{type:"array",bookType:"xlsx",cellDates:true});
    const name=`Sea-Days-Document-bank-${new Date().toISOString().slice(0,10)}.xlsx`,blob=new Blob([out],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
    const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),8000);toast("Excel file saved: "+name,5000);}
  catch(err){toast(navigator.onLine===false&&!window.XLSX?"The Excel maker needs internet the first time. Connect once and try again.":"Couldn't make the Excel file. Please try again.",5000);}
  finally{b.disabled=false;}});

/* ======================= report for your CA (PDF) ======================= */
function fyDocs(f){const s0=fyStart(f),e0=fyEnd(f);return (S.docs||[]).filter(d=>{if(!d.ship)return false;const c=S.contracts.find(x=>x.id===d.ship);if(!c)return false;
  if(d.cat==="Salary slip"&&/^\d{4}-\d{2}$/.test(d.month||"")){const m=dn(d.month+"-01");return m>=s0&&m<=e0;}return shipDaysIn(c,f)>0;})
  .sort((a,b)=>String(a.cat).localeCompare(String(b.cat))||String(a.month||"").localeCompare(String(b.month||"")));}
async function makeReport(f,asFile){
  try{
    if(!window.jspdf)await loadScript("vendor/jspdf.umd.min.js");
    const {jsPDF}=window.jspdf,doc=new jsPDF({unit:"mm",format:"a4"}),r=C.res[f],W=210,M=16;let y=18;
    const line=(t,size,style,col)=>{doc.setFont("helvetica",style||"normal");doc.setFontSize(size||10);doc.setTextColor(...(col||[20,32,50]));const parts=doc.splitTextToSize(String(t),W-2*M);parts.forEach(p=>{if(y>282){doc.addPage();y=18;}doc.text(p,M,y);y+=size?size*0.45+1.5:6;});};
    const yearLbl=f>=2026?`Tax year ${fyLabel(f)}`:`Financial year ${fyLabel(f)} (assessment year ${f+1}-${String((f+2)%100).padStart(2,"0")})`;
    doc.setFillColor(6,24,42);doc.rect(0,0,W,30,"F");doc.setTextColor(255,255,255);doc.setFont("helvetica","bold");doc.setFontSize(16);doc.text("Residential status summary",M,14);doc.setFont("helvetica","normal");doc.setFontSize(10);doc.text(`${yearLbl} · 1 Apr ${f} to 31 Mar ${f+1}`,M,22);y=40;
    if(S.settings.reportName)line("Seafarer: "+S.settings.reportName,11,"bold");
    const p=fyPassIssues(f),stName={NR:"Non-resident (NRI)",RNOR:"Resident but not ordinarily resident (RNOR)",ROR:"Resident and ordinarily resident (ROR)"}[r.status]||"Not enough data";
    const rows=[["Days in the year",String(r.days)],["Days outside India",String(r.outside)],["Days in India",String(r.india)],["Days outside India needed to stay NRI",`${r.need} (182+ days in India makes you resident)`],["Residential status",stName]];
    doc.setFontSize(10);rows.forEach(([k,v],i)=>{if(i%2===0){doc.setFillColor(237,242,246);doc.rect(M,y-4.5,W-2*M,7,"F");}doc.setFont("helvetica","normal");doc.setTextColor(80,95,110);doc.text(k,M+2,y);doc.setFont("helvetica","bold");doc.setTextColor(20,32,50);doc.text(v,M+92,y);y+=7;});
    y+=3;
    line(p.missing||p.estimated?`Basis: passport dates where entered; ${p.missing?p.missing+" contract(s) without passport dates were counted from CDC dates":""}${p.missing&&p.estimated?"; ":""}${p.estimated?p.estimated+" contract(s) use estimated passport dates":""}.`:"Basis: days outside India counted from passport exit and entry dates.",9,"normal",[80,95,110]);
    const o=S.fy[f]||{};if(o.inc15||o.abroadTax||o.leftEmp)line(`Also noted: ${[o.inc15?"Indian income (excluding foreign income) above Rs 15 lakh":"",o.abroadTax?"tax resident of another country":"",o.leftEmp?"first year leaving India for employment":""].filter(Boolean).join("; ")}.`,9,"normal",[80,95,110]);
    y+=3;line("Contracts in this year",12,"bold");y+=1;
    const cs=S.contracts.filter(c=>shipDaysIn(c,f)).sort((a,b)=>(dn(a.on)||0)-(dn(b.on)||0));
    const cols=[["Vessel / rank",M,46],["CDC sign-on",M+48,28],["CDC sign-off",M+78,28],["Left India",M+108,24],["Arrived India",M+134,24],["Days",M+160,18]];
    doc.setFillColor(6,24,42);doc.rect(M,y-4.5,W-2*M,7,"F");doc.setTextColor(255,255,255);doc.setFont("helvetica","bold");doc.setFontSize(8.5);cols.forEach(([t,x])=>doc.text(t,x+1,y));y+=7;
    doc.setFont("helvetica","normal");
    cs.forEach((c,i)=>{if(y>270){doc.addPage();y=18;}const ch=chainOf(c),est=c.passEst||{};
      const cell=[[c.vessel+(c.imo?" ("+c.imo+")":""),c.rank||""],[fmt(dn(c.on)),ch.prev?"Onboard – promoted":(c.onIndia?"Indian port":"Abroad")+(c.onPort?", "+c.onPort:"")],[c.off?fmt(dn(c.off)):"onboard",c.off?(ch.next?"Onboard – promoted":(c.offIndia?"Indian port":"Abroad")+(c.offPort?", "+c.offPort:"")):""],[ch.prev?"same stay":c.left?fmt(dn(c.left)):"not entered",est.left&&!ch.prev?"estimated":""],[ch.next?"stay continues":c.arr?fmt(dn(c.arr)):"not entered",est.arr&&!ch.next?"estimated":""],[String(shipDaysIn(c,f)),"on ship"]];
      if(i%2===0){doc.setFillColor(237,242,246);doc.rect(M,y-4.2,W-2*M,10,"F");}
      cell.forEach(([a,b],j)=>{const x=cols[j][1]+1,w=cols[j][2]-1;doc.setTextColor(20,32,50);doc.setFontSize(8.5);doc.text(doc.splitTextToSize(a,w)[0],x,y);doc.setTextColor(100,115,130);doc.setFontSize(7.5);if(b)doc.text(doc.splitTextToSize(b,w)[0],x,y+4);});y+=10;});
    if(!cs.length)line("No contracts in this year.",9);
    y+=4;line("How the days are counted",11,"bold");
    line("Days outside India are counted from passport exit and entry dates. For a voyage that starts or ends at an Indian port, the period from CDC sign-on to sign-off is excluded from the stay in India (Rule 126 of the Income-tax Rules, 1962, and Rule 8 of the Income-tax Rules, 2026). An Indian citizen leaving India for employment, or as a member of the crew of an Indian ship, is resident only if in India for 182 days or more in the year.",8.5,"normal",[80,95,110]);
    y+=3;line(`Prepared with Sea Days Ledger by BlueWave Algo on ${fmt(TODAY)}. Figures are calculated from the dates entered by the seafarer; please verify them against the passport and CDC. This summary is not tax advice.`,8,"italic",[110,120,130]);
    const name=`Sea-Days-${fyLabel(f)}-residential-status.pdf`,blob=doc.output("blob"),file=new File([blob],name,{type:"application/pdf"});
    if(asFile)return file;
    if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:`Residential status FY ${fyLabel(f)}`});return;}catch(e){if(e&&e.name==="AbortError")return;}}
    const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);toast("Report saved: "+name,4000);
  }catch(e){toast(navigator.onLine===false&&!window.jspdf?"The report maker needs internet the first time. Connect once and try again.":"Couldn't make the report. Please try again.",5000);}
}
$("fyList").addEventListener("click",async e=>{const b=e.target.closest("[data-report]");if(b)makeReport(+b.dataset.report);
  const y=e.target.closest("[data-fydocs]");if(y){const f=+y.dataset.fydocs;y.disabled=true;const lbl=y.textContent;y.textContent="Preparing…";
    try{const files=await filesOfDocs(fyDocs(f)),rep=await makeReport(f,true);if(rep)files.unshift(rep);await shareFiles(files,`FY ${fyLabel(f)} documents`);}finally{y.disabled=false;y.textContent=lbl;}}});

/* ======================= tooltip ======================= */
const tip=document.createElement("div");tip.id="tip";tip.hidden=true;document.body.appendChild(tip);
document.addEventListener("pointerover",e=>{const t=e.target.closest&&e.target.closest("[data-tip]");if(!t){tip.hidden=true;return;}tip.textContent=t.getAttribute("data-tip");tip.hidden=false;});
document.addEventListener("pointermove",e=>{if(tip.hidden)return;const w=tip.offsetWidth,h=tip.offsetHeight;let x=e.clientX+14,y=e.clientY+14;if(x+w>innerWidth-8)x=e.clientX-w-14;if(y+h>innerHeight-8)y=e.clientY-h-14;tip.style.left=Math.max(8,x)+"px";tip.style.top=Math.max(8,y)+"px";});
document.addEventListener("pointerdown",e=>{if(!(e.target.closest&&e.target.closest("[data-tip]")))tip.hidden=true;});

/* ======================= one-time carry-over from the Claude page ======================= */
function takeCarry(){
  const h=location.hash;if(!h.startsWith("#carry="))return false;
  try{const b64=h.slice(7).replace(/-/g,"+").replace(/_/g,"/");const json=decodeURIComponent(escape(atob(b64)));const o=JSON.parse(json);
    if(o&&Array.isArray(o.contracts)){const n0=S.example?0:S.contracts.length;merge(o);saveLocal();history.replaceState(null,"",location.pathname+"#ships");
      setTimeout(()=>toast(`${Math.max(0,S.contracts.length-n0)} contracts brought over from your Claude page. Sign in and press Sync to save them to your account.`,7000),400);return true;}}catch(e){}
  history.replaceState(null,"",location.pathname+"#dashboard");return false;
}

/* ======================= Ocean Glass: home, top bar, phone tabs, sheets, search ======================= */
const SV=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const ICO={ship:'<path d="M3 15.5h18l-2.5 4.5h-13z"/><path d="M6 15.5V10h12v5.5"/><path d="M10 10V6h4v4"/><path d="M12 3v3"/>',cal:'<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  cert:'<circle cx="12" cy="9" r="5"/><path d="m9 13.5-1.5 7 4.5-2.5 4.5 2.5-1.5-7"/>',docs:'<path d="M3.5 7a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M8 13h8M8 16h5"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',scan:'<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="12" r="3.2"/>',
  sync:'<path d="M20 12a8 8 0 0 1-14.3 4.9M4 12A8 8 0 0 1 18.3 7.1"/><path d="M18.5 3v4.5H14M5.5 21v-4.5H10"/>',report:'<path d="M7 3.5h7l4.5 4.5v12.5h-11.5z"/><path d="M14 3.5V8h4.5M9.5 13h6M9.5 16.5h4"/>',
  spark:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',years:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>',
  upload:'<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',pend:'<path d="M9 11l2 2 4-4"/><rect x="3.5" y="3.5" width="17" height="17" rx="3"/>',
  bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',lock:'<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',plan:'<path d="M4 18l5-5 4 4 7-8"/><path d="M15 9h5v5"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'};
const WD=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"],MONF=["January","February","March","April","May","June","July","August","September","October","November","December"];
function greetName(){const n=String((S.settings&&S.settings.reportName)||"").trim().split(/\s+/)[0];return n?", "+n:"";}
function topbarTitle(){const v=VIEW,now=new Date();
  if(v==="dashboard"){const h=now.getHours(),f=fyOf(TODAY),r=C&&C.res[f];$("tbTitle").textContent=(h<5?"Good night":h<12?"Good morning":h<17?"Good afternoon":"Good evening")+greetName();
    $("tbSub").textContent=`${WD[now.getDay()]}, ${now.getDate()} ${MONF[now.getMonth()]} ${now.getFullYear()} · FY ${fyLabel(f)}${r?", day "+r.elapsed:""}`;}
  else{$("tbTitle").textContent=/^Document bank/.test($("v-"+v).dataset.title||"")?"Document bank":($("v-"+v).dataset.title||"");$("tbSub").textContent="";}}
function syncChip(){const last=+(lsGet("sdlSynced")||0),due=(+S.updatedAt||0)>last,el=$("tbSync");el.classList.toggle("spin",syncing);
  if(syncing){$("tbSyncTxt").textContent="Syncing…";el.className="tb-chip spin";return;}
  if(!last){el.className="tb-chip due";$("tbSyncTxt").textContent="Not synced";return;}
  const d=Math.floor((Date.now()-last)/DAY);el.className="tb-chip "+(due?"due":"ok");$("tbSyncTxt").textContent=due?"Sync due":(d<1?"Synced today":d===1?"Synced yesterday":`Synced ${d} days ago`);}
$("tbSync").addEventListener("click",()=>$("syncBtn").click());
new MutationObserver(syncChip).observe($("syncBtn"),{attributes:true,attributeFilter:["class"]});

/* ---------- home ---------- */
function currentContract(){const now=TODAY,cs=S.contracts.filter(c=>dn(c.on)!=null);
  const cur=cs.find(c=>dn(c.on)<=now&&(!c.off||dn(c.off)>=now));if(cur)return {k:"now",c:cur};
  const next=cs.filter(c=>dn(c.on)>now).sort((a,b)=>dn(a.on)-dn(b.on))[0];if(next)return {k:"next",c:next};
  const last=cs.filter(c=>c.off).sort((a,b)=>dn(b.off)-dn(a.off))[0];return last?{k:"last",c:last}:null;}
function nextExpiry(){const list=[];(S.certs||[]).forEach(c=>{if(!c.expires||c.hidden||!isKeyCert(c))return;const s=certStatus(c);if(s==="replaced"||s==="original")return;list.push({n:c.name,e:dn(c.expires)});});
  (S.docs||[]).forEach(d=>{if(!d.cert&&d.expires)list.push({n:d.name,e:dn(d.expires)});});
  const expired=list.filter(x=>x.e<TODAY),up=list.filter(x=>x.e>=TODAY).sort((a,b)=>a.e-b.e);return {expired,next:up[0]||null};}
function renderHome(){
  const f=fyOf(TODAY),r=C.res[f],out=r?r.outside:0,need=r?r.need:182,st=r?(r.status||"UNK"):"UNK",more=Math.max(0,need-out),todayOut=r&&r.cells&&r.cells[TODAY-r.s]==="o";
  const pct=Math.min(100,Math.round(out/need*100)),C2=2*Math.PI*50;
  const head=!r?"Add your first contract":more>0?`${more} day${more===1?"":"s"} to go`:out-need>0?`${out-need} days to spare`:"Target reached";
  const stTxt={NR:"NRI on track",RNOR:"RNOR this year",ROR:"Resident this year",UNK:"Not enough data"}[st]||st;
  let leave="";if(r){if(!more)leave=`You have <b>${out} days</b> outside India this year. NRI is safe for FY ${fyLabel(f)}.`;
    else if(todayOut){const d=TODAY+more;leave=d<=fyEnd(f)?`Onboard now: you pass ${need} on <b>${fmt(d)}</b> if you stay at sea.`:`Even staying at sea you can't reach ${need} days this year.`;}
    else{const lb=leaveByInfo();leave=lb?lb.text:"";}}
  const sea=r?(r.outToDate!=null?r.outToDate:out):0,ind=r?(r.indiaToDate||0):0,ahead=r?Math.max(0,r.days-r.elapsed):0,tot=r?r.days:365;
  const hero=`<div class="hero2"><div><span class="h-st ${st}"><i></i>${esc(stTxt)}</span><h2>${esc(head)}</h2><p class="sub">FY ${fyLabel(f)} · ${r&&fyPassIssues(f).missing?"some days counted from CDC dates":"counted from passport dates"}</p>
      <div class="h-kv"><div class="g"><b>${out}</b><span>days outside</span></div><div><b>${need}</b><span>needed</span></div><div><b>${r?Math.max(0,181-r.indiaToDate):"—"}</b><span>India days left</span></div></div>
      ${leave?`<div class="h-leave">${SV(ICO.cal)}<span>${leave}</span></div>`:""}</div>
    <div class="h-ring" role="img" aria-label="${out} of ${need} days outside India"><svg viewBox="0 0 120 120"><defs><linearGradient id="hgold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6dc92"/><stop offset="1" stop-color="#c9a045"/></linearGradient></defs>
      <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="11"/><circle id="hArc" cx="60" cy="60" r="50" fill="none" stroke="url(#hgold)" stroke-width="11" stroke-linecap="round" stroke-dasharray="${C2.toFixed(2)}" stroke-dashoffset="${C2.toFixed(2)}" style="transition:stroke-dashoffset 1.2s cubic-bezier(.2,.8,.2,1)"/></svg>
      <div class="c"><div><b>${pct}%</b><span>of ${need} days</span></div></div></div>
    ${r?`<div class="h-bar"><div class="yb"><i style="width:${sea/tot*100}%;background:linear-gradient(90deg,#c9a045,#f3d88f)"></i><i style="width:${ind/tot*100}%;background:#7aa7e6"></i><i style="width:${Math.max(0,out-sea)/tot*100}%;background:repeating-linear-gradient(135deg,rgba(243,216,143,.55) 0 4px,rgba(243,216,143,.2) 4px 8px)"></i></div><div class="h-lg"><span style="--c:#e2bf63">Outside so far ${sea} d</span><span style="--c:#7aa7e6">In India ${ind} d</span>${out>sea?`<span style="--c:rgba(243,216,143,.55)">Planned outside ${out-sea} d</span>`:""}<span style="--c:rgba(255,255,255,.3)">Rest of year ${ahead} d</span></div></div>`:""}</div>`;
  /* smart tips, worked out on this device */
  const tips=[];const ex=nextExpiry();
  if(r&&more>0&&todayOut){const d=TODAY+more;if(d<=fyEnd(f))tips.push(`At your current pace you reach <b>${need} days on ${fmt(d)}</b>, with ${fyEnd(f)-d} days to spare before 31 March.`);}
  else if(r&&!more)tips.push(`You're <b>${out-need} days</b> past the ${need}-day target this year.`);
  if(ex.expired.length)tips.push(`<b>${ex.expired.length} certificate${ex.expired.length>1?"s have":" has"} expired</b>. Plan the refresher before your next contract.`);
  else if(ex.next&&ex.next.e-TODAY<=183)tips.push(`Your <b>${esc(ex.next.n)}</b> expires <b>${relDays(ex.next.e)}</b>. Book it before your next leave ends.`);
  const last=+(lsGet("sdlSynced")||0);if(last&&Date.now()-last>5*DAY)tips.push(`You haven't synced for <b>${Math.floor((Date.now()-last)/DAY)} days</b>. Press Sync when you have internet.`);
  const ins=tips.length?`<div class="card h-ins">${SV(ICO.spark)}<div>${tips.slice(0,2).map(t=>`<p>${t}</p>`).join("")}</div></div>`:"";
  /* tiles */
  const total=S.contracts.reduce((a,c)=>a+shipDaysIn(c,null),0),cc=currentContract();let ct="";
  if(cc&&cc.k==="now"){const on=dn(cc.c.on),off=cc.c.off?dn(cc.c.off):null,day=TODAY-on+1,len=off?off-on+1:null;
    ct=`<a class="h-tile c-blue" href="#ships"><span class="lab">${SV(ICO.ship)}${esc(cc.c.vessel)}</span><b>Day ${day}</b>${len?`<div class="mbar"><i style="width:${Math.min(100,day/len*100)}%"></i></div>`:""}<small>${len?`of ${len}`:"onboard"}${cc.c.rank?" · "+esc(cc.c.rank):""}</small></a>`;}
  else if(cc&&cc.k==="next")ct=`<a class="h-tile c-blue" href="#ships"><span class="lab">${SV(ICO.ship)}Next contract</span><b>${dn(cc.c.on)-TODAY} days</b><small>${esc(cc.c.vessel)} · from ${fmt(dn(cc.c.on))}</small></a>`;
  else if(cc)ct=`<a class="h-tile c-blue" href="#ships"><span class="lab">${SV(ICO.ship)}Home since</span><b>${TODAY-dn(cc.c.off)} days</b><small>${esc(cc.c.vessel)} · off ${fmt(dn(cc.c.off))}</small></a>`;
  else ct=`<a class="h-tile c-blue" href="#ships"><span class="lab">${SV(ICO.ship)}Contracts</span><b>None yet</b><small>Add your first contract</small></a>`;
  const et=ex.expired.length?`<a class="h-tile bad c-coral" href="#certs"><span class="lab">${SV(ICO.cert)}Certificates</span><b>${ex.expired.length} expired</b><small>${ex.next?`Next: ${esc(ex.next.n)} ${relDays(ex.next.e)}`:"Renew them before sailing"}</small></a>`
    :ex.next?`<a class="h-tile ${ex.next.e-TODAY<=183?"warn c-amber":"ok c-green"}" href="#certs"><span class="lab">${SV(ICO.cert)}Next expiry</span><b>${ex.next.e-TODAY} days</b><small>${esc(ex.next.n)} · ${fmt(ex.next.e)}</small></a>`
    :`<a class="h-tile c-amber" href="#certs"><span class="lab">${SV(ICO.cert)}Certificates</span><b>${(S.certs||[]).length}</b><small>Upload your profile to fill them in</small></a>`;
  const docs=S.example?[]:(S.docs||[]),wait=docs.filter(d=>!d.chunks).length;
  const tiles=`<div class="h-tiles"><a class="h-tile c-aqua" href="#ships"><span class="lab">${SV(ICO.ship)}Total sea time</span><b>${yrs(total)} yrs</b><small>${nf(total)} days · ${S.contracts.length} contract${S.contracts.length===1?"":"s"}</small></a>${ct}${et}
    <a class="h-tile c-violet" href="#docs"><span class="lab">${SV(ICO.docs)}Document bank</span><b>${docs.length} file${docs.length===1?"":"s"}</b><small>${savedUser()?(wait?`${wait} waiting to sync`:"All in your account"):"On this device"}</small></a></div>`;
  const acts=`<div class="h-acts"><button type="button" class="h-act a-gold" data-h="add"><span>${SV(ICO.plus)}</span>Add contract</button><button type="button" class="h-act a-teal" data-h="scan"><span>${SV(ICO.scan)}</span>Scan document</button><button type="button" class="h-act a-blue" data-h="sync"><span>${SV(ICO.sync)}</span>Sync</button><button type="button" class="h-act a-violet" data-h="report" data-f="${f}"><span>${SV(ICO.report)}</span>CA report</button></div>`;
  const fys=C.order.filter(y=>C.res[y].india!=null).slice(-6);
  const years=fys.length?`<div class="h-h"><h2>Your years</h2><a href="#years">All years</a></div><div class="h-years">${fys.map(y=>{const q=C.res[y],o=q.inData?q.outside:q.days-q.india,now=y===f,cl=now?"p-now":{NR:"NR",RNOR:"RNOR",ROR:"ROR"}[q.status]||"UNK";
    return `<a class="h-yr ${now?"now":"y-"+q.status}" href="#years"><span class="y">FY ${fyLabel(y)}</span><b>${o} d</b><span class="pill ${now?"":q.status}" ${now?'style="background:var(--goldsoft);color:var(--gold)"':""}>${now?(q.status==="NR"?"On track":"This year"):q.status}</span><div class="mbar"><i style="width:${Math.min(100,o/q.need*100)}%"></i></div></a>`;}).join("")}</div>`:"";
  $("homeMain").innerHTML=hero+ins+tiles+`<div class="h-h"><h2>Quick actions</h2></div>`+acts+years;
  requestAnimationFrame(()=>setTimeout(()=>{const a=$("hArc");if(a)a.style.strokeDashoffset=String(C2*(1-pct/100));},60));
  const ys=document.querySelector(".h-years");if(ys)ys.scrollLeft=ys.scrollWidth;
  renderHomeNews();topbarTitle();syncChip();
}
$("homeMain").addEventListener("click",e=>{const b=e.target.closest("[data-h]");if(!b)return;const k=b.dataset.h;
  if(k==="add"){location.hash="#ships";setTimeout(()=>openForm(null),60);}
  if(k==="scan"){show("docs");history.replaceState(null,"","#docs");$("docFile").click();}
  if(k==="sync")$("syncBtn").click();
  if(k==="report")makeReport(+b.dataset.f);});
const SECL={maritime:"SEA",india:"IND",markets:"MKT",tech:"TECH"};
function renderHomeNews(){const el=$("homeNews");if(!el)return;const items=(typeof NEWS!=="undefined"&&NEWS.items)||[];
  if(!items.length){el.innerHTML=`<h2>Latest news</h2><p class="small muted">Press Sync while online to load maritime, India, market and tech news.</p>`;return;}
  const seen=+(lsGet("sdlNewsSeen")||0),nn=items.filter(n=>(+n.addedAt||0)>seen).length,top=items.slice().sort((a,b)=>(+b.ts||0)-(+a.ts||0)).slice(0,4),m=NEWS.market;
  const mv=(k,x)=>x?`<span><b>${k}</b> ${x.v!=null?(x.approx?"≈ ":"")+Number(x.v).toLocaleString("en-IN",{maximumFractionDigits:2}):""} ${(x.pct||x.ch)?`<span style="color:${(x.pct||x.ch)>0?"var(--ok)":"var(--bad)"};font-weight:700">${(x.pct||x.ch)>0?"▲":"▼"} ${x.pct!=null?Math.abs(x.pct)+"%":Math.abs(x.ch)+" pts"}</span>`:""}</span>`:"";
  el.innerHTML=`<h2>Latest news <small>${nn?nn+" new":""}</small></h2>${m&&(m.sensex||m.nifty)?`<div class="hn-mk"><span>Market close</span>${mv("Sensex",m.sensex)}${mv("Nifty",m.nifty)}</div>`:""}
    ${top.map(n=>`<a class="hn" href="#news" data-sec="${esc(secOf(n))}"><span class="sec">${SECL[secOf(n)]||"NEWS"}</span><b>${esc(n.title)}${n.price?`<span class="price">${esc(n.price)}</span>`:""}</b><small>${esc(n.source||"")} · ${esc(relDate(n.date))}</small></a>`).join("")}`;}
$("homeNews").addEventListener("click",e=>{const a=e.target.closest("[data-sec]");if(a){newsSec=a.dataset.sec;lsSet("sdlNewsSec",newsSec);newsTopic="All";}});

/* ---------- day / night switch ---------- */
function dnSync(){const t=document.documentElement.getAttribute("data-theme")||(mq.matches?"dark":"light"),dark=t==="dark";$("dnToggle").setAttribute("aria-checked",String(dark));$("dnIc").innerHTML=dark?ICO.moon:ICO.sun;
  const m=document.querySelector('meta[name="theme-color"]');if(m)m.content=dark?"#1a3563":"#f3efe5";}
$("dnToggle").addEventListener("click",()=>{const cur=document.documentElement.getAttribute("data-theme")||(mq.matches?"dark":"light");lsSet("sdlTheme",cur==="dark"?"light":"dark");applyTheme();dnSync();});
new MutationObserver(dnSync).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});

/* ---------- phone tabs, + button and sheets ---------- */
function tabSync(){const v=VIEW,k=v==="dashboard"?"dashboard":v==="ships"?"ships":BANK.includes(v)?"bank":v==="news"?"news":"more";
  $("tabbar").querySelectorAll("[data-tab]").forEach(a=>{if(a.dataset.tab===k)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");});
  const b=id=>{const x=$(id);return x&&!x.hidden?(+x.textContent||0):0;};
  const set=(id,n)=>{$(id).hidden=!n;$(id).textContent=n>99?"99+":n;};
  set("tabDocs",b("bankBadge"));set("tabNews",b("newsBadge"));set("tabMore",b("cdBadge")+b("noticeBadge"));}
new MutationObserver(tabSync).observe(document.querySelector(".nav"),{subtree:true,attributes:true,childList:true,characterData:true});
function openSheet(title,html){$("bsheetTitle").textContent=title;$("bsheetBody").innerHTML=html;$("bsheet").hidden=false;$("bsheetBg").hidden=false;const f=$("bsheet").querySelector("a,button");if(f)f.focus({preventScroll:true});}
function closeSheet(){$("bsheet").hidden=true;$("bsheetBg").hidden=true;}
$("bsheetBg").addEventListener("click",closeSheet);
const shIt=(href,ic,l,badge,act)=>`<${href?`a href="${href}"`:`button type="button" data-sa="${act}"`} class="sh-it">${SV(ICO[ic])}${l}${badge?`<b class="tbadge">${badge}</b>`:""}</${href?"a":"button"}>`;
$("moreBtn").addEventListener("click",()=>{const b=id=>{const x=$(id);return x&&!x.hidden?x.textContent:"";};
  openSheet("More",`<div class="sh-grid">${shIt("#years","years","Year results")}${shIt("#complete","pend","Pending details",b("cdBadge"))}${shIt("#upload","upload","Upload profile")}${shIt("#notices","bell","Notices",b("noticeBadge"))}${shIt("#account","user","Account & settings")}${shIt("#help","help","How it works")}${shIt("#about","info","About us")}${shIt("","plan","Plan next contract",0,"plan")}${shIt("","lock","Lock now",0,"lock")}</div>
    <div class="sh-row"><button type="button" class="btn-primary" data-sa="sync">${SV(ICO.sync).replace("<svg",'<svg style="width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.2"')} Sync now</button></div><p class="small muted" style="text-align:center;margin-top:10px">${esc($("railVer").textContent)}</p>`);});
$("fab").addEventListener("click",()=>openSheet("Add",`<div class="sh-grid">${shIt("","plus","Contract",0,"add")}${shIt("","scan","Scan or photo",0,"scan")}${shIt("","cert","Certificate scan",0,"cert")}${shIt("","upload","Seafarer profile",0,"profile")}${shIt("","plan","Plan a contract",0,"plan")}${shIt("","report","CA report",0,"report")}</div>`));
$("bsheet").addEventListener("click",e=>{const a=e.target.closest("a,[data-sa]");if(!a)return;closeSheet();const k=a.dataset&&a.dataset.sa;if(!k)return;
  if(k==="sync")$("syncBtn").click();if(k==="lock")lockNow();
  if(k==="add"){location.hash="#ships";setTimeout(()=>openForm(null),60);}
  if(k==="scan"){show("docs");history.replaceState(null,"","#docs");$("docFile").click();}
  if(k==="cert"){location.hash="#certs";}if(k==="profile"){location.hash="#upload";}
  if(k==="report")makeReport(fyOf(TODAY));
  if(k==="plan"){location.hash="#dashboard";setTimeout(()=>{$("planner").scrollIntoView({behavior:reduced()?"auto":"smooth",block:"start"});$("pLeft").focus({preventScroll:true});},120);}});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){if(!$("bsheet").hidden)closeSheet();if(!$("search").hidden)closeSearch();}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"&&!document.body.classList.contains("locked")){e.preventDefault();openSearch();}});

/* ---------- one search for everything ---------- */
let SIDX=[];
function buildIndex(){SIDX=[];
  S.contracts.forEach(c=>SIDX.push({g:"Sea service",k:"SHIP",t:c.vessel,s:[c.rank,c.company,c.on?fmt(dn(c.on))+" → "+(c.off?fmt(dn(c.off)):"onboard"):""].filter(Boolean).join(" · "),q:[c.vessel,c.imo,c.rank,c.company,c.type].join(" "),go:()=>{location.hash="#ships";setTimeout(()=>openForm(c),60);}}));
  C.order.forEach(f=>{const r=C.res[f];if(r.india==null)return;SIDX.push({g:"Years",k:"FY",t:"FY "+fyLabel(f),s:`${r.inData?r.outside:r.days-r.india} days outside · ${r.status}`,q:"fy "+fyLabel(f)+" "+f+" "+(f+1),go:()=>{location.hash="#years";}});});
  (S.certs||[]).filter(c=>!c.hidden).forEach(c=>SIDX.push({g:"Certificates",k:"CERT",t:c.name,s:[c.number,c.expires?"expires "+fmt(dn(c.expires)):""].filter(Boolean).join(" · "),q:[c.name,c.number,c.issuer].join(" "),go:()=>{location.hash="#certs";setTimeout(()=>{$("certQ").value=c.name;renderCerts();},60);}}));
  (S.example?[]:(S.docs||[])).forEach(d=>SIDX.push({g:"Documents",k:"DOC",t:d.name,s:[d.cat,typeof fPathName==="function"?fPathName(d.folder):""].filter(Boolean).join(" · "),q:[d.name,d.cat,d.notes,d.number].join(" "),go:()=>{location.hash="#docs";setTimeout(()=>openDoc(d),80);}}));
  ((typeof NEWS!=="undefined"&&NEWS.items)||[]).forEach(n=>SIDX.push({g:"News",k:SECL[secOf(n)]||"NEWS",t:n.title,s:[n.source,relDate(n.date)].filter(Boolean).join(" · "),q:n.title+" "+(n.points||[]).join(" "),go:()=>{newsSec=secOf(n);lsSet("sdlNewsSec",newsSec);newsTopic="All";location.hash="#news";setTimeout(()=>{$("newsSearch").value=n.title.slice(0,40);renderNews();},80);}}));}
function openSearch(){buildIndex();$("search").hidden=false;$("searchQ").value="";$("searchRes").innerHTML="";setTimeout(()=>$("searchQ").focus(),30);}
function closeSearch(){$("search").hidden=true;}
let SRES=[];
$("searchQ").addEventListener("input",()=>{const q=$("searchQ").value.trim().toLowerCase();if(!q){$("searchRes").innerHTML="";return;}
  const words=q.split(/\s+/);SRES=SIDX.filter(x=>{const t=(x.t+" "+x.q+" "+x.s).toLowerCase();return words.every(w=>t.includes(w));});
  const groups=["Sea service","Years","Certificates","Documents","News"];let html="",i=0;
  groups.forEach(g=>{const l=SRES.filter(x=>x.g===g).slice(0,g==="News"?8:12);if(!l.length)return;html+=`<div class="sr-g">${g}</div>`+l.map(x=>`<button type="button" class="sr" data-i="${SRES.indexOf(x)}"><span class="k">${esc(x.k)}</span><span><b>${esc(x.t)}</b><small>${esc(x.s||"")}</small></span></button>`).join("");});
  $("searchRes").innerHTML=html||`<div class="sr-none">Nothing found for "${esc(q)}".</div>`;});
$("searchQ").addEventListener("keydown",e=>{if(e.key==="Enter"){const f=$("searchRes").querySelector(".sr");if(f)f.click();}});
$("searchRes").addEventListener("click",e=>{const b=e.target.closest(".sr");if(!b)return;const x=SRES[+b.dataset.i];closeSearch();if(x)x.go();});
$("searchBtn").addEventListener("click",openSearch);$("searchClose").addEventListener("click",closeSearch);
$("search").addEventListener("click",e=>{if(e.target===$("search"))closeSearch();});
setInterval(()=>{if(UNLOCKED)syncChip();},60000);

/* ======================= privacy: lock screen and encryption ======================= */
/* One random master key encrypts the ledger and every document. It is stored only in wrapped (encrypted) form:
   by the passphrase and by the recovery key in the account (so a new device can be set up), and by the PIN
   (or Face ID / fingerprint, where the browser supports it) on each device. Nothing readable leaves the device. */
const PRIVATE=true;
const TE=new TextEncoder(),TD=new TextDecoder(),rnd=n=>crypto.getRandomValues(new Uint8Array(n));
const ITER_P=600000,ITER_R=300000,ITER_PIN=400000,PRF_SALT=TE.encode("sea-days-ledger/unlock/v1");
let MK=null,MKraw=null,VAULT=lsJSON("sdlVault",null),DEV=lsJSON("sdlDevLock",null)||{},UNLOCKED=false;
async function kdf(secret,salt,iter){const base=await crypto.subtle.importKey("raw",TE.encode(secret),"PBKDF2",false,["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations:iter,hash:"SHA-256"},base,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);}
async function aesEnc(key,data){const iv=rnd(12),ct=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv},key,data)),o=new Uint8Array(12+ct.length);o.set(iv);o.set(ct,12);return o;}
async function aesDec(key,data){data=new Uint8Array(data);return new Uint8Array(await crypto.subtle.decrypt({name:"AES-GCM",iv:data.slice(0,12)},key,data.slice(12)));}
async function setMK(raw){MKraw=new Uint8Array(raw);MK=await crypto.subtle.importKey("raw",MKraw,"AES-GCM",false,["encrypt","decrypt"]);}
async function wrapMK(secret,iter){const salt=rnd(16);return {s:b64(salt),i:iter,w:b64(await aesEnc(await kdf(secret,salt,iter),MKraw))};}
async function unwrapMK(secret,w){return aesDec(await kdf(secret,unb64(w.s),w.i),unb64(w.w));}
const encJSON=async o=>b64(await aesEnc(MK,TE.encode(JSON.stringify(o)))),decJSON=async t=>JSON.parse(TD.decode(await aesDec(MK,unb64(t))));
const saveVault=()=>lsSet("sdlVault",JSON.stringify(VAULT)),saveDev=()=>lsSet("sdlDevLock",JSON.stringify(DEV));
const B32="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function newRecovery(){let bits=0,val=0,out="";for(const x of rnd(20)){val=((val<<8)|x)&0xffff;bits+=8;while(bits>=5){out+=B32[(val>>>(bits-5))&31];bits-=5;}}return out.match(/.{4}/g).join("-");}
const rkNorm=t=>String(t||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
const looksLikeRK=t=>rkNorm(t).length===32&&/^[A-HJ-NP-Z2-9]+$/.test(rkNorm(t));

/* ---------- Face ID / fingerprint (only where the key itself can be protected by it) ---------- */
async function bioAvailable(){try{return !!(window.PublicKeyCredential&&PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable&&await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());}catch(e){return false;}}
async function bioSecret(rawId){const a=await navigator.credentials.get({publicKey:{challenge:rnd(32),allowCredentials:[{type:"public-key",id:rawId}],userVerification:"required",timeout:60000,extensions:{prf:{eval:{first:PRF_SALT}}}}});
  const e=a.getClientExtensionResults&&a.getClientExtensionResults(),o=e&&e.prf&&e.prf.results&&e.prf.results.first;if(!o)throw Object.assign(new Error("noprf"),{code:"noprf"});
  return crypto.subtle.importKey("raw",await crypto.subtle.digest("SHA-256",o),"AES-GCM",false,["encrypt","decrypt"]);}
async function bioEnable(){
  const u=savedUser()||{},cred=await navigator.credentials.create({publicKey:{rp:{name:"Sea Days Ledger"},user:{id:rnd(16),name:u.email||"Sea Days Ledger",displayName:"Sea Days Ledger"},challenge:rnd(32),
    pubKeyCredParams:[{type:"public-key",alg:-7},{type:"public-key",alg:-257}],authenticatorSelection:{authenticatorAttachment:"platform",userVerification:"required",residentKey:"required"},timeout:60000,extensions:{prf:{eval:{first:PRF_SALT}}}}});
  const ext=cred.getClientExtensionResults&&cred.getClientExtensionResults();if(!ext||!ext.prf||ext.prf.enabled===false)throw Object.assign(new Error("noprf"),{code:"noprf"});
  let key;const o=ext.prf.results&&ext.prf.results.first;
  if(o)key=await crypto.subtle.importKey("raw",await crypto.subtle.digest("SHA-256",o),"AES-GCM",false,["encrypt","decrypt"]);else key=await bioSecret(cred.rawId);
  DEV.bio={id:b64(cred.rawId),w:b64(await aesEnc(key,MKraw))};saveDev();}
async function bioUnlock(){const key=await bioSecret(unb64(DEV.bio.id));await setMK(await aesDec(key,unb64(DEV.bio.w)));}
const bioMsg=e=>e&&e.code==="noprf"?"Face ID / fingerprint unlock isn't supported in this browser yet. Your PIN works as normal.":e&&e.name==="NotAllowedError"?"Face ID / fingerprint was cancelled.":"Face ID / fingerprint didn't work. Use your PIN.";

/* ---------- lock screen ---------- */
const LB=()=>$("lockBody");
function lockView(title,html,focus){$("lockTitle").textContent=title;LB().innerHTML=html;const f=focus&&LB().querySelector(focus);if(f)setTimeout(()=>f.focus(),60);}
function lockErr(m){const e=LB().querySelector(".err");if(e)e.textContent=m||"";}
function busy(btn,on,label){if(!btn)return;btn.disabled=on;if(on){btn.dataset.l=btn.textContent;btn.textContent=label||"Please wait…";}else if(btn.dataset.l)btn.textContent=btn.dataset.l;}
const dots=(n,of)=>`<div class="steps-dots" aria-hidden="true">${Array.from({length:of},(_,i)=>`<i class="${i<n?"on":""}"></i>`).join("")}</div>`;
const pinOk=p=>/^\d{6,12}$/.test(p);
function lockStart(){
  if(VAULT&&DEV.pin)return showUnlock();
  if(VAULT)return showPassUnlock("");
  return showFirst();
}
/* first time on this device: sign in with the owner account, then set up or restore the lock */
async function showFirst(msg){
  if(!navigator.onLine){lockView("Connect to the internet",`<p class="muted">This app is private. The first time on a new device you need to sign in, so connect to the internet once.</p><span class="err">${esc(msg||"")}</span><div class="lbtns"><button type="button" class="btn-primary" id="lkRetry">Try again</button></div>`,"#lkRetry");
    $("lkRetry").onclick=()=>showFirst();return;}
  lockView("Checking…",`<p class="muted">One moment.</p>`);
  let f;try{f=await fbReady();}catch(e){lockView("Can't reach the server",`<p class="muted">Check your connection and try again.</p><div class="lbtns"><button type="button" class="btn-primary" id="lkRetry">Try again</button></div>`,"#lkRetry");$("lkRetry").onclick=()=>showFirst();return;}
  const u=f.auth.currentUser;if(u)return ownerGate(f,u);
  lockView("Private app",`<p class="muted">Sign in with the owner account to open Sea Days Ledger on this device.</p>
    <form id="lkIn" novalidate><label class="f"><span>Email</span><input id="lkEm" type="email" autocomplete="username" inputmode="email"></label>
    <label class="f"><span>Password</span><input id="lkPw" type="password" autocomplete="current-password"></label><span class="err">${esc(msg||"")}</span>
    <div class="lbtns"><button type="submit" class="btn-primary">Sign in</button><button type="button" class="linky" id="lkReset">Forgot password?</button></div></form>`,"#lkEm");
  $("lkReset").onclick=async()=>{const em=$("lkEm").value.trim();if(!em){lockErr("Enter your email first.");return;}try{await f.auth.sendPasswordResetEmail(em);lockErr("Password reset email sent.");}catch(e){lockErr(authMsg(e));}};
  $("lkIn").onsubmit=async e=>{e.preventDefault();const b=e.submitter||$("lkIn").querySelector("button[type=submit]");busy(b,true,"Signing in…");
    try{const cr=await f.auth.signInWithEmailAndPassword($("lkEm").value.trim(),$("lkPw").value);fbUser=cr.user;rememberUser(cr.user);await ownerGate(f,cr.user);}catch(err){busy(b,false);lockErr(authMsg(err));}};
}
async function ownerGate(f,u){
  try{await u.reload();}catch(e){}u=f.auth.currentUser||u;
  if(String(u.email||"").toLowerCase()!==ADMIN_EMAIL){lockView("This app is private",`<p class="muted">${esc(u.email||"This account")} can't open this app.</p><div class="lbtns"><button type="button" class="btn-primary" id="lkOut">Sign out</button></div>`);
    $("lkOut").onclick=async()=>{try{await f.auth.signOut();}catch(e){}rememberUser(null);showFirst();};return;}
  if(!u.emailVerified){lockView("Verify your email",`<p class="muted">Open the link we emailed to ${esc(u.email)}, then tap Continue.</p><span class="err"></span><div class="lbtns"><button type="button" class="btn-primary" id="lkGo">Continue</button><button type="button" class="ghost" id="lkSend">Send the link again</button></div>`);
    $("lkGo").onclick=()=>ownerGate(f,f.auth.currentUser);$("lkSend").onclick=async()=>{try{await u.sendEmailVerification();lockErr("Link sent.");}catch(e){lockErr(authMsg(e));}};return;}
  lockView("Checking your account…",`<p class="muted">One moment.</p>`);
  let cd={};try{const sn=await f.db.collection("users").doc(u.uid).get({source:"server"});cd=sn.exists?sn.data():{};}catch(e){lockView("Can't reach your account",`<p class="muted">Check your connection and try again.</p><div class="lbtns"><button type="button" class="btn-primary" id="lkRetry">Try again</button></div>`,"#lkRetry");$("lkRetry").onclick=()=>ownerGate(f,u);return;}
  if(cd.vault)showRestore(f,u,cd);else showSetup(f,u,cd);
}
/* set up: passphrase → recovery key → PIN → Face ID */
function showSetup(f,u,cd){
  lockView("Set up your lock",`${dots(1,4)}<p class="muted">Choose a <b>passphrase</b>. It protects your data and documents, and you'll need it once on each new device. Use at least 10 characters, for example three or four words you'll remember.</p>
    <form id="lkP" novalidate><label class="f"><span>Passphrase</span><input id="lkP1" type="password" autocomplete="new-password"></label><label class="f"><span>Type it again</span><input id="lkP2" type="password" autocomplete="new-password"></label>
    <label class="chk"><input type="checkbox" id="lkShow"> <span>Show passphrase</span></label><span class="err"></span><div class="lbtns"><button type="submit" class="btn-primary">Next</button></div></form>`,"#lkP1");
  $("lkShow").onchange=()=>["lkP1","lkP2"].forEach(i=>$(i).type=$("lkShow").checked?"text":"password");
  $("lkP").onsubmit=async e=>{e.preventDefault();const p=$("lkP1").value;
    if(p.length<10){lockErr("Use at least 10 characters.");return;}if(p!==$("lkP2").value){lockErr("The two passphrases don't match.");return;}if(/^\d+$/.test(p)){lockErr("Use words, not only numbers.");return;}
    const b=e.submitter;busy(b,true,"Creating your key…");
    await setMK(rnd(32));const rk=newRecovery();VAULT={v:1,p:await wrapMK(p,ITER_P),r:await wrapMK(rkNorm(rk),ITER_R),u:Date.now()};showRecovery(rk,()=>showNewPin(()=>finishSetup(f,u,cd),2,4));};
}
function showRecovery(rk,next,inApp){
  const html=`${inApp?"":dots(2,4)}<p class="muted">This is your <b>recovery key</b>. If you forget your passphrase, it's the only way to open your documents. Write it down or save it, and keep it somewhere safe at home, not on this device only.</p>
    <div class="rk" id="lkRK">${rk}</div><div class="row2" style="margin-bottom:10px"><button type="button" class="ghost" id="lkCopy">Copy</button><button type="button" class="ghost" id="lkSave">Save as file</button></div>
    <label class="chk"><input type="checkbox" id="lkOk"> <span>I've saved my recovery key somewhere safe.</span></label><span class="err"></span><div class="lbtns"><button type="button" class="btn-primary" id="lkNext">${inApp?"Done":"Next"}</button></div>`;
  return {html,bind:()=>{
    $("lkCopy").onclick=async()=>{try{await navigator.clipboard.writeText(rk);$("lkCopy").textContent="Copied";}catch(e){$("lkCopy").textContent="Select and copy it";}};
    $("lkSave").onclick=()=>{const t=`Sea Days Ledger - recovery key\n\n${rk}\n\nKeep this somewhere safe. With it, anyone who can sign in to your account could open your documents.\nCreated ${new Date().toDateString()}\n`;const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([t],{type:"text/plain"}));a.download="Sea-Days-Ledger-recovery-key.txt";document.body.appendChild(a);a.click();a.remove();};
    $("lkNext").onclick=()=>{if(!$("lkOk").checked){lockErr("Tick the box once you've saved it.");return;}next();};}};
}
const _showRecovery=showRecovery;
showRecovery=function(rk,next,inApp){const v=_showRecovery(rk,next,inApp);if(inApp)return v;lockView("Save your recovery key",v.html,"#lkCopy");v.bind();};
function showNewPin(next,step,of,msg){
  lockView("Choose a PIN for this device",`${step?dots(step+1,of):""}<p class="muted">You'll use this PIN to unlock the app on this device. Use 6 to 12 digits, not your bank PIN.</p>
    <form id="lkN" novalidate><label class="f"><span>New PIN</span><input id="lkN1" class="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="12"></label><label class="f"><span>Type it again</span><input id="lkN2" class="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="12"></label>
    <span class="err">${esc(msg||"")}</span><div class="lbtns"><button type="submit" class="btn-primary">Next</button></div></form>`,"#lkN1");
  $("lkN").onsubmit=async e=>{e.preventDefault();const p=$("lkN1").value;if(!pinOk(p)){lockErr("Use 6 to 12 digits.");return;}if(/^(\d)\1+$/.test(p)||"0123456789012".includes(p)||"9876543210987".includes(p)){lockErr("That PIN is too easy to guess.");return;}if(p!==$("lkN2").value){lockErr("The two PINs don't match.");return;}
    busy(e.submitter,true,"Saving…");DEV={pin:await wrapMK(p,ITER_PIN),fails:0};saveDev();await offerBio(next);};
}
async function offerBio(next){
  if(!(await bioAvailable()))return next();
  lockView("Use Face ID or fingerprint?",`<p class="muted">Unlock with Face ID, Touch ID, fingerprint or Windows Hello instead of typing your PIN. Your PIN still works.</p><span class="err"></span><div class="lbtns"><button type="button" class="btn-primary" id="lkBio">Turn on</button><button type="button" class="ghost" id="lkSkip">Not now</button></div>`);
  $("lkSkip").onclick=()=>next();
  $("lkBio").onclick=async()=>{busy($("lkBio"),true,"Waiting…");try{await bioEnable();next();}catch(e){busy($("lkBio"),false);lockErr(bioMsg(e));$("lkBio").hidden=e&&e.code==="noprf";$("lkSkip").textContent="Continue";}};
}
async function loadLedgerLocal(){
  const t=lsGet("sdlLedgerEnc");if(t){try{return await decJSON(t);}catch(e){}}
  return loadLocal(); /* an older version kept it readable; it is encrypted below and the readable copy removed */
}
async function finishSetup(f,u,cd){
  lockView("Encrypting your data…",`<p class="muted">Please keep the app open.</p>`);
  const local=await loadLedgerLocal();if(local)adopt(local);else S=JSON.parse(JSON.stringify(EXAMPLE));
  if(cd.ledger){try{merge(JSON.parse(cd.ledger));}catch(e){}}
  await migrateDocs();saveVault();if(!S.example)S.updatedAt=Date.now();await storeLedger(JSON.stringify(snapshot()));
  try{await f.db.collection("users").doc(u.uid).set({enc:await encJSON(snapshot()),vault:VAULT,updatedAt:S.updatedAt||Date.now(),email:u.email||""});}catch(e){}
  enterApp("Your lock is set up. Press Sync to replace the copies in your account with encrypted ones.");
}
/* new device: the account already has a lock */
function showRestore(f,u,cd,useRK){
  lockView("Unlock on this device",`${dots(1,3)}<p class="muted">${useRK?"Enter your recovery key.":"Enter the passphrase you chose when you set up the lock."}</p>
    <form id="lkR" novalidate><label class="f"><span>${useRK?"Recovery key":"Passphrase"}</span><input id="lkR1" type="password" autocomplete="${useRK?"off":"current-password"}" ${useRK?'style="text-transform:uppercase;font-family:var(--f-mono)"':""}></label><span class="err"></span>
    <div class="lbtns"><button type="submit" class="btn-primary">Unlock</button><button type="button" class="linky" id="lkAlt">${useRK?"Use passphrase instead":"Forgot passphrase? Use recovery key"}</button></div></form>`,"#lkR1");
  $("lkAlt").onclick=()=>showRestore(f,u,cd,!useRK);
  $("lkR").onsubmit=async e=>{e.preventDefault();const v=$("lkR1").value;if(!v){lockErr("Enter it first.");return;}busy(e.submitter,true,"Checking…");
    try{await setMK(useRK?await unwrapMK(rkNorm(v),cd.vault.r):await unwrapMK(v,cd.vault.p));}catch(err){busy(e.submitter,false);lockErr(useRK?"That recovery key isn't right.":"That passphrase isn't right.");return;}
    VAULT=cd.vault;showNewPin(()=>finishRestore(cd,useRK),1,3);};
}
async function finishRestore(cd,usedRK){try{await _finishRestore(cd,usedRK);}catch(e){lockView("Something went wrong",`<p class="muted">${esc(String(e&&e.message||e))}</p><div class="lbtns"><button type="button" class="btn-primary" onclick="location.reload()">Try again</button></div>`);}}
async function _finishRestore(cd,usedRK){
  lockView("Opening your data…",`<p class="muted">Please keep the app open.</p>`);
  const local=await loadLedgerLocal();if(local)adopt(local);else S=JSON.parse(JSON.stringify(EXAMPLE));
  if(cd.enc){try{merge(await decJSON(cd.enc));}catch(e){}}if(cd.ledger){try{merge(JSON.parse(cd.ledger));}catch(e){}}
  try{await migrateDocs();}catch(e){}saveVault();await storeLedger(JSON.stringify(snapshot()));
  enterApp(usedRK?"Unlocked with your recovery key. Set a new passphrase under Account → Security.":"Unlocked. Press Sync to bring your documents to this device.");
}
/* every day: PIN or Face ID */
function showUnlock(msg){
  const wait=Math.max(0,(DEV.until||0)-Date.now());
  lockView("Locked",`<form id="lkU" novalidate><label class="f"><span>PIN</span><input id="lkPin" class="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="12" ${wait?"disabled":""}></label>
    <span class="err">${esc(msg||"")}</span><div class="lbtns"><button type="submit" class="btn-primary" ${wait?"disabled":""}>Unlock</button>${DEV.bio?'<button type="button" class="ghost" id="lkBioU">Use Face ID / fingerprint</button>':""}
    <button type="button" class="linky" id="lkForgot">Forgot PIN? Use passphrase or recovery key</button><button type="button" class="linky" id="lkErase">Erase this device</button></div></form>`,wait?null:"#lkPin");
  if(wait){const t=setInterval(()=>{const w=Math.ceil(((DEV.until||0)-Date.now())/1000);if(w<=0){clearInterval(t);showUnlock();}else lockErr(`Too many wrong PINs. Try again in ${w} s.`);},500);}
  $("lkForgot").onclick=()=>showPassUnlock("");$("lkErase").onclick=()=>showErase(()=>showUnlock());
  if($("lkBioU"))$("lkBioU").onclick=async()=>{try{await bioUnlock();DEV.fails=0;DEV.until=0;saveDev();await openApp();}catch(e){lockErr(bioMsg(e));}};
  $("lkPin").addEventListener("input",()=>{if($("lkPin").value.length>=12)$("lkU").requestSubmit();});
  $("lkU").onsubmit=async e=>{e.preventDefault();const p=$("lkPin").value;if(!p)return;const b=$("lkU").querySelector("button[type=submit]");busy(b,true,"Checking…");
    try{await setMK(await unwrapMK(p,DEV.pin));DEV.fails=0;DEV.until=0;saveDev();await openApp();}
    catch(err){DEV.fails=(DEV.fails||0)+1;
      if(DEV.fails>=10){delete DEV.pin;delete DEV.bio;DEV.fails=0;saveDev();return showPassUnlock("Too many wrong PINs. Unlock with your passphrase or recovery key, then choose a new PIN.");}
      if(DEV.fails>=5)DEV.until=Date.now()+30000*Math.pow(2,DEV.fails-5);saveDev();showUnlock(DEV.fails>=5?"":`Wrong PIN. ${10-DEV.fails} tries left before the PIN is turned off.`);}};
}
function showPassUnlock(msg,useRK){
  lockView(useRK?"Use your recovery key":"Use your passphrase",`<form id="lkPP" novalidate><label class="f"><span>${useRK?"Recovery key":"Passphrase"}</span><input id="lkPP1" type="password" autocomplete="off" ${useRK?'style="text-transform:uppercase;font-family:var(--f-mono)"':""}></label><span class="err">${esc(msg||"")}</span>
    <div class="lbtns"><button type="submit" class="btn-primary">Unlock</button><button type="button" class="linky" id="lkAlt">${useRK?"Use passphrase instead":"Use recovery key instead"}</button>${DEV.pin?'<button type="button" class="linky" id="lkBack">Back to PIN</button>':""}<button type="button" class="linky" id="lkErase">Erase this device</button></div></form>`,"#lkPP1");
  $("lkAlt").onclick=()=>showPassUnlock("",!useRK);if($("lkBack"))$("lkBack").onclick=()=>showUnlock();$("lkErase").onclick=()=>showErase(()=>showPassUnlock("",useRK));
  $("lkPP").onsubmit=async e=>{e.preventDefault();const v=$("lkPP1").value;if(!v)return;busy(e.submitter,true,"Checking…");
    try{await setMK(useRK?await unwrapMK(rkNorm(v),VAULT.r):await unwrapMK(v,VAULT.p));}catch(err){busy(e.submitter,false);lockErr(useRK?"That recovery key isn't right.":"That passphrase isn't right.");return;}
    showNewPin(()=>openApp(useRK?"Unlocked with your recovery key. Set a new passphrase under Account → Security.":""));};
}
function showErase(back){
  lockView("Erase this device?",`<p class="muted">This removes your data, documents, PIN and sign-in from this device only. The encrypted copy in your account stays, so after signing in again with your passphrase you get back everything you had synced.</p><p class="muted">Anything you haven't synced from this device will be lost.</p><span class="err"></span>
    <div class="lbtns"><button type="button" class="btn-primary" id="lkEr" style="background:#c0392b;border-color:#c0392b">Erase this device</button><button type="button" class="ghost" id="lkNo">Cancel</button></div>`,"#lkNo");
  $("lkNo").onclick=back;$("lkEr").onclick=()=>eraseDevice();
}
async function eraseDevice(){
  try{if(fb)await fb.auth.signOut();}catch(e){}
  try{Object.keys(localStorage).filter(k=>/^(sdl|seaDays)/.test(k)&&k!=="sdlTheme").forEach(k=>localStorage.removeItem(k));}catch(e){}
  const del=n=>new Promise(r=>{try{const q=indexedDB.deleteDatabase(n);q.onsuccess=q.onerror=q.onblocked=()=>r();}catch(e){r();}});
  try{if(idbP)(await idbP).close();}catch(e){}await del("sdl-docs");await del("firebaseLocalStorageDb");
  try{sessionStorage.clear();}catch(e){}location.replace(location.pathname);
}
async function openApp(msg){
  lockView("Opening…",`<p class="muted">One moment.</p>`);
  const local=await loadLedgerLocal();if(local)adopt(local);else S=JSON.parse(JSON.stringify(EXAMPLE));
  if(!lsGet("sdlLedgerEnc")&&local)await storeLedger(JSON.stringify(snapshot()));
  await migrateDocs();enterApp(msg);
}
function enterApp(msg){UNLOCKED=true;document.body.classList.remove("locked");$("lock").setAttribute("aria-hidden","true");LB().innerHTML="";boot();if(msg)setTimeout(()=>toast(msg,7000),300);}

/* ---------- lock again: button, away from the app, idle ---------- */
let lastAct=Date.now(),hiddenAt=0;const lockMin=()=>+(lsGet("sdlLockMin")||3);
["pointerdown","keydown","touchstart","wheel"].forEach(ev=>addEventListener(ev,()=>{lastAct=Date.now();},{passive:true,capture:true}));
document.addEventListener("visibilitychange",()=>{if(!UNLOCKED)return;if(document.hidden)hiddenAt=Date.now();else{if(hiddenAt&&Date.now()-hiddenAt>lockMin()*60000)lockNow();hiddenAt=0;lastAct=Date.now();}});
setInterval(()=>{if(UNLOCKED&&!syncing&&!document.hidden&&Date.now()-lastAct>Math.max(5,lockMin())*60000)lockNow();},15000);
async function lockNow(){if(!UNLOCKED)return;UNLOCKED=false;try{await saveQ;}catch(e){}MK=null;MKraw=null;document.body.classList.add("locked");location.reload();}
$("lockBtn").addEventListener("click",lockNow);

/* ---------- Account → Security ---------- */
let secOpen="";
function renderSecurity(){
  const el=$("secCard");if(!el)return;const bio=!!DEV.bio;
  const form=(k,inner)=>secOpen===k?`<form class="sec-form" data-sf="${k}" novalidate>${inner}<div class="actions"><button type="submit" class="btn-primary btn-sm">Save</button><button type="button" class="btn-ghost btn-sm" data-scancel>Cancel</button><span class="err" id="sfErr"></span></div></form>`:"";
  const pw=(id,l,ac)=>`<label class="f"><span>${l}</span><input id="${id}" type="password" autocomplete="${ac||"off"}"></label>`;
  const pn=(id,l)=>`<label class="f"><span>${l}</span><input id="${id}" type="password" inputmode="numeric" maxlength="12" autocomplete="off"></label>`;
  el.innerHTML=`<h2 style="margin-bottom:4px">Security</h2><p class="small muted" style="margin-bottom:6px">Your ledger and documents are encrypted with your own key, on this device and in your account. Only your passphrase, recovery key, or this device's PIN${bio?" or Face ID / fingerprint":""} can open them.</p>
   <div class="sec-row"><div><b>Lock now</b><div class="small muted">Locks the app until you enter your PIN.</div></div><button type="button" class="btn-sm" data-s="lock">Lock now</button></div>
   <div class="sec-row"><div><b>Auto-lock</b><div class="small muted">Locks when you leave the app for this long (and after 5 minutes without use).</div></div><select id="secLockMin" class="btn-sm">${[1,3,5,10].map(m=>`<option value="${m}" ${lockMin()===m?"selected":""}>After ${m} min</option>`).join("")}</select></div>
   <div class="sec-row"><div><b>PIN</b><div class="small muted">Used on this device only.</div></div><button type="button" class="btn-sm" data-s="pin">Change PIN</button></div>${form("pin",pw("sfCur","Current passphrase","current-password")+pn("sfN1","New PIN (6–12 digits)")+pn("sfN2","Type it again"))}
   <div class="sec-row"><div><b>Face ID / fingerprint</b><div class="small muted">${bio?"On for this device.":"Off on this device."}</div></div><button type="button" class="btn-sm" data-s="bio">${bio?"Turn off":"Turn on"}</button></div>
   <div class="sec-row"><div><b>Passphrase</b><div class="small muted">Needed once on each new device. Press Sync after changing it.</div></div><button type="button" class="btn-sm" data-s="pass">Change passphrase</button></div>${form("pass",pw("sfCur","Current passphrase or recovery key","current-password")+pw("sfP1","New passphrase (10+ characters)","new-password")+pw("sfP2","Type it again","new-password"))}
   <div class="sec-row"><div><b>Recovery key</b><div class="small muted">Lost it? Make a new one; the old one stops working after Sync.</div></div><button type="button" class="btn-sm" data-s="rk">New recovery key</button></div>${form("rk",pw("sfCur","Current passphrase","current-password"))}
   <div class="sec-row"><div><b>Device storage</b> ${STORE.persisted===true?'<span class="pill NR">✓ Protected</span>':STORE.persisted===false?'<span class="pill ROR">Not protected</span>':'<span class="pill">Unknown</span>'}<div class="small muted">${STORE.persisted===true?"The browser keeps the app's data on this device.":STORE.persisted===false?(STORE.priv?"Private window: everything is erased when it closes.":"The browser may erase the app's data on this device."):"This browser doesn't say whether it keeps the data."}</div></div><button type="button" class="btn-sm" data-s="store">${STORE.persisted===false?"How to fix":"Help"}</button></div>
   <div class="sec-row"><div><b>Erase this device</b><div class="small muted">Removes everything from this device. Your encrypted copy in your account stays.</div></div><button type="button" class="btn-sm btn-danger" data-s="erase">Erase…</button></div>
   <div id="secRK"></div>`;
}
async function checkCur(v){try{return !!await unwrapMK(v,VAULT.p);}catch(e){}try{return looksLikeRK(v)&&!!await unwrapMK(rkNorm(v),VAULT.r);}catch(e){}return false;}
$("secCard").addEventListener("change",e=>{if(e.target.id==="secLockMin"){lsSet("sdlLockMin",e.target.value);toast("Auto-lock updated.");}});
$("secCard").addEventListener("click",async e=>{
  if(e.target.closest("[data-scancel]")){secOpen="";renderSecurity();return;}
  const b=e.target.closest("[data-s]");if(!b)return;const k=b.dataset.s;
  if(k==="lock")return lockNow();
  if(k==="store")return storageHelp();
  if(k==="erase"){if(b.dataset.c){await saveQ;return eraseDevice();}b.dataset.c="1";b.textContent="Tap again to erase";setTimeout(()=>{if(b.isConnected){delete b.dataset.c;b.textContent="Erase…";}},5000);return;}
  if(k==="bio"){if(DEV.bio){delete DEV.bio;saveDev();renderSecurity();toast("Face ID / fingerprint turned off on this device.");return;}
    if(!(await bioAvailable())){toast("This device or browser doesn't offer Face ID / fingerprint unlock.",5000);return;}
    try{await bioEnable();renderSecurity();toast("Face ID / fingerprint turned on.");}catch(err){toast(bioMsg(err),6000);}return;}
  secOpen=secOpen===k?"":k;renderSecurity();const i=$("secCard").querySelector("input");if(i)i.focus();
});
$("secCard").addEventListener("submit",async e=>{e.preventDefault();const k=e.target.dataset.sf,err=m=>$("sfErr").textContent=m,btn=e.target.querySelector("button[type=submit]");
  busy(btn,true,"Checking…");const ok=await checkCur($("sfCur").value);busy(btn,false);if(!ok){err("That passphrase isn't right.");return;}
  if(k==="pin"){const p=$("sfN1").value;if(!pinOk(p)){err("Use 6 to 12 digits.");return;}if(p!==$("sfN2").value){err("The two PINs don't match.");return;}
    busy(btn,true,"Saving…");DEV.pin=await wrapMK(p,ITER_PIN);DEV.fails=0;saveDev();secOpen="";renderSecurity();toast("PIN changed.");return;}
  if(k==="pass"){const p=$("sfP1").value;if(p.length<10){err("Use at least 10 characters.");return;}if(p!==$("sfP2").value){err("The two passphrases don't match.");return;}
    busy(btn,true,"Saving…");VAULT=Object.assign({},VAULT,{p:await wrapMK(p,ITER_P),u:Date.now()});saveVault();S.updatedAt=Date.now();await storeLedger(JSON.stringify(snapshot()));updateSyncUI();secOpen="";renderSecurity();toast("Passphrase changed. Press Sync so your account uses it too.",6000);return;}
  if(k==="rk"){busy(btn,true,"Saving…");const rk=newRecovery();VAULT=Object.assign({},VAULT,{r:await wrapMK(rkNorm(rk),ITER_R),u:Date.now()});saveVault();S.updatedAt=Date.now();await storeLedger(JSON.stringify(snapshot()));updateSyncUI();secOpen="";renderSecurity();
    const v=_showRecovery(rk,()=>{$("secRK").innerHTML="";toast("Press Sync so the new recovery key works for your account.",6000);},true);$("secRK").innerHTML=`<div class="lock" style="position:static;background:none;padding:10px 0"><div class="lock-card" style="max-width:none"><h3 style="color:#fff;margin:0 0 8px">Your new recovery key</h3>${v.html}</div></div>`;v.bind();}
});

/* ======================= device storage: keep data, warn before it can be lost ======================= */
const STORE={persisted:null,priv:false};
async function checkStorage(){
  try{const ns=navigator.storage;if(!ns||!ns.persisted)return;
    let p=await ns.persisted();if(!p&&ns.persist){try{p=await ns.persist();}catch(e){}}
    STORE.persisted=!!p;
    if(!p&&ns.estimate){try{const q=(await ns.estimate()).quota||0;STORE.priv=q>0&&q<200*1024*1024;}catch(e){}}
    if(p)lsDel("sdlStoreAck");
  }catch(e){}
  renderAlerts();renderSecurity();
}
function storageHelp(){
  const st=STORE.persisted===true?'<p class="small"><b>This device is protected.</b> If the app still asks you to sign in again, a browser setting or cleaner app is erasing it. Check the steps below.</p>':"";
  openSheet("Keep the app signed in on this device",`${st}
   <p class="small muted">The app saves your sign-in, lock and PIN in the browser. If the browser erases them, you have to sign in, enter your passphrase and set your PIN again. Synced data is safe in your account; unsynced changes are lost.</p>
   <ol class="small" style="padding-left:18px;line-height:1.6">
   <li><b>Edge:</b> Settings → Privacy, search and services → <i>Choose what to clear every time you close the browser</i> → turn off <i>Cookies and other site data</i>, or add <code>bluewavealgo.github.io</code> to <i>Don't clear</i>.</li>
   <li><b>Chrome:</b> Settings → Privacy and security → Site settings → <i>On-device site data</i> → turn off <i>Delete data sites have saved… when you close all windows</i>, or add <code>bluewavealgo.github.io</code> to <i>Allowed to save data</i>.</li>
   <li><b>Don't use InPrivate / Incognito.</b> Open the app from its installed icon (Start menu or taskbar).</li>
   <li><b>Cleaner apps</b> (CCleaner, antivirus browser cleanup): exclude this browser's cookies or this site.</li>
   <li><b>Same browser and profile</b> every time. Each browser keeps its own copy.</li>
   <li><b>Free disk space.</b> A nearly full drive makes browsers erase website data.</li></ol>
   <p class="small muted">Until it's fixed: press <b>Sync</b> before you close the app.</p>
   <div class="actions"><button type="button" class="btn-primary btn-sm" data-st="check">Check again</button>${STORE.persisted===false?'<button type="button" class="btn-ghost btn-sm" data-st="ack">Hide the warning</button>':""}</div>`);
}
document.addEventListener("click",async e=>{
  const a=e.target.closest('a[href="#storage-help"]');if(a){e.preventDefault();storageHelp();return;}
  const b=e.target.closest("[data-st]");if(!b)return;
  if(b.dataset.st==="ack"){lsSet("sdlStoreAck","1");closeSheet();renderAlerts();toast("Warning hidden. You can find it again in Account & settings → Security.");return;}
  await checkStorage();closeSheet();toast(STORE.persisted?"Storage is protected on this device.":"Still not protected on this browser. Follow the steps for your browser.",5000);
});
/* closing the app with changes that aren't synced: the browser asks first */
addEventListener("beforeunload",e=>{if(window.sdlReloading||!UNLOCKED||S.example)return;if((+S.updatedAt||0)>+(lsGet("sdlSynced")||0)){e.preventDefault();e.returnValue="";}});

/* ======================= start ======================= */
S=JSON.parse(JSON.stringify(EXAMPLE)); /* placeholder until unlocked; nothing is shown before then */
applyTheme();
if(APP_V){const t="Version "+APP_V.slice(0,8)+"."+APP_V.slice(8);if($("appVer"))$("appVer").textContent="App "+t;if($("railVer"))$("railVer").textContent=t;}
if(/[?&]v=/.test(location.search))history.replaceState(null,"",location.pathname+location.hash);
function boot(){checkStorage();pgRestore();dnSync();loadNews();takeCarry();syncSegs();render();renderAccount();renderUploadState();planDefaults();renderSecurity();show(location.hash.slice(1)||"dashboard");}
lockStart();
})();
