/* ============================================================
   MODEL — 틀 문서 · 기본 모양 · 되돌리기
   kind: grid(이메레스) · first(첫인상) · gjp(구절판)
   칸(cell): role hole(사진 · 글 칸) · label(제목 칸) · blank(비움)
   ============================================================ */
const KINDS=[['grid','이메레스','이메레스'],['first','첫인상표','첫인상'],['gjp','구절판','구절판']];
const DEF={
  frame:{color:'#000000',pad:60,radius:0,border:{on:false,w:6,c:'#ffffff',inset:0}},
  hole:{radius:0,line:{on:false,w:3,c:'#000000'},pad:6},
  gap:{out:16,in:16},
  title:{on:true,runs:[{t:'제목'}],font:'pretendard',size:60,weight:700,color:'',align:'center',lh:1.25,ls:-.02,gapB:40,dx:0,dy:0,box:{on:false,w:3,pad:16}},
  label:{style:'frame',font:'pretendard',size:28,weight:600,color:'',bg:'',lh:1.3},
  text:{font:'pretendard',size:40,weight:500,color:'',lh:1.35},
  credits:[],
  pages:1
};
const CREDIT0={runs:[{t:'만든 사람 @'}],side:'top',align:'end',size:22,color:'',font:'pretendard'};
function newCredit(){ return Object.assign({id:'c'+uid(4)},clone(CREDIT0)); }

/* 칸 키 */
const ck=(r,c)=>r+','+c;
function newCell(role){ return {role:role||'hole'}; }

/* ---------- 한 칸 단위(묶음) → 표 ----------
   unit:{rows:[h...], cols:[w...], roles:[[role...]...], labels:[글...] (제목 칸에 차례로)}
   R × C 번 복사한다. 묶음 안 간격은 'i', 묶음 사이는 'o' */
function buildFromUnit(u,R,C,labels){
  const ur=u.rows.length, uc=u.cols.length;
  const g={cols:[],rows:[],cg:[],rg:[],cells:{}};
  for(let j=0;j<C;j++) u.cols.forEach((w,k)=>{ g.cols.push(w); if(j||k) g.cg.push(k?(u.cgap&&u.cgap[k-1]||'i'):'o'); });
  for(let i=0;i<R;i++) u.rows.forEach((h,k)=>{ g.rows.push(h); if(i||k) g.rg.push(k?(u.rgap&&u.rgap[k-1]||'i'):'o'); });
  let li=0; const L=labels||[];
  for(let i=0;i<R;i++) for(let j=0;j<C;j++) for(let a=0;a<ur;a++) for(let b=0;b<uc;b++){
    const role=(u.roles[a]||[])[b]||'hole', c=newCell(role);
    if(role==='label'){ const t=L.length?L[li%L.length]:''; li++; if(t) c.txt={runs:[{t:t}]}; }
    g.cells[ck(i*ur+a,j*uc+b)]=c;
  }
  return g;
}

/* ---------- 이메레스 기본 틀 (PPT 레이아웃처럼) ---------- */
const GRID_PRESETS=[
  {id:'top6',name:'위 제목 · 2×3',unit:{cols:[300],rows:[64,300],roles:[['label'],['hole']],rgap:['z']},R:2,C:3,
    title:'“비가 쏟아지기 시작했다”',labels:['우산을 씌워 준다','같이 맞는다','모른 척 지나간다','뛰어서 피한다','하늘을 올려다본다','우산을 뺏는다']},
  {id:'below4',name:'아래 설명 · 2×2',unit:{cols:[420],rows:[440,74],roles:[['hole'],['label']],rgap:['z']},R:2,C:2,
    title:'캐릭터의 아침 루틴은?',labels:['알람 한 번에 일어난다','알람을 다 끄고 다시 잔다','눈 뜨자마자 운동','누가 깨워 줘야 일어난다']},
  {id:'row4',name:'위 제목 · 1×4',unit:{cols:[230],rows:[110,330],roles:[['label'],['hole']],rgap:['z']},R:1,C:4,
    title:'“이번엔 내가 이길 거야.”',labels:['상관없어,\n난 늘 이기니까','그래서 더\n열심히 했어','글쎄,\n누가 이기든','이제는 질 생각\n없어']},
  {id:'line9',name:'선 칸 · 3×3',unit:{cols:[250],rows:[46,230],roles:[['label'],['hole']],rgap:['z']},R:3,C:3,
    title:'표정 모음',labels:['기쁨','슬픔','화남','놀람','당황','졸림','설렘','질투','무표정'],
    look:{frame:{color:'#ffffff',pad:56},gap:{out:0,in:0},hole:{line:{on:true,w:3,c:'#111111'}},label:{style:'box',size:26}}},
  {id:'plain4',name:'빈칸 · 2×2',unit:{cols:[440],rows:[440],roles:[['hole']]},R:2,C:2,title:'제목을 적어 주세요',labels:[]},
  {id:'plain9',name:'빈칸 · 3×3',unit:{cols:[300],rows:[300],roles:[['hole']]},R:3,C:3,title:'제목을 적어 주세요',labels:[]},
  {id:'big3',name:'큰 칸 + 작은 칸',unit:{cols:[560,300],rows:[300,300],roles:[['hole','hole'],['hole','hole']]},R:1,C:1,merge:[[0,0,1,0]],title:'제목을 적어 주세요',labels:[]},
  {id:'side3',name:'옆 설명 · 3줄',unit:{cols:[360,300],rows:[300],roles:[['hole','label']],cgap:['z']},R:3,C:1,look:{label:{size:32}},
    title:'세 가지 상황',labels:['처음 만났을 때','친해졌을 때','지금']}
];
function applyLook(d,look){ if(!look) return; ['frame','gap','hole','label','text','title'].forEach(k=>{ if(look[k]) d[k]=merge(d[k],look[k]); }); }
function gridFromPreset(p){
  const d=baseDoc('grid');
  d.grid=buildFromUnit(p.unit,p.R,p.C,p.labels);
  (p.merge||[]).forEach(m=>gridMerge(d.grid,m[0],m[1],m[2],m[3]));
  d.title.runs=[{t:p.title}];
  d.unit={u:clone(p.unit),R:p.R,C:p.C,labels:(p.labels||[]).join('\n')};
  applyLook(d,p.look);
  d.preset=p.id;
  return d;
}

/* ---------- 첫인상표 ----------
   fmt: below(캐릭터 아래 빈칸) · side(캐릭터 옆에 첫인상 · 현인상) */
const FIRST0={fmt:'below',n:16,per:4,cw:220,ch:220,bh:120,sw:260,head:'캐릭터',side:['첫인상','현인상'],headH:70};
function firstGrid(F,keep){
  const g={cols:[],rows:[],cg:[],rg:[],cells:{}};
  const chars=(keep&&keep.chars)||[], blanks=(keep&&keep.blanks)||[];
  if(F.fmt==='side'){
    const sc=Math.max(1,F.side.length);
    g.cols=[F.cw].concat(Array(sc).fill(F.sw)); g.cg=Array(sc).fill('o');
    g.rows=[F.headH].concat(Array(F.n).fill(F.ch)); g.rg=Array(F.n).fill('o');
    g.cells[ck(0,0)]={role:'label',txt:{runs:[{t:F.head}]}};
    F.side.forEach((t,i)=>{ g.cells[ck(0,i+1)]={role:'label',txt:{runs:[{t:t}]}}; });
    for(let i=0;i<F.n;i++){
      g.cells[ck(i+1,0)]=Object.assign({role:'hole',ch:1},chars[i]||{});
      for(let j=0;j<sc;j++) g.cells[ck(i+1,j+1)]=Object.assign({role:'hole'},blanks[i*sc+j]||{});
    }
  }else{
    const per=Math.max(1,Math.min(F.per,F.n)), rows=Math.ceil(F.n/per);
    g.cols=Array(per).fill(F.cw); g.cg=Array(per-1).fill('o');
    for(let i=0;i<rows;i++){ g.rows.push(F.ch,F.bh); if(i) g.rg.push('o'); g.rg.push('i'); }
    for(let i=0;i<rows;i++) for(let j=0;j<per;j++){
      const k=i*per+j;
      if(k<F.n){ g.cells[ck(i*2,j)]=Object.assign({role:'hole',ch:1},chars[k]||{}); g.cells[ck(i*2+1,j)]=Object.assign({role:'hole'},blanks[k]||{}); }
      else { g.cells[ck(i*2,j)]={role:'blank'}; g.cells[ck(i*2+1,j)]={role:'blank'}; }
    }
  }
  return g;
}
/* 다시 만들 때 넣어 둔 캐릭터 사진 · 빈칸 내용을 차례대로 이어 받는다 */
function firstKeep(g){
  const chars=[], blanks=[];
  if(!g) return {chars,blanks};
  const keys=Object.keys(g.cells).map(k=>k.split(',').map(Number)).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  keys.forEach(function(p){ const c=g.cells[ck(p[0],p[1])]; if(!c||c.role!=='hole') return; const v={}; if(c.img) v.img=c.img; if(c.txt) v.txt=c.txt; if(c.lock) v.lock=c.lock; (c.ch?chars:blanks).push(v); });
  return {chars,blanks};
}
const FIRST_PRESETS=[
  {id:'below',name:'아래에 빈칸',icon:'dupB',F:{fmt:'below',n:16,per:4}},
  {id:'side',name:'옆에 첫인상 · 현인상',icon:'dupR',F:{fmt:'side',n:4,side:['첫인상','현인상']}}
];
function firstDoc(F){
  const d=baseDoc('first');
  d.first=Object.assign(clone(FIRST0),F||{});
  if(d.first.fmt==='side'){ d.first.cw=260; d.first.ch=260; d.first.sw=260; d.gap={out:16,in:16}; }
  else { d.gap={out:16,in:6}; }
  d.grid=firstGrid(d.first);
  d.title.runs=[{t:d.first.fmt==='side'?'첫인상 & 현인상표':'첫인상표'}];
  return d;
}

/* ---------- 구절판 ----------
   가운데 정n각형(현 최애) + 꼭짓점에서 바깥으로 같은 각도로 뻗는 선이 나누는 n칸(기존 최애) */
const GJP0={n:8,size:1080,center:44,rot:0};
function gjpDoc(n){
  const d=baseDoc('gjp');
  d.gjp=Object.assign(clone(GJP0),{n:n||8});
  d.gjp.cells=[];
  for(let i=0;i<=d.gjp.n;i++) d.gjp.cells.push({role:'hole'});
  d.gap={out:12,in:12};
  d.frame.pad=0;
  d.title.on=false; d.title.runs=[{t:'최애 구절판'}];
  return d;
}
const GJP_PRESETS=[{n:8,name:'9절판'},{n:6,name:'7절판'},{n:4,name:'5절판'},{n:5,name:'6절판'}];

function baseDoc(kind){
  const d=clone(DEF);
  d.v=1; d.kind=kind; d.t=Date.now(); d.name='';
  return d;
}
function newDoc(kind){
  if(kind==='first') return firstDoc(FIRST_PRESETS[0].F);
  if(kind==='gjp') return gjpDoc(8);
  return gridFromPreset(GRID_PRESETS[0]);
}
/* 예전 판 · 받은 링크의 문서를 지금 모양으로 (빠진 값은 기본값) */
function fixDoc(d){
  if(!d||typeof d!=='object') return null;
  const kind=['grid','first','gjp'].indexOf(d.kind)>=0?d.kind:'grid';
  const base=baseDoc(kind);
  const out=merge(base,d);
  out.title.runs=runsNorm(out.title.runs);
  const B=d.bake;
  if(B&&typeof B.asset==='string'&&+B.w>0&&+B.h>0) out.bake={asset:B.asset,w:+B.w,h:+B.h,gx:+B.gx||0,gy:+B.gy||0}; else delete out.bake;
  out.credits=(Array.isArray(d.credits)?d.credits:[]).map(c=>Object.assign(clone(CREDIT0),c,{runs:runsNorm(c&&c.runs),id:(c&&c.id)||'c'+uid(4)}));
  if(kind==='gjp'){
    out.gjp=Object.assign(clone(GJP0),d.gjp||{});
    out.gjp.n=clamp(Math.round(+out.gjp.n||8),3,16);
    const cs=Array.isArray(out.gjp.cells)?out.gjp.cells:[];
    out.gjp.cells=[]; for(let i=0;i<=out.gjp.n;i++) out.gjp.cells.push(fixCell(cs[i]));
  }else{
    const g=d.grid||{};
    const nums=a=>(Array.isArray(a)?a:[]).map(v=>clamp(+v||0,4,6000));
    out.grid={cols:nums(g.cols),rows:nums(g.rows),cg:[],rg:[],cells:{}};
    if(!out.grid.cols.length) out.grid.cols=[400]; if(!out.grid.rows.length) out.grid.rows=[400];
    const gc=v=>v==='i'||v==='z'?v:'o';
    for(let i=0;i<out.grid.cols.length-1;i++) out.grid.cg.push(gc((g.cg||[])[i]));
    for(let i=0;i<out.grid.rows.length-1;i++) out.grid.rg.push(gc((g.rg||[])[i]));
    Object.keys(g.cells||{}).forEach(function(k){ const m=/^(\d+),(\d+)$/.exec(k); if(!m) return; if(+m[1]<out.grid.rows.length&&+m[2]<out.grid.cols.length) out.grid.cells[k]=fixCell(g.cells[k]); });
    if(kind==='first'){ out.first=Object.assign(clone(FIRST0),d.first||{}); if(out.first.pages>1&&!(d.pages>1)) out.pages=out.first.pages; delete out.first.pages; }
  }
  return out;
}
function fixCell(c){
  c=c&&typeof c==='object'?c:{};
  const o={role:['hole','label','blank'].indexOf(c.role)>=0?c.role:'hole'};
  if(c.rs>1) o.rs=Math.round(c.rs); if(c.cs>1) o.cs=Math.round(c.cs);
  if(c.img&&typeof c.img.asset==='string') o.img=Object.assign({ox:50,oy:50,dx:0,dy:0,zoom:1},c.img);
  if(c.txt&&typeof c.txt==='object'){ o.txt=Object.assign({},c.txt); o.txt.runs=runsNorm(c.txt.runs); }
  if(c.lock) o.lock=1; if(c.ch) o.ch=1;
  if(c.ls==='frame'||c.ls==='box') o.ls=c.ls;
  return o;
}

/* ---------- 상태 ---------- */
const S={
  doc:null, kind:'grid', fill:null,   /* fill: 참여(빈칸 채우기) 중이면 {sig} */
  ui:{tab:'frame',sel:null,edit:null,zoom:null,checker:false,bgOpen:false,sty:null,anchor:null}
};
function docKey(){ return S.fill?'local:fill:'+S.fill.sig:'local:doc:'+S.kind; }

/* ---------- 되돌리기 (먼백업 Hist 그대로) ---------- */
const Hist={
  past:[], fut:[], cur:null, max:80,
  snap:function(){ return JSON.stringify(S.doc); },
  reset:function(){ this.past=[]; this.fut=[]; this.cur=this.snap(); this.ui(); },
  commit:debounce(function(){
    const s=Hist.snap(); if(s===Hist.cur) return;
    if(Hist.cur) Hist.past.push(Hist.cur);
    if(Hist.past.length>Hist.max) Hist.past.shift();
    Hist.cur=s; Hist.fut=[]; Hist.ui();
  },350),
  apply:function(s){ S.doc=JSON.parse(s); this.cur=s; saveDoc(); S.ui.edit=null; selClean(); refreshAll(); },
  undo:function(){ this.commit.flush(); if(!this.past.length) return; this.fut.push(this.cur); this.apply(this.past.pop()); this.ui(); },
  redo:function(){ if(!this.fut.length) return; this.past.push(this.cur); this.apply(this.fut.pop()); this.ui(); },
  ui:function(){ const p=!this.past.length, f=!this.fut.length; ['#btnUndo','#btnUndoM'].forEach(s=>{ const n=$(s); if(n) n.disabled=p; }); ['#btnRedo','#btnRedoM'].forEach(s=>{ const n=$(s); if(n) n.disabled=f; }); }
};
const saveDoc=debounce(function(){ if(S.doc) Store.set(docKey(),S.doc); },400);
/* 문서를 고치는 길은 하나 */
function change(fn,o){
  o=o||{};
  fn(S.doc);
  S.doc.t=Date.now();
  saveDoc();
  if(o.hist!==false) Hist.commit();
  if(o.render!==false) scheduleRender();
  if(o.panes) refreshPanes(o.panes);
}
let renderQ=0;
function scheduleRender(){ if(renderQ) return; renderQ=requestAnimationFrame(function(){ renderQ=0; if(typeof Preview!=='undefined') Preview.render(); }); }

/* 틀 색에 맞춘 글자색 (제목 칸 · 제목 · 출처) */
function inkFor(bg){ const c=parseColor(bg); return c.a<.4?'#111111':inkOn(bg); }
function frameInk(d){ return inkFor(d.frame.color); }
/* 칸 색(흰 바탕) 위 글자색 */
function holeInk(){ return '#111111'; }
