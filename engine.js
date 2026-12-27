/* Chunk Reading Studio v2 · 엔진: 데이터 로딩, 저장, 간격 반복, 음성 재생. 외부 라이브러리·CDN 없음. */
(() => {
'use strict';
const VER='2.2';
const CRS=window.CRS={ver:VER};

/* ---------- 데이터: 필요한 묶음만 읽기 ---------- */
const lessons={}, waiting={}; let SEARCH=null, DICT=null;
const D=CRS.data={cat:null,byId:{},order:[],full:lessons,stageOf:{}};
CRS.catalog=c=>{D.cat=c;D.order=c.lessons.map(l=>l.i);for(const l of c.lessons)D.byId[l.i]=l;
  D.path=[];c.stages.forEach((s,a)=>s.u.forEach((u,b)=>u[2].forEach(i=>{D.stageOf[i]=[a,b];D.path.push(i)})))};
CRS.pack=(k,x)=>Object.assign(lessons,x);
CRS.search=x=>{SEARCH=x};
CRS.dict=x=>{DICT=x};
function loadFile(name){
  if(waiting[name])return waiting[name];
  return waiting[name]=new Promise((ok,no)=>{
    const inl=document.getElementById('d-'+name);
    if(inl){try{const v=JSON.parse(inl.textContent);name==='catalog'?CRS.catalog(v):name==='search'?CRS.search(v):name==='dict'?CRS.dict(v):name==='audio'?CRS.audioMap(v):CRS.pack(name,v);inl.remove();ok()}catch(e){no(e)}return}
    const s=document.createElement('script');s.src=`data/${name}.js?v=${VER}`;
    s.onload=()=>{s.remove();ok()};s.onerror=()=>{s.remove();delete waiting[name];no(new Error('load '+name))};document.head.appendChild(s)});
}
D.load=loadFile;
D.lesson=async i=>{if(!lessons[i])await loadFile(D.byId[i].p);return lessons[i]};
D.search=async()=>{if(!SEARCH)await loadFile('search');return SEARCH};
D.dict=async()=>{if(!DICT)await loadFile('dict');return DICT};
D.packs=()=>[...new Set(D.cat.lessons.map(l=>l.p))];

/* 낱말 원형 찾기 (규칙 변화만, 불규칙은 사전에 직접 수록) */
D.lookup=(dict,raw)=>{
  const w=raw.toLowerCase().replace(/’/g,"'").replace(/^[^a-z]+|[^a-z]+$/g,'');if(!w)return null;
  const c=[w],p=(a,b)=>{if(w.endsWith(a)&&w.length>a.length+1)c.push(w.slice(0,-a.length)+b)};
  p("'s",'');p("n't",'');p('s','');p('es','');p('ies','y');p('ied','y');p('ed','');p('ed','e');p('ing','');p('ing','e');p('est','');p('er','');p('r','');p('ly','');p('ily','y');
  const m=w.match(/^(.*?)([a-z])\2(ed|ing|er|est)$/);if(m)c.push(m[1]+m[2]);
  for(const x of c)if(Object.prototype.hasOwnProperty.call(dict,x))return{word:w,base:x,ko:dict[x]};
  return{word:w,base:w,ko:''};
};

/* ---------- 저장: v1.x와 같은 저장 키를 써서 기존 기록을 그대로 이어받음 ---------- */
const STORE='chunk-reading-studio-v1';
const DEF={theme:'auto',font:21,fontKo:17,line:1.6,enFont:'atkinson',bold:false,translation:true,chunkView:'list',slash:true,speed:0.9,voice:'',voiceKo:'',
  listenKorean:false,autoScroll:true,listenUnit:'chunks',repeat:1,gap:0,wake:true,rec:true,recSpeed:1,recKorean:true,minutes:15,reviewMax:40,frontKo:true};
const OBJ=['progress','saved','known','notes','quizHistory','daily','favorites','wordKnown','srs','min','acts','myWords','train'];
const S=CRS.state={};
const num=(v,a,b,d)=>{v=Number(v);return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d};
function adopt(raw){
  for(const k in S)delete S[k];
  Object.assign(S,raw&&typeof raw==='object'?raw:{});
  for(const k of OBJ)if(!S[k]||typeof S[k]!=='object'||Array.isArray(S[k]))S[k]={};
  const old=S.settings&&typeof S.settings==='object'?S.settings:{};
  const first=!S.v2;S.settings=Object.assign({},DEF,old);const s=S.settings;
  if(first){ // v1 기본값을 쓰던 기기는 더 읽기 편한 새 기본값으로, 직접 바꾼 값은 유지
    if(!old.font||old.font===19)s.font=DEF.font;if(old.line===1.86||!old.line)s.line=DEF.line;if(!old.theme||old.theme==='light')s.theme='auto';S.v2=1;
  }
  s.font=num(s.font,5,50,DEF.font);s.fontKo=num(s.fontKo,5,50,DEF.fontKo);s.line=num(s.line,.1,5,DEF.line);s.speed=num(s.speed,.5,2.5,.9);
  s.repeat=num(s.repeat,1,5,1);s.gap=num(s.gap,0,2,0);s.recSpeed=num(s.recSpeed,.6,2,1);
  if(typeof S.recent!=='string')S.recent='';
  for(const k in S.saved)if(S.saved[k]&&!S.srs['s:'+k])S.srs['s:'+k]={d:day(),i:0,e:2.3,r:0};
}
let dirty=0,failNoted=false;
const flush=()=>{if(!dirty)return;clearTimeout(dirty);dirty=0;try{localStorage.setItem(STORE,JSON.stringify(S))}catch{if(!failNoted){failNoted=true;CRS.toast?.('이 브라우저에 기록을 저장할 수 없습니다. 설정에서 백업 파일을 내려받아 주세요.')}}};
CRS.save=()=>{if(!dirty)dirty=setTimeout(flush,350)};CRS.flush=flush;
addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
addEventListener('storage',e=>{if(e.key===STORE&&e.newValue&&!dirty){try{adopt(JSON.parse(e.newValue));CRS.onExternal?.()}catch{}}});
CRS.DEF=DEF;CRS.adopt=adopt;

const dateKey=(t=Date.now())=>{const d=new Date(t);return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const day=(t=Date.now())=>{const d=new Date(t);return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)};
CRS.dateKey=dateKey;CRS.day=day;
CRS.act=(kind,n=1)=>{const k=dateKey(),a=S.acts[k]=S.acts[k]||{};a[kind]=(a[kind]||0)+n;CRS.save()};
CRS.studied=k=>(S.min[k]||0)>=60||!!S.acts[k]||!!S.daily[k];
CRS.streak=()=>{let n=0,t=Date.now();if(!CRS.studied(dateKey(t)))t-=864e5;while(CRS.studied(dateKey(t))&&n<5000){n++;t-=864e5}return n};

/* ---------- 간격 반복 (SM-2 계열의 단순형) ---------- */
CRS.srs={
  next(c,g){ // g: 0 다시, 1 어려움, 2 알맞음, 3 쉬움
    let{i=0,e=2.3,r=0,l=0}=c||{};
    if(g===0)return{i:0,e:Math.max(1.3,e-.2),r:0,l:l+(r>0?1:0)};
    if(g===1)return{i:r===0?1:Math.max(1,Math.round(i*1.2)),e:Math.max(1.3,e-.15),r:r+1,l};
    if(g===2)return{i:r===0?1:r===1?3:Math.max(i+1,Math.round(i*e)),e,r:r+1,l};
    return{i:r===0?3:r===1?6:Math.max(i+2,Math.round(i*e*1.3)),e:Math.min(3,e+.1),r:r+1,l};
  },
  grade(k,g){const n=this.next(S.srs[k],g);n.i=Math.min(365,n.i);n.d=day()+n.i;S.srs[k]=n;CRS.act('review');return n},
  add(k){if(!S.srs[k])S.srs[k]={d:day(),i:0,e:2.3,r:0};CRS.save()},
  remove(k){delete S.srs[k];CRS.save()},
  due(){const t=day();return Object.keys(S.srs).filter(k=>S.srs[k].d<=t&&valid(k)).sort((a,b)=>S.srs[a].d-S.srs[b].d||S.srs[a].i-S.srs[b].i)},
  all(){return Object.keys(S.srs).filter(valid)}
};
function valid(k){const[t,a,b]=k.split(':');if(t==='m')return!!S.myWords[k.slice(2)];if(t==='p')return!!D.cat.patterns[a]?.[1][b];const l=D.byId[a];return!!l&&Number(b)<(t==='s'?l.s:l.v)}
adopt((()=>{try{return JSON.parse(localStorage.getItem(STORE)||'{}')}catch{return{}}})());

/* ---------- 음성 ---------- */
const synth='speechSynthesis'in window?speechSynthesis:null;let voices=[];
const strip=s=>String(s||'').replace(/\*+/g,'').replace(/[①②③④⑤]/g,'').replace(/\s+\/\s+/g,', ').replace(/…/g,', ').trim();
const rank=v=>{const n=v.name;return(/natural|neural|online|premium|enhanced/i.test(n)?0:/google|siri|samantha|ava|allison|daniel|유나|yuna/i.test(n)?1:3)+(v.lang==='en-US'||v.lang==='ko-KR'?0:.5)};
function refresh(){voices=synth?synth.getVoices()||[]:[]}
refresh();synth?.addEventListener?.('voiceschanged',()=>{refresh();CRS.onVoices?.()});
CRS.voices=l=>voices.filter(v=>(v.lang||'').toLowerCase().replace('_','-').startsWith(l)).sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name));
const pick=l=>{const id=l==='ko'?S.settings.voiceKo:S.settings.voice;return voices.find(v=>v.voiceURI===id)||CRS.voices(l)[0]};
// 15초를 넘는 발화는 일부 브라우저가 끝을 알려 주지 않으므로 구두점 가까이에서 나눔
function split(t,max=110){const w=t.split(/\s+/),o=[];let b='';for(const x of w){if(b&&(b.length+x.length+1>max||(b.length>max*.55&&/[,;:.!?]$/.test(b)))){o.push(b);b=''}b+=(b?' ':'')+x}if(b)o.push(b);return o}

const P=CRS.player={on:false,paused:false,ids:[],li:0,mode:'c',u:0,total:0,scope:'',label:'',cur:null,sleepAt:0,sleepEnd:false};
let token=0,timers=[],unitsKey='',units=[],steps=[],si=0,retry=0,bad=0,lock=null;
const later=(f,ms)=>{const t=setTimeout(()=>{timers=timers.filter(x=>x!==t);f()},ms);timers.push(t)};
const clear=()=>{timers.forEach(clearTimeout);timers=[];clearInterval(P.dog);P.dog=0};
const notify=()=>CRS.onPlayer?.(P);
async function wake(on){try{if(on&&S.settings.wake&&'wakeLock'in navigator){if(!lock){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>{lock=null})}}else if(!on&&lock){await lock.release();lock=null}}catch{}}

/* ---------- MP3 음성: '이어듣기 MP3' 폴더가 index.html 옆에 있으면 문장 듣기에 사용 ----------
   파일 하나를 그대로 이어 재생하므로 화면이 꺼져도 계속됩니다. 없으면 기기 음성으로 재생합니다. */
const A=CRS.audio={el:null,map:null,ok:null,bad:{},id:'',st:null,want:null};
const SILENT='data:audio/wav;base64,UklGRiUAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQEAAACA';
CRS.audioMap=x=>{A.map=x};
A.url=i=>('이어듣기 MP3/'+A.map[i][0]+'.mp3').split('/').map(encodeURIComponent).join('/');
const probe=u=>new Promise(ok=>{const a=new Audio();a.preload='metadata';const f=v=>{clearTimeout(t);a.onloadedmetadata=a.onerror=null;a.removeAttribute('src');ok(v)},t=setTimeout(()=>f(false),8000);a.onloadedmetadata=()=>f(true);a.onerror=()=>f(false);a.src=u});
A.ready=()=>A.p||(A.p=(async()=>{try{await loadFile('audio');for(const i of['T01','01','U01','V01','D01'])if(A.map[i]&&await probe(A.url(i))){A.ok=true;break}A.ok=!!A.ok}catch{A.ok=false}if(!A.ok)A.p=null;return A.ok})());
A.can=(id=P.ids[P.li],mode=P.mode)=>!!(mode==='s'&&S.settings.rec&&A.ok&&A.map[id]&&!A.bad[id]);
A.rate=()=>{if(A.el){A.el.defaultPlaybackRate=S.settings.recSpeed;A.el.playbackRate=S.settings.recSpeed;position()}};
const seg=k=>{const t=A.map[A.id][1];return{en:t[k*3]/100,ko:t[k*3+1]/100,end:t[k*3+2]/100}},segs=()=>A.map[A.id][1].length/3;
const real=k=>{while(k<segs()&&!seg(k).end)k++;return k};
function el(){if(A.el)return A.el;const a=A.el=new Audio();a.preload='auto';a.preservesPitch=true;
  a.addEventListener('timeupdate',tick);a.addEventListener('ended',()=>{if(!P.on||!P.rec||P.paused||a.src===SILENT)return;if(A.st?.s==='gap')gapEnd();else if(A.st?.s==='mine')mineEnd();else lessonEnd(token)});
  a.addEventListener('loadedmetadata',async()=>{if(!P.rec||a.src===SILENT)return;A.rate();
    // 구간 이동을 지원하지 않는 서버: 파일을 통째로 받아 재생
    const r=a.seekable;if((!r.length||r.end(r.length-1)<a.duration-1)&&!a.src.startsWith('blob:')){const id=A.id;try{const b=await(await fetch(A.url(id))).blob();if(A.id!==id)return;if(A.blob)URL.revokeObjectURL(A.blob);A.swap=true;a.src=A.blob=URL.createObjectURL(b);if(P.on&&!P.paused)go()}catch{}return}
    if(A.want>.5)a.currentTime=A.want;media()});
  a.addEventListener('playing',()=>{A.swap=false;position()});
  a.addEventListener('pause',()=>{if(P.on&&P.rec&&!P.paused&&!a.ended&&!A.swap&&a.src!==SILENT){P.paused=true;token++;wake(false);notify()}});
  a.addEventListener('error',()=>{if(!P.rec||a.src===SILENT||!a.getAttribute('src'))return;A.bad[A.id]=1;A.id='';A.swap=true;if(!P.on)return;P.rec=false;if(!A.told){A.told=true;CRS.toast?.('이 편의 MP3를 열지 못해 기기 음성으로 들려드립니다.')}if(!P.paused)P.restart()});return a}
// 휴대전화는 누른 순간에 소리를 시작해야 이후 재생을 허락함
function unlock(){const a=el();if(A.open)return;A.open=true;A.swap=true;a.src=SILENT;a.play().catch(()=>{A.open=false})}
function go(){const tk=token;A.el.play().catch(e=>{if(tk!==token||!P.on||P.paused||e.name!=='NotAllowedError')return;P.paused=true;token++;notify();CRS.toast?.('재생 단추를 한 번 더 눌러 주세요. 브라우저가 자동 재생을 막았습니다.')})}
function seek(t){const a=A.el;A.want=t;if(a.readyState>=1&&Math.abs(a.currentTime-t)>.05)a.currentTime=t}
function recStart(title){const id=P.ids[P.li],a=el();a.muted=false;A.dirty=false;clear();synth?.cancel();
  if(A.id!==id||!a.getAttribute('src')||a.src===SILENT||a.error){A.id=id;A.swap=true;a.src=A.url(id)}
  A.rate();const k=title?0:real(P.u+1);A.st={k,s:'en',n:0};seek(k>=segs()?a.duration||0:title?0:seg(k).en);A.open=true;go()}
function recUnit(k){A.st={k,s:'en',n:0};A.el.muted=false;P.u=Math.max(0,k-1);P.cur={id:P.ids[P.li],mode:P.mode,u:P.u};P.phase='en';
  if(P.scope){S.listen={scope:P.scope,id:P.cur.id,mode:P.mode,u:P.u,t:Date.now()};CRS.save()}if(k&&mine(k-1)){const g=seg(k);A.st.s='mine';A.st.to=g.en+Math.max(1.6,(g.ko-.55-g.en)*1.35+.5);A.el.muted=true;P.phase='mine'}
  notify();if(k)CRS.onSpeak?.(P.cur,{t:'',l:'en'})}
const korean=()=>P.role?false:P.scope?S.settings.recKorean:S.settings.listenKorean;
function mineEnd(){A.el.muted=false;const n=A.st.k;nextSeg(true);if(P.on&&A.st.k!==n&&(A.el.ended||A.el.paused))go()}
function gapEnd(){A.el.muted=false;A.st.s='en';again();if(A.el.ended||A.el.paused)go()}
function again(){const g=seg(A.st.k),s=S.settings;if(A.st.k&&!P.role&&++A.st.n<s.repeat){A.st.s='en';P.phase='en';seek(g.en)}
  else if(korean()){A.st.s='ko';P.phase='ko';if(Math.abs(A.el.currentTime-g.ko)>.6)seek(g.ko)}else nextSeg(true)}
function nextSeg(jump){const k=real(A.st.k+1);if(k>=segs()||P.end!=null&&k>P.end){A.want=null;lessonEnd(token);return}
  if(P.sleepAt&&Date.now()>=P.sleepAt){P.sleepAt=0;recUnit(k);P.pause();A.dirty=true;CRS.toast?.('예약한 시간이 되어 멈췄습니다.');return}
  recUnit(k);if(jump)seek(seg(k).en)}
function tick(){const a=A.el,st=A.st;if(!P.on||!P.rec||P.paused||!st||a.seeking||a.src===SILENT||a.ended)return;const t=a.currentTime;
  if(A.want!=null){if(Math.abs(t-A.want)<1.5)A.want=null;else{a.currentTime=A.want;return}}
  if(st.k>=segs())return;const g=seg(st.k);
  if(st.s==='en'){if(t>=g.ko-.38){if(st.k&&S.settings.gap>0&&!P.role){st.s='gap';P.phase='gap';st.to=g.en+Math.max(.7,(g.ko-.55-g.en)*S.settings.gap);a.muted=true;seek(g.en);notify()}else again()}}
  else if(st.s==='mine'){if(t>=st.to)mineEnd()}
  else if(st.s==='gap'){if(t>=st.to)gapEnd()}
  else if(t>=g.end-.12){const k=real(st.k+1);if(k<segs()||P.end!=null)nextSeg(false)}}
/* 잠금 화면·이어폰 단추 */
function media(){const m=navigator.mediaSession;if(!m||!P.on)return;const l=D.byId[P.ids[P.li]];try{m.metadata=new MediaMetadata({title:`${l.i} ${l.k}`,artist:l.e,album:P.label||'Chunk Reading Studio',artwork:CRS.single?[]:[{src:'assets/icon-512.png',sizes:'512x512',type:'image/png'}]});
  const h={play:()=>P.resume(),pause:()=>P.pause(),previoustrack:()=>P.ids.length>1&&P.li&&P.u<2?P.jump(-1):P.move(P.ids.length>1?-P.u:-1),nexttrack:()=>P.ids.length>1?P.jump(1):P.move(1),seekbackward:()=>P.move(-1),seekforward:()=>P.move(1),
    seekto:e=>{if(!P.rec)return;let k=1;for(let i=1;i<segs();i++)if(seg(i).end&&seg(i).en<=e.seekTime)k=i;P.u=k-1;P.restart()}};
  for(const k in h)try{m.setActionHandler(k,h[k])}catch{}}catch{}position()}
function position(){const m=navigator.mediaSession,a=A.el;if(!m?.setPositionState||!P.rec||!a||!isFinite(a.duration)||!a.duration)return;try{m.playbackState=P.paused?'paused':'playing';m.setPositionState({duration:a.duration,playbackRate:a.playbackRate,position:Math.min(a.currentTime,a.duration)})}catch{}}
const recStop=()=>{if(A.el&&!A.el.paused){A.swap=true;A.el.pause()}if(A.el)A.el.muted=false};

P.unitsOf=(l,mode)=>mode==='v'?l.v:mode==='s'?l.s:l.c;
let roles=null;const mine=u=>!!(P.role&&roles&&roles[u]===P.role);
function plan(u){if(P.role)return mine(P.u)?[{wait:1400+strip(u[0]).split(' ').length*430/S.settings.speed}]:split(strip(u[0])).map((t,j)=>({t,l:'en',off:j}));const s=S.settings,o=[],en=split(strip(u[0])),ko=split(strip(u[1]),60);
  for(let k=0;k<s.repeat;k++){en.forEach((t,j)=>o.push({t,l:'en',off:j}));if(s.gap>0)o.push({gap:s.gap})}
  if(s.listenKorean&&ko[0]&&P.mode!=='v')ko.forEach(t=>o.push({t,l:'ko'}));return o}
async function openLesson(tk){
  const i=P.ids[P.li];let l;try{l=await D.lesson(i)}catch{if(tk===token){CRS.toast?.('이 학습편을 불러오지 못했습니다. 연결을 확인해 주세요.');P.stop()}return false}
  if(tk!==token)return false;roles=l.d||null;units=P.unitsOf(l,P.mode);unitsKey=i+P.mode;P.total=units.length;const n=P.ids[P.li+1];if(n)D.lesson(n).catch(()=>{});return true}
P.start=async(ids,{mode='c',li=0,u=0,end=null,scope='',label='',role=''}={})=>{
  P.stop(true);Object.assign(P,{on:true,paused:false,ids,li,mode,u,end,scope,label,role,rec:false});const tk=++token;wake(true);notify();synth?.cancel();
  if(mode==='s'&&S.settings.rec&&!A.ok){unlock();await A.ready();if(tk!==token)return}
  if(A.can()){P.rec=true;recStart(!u&&!!scope);if(!await openLesson(tk))return;if(P.rec){P.u=Math.min(u,P.total-1);recUnit(A.st.k);media();return}}
  if(!synth){P.stop();CRS.toast?.('이 브라우저는 음성 합성을 지원하지 않습니다. Chrome, Edge, Safari에서 열어 주세요.');return}
  if(!await openLesson(tk))return;P.u=Math.min(u,P.total-1);later(()=>unit(tk),synth.speaking?180:60)};
function unit(tk){if(tk!==token||P.paused)return;
  if(P.sleepAt&&Date.now()>=P.sleepAt){P.sleepAt=0;P.pause();CRS.toast?.('예약한 시간이 되어 멈췄습니다.');return}
  if(P.u>=(P.end??P.total)){lessonEnd(tk);return}
  P.cur={id:P.ids[P.li],mode:P.mode,u:P.u};steps=plan(units[P.u]);si=0;retry=0;
  if(P.scope){S.listen={scope:P.scope,id:P.cur.id,mode:P.mode,u:P.u,t:Date.now()};CRS.save()}
  notify();step(tk)}
async function lessonEnd(tk){
  const id=P.ids[P.li];if(P.end==null)CRS.onLessonHeard?.(id,P.mode);
  if(P.sleepEnd){P.sleepEnd=false;P.li=Math.min(P.li+1,P.ids.length-1);P.u=0;P.stop();CRS.toast?.('이번 편까지 듣고 멈췄습니다.');return}
  if(P.li+1>=P.ids.length){if(P.scope){delete S.listen;CRS.save()}const many=P.ids.length>1;P.stop();if(many)CRS.toast?.('재생목록을 끝까지 들었습니다.');return}
  P.li++;P.u=0;const was=P.rec;P.rec=A.can();
  if(P.rec){recStart(true);if(await openLesson(tk)&&P.rec&&P.li<P.ids.length){recUnit(A.st.k);media()}return} // 화면이 꺼져 있어도 이어지도록 바로 재생
  if(was)recStop();if(!synth){P.stop();return}if(await openLesson(tk))later(()=>unit(tk),500)}
let lastDur=1500;
function step(tk){if(tk!==token||P.paused)return;clear();
  if(si>=steps.length){P.u++;later(()=>unit(tk),P.mode==='c'?120:260);return}
  const st=steps[si];
  if(st.wait){P.phase='mine';notify();later(()=>{si++;step(tk)},st.wait);return}
  if(st.gap){P.phase='gap';notify();later(()=>{si++;step(tk)},Math.max(700,lastDur*st.gap));return}
  P.phase=st.l;const u=new SpeechSynthesisUtterance(st.t);u.lang=st.l==='ko'?'ko-KR':'en-US';u.rate=S.settings.speed;const v=pick(st.l);if(v){u.voice=v;u.lang=v.lang}
  let ended=false,started=false,t0=Date.now();P.ut=u;
  const fin=ok=>{if(ended||tk!==token||P.paused)return;ended=true;clear();
    if(ok){retry=0;bad=0;if(st.l==='en')lastDur=st.off?lastDur+Date.now()-t0:Date.now()-t0;si++;later(()=>step(tk),30)}
    else if(retry++<2){synth.cancel();later(()=>step(tk),250)}
    else{retry=0;if(++bad>=4){CRS.toast?.('음성 엔진이 응답하지 않아 멈췄습니다. 설정에서 다른 음성을 골라 보세요.');P.pause();return}si++;later(()=>step(tk),200)}};
  u.onstart=()=>{started=true;t0=Date.now();if(st.l==='en')CRS.onSpeak?.(P.cur,st)};
  u.onboundary=e=>{if(tk===token&&st.l==='en'&&(!e.name||e.name==='word'))CRS.onWord?.(P.cur,st,e.charIndex)};
  u.onend=()=>fin(true);
  u.onerror=e=>{if(ended||tk!==token)return;if(e.error==='not-allowed'){CRS.toast?.('재생 단추를 한 번 더 눌러 주세요. 브라우저가 자동 재생을 막았습니다.');P.pause();return}if((e.error==='interrupted'||e.error==='canceled')&&P.paused)return;fin(false)};
  try{synth.speak(u)}catch{fin(false);return}
  const max=(st.t.length/(Math.max(.5,u.rate)*(st.l==='ko'?2.2:5))+9)*1000;
  P.dog=setInterval(()=>{if(tk!==token||P.paused||document.hidden)return;const t=Date.now()-t0;if((!synth.speaking&&!synth.pending&&t>(started?2500:6000))||t>max)fin(t>max?false:true)},700)}
P.restart=async()=>{if(!P.on)return;const tk=++token,was=P.rec;clear();synth?.cancel();A.dirty=true;P.rec=A.can();notify();if(P.paused){if(was&&!P.rec)recStop();return}
  if(P.rec){recStart(false);if(unitsKey!==P.ids[P.li]+P.mode&&!await openLesson(tk))return;if(P.rec&&tk===token){recUnit(A.st.k);media()}return}
  if(was)recStop();if(!synth){P.stop();return}if(unitsKey!==P.ids[P.li]+P.mode&&!await openLesson(tk))return;later(()=>unit(tk),140)};
P.pause=()=>{if(!P.on||P.paused)return;P.paused=true;token++;clear();synth?.cancel();if(P.rec){A.el.pause();position()}wake(false);notify()};
P.resume=()=>{if(!P.on||!P.paused)return;P.paused=false;wake(true);if(P.rec&&!A.dirty&&A.can()&&A.id===P.ids[P.li]){token++;go();notify();return}P.restart()};
P.toggle=()=>P.paused?P.resume():P.pause();
P.stop=quiet=>{token++;clear();synth?.cancel();recStop();P.rec=false;P.on=false;P.paused=false;P.cur=null;P.phase='';P.end=null;P.role='';P.sleepEnd=false;wake(false);if(!quiet)notify()};
P.move=n=>{if(!P.on)return;P.u=Math.max(0,Math.min(P.total-1,P.u+n));P.restart()};
P.jump=async n=>{if(!P.on)return;const li=P.li+n;if(li<0||li>=P.ids.length)return;P.li=li;P.u=0;if(P.rec||A.can()){if(P.paused){P.cur={id:P.ids[li],mode:P.mode,u:0};unitsKey='';P.total=D.byId[P.ids[li]].s||P.total}return P.restart()}const tk=++token;clear();synth.cancel();if(await openLesson(tk)&&!P.paused)later(()=>unit(tk),140);else if(tk===token){P.cur={id:P.ids[li],mode:P.mode,u:0};notify()}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&P.on&&!P.paused){wake(true);if(P.rec)return;later(()=>{if(P.on&&!P.paused&&!synth.speaking&&!synth.pending&&!timers.length)P.restart()},600)}});
/* 짧은 단발 재생 (낱말·훈련) */
CRS.say=(t,{lang='en',rate,done}={})=>{if(!synth){done?.();return}if(P.on)P.pause();synth.cancel();const parts=split(strip(t));let k=0;const tk=++token;
  const go=()=>{if(tk!==token)return;if(k>=parts.length){done?.();return}const u=new SpeechSynthesisUtterance(parts[k++]);u.lang=lang==='ko'?'ko-KR':'en-US';u.rate=rate||S.settings.speed;const v=pick(lang);if(v){u.voice=v;u.lang=v.lang}
    let e=false;const f=()=>{if(!e){e=true;clearTimeout(w);go()}};u.onend=f;u.onerror=f;const w=setTimeout(f,(u.text.length/(u.rate*4)+8)*1000);CRS._u=u;synth.speak(u)};setTimeout(go,60)};
CRS.hush=()=>{token++;synth?.cancel()};
CRS.canSpeak=!!synth;
})();
