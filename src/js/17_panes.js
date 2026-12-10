/* ============================================================
   PANES — 왼쪽 레일: 틀 · 꾸미기 · 설정 / 위 색 막대 / 오른쪽 칸 설정
   ============================================================ */
function refreshPanes(list){
  (list||['frame','style','settings']).forEach(function(k){
    const f={frame:paneFrame,style:paneStyle,settings:paneSettings,fill:paneFill}[k];
    if(f) f();
  });
  if(S.fill) paneFill();
}
function refreshAll(){ refreshPanes(); refreshInspector(); scheduleRender(); bgBar(); const t=$('#docTitle'); if(t&&document.activeElement!==t) t.value=S.doc.name||''; modeUi(); }
function setTab(t){
  if(S.fill) t='fill';
  S.ui.tab=t;
  $$('#tabs button').forEach(b=>b.classList.toggle('on',b.getAttribute('data-tab')===t));
  $$('#railScroll [data-pane]').forEach(p=>{ p.hidden=p.getAttribute('data-pane')!==t; });
  try{ if(!S.fill) localStorage.setItem('im.tab',t); }catch(e){}
}
function hasContent(d){ return holeCount(d).filled>0; }
/* 틀을 통째로 바꾸기 전에 (넣은 사진 · 글이 있으면) 묻는다 */
async function confirmReplace(what){
  if(!hasContent(S.doc)) return true;
  return Modal.confirm(what||'틀을 새로 만들까요?','지금 칸에 넣은 사진 · 글은 사라집니다. (되돌리기로 돌아올 수 있어요)','새로 만들기');
}
/* 모양(색 · 여백 · 글꼴)은 두고 틀만 바꾼다 */
function keepLook(nd,od){
  ['frame','hole','label','text'].forEach(k=>{ nd[k]=clone(od[k]); });
  nd.title.font=od.title.font; nd.title.color=od.title.color; nd.title.weight=od.title.weight;
  nd.credits=clone(od.credits||[]);
  nd.name=od.name;
  return nd;
}
function replaceDoc(nd){
  change(d=>{ Object.keys(d).forEach(k=>delete d[k]); Object.assign(d,nd); });
  S.ui.sel=null; S.ui.edit=null;
  refreshAll();
}

/* ---------- 미리 보기 그림 (틀 고르기) ---------- */
function thumbSvg(d,w){
  const geo=docGeo(d), pad=Math.max(geo.W,geo.H)*.06, tt=d.title.on?geo.W*.1:0;
  const W=geo.W+pad*2, H=geo.H+pad*2+tt;
  let s='<svg viewBox="0 0 '+round(W,1)+' '+round(H,1)+'" width="'+(w||96)+'" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" rx="'+round(pad*.6,1)+'" fill="#1d1d21"/>';
  if(tt) s+='<rect x="'+round(geo.W*.2+pad,1)+'" y="'+round(pad*.7,1)+'" width="'+round(geo.W*.6,1)+'" height="'+round(tt*.42,1)+'" rx="'+round(tt*.2,1)+'" fill="#fff" opacity=".85"/>';
  s+='<g transform="translate('+round(pad,1)+' '+round(pad+tt,1)+')">';
  geo.cells.forEach(function(G){
    const r=G.cell&&G.cell.role;
    if(r==='blank') return;
    if(r==='label'){ s+='<rect x="'+round(G.x+G.w*.18,1)+'" y="'+round(G.y+G.h*.36,1)+'" width="'+round(G.w*.64,1)+'" height="'+round(Math.max(2,G.h*.28),1)+'" rx="2" fill="#fff" opacity=".55"/>'; return; }
    s+=G.poly?'<path d="'+polyPath(G.poly)+'" fill="#fff"/>':'<rect x="'+round(G.x,1)+'" y="'+round(G.y,1)+'" width="'+round(G.w,1)+'" height="'+round(G.h,1)+'" fill="#fff"/>';
  });
  return s+'</g></svg>';
}

/* ---------- 틀 ---------- */
function paneFrame(){
  const p=$('#paneFrame'); if(!p||!S.doc) return;
  const sc=$('#railScroll'), keep=sc?sc.scrollTop:0;
  p.innerHTML='';
  const d=S.doc;
  if(d.kind==='grid') frameGrid(p,d);
  else if(d.kind==='first') frameFirst(p,d);
  else frameGjp(p,d);
  const g=UI.grp('처음부터');
  g.body.appendChild(el('p','grp-d','이 탭('+KIND_NAME[d.kind]+')의 틀을 처음 모양으로 되돌립니다. 다른 탭의 틀은 그대로예요.'));
  g.body.appendChild(UI.btn(ico('reset')+'새 틀로 시작',async()=>{ if(!(await confirmReplace('처음부터 다시 만들까요?'))) return; replaceDoc(newDoc(d.kind)); toast('새 틀입니다'); },'ghost'));
  p.appendChild(g);
  if(sc) sc.scrollTop=keep;
}
function frameGrid(p,d){
  const g=UI.grp('기본 틀<small>누르면 그 모양으로</small>');
  g.body.appendChild(el('p','grp-d','PPT 레이아웃처럼 골라 시작하고, 미리보기 위 <b>열 머리(A B C)</b> · 왼쪽 <b>행 머리(1 2 3)</b>로 줄을 고르거나 사이를 끌어 크기를 바꿉니다.'));
  const list=el('div','tpl-grid');
  GRID_PRESETS.forEach(function(pr){
    const b=el('button','tpl'+(d.preset===pr.id?' on':''),thumbSvg(gridFromPreset(pr),92)+'<span>'+esc(pr.name)+'</span>');
    on(b,'click',async()=>{ if(!(await confirmReplace())) return; const nd=gridFromPreset(pr); if(pr.look) replaceDoc(nd); else replaceDoc(keepLook(nd,S.doc)); });
    list.appendChild(b);
  });
  g.body.appendChild(list);
  p.appendChild(g);
  p.appendChild(unitDesigner(d));
}
/* 한 칸 디자인: 묶음 하나(사진 · 글 칸 / 제목 칸 / 비운 칸)를 먼저 만들고 몇 행 × 몇 열로 늘어놓는다 */
function unitDesigner(d){
  const g=UI.grp('한 칸 디자인<small>묶음 → 행 × 열</small>',{fold:true,open:true,key:'unit'});
  const U=S.ui.unit=S.ui.unit||clone(d.unit||{u:GRID_PRESETS[0].unit,R:2,C:3,labels:''});
  const u=U.u;
  u.rgap=u.rgap||[]; u.cgap=u.cgap||[];
  g.body.appendChild(el('p','grp-d','먼저 <b>한 칸</b>(줄 · 열 묶음일 수도)을 만듭니다. 작은 칸을 누를 때마다 <b>사진 · 글 칸 → 제목 칸 → 비운 칸</b>으로 바뀝니다.'));
  const box=el('div','unit-ed');
  const paint=function(){
    box.innerHTML='';
    const tb=el('div','unit-tb');
    const mx=Math.max.apply(null,u.cols), my=Math.max.apply(null,u.rows), k=Math.min(150/Math.max(1,u.cols.reduce((a,b)=>a+b,0)),120/Math.max(1,u.rows.reduce((a,b)=>a+b,0)));
    tb.style.gridTemplateColumns=u.cols.map(w=>Math.max(26,Math.round(w*k))+'px').join(' ');
    tb.style.gridTemplateRows=u.rows.map(h=>Math.max(22,Math.round(h*k))+'px').join(' ');
    u.rows.forEach(function(_,i){ u.cols.forEach(function(__,j){
      const r=(u.roles[i]||[])[j]||'hole';
      const c=el('button','unit-c r-'+r,ico({hole:'hole',label:'lbl',blank:'blank'}[r],16));
      c.title={hole:'사진 · 글 칸',label:'제목 칸',blank:'비운 칸'}[r]+' — 누르면 바뀜';
      on(c,'click',()=>{ u.roles[i]=u.roles[i]||[]; u.roles[i][j]={hole:'label',label:'blank',blank:'hole'}[r]; paint(); });
      tb.appendChild(c);
    }); });
    box.appendChild(tb);
    /* 행 · 열 수와 크기 */
    const sz=el('div','unit-sz');
    const trk=function(name,arr,ax){
      const row=el('div','unit-row'); row.appendChild(el('span','lb',name));
      arr.forEach(function(v,i){
        const n=UI.num({value:v,min:16,max:4000,onChange:x=>{ arr[i]=Math.round(x); paint(); }}); n.title=(i+1)+'번째 '+(ax==='r'?'높이':'폭'); row.appendChild(n);
      });
      const pl=el('button','mini-b',gico('plus','+')); pl.title=(ax==='r'?'행':'열')+' 더하기';
      on(pl,'click',()=>{ if(arr.length>=4) return; arr.push(ax==='r'?Math.round(arr[arr.length-1]*.3)||60:arr[arr.length-1]); if(ax==='r') u.roles.push(u.cols.map(()=>'label')); else u.roles.forEach(rr=>rr.push('hole')); paint(); });
      const mn=el('button','mini-b',gico('minus','−')); mn.title=(ax==='r'?'행':'열')+' 빼기';
      on(mn,'click',()=>{ if(arr.length<=1) return; arr.pop(); if(ax==='r') u.roles.pop(); else u.roles.forEach(rr=>rr.pop()); paint(); });
      row.appendChild(mn); row.appendChild(pl);
      return row;
    };
    sz.appendChild(trk('높이',u.rows,'r'));
    sz.appendChild(trk('폭',u.cols,'c'));
    box.appendChild(sz);
    if(u.rows.length>1||u.cols.length>1){
      const gi=(u.rgap[0]||u.cgap[0]||'z');
      const r=el('div','unit-row'); r.appendChild(el('span','lb','묶음 안'));
      r.appendChild(UI.seg([['z','붙임'],['i','띄움']],gi,v=>{ u.rgap=u.rows.slice(1).map(()=>v); u.cgap=u.cols.slice(1).map(()=>v); }));
      box.appendChild(r);
    }
  };
  paint();
  g.body.appendChild(box);
  g.body.appendChild(UI.fld('행',UI.slider({min:1,max:12,step:1,value:U.R,onInput:v=>{ U.R=v; },onChange:v=>{ U.R=v; }})));
  g.body.appendChild(UI.fld('열',UI.slider({min:1,max:12,step:1,value:U.C,onInput:v=>{ U.C=v; },onChange:v=>{ U.C=v; }})));
  const lt=UI.text(U.labels||'',v=>{ U.labels=v; },{area:true,rows:3,ph:'제목 칸에 차례로 들어갈 글 — 한 줄에 하나',live:true});
  g.body.appendChild(UI.fld('제목 칸 글',lt,{stack:true}));
  const go=UI.btn(ico('table')+'이 묶음으로 틀 만들기',async()=>{
    if(!(await confirmReplace())) return;
    const labels=String(U.labels||'').split('\n').map(s=>s.trim()).filter(Boolean);
    change(dd=>{ dd.grid=buildFromUnit(u,U.R,U.C,labels); dd.unit=clone(U); delete dd.preset; });
    S.ui.sel=null; refreshAll();
    toast(U.R+'행 × '+U.C+'열로 만들었습니다');
  },'primary');
  go.style.marginTop='10px'; g.body.appendChild(go);
  g.body.appendChild(el('p','hint','만든 뒤에도 행 · 열 머리로 줄을 넣고 빼고, <b>표</b> 도구로 합치기 · 같게 · 묶어서 복사를 합니다.'));
  return g;
}
function frameFirst(p,d){
  const F=d.first;
  const g=UI.grp('첫인상표 모양');
  const row=el('div','fmt-cards');
  FIRST_PRESETS.forEach(function(pr){
    const nd=firstDoc(pr.F);
    const b=el('button','fmt-card'+(F.fmt===pr.F.fmt?' on':''),thumbSvg(nd,110)+'<b>'+esc(pr.name)+'</b><span>'+(pr.F.fmt==='below'?'캐릭터 아래 한 칸에 첫인상':'캐릭터 오른쪽에 첫인상 · 현인상 두 칸')+'</span>');
    on(b,'click',()=>{ if(F.fmt===pr.F.fmt) return; rebuildFirst(Object.assign({},pr.F.fmt==='side'?{fmt:'side',n:Math.min(F.n,8),cw:260,ch:260,sw:260}:{fmt:'below',n:Math.max(F.n,8),per:4,cw:220,ch:220,bh:120}),true); });
    row.appendChild(b);
  });
  g.body.appendChild(row);
  g.body.appendChild(UI.fld('캐릭터 수',UI.slider({min:1,max:60,step:1,value:F.n,onChange:v=>rebuildFirst({n:v})})));
  if(F.fmt==='below') g.body.appendChild(UI.fld('한 줄에',UI.slider({min:1,max:12,step:1,value:F.per,unit:'명',onChange:v=>rebuildFirst({per:v})})));
  else{
    const hd=UI.text(F.head,v=>rebuildFirst({head:v}),{ph:'캐릭터'}); g.body.appendChild(UI.fld('머리 칸',hd));
    F.side.forEach(function(t,i){
      const w=el('div','row'); const tx=UI.text(t,v=>{ const s=F.side.slice(); s[i]=v; rebuildFirst({side:s}); },{ph:'첫인상'});
      w.appendChild(tx);
      if(F.side.length>1){ const x=el('button','mini-b',gico('x','✕')); x.title='이 열 빼기'; on(x,'click',()=>{ const s=F.side.slice(); s.splice(i,1); rebuildFirst({side:s}); }); w.appendChild(x); }
      g.body.appendChild(UI.fld((i+1)+'번째 칸',w));
    });
    if(F.side.length<4) g.body.appendChild(UI.btn(gico('plus','+')+' 칸 더하기',()=>rebuildFirst({side:F.side.concat(['현인상'])}),'ghost sm'));
  }
  p.appendChild(g);
  const g2=UI.grp('칸 크기',{fold:true,key:'firstSize'});
  g2.body.appendChild(UI.fld('캐릭터 칸 폭',UI.slider({min:80,max:800,step:2,value:F.cw,unit:'px',onChange:v=>rebuildFirst({cw:v})})));
  g2.body.appendChild(UI.fld('캐릭터 칸 높이',UI.slider({min:80,max:800,step:2,value:F.ch,unit:'px',onChange:v=>rebuildFirst({ch:v})})));
  if(F.fmt==='below') g2.body.appendChild(UI.fld('빈칸 높이',UI.slider({min:30,max:600,step:2,value:F.bh,unit:'px',onChange:v=>rebuildFirst({bh:v})})));
  else { g2.body.appendChild(UI.fld('빈칸 폭',UI.slider({min:80,max:900,step:2,value:F.sw,unit:'px',onChange:v=>rebuildFirst({sw:v})}))); g2.body.appendChild(UI.fld('머리 칸 높이',UI.slider({min:30,max:300,step:2,value:F.headH,unit:'px',onChange:v=>rebuildFirst({headH:v})}))); }
  p.appendChild(g2);
  const g3=UI.grp('캐릭터 사진');
  g3.body.appendChild(el('p','grp-d','여러 장을 한꺼번에 고르면 캐릭터 칸에 차례로 들어갑니다. 빈칸(첫인상 칸)은 비워 두면 받은 사람이 채웁니다.'));
  g3.body.appendChild(UI.btn(ico('img')+'캐릭터 사진 한꺼번에 넣기',()=>bulkPhotos(k=>{ const c=cellOf(S.doc,k); return c&&c.ch; }),'primary'));
  g3.body.appendChild(el('p','grp-d','수 · 크기를 바꾸면 표를 다시 짭니다 (넣은 사진 · 글은 차례대로 남아요). 표 도구로 직접 고친 칸 구성은 다시 짤 때 처음 모양으로 돌아갑니다.'));
  g3.body.lastChild.style.margin='12px 0 0';
  p.appendChild(g3);
}
function rebuildFirst(patch,fmtChange){
  change(d=>{
    const keep=firstKeep(d.grid);
    Object.assign(d.first,patch);
    if(fmtChange){ d.gap=d.first.fmt==='side'?{out:18,in:18}:{out:18,in:0}; if(runsText(d.title.runs)==='첫인상표'||runsText(d.title.runs)==='첫인상 & 현인상표') d.title.runs=[{t:d.first.fmt==='side'?'첫인상 & 현인상표':'첫인상표'}]; }
    d.grid=firstGrid(d.first,keep);
  });
  S.ui.sel=null; paneFrame(); refreshInspector();
}
async function bulkPhotos(filter){
  const files=await pickFile('image/*',true); if(!files||!files.length) return;
  const geo=Preview.page&&Preview.page._geo; if(!geo) return;
  const keys=geo.cells.filter(G=>G.cell&&G.cell.role==='hole'&&filter(G.k)).map(G=>G.k);
  const empty=keys.filter(k=>!(cellOf(S.doc,k)||{}).img), use=empty.length>=files.length?empty:keys;
  busy(true,'사진을 넣는 중…');
  try{
    let n=0;
    for(let i=0;i<files.length&&i<use.length;i++){ const a=await fileToAsset(files[i]); if(a){ change(d=>{ const c=cellOf(d,use[i]); c.img={asset:a,ox:50,oy:50,dx:0,dy:0,zoom:1}; }); n++; } }
    toast(n+'장을 넣었습니다'+(files.length>use.length?' — 칸이 모자라 '+(files.length-use.length)+'장은 뺐어요':''));
  }finally{ busy(false); }
}
function frameGjp(p,d){
  const G=d.gjp;
  const g=UI.grp('구절판');
  g.body.appendChild(el('p','grp-d','가운데 정다각형에 <b>현 최애</b>, 꼭짓점에서 뻗은 선이 나눈 칸에 <b>기존 최애</b>가 들어갑니다. 기존 최애 수만큼 칸이 나뉘어요 (넷이면 5절판).'));
  const big=el('div','gjp-n','<b>'+(G.n+1)+'절판</b><span>현 최애 1 + 기존 최애 '+G.n+'</span>');
  g.body.appendChild(big);
  g.body.appendChild(UI.fld('기존 최애',UI.slider({min:3,max:12,step:1,value:G.n,unit:'명',onChange:v=>setGjpN(v)})));
  const ch=el('div','chips');
  GJP_PRESETS.forEach(function(q){ const b=el('button','chip'+(G.n===q.n?' on':''),esc(q.name)); on(b,'click',()=>setGjpN(q.n)); ch.appendChild(b); });
  g.body.appendChild(ch);
  p.appendChild(g);
  const g2=UI.grp('사진');
  const c0=G.cells[0]||{};
  const r=el('div','row wrap');
  r.appendChild(UI.btn(ico('user')+(c0.img?'현 최애 바꾸기':'현 최애 (가운데)'),()=>choosePhoto('g0'),c0.img?'ghost':'primary'));
  r.appendChild(UI.btn(ico('users')+'기존 최애 한꺼번에',()=>bulkPhotos(k=>k!=='g0'),'primary'));
  g2.body.appendChild(r);
  const cnt=G.cells.slice(1).filter(c=>c&&c.img).length;
  g2.body.appendChild(el('p','hint','기존 최애 '+cnt+' / '+G.n+'칸 · 칸을 눌러 하나씩 넣거나, 꾹(두 번) 눌러 위치를 고칩니다. 사진의 <b>옮기기</b>로 칸끼리 맞바꿔요.'));
  p.appendChild(g2);
  const g3=UI.grp('모양');
  g3.body.appendChild(UI.fld('가운데 크기',UI.slider({min:15,max:80,step:1,value:G.center,unit:'%',def:44,onInput:v=>change(dd=>{ dd.gjp.center=v; },{hist:false}),onChange:v=>change(dd=>{ dd.gjp.center=v; })})));
  g3.body.appendChild(UI.fld('돌리기',UI.slider({min:-180,max:180,step:1,value:G.rot,unit:'°',def:0,onInput:v=>change(dd=>{ dd.gjp.rot=v; },{hist:false}),onChange:v=>change(dd=>{ dd.gjp.rot=v; })})));
  g3.body.appendChild(UI.fld('틀 크기',UI.slider({min:600,max:3000,step:10,value:G.size,unit:'px',def:1080,onChange:v=>change(dd=>{ dd.gjp.size=v; })})));
  p.appendChild(g3);
}
function setGjpN(n){
  change(d=>{ const G=d.gjp; G.n=n; while(G.cells.length<n+1) G.cells.push({role:'hole'}); G.cells.length=n+1; });
  S.ui.sel=null; paneFrame(); refreshInspector();
}

/* ---------- 꾸미기 ---------- */
let STY=[];
function paneStyle(){
  const p=$('#paneStyle'); if(!p||!S.doc) return;
  const sc=$('#railScroll'), keep=sc?sc.scrollTop:0;
  p.innerHTML=''; STY=[];
  const d=S.doc;
  const set=(path,v,live)=>change(dd=>setPath(dd,path,v),{hist:!live});
  const get=path=>getPath(S.doc,path);
  function sec(key,icon,title,sum,build){
    const open=S.ui.sty===key;
    const s=el('section','sec'+(open?' open':'')); s.setAttribute('data-k',key);
    const h=el('button','sec-h','<span class="ic"><svg viewBox="0 0 24 24">'+(ICONS[icon]||'')+'</svg></span><span class="tx"><b>'+esc(title)+'</b><small></small></span>');
    h.setAttribute('aria-expanded',open);
    const sm=$('small',h);
    const put=function(){ const v=sum(S.doc); sm.innerHTML=''; if(typeof v==='string') sm.textContent=v; else if(v) sm.appendChild(v); };
    put(); STY.push(put);
    on(h,'click',function(){ S.ui.sty=open?null:key; paneStyle(); const n=$('#paneStyle .sec.open'); if(n&&n.scrollIntoView) n.scrollIntoView({block:'nearest'}); });
    s.appendChild(h);
    if(open){ const bd=el('div','sec-b'); build(bd); s.appendChild(bd); }
    p.appendChild(s);
  }
  const dot=c=>{ const i=el('i','sum-dot'); i.style.background=c||'transparent'; return i; };
  const sumC=(c,t)=>{ const w=el('span'); w.appendChild(dot(c)); w.appendChild(document.createTextNode(t)); return w; };
  const form=(into,fields)=>UI.form(fields,get,set,into);
  sec('frame','frame','틀',dd=>sumC(dd.frame.color,' 여백 '+dd.frame.pad+' · 모서리 '+dd.frame.radius),function(b){
    b.appendChild(UI.fld('틀 색',frameChips()));
    form(b,[
      {p:'frame.pad',l:'바깥 여백',t:'slider',min:0,max:240,step:1,u:'px'},
      {p:'frame.radius',l:'모서리 둥글기',t:'slider',min:0,max:120,step:1,u:'px'},
      {t:'h',l:'바깥 테두리'},
      {p:'frame.border.on',l:'테두리',t:'toggle'},
      {p:'frame.border.w',l:'두께',t:'slider',min:1,max:40,step:1,u:'px',if:g=>g('frame.border.on')},
      {p:'frame.border.inset',l:'안으로',t:'slider',min:0,max:120,step:1,u:'px',if:g=>g('frame.border.on')},
      {p:'frame.border.c',l:'테두리 색',t:'color',if:g=>g('frame.border.on')}
    ]);
  });
  if(d.kind!=='gjp'||true) sec('hole','hole','칸',dd=>'칸 사이 '+dd.gap.out+' · 묶음 안 '+dd.gap.in+(dd.hole.line.on?' · 선':''),function(b){
    form(b,[
      {p:'gap.out',l:d.kind==='gjp'?'바깥 틀 두께':'칸 사이 간격',t:'slider',min:0,max:120,step:1,u:'px'},
      {p:'gap.in',l:d.kind==='gjp'?'칸 사이 선':'묶음 안 간격',t:'slider',min:0,max:120,step:1,u:'px'},
      {t:'note',l:d.kind==='gjp'?'바깥 틀 두께는 정사각형 가장자리, 칸 사이 선은 칸과 칸 사이 굵기입니다.':'묶음 안 간격은 한 칸 디자인 안(사진과 제목 칸 사이 등)에서 <b>띄움</b>으로 둔 곳에 쓰입니다. 줄마다 간격 종류는 행 · 열 머리를 눌러 바꿉니다.'},
      {p:'hole.radius',l:'칸 모서리',t:'slider',min:0,max:120,step:1,u:'px',if:()=>d.kind!=='gjp'},
      {t:'h',l:'칸 선 (테두리)'},
      {p:'hole.line.on',l:'칸 선',t:'toggle'},
      {p:'hole.line.w',l:'선 두께',t:'slider',min:1,max:20,step:.5,u:'px',if:g=>g('hole.line.on')},
      {p:'hole.line.c',l:'선 색',t:'color',if:g=>g('hole.line.on')}
    ]);
  });
  sec('title','txt','제목',dd=>dd.title.on?(runsText(dd.title.runs).slice(0,18)||'—'):'끔',function(b){ titleEditor(b,true); });
  if(d.kind!=='gjp') sec('label','lbl','제목 칸',dd=>(dd.label.style==='box'?'상자':'틀 색 바탕')+' · '+fontLabel(dd.label.font)+' '+dd.label.size+'px',function(b){
    b.appendChild(UI.fld('모양',UI.seg([['frame','틀 색 바탕'],['box','상자 (선으로 나눔)']],d.label.style,v=>{ set('label.style',v); paneStyle(); },true),{hint:'틀 색 바탕: 틀과 같은 색에 반전된 글자 · 상자: 칸처럼 바탕을 깔고 선으로 나눔'}));
    form(b,[
      {p:'label.font',l:'글꼴',t:'font'},
      {p:'label.size',l:'글자 크기',t:'slider',min:10,max:120,step:1,u:'px'},
      {p:'label.weight',l:'굵기',t:'seg',opts:[[400,'보통'],[600,'중간'],[800,'굵게']]},
      {p:'label.color',l:'글자 색',t:'color',empty:true,emptyLabel:'자동'},
      {p:'label.bg',l:'상자 바탕',t:'color',empty:true,emptyLabel:'흰색',if:g=>g('label.style')==='box'}
    ]);
  });
  sec('text','tsize','칸 안 글',dd=>fontLabel(dd.text.font)+' '+dd.text.size+'px',function(b){
    form(b,[
      {p:'text.font',l:'글꼴',t:'font'},
      {p:'text.size',l:'글자 크기',t:'slider',min:10,max:160,step:1,u:'px'},
      {p:'text.weight',l:'굵기',t:'seg',opts:[[400,'보통'],[600,'중간'],[800,'굵게']]},
      {p:'text.color',l:'글자 색',t:'color',empty:true,emptyLabel:'자동(검정)'},
      {t:'note',l:'칸마다 다르게 하려면 칸을 고르고 오른쪽 칸 설정에서 바꿉니다. 글은 기본으로 가로 · 세로 가운데에 놓여요.'}
    ]);
  });
  sec('src','src','출처',dd=>(dd.credits||[]).length?(dd.credits.length+'개 · '+(dd.credits.map(c=>({top:'위',bottom:'아래',left:'왼쪽',right:'오른쪽'})[c.side]).join(', '))):'없음',function(b){ creditsEditor(b); });
  if(sc) sc.scrollTop=keep;
}
function stySums(){ STY.forEach(function(f){ try{ f(); }catch(e){} }); }
/* 틀 색 칩: 검정(기본) · 흰색 · 무지개(직접 고르기) */
const FRAME_CHIPS=[['#000000','검정'],['#ffffff','흰색']];
function frameChips(after){
  const w=el('div','bgc-row');
  const lc=s=>String(s||'').toLowerCase();
  const cur=lc(S.doc.frame.color);
  FRAME_CHIPS.forEach(function(q){
    const c=el('button','bgc'+(cur===q[0]?' on':'')); c.style.background=q[0]; c.title=q[1]; c.setAttribute('aria-label',q[1]);
    on(c,'click',()=>{ change(d=>{ d.frame.color=q[0]; }); $$('.bgc',w).forEach(x=>x.classList.toggle('on',x===c)); if(after) after(); stySums(); });
    w.appendChild(c);
  });
  const isFree=FRAME_CHIPS.every(q=>q[0]!==cur);
  const f=el('button','bgc free'+(isFree?' on':'')); f.title='직접 고르기'; f.setAttribute('aria-label','색 직접 고르기');
  if(isFree){ f.style.setProperty('--cur',S.doc.frame.color); f.classList.add('has'); }
  on(f,'click',()=>Picker.open({value:S.doc.frame.color,anchor:f,onInput:v=>{ change(d=>{ d.frame.color=v; },{hist:false}); f.style.setProperty('--cur',v); f.classList.add('has','on'); $$('.bgc',w).forEach(x=>x.classList.toggle('on',x===f)); },onClose:()=>{ Hist.commit(); if(after) after(); stySums(); }}));
  w.appendChild(f);
  return w;
}
/* 제목 고치기 (꾸미기 · 오른쪽 칸 설정에서 같이 쓴다) */
function titleEditor(b,full){
  const d=S.doc, T=d.title;
  const set=(path,v,live)=>change(dd=>setPath(dd,path,v),{hist:!live});
  b.appendChild(UI.fld('제목',UI.toggle(T.on,v=>{ set('title.on',v); stySums(); })));
  const rf=Rich.field({runs:T.runs,ph:'제목',rows:2,base:{font:T.font,color:T.color||frameInk(d)},onInput:(runs,live)=>{ change(dd=>{ dd.title.runs=runs; if(runsText(runs).trim()) dd.title.on=true; },{hist:!live}); stySums(); }});
  b.appendChild(UI.fld(null,rf,{stack:true,hint:'글자 일부를 끌어 고르면 그 부분만 색 · 글꼴 · 굵기 · 크기를 바꾸는 막대가 떠요.'}));
  UI.form([
    {p:'title.font',l:'글꼴',t:'font'},
    {p:'title.size',l:'글자 크기',t:'slider',min:12,max:200,step:1,u:'px'},
    {p:'title.weight',l:'굵기',t:'seg',opts:[[400,'보통'],[600,'중간'],[800,'굵게'],[920,'아주']]},
    {p:'title.color',l:'글자 색',t:'color',empty:true,emptyLabel:'자동'},
    {p:'title.align',l:'정렬',t:'seg',opts:[['left','왼쪽','al'],['center','가운데','ac'],['right','오른쪽','ar']]},
    {p:'title.gapB',l:'아래 간격',t:'slider',min:0,max:200,step:1,u:'px'},
    {p:'title.lh',l:'줄 간격',t:'slider',min:.9,max:2.4,step:.05,u:'배',if:()=>full},
    {p:'title.ls',l:'자간',t:'slider',min:-.1,max:.4,step:.005,u:'em',if:()=>full},
    {t:'h',l:'제목 상자'},
    {p:'title.box.on',l:'상자 테두리',t:'toggle'},
    {p:'title.box.w',l:'두께',t:'slider',min:1,max:20,step:.5,u:'px',if:g=>g('title.box.on')},
    {p:'title.box.pad',l:'안 여백',t:'slider',min:0,max:80,step:1,u:'px',if:g=>g('title.box.on')}
  ],p=>getPath(S.doc,p),set,b);
  const mv=UI.btn(ico('move')+'제목 옮기기',()=>{ S.ui.sel={t:'title'}; S.ui.edit={t:'title'}; Preview.overlays(); refreshInspector(); },'ghost sm');
  b.appendChild(mv);
}
function creditsEditor(b){
  const d=S.doc;
  (d.credits||[]).forEach(function(c){ b.appendChild(creditCard(c.id)); });
  b.appendChild(UI.btn(gico('plus','+')+' 출처 더하기',()=>{ const c=newCredit(); change(dd=>{ dd.credits=dd.credits||[]; dd.credits.push(c); }); S.ui.sel={t:'cr',id:c.id}; paneStyle(); refreshInspector(); },'ghost'));
  b.appendChild(el('p','hint','위 · 아래 · 왼쪽 · 오른쪽 어디든 둘 수 있어요 (왼쪽 · 오른쪽은 세로 글).'));
}
function creditCard(id){
  const c=(S.doc.credits||[]).find(x=>x.id===id); const w=el('div','cr-card');
  if(!c) return w;
  const set=(k,v,live)=>change(dd=>{ const x=(dd.credits||[]).find(y=>y.id===id); if(x) setPath(x,k,v); },{hist:!live});
  const rf=Rich.field({runs:c.runs,ph:'출처 · 만든 사람',rows:1,base:{font:c.font,color:c.color||frameInk(S.doc)},onInput:(runs,live)=>{ set('runs',runs,live); stySums(); }});
  w.appendChild(rf);
  const r1=el('div','row wrap');
  r1.appendChild(UI.seg([['top','위','yt'],['bottom','아래','yb'],['left','왼쪽','xl'],['right','오른쪽','xr']],c.side,v=>{ set('side',v); stySums(); }));
  r1.appendChild(UI.seg([['start','처음','al'],['center','가운데','ac'],['end','끝','ar']],c.align,v=>set('align',v)));
  w.appendChild(r1);
  w.appendChild(UI.fld('크기',UI.slider({min:8,max:80,step:1,value:+c.size||22,unit:'px',onInput:v=>set('size',v,true),onChange:v=>set('size',v)})));
  w.appendChild(UI.fld('글꼴',UI.select(Fonts.options(),c.font||'pretendard',v=>set('font',v))));
  w.appendChild(UI.fld('색',UI.color(c.color,v=>set('color',v,true),{allowEmpty:true,ph:'자동'})));
  const del=UI.btn(ico('trash')+'빼기',()=>{ change(dd=>{ dd.credits=dd.credits.filter(x=>x.id!==id); }); if(S.ui.sel&&S.ui.sel.id===id) S.ui.sel=null; paneStyle(); refreshInspector(); },'ghost sm');
  w.appendChild(del);
  return w;
}

/* ---------- 설정 ---------- */
function paneSettings(){
  const p=$('#paneSettings'); if(!p) return;
  p.innerHTML='';
  const g=UI.grp('화면');
  g.body.appendChild(UI.fld('어두운 화면',UI.toggle(document.documentElement.classList.contains('dark'),v=>setDark(v))));
  const u=UIScale.get();
  [['fs','글자 크기'],['pad','여백'],['btn','단추 크기']].forEach(function(q){
    g.body.appendChild(UI.fld(q[1],UI.slider({min:80,max:140,step:5,value:u[q[0]],unit:'%',def:100,onChange:v=>UIScale.set(q[0],v)})));
  });
  p.appendChild(g);
  const g2=UI.grp('이미지 저장');
  g2.body.appendChild(UI.fld('배율',UI.seg([[1,'1×'],[2,'2×'],[3,'3×']],Settings.scale,v=>{ Settings.scale=+v; saveSettings(); }),{hint:'2× 면 1080px 틀이 2160px 이미지로 저장됩니다 (아주 크면 자동으로 낮춤).'}));
  p.appendChild(g2);
  const g3=UI.grp('글꼴',{fold:true,key:'fonts'});
  g3.body.appendChild(el('p','grp-d','가진 글꼴 파일(ttf · otf · woff · woff2)을 올리면 이 기기에서만 씁니다. 링크로 공유한 틀에는 들어가지 않아요(받은 사람은 기본 글꼴로 보여요).'));
  Object.keys(Fonts.user).forEach(function(id){
    const f=Fonts.user[id], r=el('div','row');
    r.appendChild(el('span','grow',esc(f.label)));
    r.appendChild(UI.btn(ico('trash'),async()=>{ await Fonts.removeUser(f.key); paneSettings(); },'ghost sm ico'));
    g3.body.appendChild(r);
  });
  g3.body.appendChild(UI.btn(gico('plus','+')+' 글꼴 올리기',async()=>{
    const f=await pickFile('.ttf,.otf,.woff,.woff2'); if(!f) return;
    try{ const k=await Fonts.addFile(f); toast(Fonts.label(k)+' 글꼴을 올렸습니다'); paneSettings(); paneStyle(); }catch(e){ toast(e.message||'글꼴을 읽지 못했습니다','warn'); }
  },'ghost'));
  g3.body.appendChild(UI.btn('글꼴 저작권',()=>showLicenses(),'ghost sm'));
  p.appendChild(g3);
  const g4=UI.grp('데이터',{fold:true,key:'data'});
  g4.body.appendChild(el('p','grp-d','틀 · 사진 목록 · 설정은 이 브라우저에만 저장됩니다 (서버로 보내지 않아요).'));
  g4.body.appendChild(UI.btn(ico('trash')+'이 기기에 저장한 것 모두 지우기',async()=>{
    if(!(await Modal.confirm('모두 지울까요?','세 탭의 틀 · 넣은 사진 · 사진 목록 · 올린 글꼴이 모두 지워집니다.','모두 지우기'))) return;
    const all=await Store.all()||{};
    await Promise.all(Object.keys(all).map(k=>Store.del(k)));
    try{ ['im.tab','im.kind','im.settings'].forEach(k=>localStorage.removeItem(k)); }catch(e){}
    location.hash=''; location.reload();
  },'danger sm'));
  p.appendChild(g4);
  p.appendChild(el('p','hint ver','이메레스 메이커 '+esc(String(VERSION))));
}
const Settings={scale:2};
function loadSettings(){ try{ Object.assign(Settings,JSON.parse(localStorage.getItem('im.settings')||'{}')); }catch(e){} }
function saveSettings(){ try{ localStorage.setItem('im.settings',JSON.stringify(Settings)); }catch(e){} }
function setDark(v){ document.documentElement.classList.toggle('dark',v); try{ localStorage.setItem('mm.dark',v?'1':'0'); }catch(e){} }
function showLicenses(){
  const b=el('div','help-b');
  b.appendChild(el('p','hint','이메레스 메이커에 넣어 둔 글꼴과 저작권입니다. 글꼴은 웹에서 빨리 쓰도록 글자 범위별 조각(woff2)으로 나눠 두었고, 글꼴 파일 자체를 팔거나 나눠 주는 용도로는 쓸 수 없습니다. 만든 이미지는 자유롭게 쓰셔도 됩니다.'));
  Fonts.list.forEach(function(f){
    const L=f.license||{};
    const d=el('div','lic');
    d.innerHTML='<b>'+esc(f.label)+'</b> — '+esc(L.name||'')+'<br>'+esc(L.holder||'')+(L.note?'<br><span class="hint">'+esc(L.note)+'</span>':'')+(L.url?'<br><a href="'+esc(L.url)+'" target="_blank" rel="noopener">'+esc(L.url)+'</a>':'');
    b.appendChild(d);
  });
  b.appendChild(el('p','hint','SIL Open Font License 1.1 전문: https://openfontlicense.org — 글꼴을 다시 배포할 때는 이 표기를 함께 남겨 주세요.')).style.marginTop='10px';
  Modal.open({title:'글꼴 저작권',body:b,buttons:[{t:'닫기',pri:true}]});
}

/* ---------- 참여(빈칸 채우기) ---------- */
function paneFill(){
  const p=$('#paneFill'); if(!p||!S.fill) return;
  p.innerHTML='';
  const cnt=holeCount(S.doc);
  const g=UI.grp('빈칸 채우기');
  g.body.appendChild(el('div','fill-cnt','<b>'+cnt.filled+'</b><span>/ '+cnt.all+' 칸 채움</span>'));
  g.body.appendChild(el('p','grp-d','받은 틀의 빈칸을 눌러 <b>사진</b>이나 <b>글</b>을 넣으세요. 사진은 꾹(PC는 두 번) 눌러 위치 · 크기를 고치고, <b>옮기기</b>로 칸끼리 맞바꿉니다. 만든 사람이 채운 칸은 잠겨 있어요. 채운 것은 이 기기에 저장됩니다.'));
  const r=el('div','col');
  r.appendChild(UI.btn(ico('save')+'흰 배경 PNG 저장',()=>exportPng('white'),'primary'));
  r.appendChild(UI.btn(ico('save')+'투명 배경 PNG 저장',()=>exportPng('none'),'ghost'));
  g.body.appendChild(r);
  p.appendChild(g);
  const g2=UI.grp('더 하기',{fold:true,key:'fillMore'});
  g2.body.appendChild(UI.btn(ico('frame')+'이 틀로 내 틀 만들기',async()=>{
    if(!(await Modal.confirm('이 틀을 내 '+KIND_NAME[S.doc.kind]+' 탭으로 가져올까요?','지금 그 탭에서 만들던 틀은 이걸로 바뀝니다. 칸 잠금은 풀려요.','가져오기'))) return;
    const d=clone(S.doc); docCells(d).forEach(c=>{ if(c) delete c.lock; });
    leaveFill(); openDoc(d);
  },'ghost'));
  g2.body.appendChild(UI.btn(ico('reset')+'채운 것 모두 지우기',async()=>{
    if(!(await Modal.confirm('채운 것을 지울까요?','받은 틀 처음 모양으로 돌아갑니다.','지우기'))) return;
    change(d=>{ docCells(d).forEach(c=>{ if(c&&c.role==='hole'&&!c.lock){ delete c.img; delete c.txt; } }); });
    paneFill();
  },'ghost'));
  g2.body.appendChild(UI.btn('채우기 끝내고 메이커로',()=>{ leaveFill(); },'ghost'));
  p.appendChild(g2);
}

/* ---------- 위 색 막대 ---------- */
function bgBar(){
  const b=$('#bgBar'); if(!b||!S.doc) return;
  if($('.sld.drag',b)) return;
  b.innerHTML=''; b.hidden=false;
  setTimeout(()=>{ dockPlace(); },0);
  const d=S.doc;
  if(!S.fill){
    const dot=el('button','bgdot'+(S.ui.bgOpen==='frame'?' on':''),'<i></i><span>틀 색</span>');
    $('i',dot).style.background=d.frame.color;
    on(dot,'click',()=>{ S.ui.bgOpen=S.ui.bgOpen==='frame'?false:'frame'; bgBar(); });
    b.appendChild(dot);
    b.appendChild(tgl('칸 선',!!d.hole.line.on,()=>{ change(dd=>{ dd.hole.line.on=!dd.hole.line.on; }); bgBar(); stySums(); },'칸 테두리 선 켜고 끄기'));
    if(d.kind!=='gjp') b.appendChild(tgl('제목',!!d.title.on,()=>{ change(dd=>{ dd.title.on=!dd.title.on; }); bgBar(); stySums(); },'제목 켜고 끄기'));
  }
  b.appendChild(tgi('checker','투명 보기',!!S.ui.checker,()=>{ S.ui.checker=!S.ui.checker; scheduleRender(); bgBar(); },'빈칸을 투명(체크 무늬)으로 보기'));
  const sz=el('button','bgdot pic size'+(S.ui.bgOpen==='size'?' on':''),'<i>'+ico('size')+'</i><span class="szv">'+sizeLabel()+'</span>');
  sz.title='틀 크기 (저장 배율 '+Settings.scale+'×)';
  if(!S.fill) on(sz,'click',()=>{ S.ui.bgOpen=S.ui.bgOpen==='size'?false:'size'; bgBar(); });
  b.appendChild(sz);
  function tgi(icon,label,v,fn,title){ const t=el('button','bgdot ico'+(v?' on':''),'<i>'+ico(icon)+'</i>'); t.title=(title||label)+' — '+(v?'켜짐':'꺼짐'); t.setAttribute('aria-label',label); t.setAttribute('role','switch'); t.setAttribute('aria-checked',!!v); on(t,'click',fn); return t; }
  function tgl(label,v,fn,title){ const t=el('button','bgdot tg'+(v?' on':''),'<span class="sw"></span><span>'+label+'</span>'); t.title=title||label; t.setAttribute('role','switch'); t.setAttribute('aria-checked',!!v); on(t,'click',fn); return t; }
  if(!S.ui.bgOpen) return;
  const pill=el('div','bgpill');
  if(S.ui.bgOpen==='frame'){
    pill.appendChild(frameChips(()=>bgBar()));
    const r=el('div','bg-row'); r.appendChild(el('span','lbl','바깥 여백'));
    r.appendChild(UI.slider({min:0,max:240,step:1,value:+d.frame.pad,unit:'px',noSteps:true,onInput:v=>change(dd=>{ dd.frame.pad=v; },{hist:false}),onChange:v=>{ change(dd=>{ dd.frame.pad=v; }); stySums(); }}));
    pill.appendChild(r);
    const r2=el('div','bg-row'); r2.appendChild(el('span','lbl',d.kind==='gjp'?'칸 사이 선':'칸 사이'));
    const gk=d.kind==='gjp'?'in':'out';
    r2.appendChild(UI.slider({min:0,max:120,step:1,value:+d.gap[gk],unit:'px',noSteps:true,onInput:v=>change(dd=>{ dd.gap[gk]=v; },{hist:false}),onChange:v=>{ change(dd=>{ dd.gap[gk]=v; }); stySums(); }}));
    pill.appendChild(r2);
  }else if(S.ui.bgOpen==='size'){
    pill.appendChild(el('span','lbl','폭 맞추기'));
    const row=el('div','bg-row');
    [720,1080,1200,1600,2000].forEach(function(w){ const c=el('button','chip',w+''); c.title='틀 전체를 폭 '+w+'px 로 늘이거나 줄이기 (칸 · 글자 · 여백 같은 비율로)'; on(c,'click',()=>{ fitWidth(w); }); row.appendChild(c); });
    pill.appendChild(row);
    pill.appendChild(el('span','hint','칸 · 간격 · 글자 크기를 같은 비율로 바꿉니다. 저장 배율은 설정에서 ('+Settings.scale+'×).'));
  }
  b.appendChild(pill);
}
function sizeLabel(){ const pg=Preview.page; return pg?pg.offsetWidth+'×'+pg.offsetHeight:'—'; }
function bgBarSync(){
  /* 펼친 칸이 없으면 통째로 다시 (되돌리기 · 다른 곳에서 바꾼 값까지 맞춘다) — 펼쳐 둔 동안은 슬라이더를 끊지 않게 숫자만 */
  if(!S.ui.bgOpen){ const sig=JSON.stringify([S.doc.kind,S.doc.frame.color,S.doc.hole.line.on,S.doc.title.on,S.ui.checker,S.fill?1:0]); if(sig!==bgBarSync.sig){ bgBarSync.sig=sig; bgBar(); return; } }
  const v=$('#bgBar .szv'); if(v) v.textContent=sizeLabel();
}
/* 틀 전체를 같은 비율로 */
function scaleDoc(d,k){
  const R=v=>Math.max(0,Math.round((+v||0)*k*100)/100), I=v=>Math.max(1,Math.round((+v||0)*k));
  d.frame.pad=R(d.frame.pad); d.frame.radius=R(d.frame.radius); d.frame.border.w=R(d.frame.border.w); d.frame.border.inset=R(d.frame.border.inset);
  d.hole.radius=R(d.hole.radius); d.hole.line.w=R(d.hole.line.w);
  d.gap.out=R(d.gap.out); d.gap.in=R(d.gap.in);
  ['title','label','text'].forEach(x=>{ d[x].size=I(d[x].size); });
  d.title.gapB=R(d.title.gapB); d.title.dx=R(d.title.dx); d.title.dy=R(d.title.dy); d.title.box.w=R(d.title.box.w); d.title.box.pad=R(d.title.box.pad);
  (d.credits||[]).forEach(c=>{ c.size=I(c.size); });
  docCells(d).forEach(c=>{ if(c&&c.txt&&c.txt.size) c.txt.size=I(c.txt.size); });
  if(d.kind==='gjp') d.gjp.size=I(d.gjp.size);
  else { d.grid.cols=d.grid.cols.map(I); d.grid.rows=d.grid.rows.map(I); if(d.first){ ['cw','ch','bh','sw','headH'].forEach(x=>{ d.first[x]=I(d.first[x]); }); } }
}
function fitWidth(w){
  const pg=Preview.page; if(!pg) return;
  const k=w/pg.offsetWidth; if(Math.abs(k-1)<.002) return;
  change(d=>scaleDoc(d,k));
  setTimeout(()=>{ const pw=Preview.page&&Preview.page.offsetWidth; if(pw&&Math.abs(pw-w)>1) change(d=>scaleDoc(d,w/pw),{hist:false}); bgBarSync(); toast('폭 '+w+'px 로 맞췄습니다'); },80);
  refreshPanes(['frame','style']);
}

/* ---------- 오른쪽: 칸 설정 ---------- */
function refreshInspector(){
  const r=$('#railR'), box=$('#inspector'); if(!r||!box) return;
  const s=S.ui.sel;
  const show=!!s;
  r.hidden=!show;
  document.body.classList.toggle('insp-open',show);
  if(!show){ box.innerHTML=''; Rich.hide(); if(Preview.page) requestAnimationFrame(()=>{ Preview.fit(); Preview.overlays(); }); return; }
  const keep=box.scrollTop;
  box.innerHTML='';
  const head=el('div','insp-head');
  const x=el('button','x',gico('x','✕')); x.title='고르기 풀기'; on(x,'click',()=>clearSel());
  if(s.t==='title'){ head.appendChild(el('b',null,'제목')); head.appendChild(x); box.appendChild(head); const tb=el('div','insp-sec'); box.appendChild(tb); titleEditor(tb,false); }
  else if(s.t==='cr'){ head.appendChild(el('b',null,'출처')); head.appendChild(x); box.appendChild(head); const cb=el('div','insp-sec'); cb.appendChild(creditCard(s.id)); box.appendChild(cb); }
  else if(s.t==='rows'||s.t==='cols'){ trackInspector(box,head,x,s); }
  else cellInspector(box,head,x);
  box.scrollTop=keep;
  if(S.ui.focusTxt){ S.ui.focusTxt=false; const f=$('.rich',box); if(f) setTimeout(()=>{ f.focus(); try{ const rg=document.createRange(); rg.selectNodeContents(f); getSelection().removeAllRanges(); getSelection().addRange(rg); }catch(e){} },60); }
  if(Preview.page) requestAnimationFrame(()=>{ Preview.fit(); Preview.overlays(); });
}
function cellName(k){
  if(/^g/.test(k)){ const i=+k.slice(1); return i===0?'가운데 (현 최애)':'기존 최애 '+i; }
  const p=gPos(k); return COL_NAME(p[1])+(p[0]+1);
}
function cellInspector(box,head,x){
  const keys=selKeys(), d=S.doc;
  const ek=keys.filter(canEditCell);
  const one=keys.length===1?keys[0]:null, c=one&&cellOf(d,one);
  head.appendChild(el('b',null,one?esc(cellName(one))+' 칸':keys.length+'칸 고름'));
  head.appendChild(x); box.appendChild(head);
  if(!ek.length){ box.appendChild(el('p','hint','만든 사람이 채워 둔 칸이라 바꿀 수 없어요.')); return; }
  /* 칸 종류 */
  if(d.kind!=='gjp'&&!S.fill){
    const roles=new Set(ek.map(k=>(cellOf(d,k)||{}).role));
    const sg=el('div','role-seg');
    ROLES.forEach(function(r){
      const b=el('button',roles.size===1&&roles.has(r[0])?'on':'',ico(r[2],18)+'<span>'+r[1]+'</span>'); b.title=r[1];
      on(b,'click',()=>{ setRole(ek,r[0]); });
      sg.appendChild(b);
    });
    box.appendChild(sg);
  }
  const allBlank=ek.every(k=>(cellOf(d,k)||{}).role==='blank');
  if(allBlank){ box.appendChild(el('p','hint','비운 칸은 틀 색으로 메워집니다 (사진 · 글을 넣을 수 없음).')); }
  /* 사진 */
  const holes=ek.filter(k=>(cellOf(d,k)||{}).role==='hole');
  if(one&&c&&c.role==='hole'){
    const g=el('div','insp-sec'); g.appendChild(el('div','insp-t','사진'));
    if(c.img){
      const r=el('div','ph-row');
      const th=el('img','ph-th'); th.src=Assets.url(c.img.asset); th.alt=''; r.appendChild(th);
      const bs=el('div','col');
      bs.appendChild(UI.btn(ico('move')+'위치 · 크기',()=>{ S.ui.edit={t:'photo',k:one}; Preview.overlays(); },'ghost sm'));
      bs.appendChild(UI.btn(ico('img')+'바꾸기',()=>choosePhoto(one),'ghost sm'));
      const mono=UI.btn(ico('mono')+'흑백',()=>{ change(dd=>{ const cc=cellOf(dd,one); cc.img.mono=!cc.img.mono; }); refreshInspector(); },'ghost sm'+(c.img.mono?' on':''));
      bs.appendChild(mono);
      bs.appendChild(UI.btn(ico('trash')+'빼기',()=>{ change(dd=>{ delete cellOf(dd,one).img; }); refreshInspector(); Preview.under(); },'ghost sm'));
      r.appendChild(bs); g.appendChild(r);
    }else{
      g.appendChild(UI.btn(ico('img')+'사진 넣기',()=>choosePhoto(one),'primary'));
      g.appendChild(el('p','hint',S.fill?'사진 대신 아래에 글만 써도 됩니다.':'비워 두면 <b>빈칸</b> — 투명으로 저장되고, 참여 링크를 받은 사람이 채웁니다. 사진 파일을 칸에 끌어 놓아도 돼요.'));
    }
    box.appendChild(g);
  }else if(holes.length>1&&!S.fill){
    const g=el('div','insp-sec'); g.appendChild(el('div','insp-t','사진'));
    g.appendChild(UI.btn(ico('img')+'여러 장 차례로 넣기',()=>bulkPhotos(k=>holes.indexOf(k)>=0),'ghost'));
    box.appendChild(g);
  }
  /* 글 */
  const txKeys=ek.filter(k=>(cellOf(d,k)||{}).role!=='blank');
  if(txKeys.length){
    const g=el('div','insp-sec'); g.appendChild(el('div','insp-t',c&&c.role==='label'?'제목 칸 글':'글'));
    if(one&&c){
      const T=c.txt||{};
      const base=c.role==='label'?d.label:d.text;
      const rf=Rich.field({runs:T.runs,rows:2,ph:c.role==='label'?'제목 칸 글':'칸에 넣을 글 (비우면 글 없음)',base:{font:T.font||base.font,color:c.role==='label'?labelInk(d,c):holeTextInk(d,c)},onInput:(runs,live)=>{
        change(dd=>{ const cc=cellOf(dd,one); if(!cc) return; if(runsText(runs)) { cc.txt=cc.txt||{}; cc.txt.runs=runs; } else if(cc.txt){ cc.txt.runs=[]; } },{hist:!live});
        if(!live) Preview.under();
      }});
      g.appendChild(rf);
      if(T.box&&T.box.w) g.appendChild(UI.btn('옮긴 글 원래 자리로',()=>{ change(dd=>{ delete cellOf(dd,one).txt.box; }); refreshInspector(); },'ghost sm'));
      else if(runsText(T.runs).trim()) g.appendChild(UI.btn(ico('move')+'글 옮기기',()=>{ S.ui.edit={t:'text',k:one}; Preview.overlays(); },'ghost sm'));
    }
    g.appendChild(UI.fld('정렬',alignGrid(txKeys)));
    const T0=((cellOf(d,txKeys[0])||{}).txt)||{}, lbl=(cellOf(d,txKeys[0])||{}).role==='label', base=lbl?d.label:d.text;
    const setT=(o,live)=>change(dd=>txKeys.forEach(k=>{ const cc=cellOf(dd,k); if(!cc) return; cc.txt=cc.txt||{runs:[]}; Object.keys(o).forEach(q=>{ if(o[q]==null||o[q]==='') delete cc.txt[q]; else cc.txt[q]=o[q]; }); }),{hist:!live});
    g.appendChild(UI.fld('크기',UI.slider({min:8,max:200,step:1,value:+T0.size||+base.size,unit:'px',onReset:()=>{ setT({size:null}); return +base.size; },onInput:v=>setT({size:v},true),onChange:v=>setT({size:v})})));
    g.appendChild(UI.fld('글꼴',UI.select([{v:'',l:'기본 ('+fontLabel(base.font)+')'}].concat(Fonts.options()),T0.font||'',v=>setT({font:v}))));
    g.appendChild(UI.fld('글자 색',UI.color(T0.color||'',v=>setT({color:v},true),{allowEmpty:true,ph:'자동'})));
    if(lbl&&!S.fill){
      const ls=(cellOf(d,txKeys[0])||{}).ls||'';
      g.appendChild(UI.fld('이 칸 모양',UI.seg([['','꾸미기대로'],['frame','틀 색'],['box','상자']],ls,v=>change(dd=>txKeys.forEach(k=>{ const cc=cellOf(dd,k); if(v) cc.ls=v; else delete cc.ls; })))));
    }
    box.appendChild(g);
  }
  /* 표 */
  if(d.kind!=='gjp'&&!S.fill&&S.ui.sel&&S.ui.sel.t==='cells'){
    const s=S.ui.sel, g=el('div','insp-sec'); g.appendChild(el('div','insp-t','표'));
    const r=el('div','row wrap');
    const isRange=s.r0!==s.r1||s.c0!==s.c1;
    const at=one?gridAt(d.grid,gPos(one)[0],gPos(one)[1]):null;
    if(isRange) r.appendChild(UI.btn(ico('mergeC')+'합치기',()=>{ change(dd=>{ const m=gridMerge(dd.grid,s.r0,s.c0,s.r1,s.c1); if(m) S.ui.sel={t:'cells',r0:m[0],c0:m[1],r1:m[0],c1:m[1]}; }); refreshInspector(); },'ghost sm'));
    if(at&&((at.cell.rs||1)>1||(at.cell.cs||1)>1)) r.appendChild(UI.btn(ico('splitC')+'나누기',()=>{ change(dd=>gridSplit(dd.grid,at.r,at.c)); refreshInspector(); },'ghost sm'));
    r.appendChild(UI.btn(ico('rowAdd')+'아래 행',()=>insertNear('r'),'ghost sm'));
    r.appendChild(UI.btn(ico('colAdd')+'옆 열',()=>insertNear('c'),'ghost sm'));
    g.appendChild(r);
    if(one){
      const p=gPos(one);
      g.appendChild(UI.fld(COL_NAME(p[1])+'열 폭',UI.slider({min:16,max:2000,step:1,value:d.grid.cols[p[1]],unit:'px',onInput:v=>change(dd=>gridSize(dd.grid,'c',[p[1]],v),{hist:false}),onChange:v=>change(dd=>gridSize(dd.grid,'c',[p[1]],v))})));
      g.appendChild(UI.fld((p[0]+1)+'행 높이',UI.slider({min:16,max:2000,step:1,value:d.grid.rows[p[0]],unit:'px',onInput:v=>change(dd=>gridSize(dd.grid,'r',[p[0]],v),{hist:false}),onChange:v=>change(dd=>gridSize(dd.grid,'r',[p[0]],v))})));
    }
    box.appendChild(g);
  }
  /* 비우기 */
  const filled=ek.filter(k=>{ const cc=cellOf(d,k); return cc&&(cc.img||(cc.txt&&runsText(cc.txt.runs))); });
  if(filled.length) box.appendChild(UI.btn(ico('trash')+'칸 비우기',()=>{ change(dd=>filled.forEach(k=>{ const cc=cellOf(dd,k); delete cc.img; if(cc.role==='hole') delete cc.txt; })); refreshInspector(); Preview.under(); },'ghost sm'));
  if(!S.fill&&d.kind!=='gjp') box.appendChild(el('p','hint','Shift 를 누른 채 누르거나 끌면 여러 칸 · 휴대폰은 아래 단추로'+(IS_TOUCH?'':'')));
  if(IS_TOUCH&&!S.fill&&d.kind!=='gjp'){ const m=UI.btn((S.ui.multi?'여러 칸 고르기 끝':'여러 칸 고르기'),()=>{ S.ui.multi=!S.ui.multi; refreshInspector(); },'ghost sm'+(S.ui.multi?' on':'')); box.appendChild(m); }
}
function trackInspector(box,head,x,s){
  const d=S.doc, g=d.grid, ax=s.t==='rows'?'r':'c', a=Math.min(s.a,s.b), b=Math.max(s.a,s.b);
  const T=ax==='r'?g.rows:g.cols, G=ax==='r'?g.rg:g.cg, name=i=>ax==='r'?(i+1)+'':COL_NAME(i);
  const idx=[]; for(let i=a;i<=b;i++) idx.push(i);
  head.appendChild(el('b',null,(a===b?name(a):name(a)+'~'+name(b))+(ax==='r'?'행':'열')));
  head.appendChild(x); box.appendChild(head);
  const sec=el('div','insp-sec');
  sec.appendChild(UI.fld(ax==='r'?'높이':'폭',UI.slider({min:16,max:2000,step:1,value:T[a],unit:'px',onInput:v=>change(dd=>gridSize(dd.grid,ax,idx,v),{hist:false}),onChange:v=>change(dd=>gridSize(dd.grid,ax,idx,v))}),{hint:idx.length>1?'고른 '+idx.length+'줄 모두 같은 크기로':''}));
  const r=el('div','row wrap');
  if(idx.length>1) r.appendChild(UI.btn(ico(ax==='r'?'eqH':'eqW')+'고른 줄 같게',()=>{ change(dd=>gridEqual(dd.grid,ax,idx)); refreshInspector(); },'ghost sm'));
  r.appendChild(UI.btn(ico(ax==='r'?'eqH':'eqW')+'모두 같게',()=>{ change(dd=>gridEqual(dd.grid,ax,null)); refreshInspector(); },'ghost sm'));
  r.appendChild(UI.btn(ico(ax==='r'?'eqH':'eqW')+'홀 · 짝 번갈아 같게',()=>{ change(dd=>gridAlt(dd.grid,ax)); refreshInspector(); },'ghost sm'));
  sec.appendChild(r);
  box.appendChild(sec);
  const s2=el('div','insp-sec'); s2.appendChild(el('div','insp-t','넣기 · 빼기'));
  const r2=el('div','row wrap');
  r2.appendChild(UI.btn(ico(ax==='r'?'rowAdd':'colAdd')+(ax==='r'?'위에':'왼쪽에'),()=>{ change(dd=>gridInsert(dd.grid,ax,a)); S.ui.sel={t:s.t,a:a+1,b:b+1}; refreshInspector(); },'ghost sm'));
  r2.appendChild(UI.btn(ico(ax==='r'?'rowAdd':'colAdd')+(ax==='r'?'아래에':'오른쪽에'),()=>{ change(dd=>gridInsert(dd.grid,ax,b+1)); refreshInspector(); },'ghost sm'));
  r2.appendChild(UI.btn(ico(ax==='r'?'dupB':'dupR')+'묶어서 복사…',()=>dupAsk(ax,[a,b]),'ghost sm'));
  r2.appendChild(UI.btn(ico(ax==='r'?'rowDel':'colDel')+'빼기',()=>delTracks(ax,[a,b]),'ghost sm'));
  s2.appendChild(r2);
  box.appendChild(s2);
  /* 간격 종류: 이 줄들 사이 / 뒤 */
  const s3=el('div','insp-sec'); s3.appendChild(el('div','insp-t','줄 사이 간격'));
  const GC=[['o','칸 사이'],['i','묶음 안'],['z','붙임']];
  if(b<T.length-1){ const v=G[b]; s3.appendChild(UI.fld(name(b)+' 뒤',UI.seg(GC,v,nv=>change(dd=>{ (ax==='r'?dd.grid.rg:dd.grid.cg)[b]=nv; })))); }
  if(a>0){ const v=G[a-1]; s3.appendChild(UI.fld(name(a)+' 앞',UI.seg(GC,v,nv=>change(dd=>{ (ax==='r'?dd.grid.rg:dd.grid.cg)[a-1]=nv; })))); }
  if(b>a) s3.appendChild(UI.fld('고른 줄 안',UI.seg(GC,null,nv=>change(dd=>{ const A=ax==='r'?dd.grid.rg:dd.grid.cg; for(let i=a;i<b;i++) A[i]=nv; }))));
  s3.appendChild(el('p','hint','칸 사이 = 꾸미기 ‘칸 사이 간격’, 묶음 안 = ‘묶음 안 간격’, 붙임 = 0 (사진과 제목 칸을 붙일 때).'));
  box.appendChild(s3);
  const s4=el('div','insp-sec'); s4.appendChild(el('div','insp-t','칸 종류 (고른 줄 모두)'));
  const sg=el('div','role-seg');
  ROLES.forEach(function(r){ const bt=el('button',null,ico(r[2],18)+'<span>'+r[1]+'</span>'); on(bt,'click',()=>setRole(selKeys(),r[0])); sg.appendChild(bt); });
  s4.appendChild(sg); box.appendChild(s4);
}
