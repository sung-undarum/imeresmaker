/* ============================================================
   RENDER — 문서 → 한 장(DOM). 미리보기와 PNG 가 같은 것을 쓴다.
   틀은 SVG 한 장: 바깥 큰 사각형에서 칸 모양을 뚫는다(evenodd) → 빈칸은 투명 그대로.
   칸에 넣은 사진 · 글은 틀 아래(사진) / 위(글 칸 · 제목)에 겹친다
   ============================================================ */
function docCellsOf(d){ return d.kind==='gjp'?d.gjp.cells:Object.keys(d.grid.cells).map(x=>d.grid.cells[x]); }
function docFontKeys(d){
  if(d.bake){   /* 구운 틀: 빈칸에 쓸 글꼴만 */
    const k=[d.text.font,'pretendard'];
    docCellsOf(d).forEach(c=>{ if(c&&c.txt&&!c.lock){ if(c.txt.font) k.push(c.txt.font); runsFonts(c.txt.runs).forEach(f=>k.push(f)); } });
    return k.filter((v,i,a)=>v&&a.indexOf(v)===i&&(v.indexOf('u:')!==0||Fonts.user[v.slice(2)]));
  }
  const k=[d.title.font,d.label.font,d.text.font,'pretendard'];
  runsFonts(d.title.runs).forEach(f=>k.push(f));
  (d.credits||[]).forEach(c=>{ k.push(c.font); runsFonts(c.runs).forEach(f=>k.push(f)); });
  const cells=d.kind==='gjp'?d.gjp.cells:Object.keys(d.grid.cells).map(x=>d.grid.cells[x]);
  cells.forEach(c=>{ if(c&&c.txt){ if(c.txt.font) k.push(c.txt.font); runsFonts(c.txt.runs).forEach(f=>k.push(f)); } });
  return k.filter((v,i,a)=>v&&a.indexOf(v)===i);
}
/* 칸 글 · 제목 칸 글의 바탕 정보 */
function labelStyle(d,c){ return (c&&c.ls)||d.label.style; }
function labelBg(d,c){ return labelStyle(d,c)==='box'?(d.label.bg||'#ffffff'):d.frame.color; }
function labelInk(d,c){ return (c&&c.txt&&c.txt.color)||d.label.color||inkFor(labelBg(d,c)); }
function holeTextInk(d,c){ return (c&&c.txt&&c.txt.color)||d.text.color||'#111111'; }
const AH={l:'flex-start',c:'center',r:'flex-end'}, AV={t:'flex-start',m:'center',b:'flex-end'}, TA={l:'left',c:'center',r:'right'};

function photoImg(src,o){
  const im=el('img'); im.src=src; im.alt=''; im.draggable=false;
  const ox=o.ox==null?50:o.ox, oy=o.oy==null?50:o.oy, z=o.zoom||1, dx=+o.dx||0, dy=+o.dy||0;
  im.style.objectPosition=ox+'% '+oy+'%';
  if(z!==1||dx||dy){ im.style.transform=(dx||dy?'translate('+dx+'%,'+dy+'%) ':'')+(z!==1?'scale('+z+')':''); im.style.transformOrigin=ox+'% '+oy+'%'; }
  return im;
}
function imgSrc(img){ if(!img||!img.asset) return ''; return img.mono?(Mono.url(img.asset)||Assets.url(img.asset)):Assets.url(img.asset); }

/* 칸 안의 글 (가운데 기본 · 옮긴 글은 free) */
function cellText(d,c,G,isLabel){
  const T=c.txt||{}, runs=runsOf(T.runs);
  if(!runsText(runs).trim()) return null;
  const base=isLabel?d.label:d.text;
  const tx=el('div','im-tx');
  const tt=el('div','im-tt');
  const font=T.font||base.font;
  Fonts.ensure(font);
  tt.style.fontFamily=Fonts.stack(font);
  tt.style.fontSize=(+T.size||+base.size||30)+'px';
  tt.style.fontWeight=T.weight||base.weight||600;
  tt.style.lineHeight=base.lh||1.3;
  tt.style.color=isLabel?labelInk(d,c):holeTextInk(d,c);
  const ah=T.ah||'c', av=T.av||'m';
  tt.style.textAlign=TA[ah];
  runsOf(runs).forEach(r=>{ if(r.f) Fonts.ensure(r.f); });
  runsDom(runs,tt);
  if(T.box&&T.box.w){
    tx.classList.add('free');
    tx.style.left=round(T.box.x*G.w,2)+'px'; tx.style.top=round(T.box.y*G.h,2)+'px'; tx.style.width=round(T.box.w*G.w,2)+'px';
  }else{
    tx.style.alignItems=AH[ah]; tx.style.justifyContent=AV[av];
    tx.style.setProperty('--tp',Math.round(clamp(Math.min(G.w,G.h)*.05,4,24))+'px');
  }
  tx.appendChild(tt);
  return tx;
}
function addRuns(n,runs){ runsOf(runs).forEach(r=>{ if(r.f) Fonts.ensure(r.f); }); runsDom(runs,n); return n; }

/* opt: {bg:'white'|'none', edit:true(미리보기 표시)} */
function renderPage(d,opt){
  opt=opt||{};
  const geo=docGeo(d), GW=geo.W, GH=geo.H;
  const page=el('div','im-page');
  /* 구운 틀(올린 글꼴을 쓴 참여 링크): 틀 · 제목 · 제목 칸 · 출처 · 채운 칸이 그림 한 장 — 빈칸만 그 아래에 그린다 */
  const BK=d.bake&&Assets.url(d.bake.asset)?d.bake:null;
  if(BK){ page.classList.add('baked'); page.style.width=BK.w+'px'; page.style.height=BK.h+'px'; }
  page.style.padding=BK?'0':(+d.frame.pad||0)+'px';
  page.style.background=opt.bg==='white'?'#ffffff':'transparent';
  if(+d.frame.radius) page.style.borderRadius=(+d.frame.radius)+'px';
  const fInk=frameInk(d);
  /* 출처 */
  const crs={top:[],bottom:[],left:[],right:[]};
  (d.credits||[]).forEach(c=>{ if(runsText(c.runs).trim()&&crs[c.side]) crs[c.side].push(c); });
  const crBox=function(side){
    const L=crs[side]; if(BK||!L.length) return null;
    const v=side==='left'||side==='right';
    const w=el('div','im-crs '+side+(v?' v':''));
    if(v){ w.style.height=GH+'px'; w.style[side==='left'?'marginRight':'marginLeft']=Math.round(Math.max(10,(+d.gap.out||0)*.8))+'px'; }
    else { w.style.width=GW+'px'; w.style[side==='top'?'marginBottom':'marginTop']=Math.round(Math.max(8,(+d.gap.out||0)*.6))+'px'; }
    L.forEach(function(c){
      const n=el('div','im-cr'+(v?' v':'')); n.setAttribute('data-cr',c.id);
      Fonts.ensure(c.font||'pretendard');
      n.style.fontFamily=Fonts.stack(c.font||'pretendard'); n.style.fontSize=(+c.size||22)+'px'; n.style.color=c.color||fInk;
      n.style.textAlign={start:'left',center:'center',end:'right'}[c.align]||'left';
      if(v) n.style.textAlign={start:'start',center:'center',end:'end'}[c.align]||'start';
      addRuns(n,c.runs);
      w.appendChild(n);
    });
    return w;
  };
  const top=crBox('top'); if(top) page.appendChild(top);
  /* 제목 */
  const T=d.title;
  if(!BK&&T.on&&runsText(T.runs).trim()){
    const t=el('div','im-title'); t.setAttribute('data-ttl','1');
    t.style.width=GW+'px'; t.style.textAlign=T.align||'center'; t.style.marginBottom=(+T.gapB||0)+'px';
    if(+T.dx||+T.dy) t.style.translate=(+T.dx||0)+'px '+(+T.dy||0)+'px';
    const b=el('div','im-tbox');
    Fonts.ensure(T.font);
    b.style.fontFamily=Fonts.stack(T.font); b.style.fontSize=(+T.size||60)+'px'; b.style.fontWeight=T.weight||800;
    b.style.lineHeight=T.lh||1.25; b.style.letterSpacing=(+T.ls||0)+'em'; b.style.color=T.color||fInk;
    if(T.box&&T.box.on){ b.style.border=(+T.box.w||3)+'px solid '+(T.box.c||T.color||fInk); b.style.padding=(+T.box.pad||12)+'px '+Math.round((+T.box.pad||12)*1.4)+'px'; }
    addRuns(b,T.runs);
    t.appendChild(b);
    page.appendChild(t);
  }
  /* 가운데: (왼쪽 출처) 틀 (오른쪽 출처) */
  const mid=el('div','im-mid');
  const lc=crBox('left'); if(lc) mid.appendChild(lc);
  const grid=el('div','im-grid'); grid.style.width=GW+'px'; grid.style.height=GH+'px';
  mid.appendChild(grid);
  const rc=crBox('right'); if(rc) mid.appendChild(rc);
  page.appendChild(mid);
  const bot=crBox('bottom'); if(bot) page.appendChild(bot);
  if(BK){ grid.style.position='absolute'; grid.style.left=(+BK.gx||0)+'px'; grid.style.top=(+BK.gy||0)+'px'; }

  /* 틀 SVG: 바깥은 아주 크게 그려 두고 장 밖은 장이 잘라 낸다 */
  const NS='http://www.w3.org/2000/svg';
  const hr=+d.hole.radius||0;
  let holes='', lines='';
  const lineOn=d.hole.line&&d.hole.line.on, lw=+(d.hole.line&&d.hole.line.w)||2;
  geo.cells.forEach(function(G){
    const c=G.cell||{}, role=c.role||'hole';
    const isBox=role==='label'&&labelStyle(d,c)==='box';
    if(role==='hole') holes+=geo.poly?polyPath(G.poly):rrPath(G.x,G.y,G.w,G.h,hr);
    if(lineOn&&(role==='hole'||isBox)){
      if(geo.poly) lines+=polyPath(polyInset(G.poly,G.poly.map(()=>lw/2)));
      else lines+=rrPath(G.x+lw/2,G.y+lw/2,G.w-lw,G.h-lw,Math.max(0,hr-lw/2));
    }
  });
  const fr=document.createElementNS(NS,'svg'); fr.setAttribute('class','im-frame'); fr.setAttribute('width',GW); fr.setAttribute('height',GH);
  const fp=document.createElementNS(NS,'path');
  fp.setAttribute('d','M-40000 -40000H40000V40000H-40000z'+holes); fp.setAttribute('fill-rule','evenodd'); fp.setAttribute('fill',d.frame.color||'#000000');
  fr.appendChild(fp); if(!BK) grid.appendChild(fr);
  if(lines&&!BK){
    const ls=document.createElementNS(NS,'svg'); ls.setAttribute('class','im-lines'); ls.setAttribute('width',GW); ls.setAttribute('height',GH);
    const lp=document.createElementNS(NS,'path'); lp.setAttribute('d',lines); lp.setAttribute('fill','none'); lp.setAttribute('stroke',d.hole.line.c||'#000000'); lp.setAttribute('stroke-width',lw);
    ls.appendChild(lp); grid.appendChild(ls);
  }
  /* 칸 */
  geo.cells.forEach(function(G){
    const c=G.cell||{}, role=c.role||'hole';
    if(role==='blank') return;
    if(BK&&(role!=='hole'||c.lock)) return;   /* 그림에 들어 있다 */
    if(role==='label'){
      const n=el('div','im-lbl'); n.setAttribute('data-k',G.k);
      n.style.left=G.x+'px'; n.style.top=G.y+'px'; n.style.width=G.w+'px'; n.style.height=G.h+'px';
      if(labelStyle(d,c)==='box'){ n.style.background=labelBg(d,c); if(hr) n.style.borderRadius=hr+'px'; }
      const tx=cellText(d,c,G,true); if(tx) n.appendChild(tx);
      grid.appendChild(n);
      return;
    }
    const n=el('div','im-hole'); n.setAttribute('data-k',G.k);
    n.style.left=G.x+'px'; n.style.top=G.y+'px'; n.style.width=G.w+'px'; n.style.height=G.h+'px';
    if(geo.poly) n.style.clipPath='polygon('+G.poly.map(p=>round(p[0]-G.x,2)+'px '+round(p[1]-G.y,2)+'px').join(',')+')';
    else if(hr) n.style.borderRadius=hr+'px';
    const src=imgSrc(c.img);
    if(src) n.appendChild(photoImg(src,c.img));
    const tx=cellText(d,c,G,false);
    if(tx){ n.appendChild(tx); n.style.zIndex=3; }   /* 글은 틀 위로 (칸 밖으로는 잘린다) */
    if(!src&&!tx) n.classList.add('empty');
    if(!src&&tx) n.style.background='#ffffff';   /* 글만 든 칸: 투명으로 저장해도 글이 읽히게 */
    if(c.lock) n.setAttribute('data-lock','1');
    grid.appendChild(n);
  });
  /* 바깥 테두리 */
  const B=d.frame.border;
  if(B&&B.on&&!BK){
    const b=el('div','im-border'), ins=+B.inset||0;
    b.style.left=b.style.top=b.style.right=b.style.bottom=ins+'px';
    b.style.border=(+B.w||4)+'px solid '+(B.c||'#ffffff');
    if(+d.frame.radius) b.style.borderRadius=Math.max(0,+d.frame.radius-ins)+'px';
    page.appendChild(b);
  }
  if(BK){ const im=el('img','im-bake'); im.src=Assets.url(BK.asset); im.alt=''; im.draggable=false; page.appendChild(im); }
  page._geo=geo; page._grid=grid;
  return page;
}
/* 붙인 뒤: 칸 글이 칸보다 크면 줄여 맞춘다 */
function settlePage(page){
  $$('.im-tx:not(.free)',page).forEach(function(tx){
    const tt=tx.firstChild; if(!tt) return;
    let fs=parseFloat(tt.style.fontSize)||30; const min=fs*.4;
    let guard=0;
    while((tx.scrollHeight>tx.clientHeight+1||tx.scrollWidth>tx.clientWidth+1)&&fs>min&&guard++<40){ fs=Math.max(min,fs*.92); tt.style.fontSize=round(fs,1)+'px'; }
  });
}
