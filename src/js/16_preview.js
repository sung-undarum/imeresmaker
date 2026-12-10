/* ============================================================
   PREVIEW — 무대: 미리보기 · 고르기 · 표 머리(행 · 열) · 손잡이
   사진 고치기(panelEdit) · 글 옮기기(rgnEdit) · 제목 옮기기(ttlEdit) ·
   사진 옮기기(pmGrip) · 고치기 막대(barGrip) 는 먼백업 규칙 그대로
   ============================================================ */
function cellOf(d,k){ if(!d||!k) return null; return /^g\d+$/.test(k)?d.gjp&&d.gjp.cells[+k.slice(1)]:d.grid&&d.grid.cells[k]; }
function canEditCell(k){ const c=cellOf(S.doc,k); if(!c) return false; return !S.fill||(c.role==='hole'&&!c.lock); }
const COL_NAME=i=>{ let s=''; i++; while(i>0){ const m=(i-1)%26; s=String.fromCharCode(65+m)+s; i=Math.floor((i-1)/26); } return s; };

/* 지금 고른 칸들 */
function selKeys(){
  const s=S.ui.sel, d=S.doc; if(!s||!d) return [];
  if(s.t==='g') return ['g'+s.i];
  if(d.kind==='gjp') return [];
  const g=d.grid, R=g.rows.length-1, C=g.cols.length-1;
  if(s.t==='cells') return gridKeysIn(g,s.r0,s.c0,s.r1,s.c1);
  if(s.t==='rows') return gridKeysIn(g,s.a,0,s.b,C);
  if(s.t==='cols') return gridKeysIn(g,0,s.a,R,s.b);
  return [];
}
function selOne(){ const k=selKeys(); return k.length===1?k[0]:null; }
function selClean(){
  const s=S.ui.sel, d=S.doc; if(!s||!d) return;
  const bad=()=>{ S.ui.sel=null; };
  if(s.t==='g'){ if(d.kind!=='gjp'||!d.gjp.cells[s.i]) bad(); return; }
  if(s.t==='title'||s.t==='cr'){ if(s.t==='cr'&&!(d.credits||[]).some(c=>c.id===s.id)) bad(); return; }
  if(d.kind==='gjp') return bad();
  const R=d.grid.rows.length, C=d.grid.cols.length;
  if(s.t==='cells'){ if(Math.max(s.r0,s.r1)>=R||Math.max(s.c0,s.c1)>=C) bad(); return; }
  if(s.t==='rows'&&Math.max(s.a,s.b)>=R) bad();
  if(s.t==='cols'&&Math.max(s.a,s.b)>=C) bad();
}
function selectCell(k,extend){
  if(/^g/.test(k)){ S.ui.sel={t:'g',i:+k.slice(1)}; }
  else{
    const p=gPos(k), s=S.ui.sel;
    if(extend&&s&&s.t==='cells') S.ui.sel={t:'cells',r0:s.r0,c0:s.c0,r1:p[0],c1:p[1]};
    else S.ui.sel={t:'cells',r0:p[0],c0:p[1],r1:p[0],c1:p[1]};
  }
  S.ui.edit=null;
  Preview.overlays(); refreshInspector(); Preview.under();
}
function clearSel(){ if(!S.ui.sel&&!S.ui.edit) return; S.ui.sel=null; S.ui.edit=null; Preview.overlays(); refreshInspector(); Preview.under(); }

/* ---------- 손잡이 끌기 공통 (먼백업 그대로) ----------
   조금(터치 9px · 마우스 3px) 움직인 뒤부터 끈다 — 눌렀다 떼기만 하면 아무것도 바뀌지 않는다.
   브라우저가 끌기를 가져가면(pointercancel) 처음대로 되돌린다 */
function slopNew(e){ return {pid:e?e.pointerId:null,x0:e?e.clientX:0,y0:e?e.clientY:0,sl:e&&e.pointerType==='mouse'?3:9,go:false,bx:0,by:0}; }
function slopOk(g,e){
  if(!g||(g.pid!=null&&e.pointerId!==g.pid)) return false;
  if(!g.go){
    const dx=e.clientX-g.x0, dy=e.clientY-g.y0, d=Math.hypot(dx,dy);
    if(d>=g.sl){ g.go=true; g.bx=d?dx*g.sl/d:0; g.by=d?dy*g.sl/d:0; }
  }
  return g.go;
}
function slopDX(g,e,x){ return e.clientX-x-((g&&g.bx)||0); }
function slopDY(g,e,y){ return e.clientY-y-((g&&g.by)||0); }
function snapPick(list,v,tol,prev){
  if(prev!=null&&list[prev]&&Math.abs(v-list[prev][0])<tol*1.8) return prev;
  const i=list.findIndex(a=>Math.abs(v-a[0])<tol); return i<0?null:i;
}
const ART_X=[[0,'왼쪽','xl'],[50,'가운데','xc'],[100,'오른쪽','xr']], ART_Y=[[0,'위','yt'],[50,'가운데','ym'],[100,'아래','yb']];
/* 고치기 막대: 왼쪽 손잡이(⋮⋮)나 빈 곳을 끌면 막대를 옮기고, 손잡이를 누르면 접는다 */
function barPlace(bar,x,y){
  bar.style.position='fixed'; bar.style.maxWidth=Math.max(160,innerWidth-16)+'px';
  const w=bar.offsetWidth, h=bar.offsetHeight;
  bar.style.left=Math.round(clamp(x,4,Math.max(4,innerWidth-w-4)))+'px';
  bar.style.top=Math.round(clamp(y,4,Math.max(4,innerHeight-h-4)))+'px';
}
function barGrip(bar,key){
  const g=el('span','bar-grip',ico('grip',14)); g.title='끌어서 막대 옮기기 · 누르면 접기/펼치기'; g.setAttribute('aria-label','막대 옮기기 · 접기');
  bar.insertBefore(g,bar.firstChild);
  const B=S.ui.barPos&&S.ui.barPos.key===key?S.ui.barPos:null;
  if(B&&B.min) bar.classList.add('min');
  if(B&&B.x!=null){ bar._moved=true; barPlace(bar,B.x,B.y); }
  on(bar,'pointerdown',function(e){
    if(e.target!==bar&&!e.target.closest('.bar-grip,.pnl-hint')) return;
    e.preventDefault(); e.stopPropagation();
    try{ bar.setPointerCapture(e.pointerId); }catch(_){}
    const r=bar.getBoundingClientRect(), st={x:e.clientX,y:e.clientY,l:r.left,t:r.top,moved:false,grip:!!e.target.closest('.bar-grip'),pid:e.pointerId,bx:0,by:0};
    const mv=ev=>{ if(ev.pointerId!==st.pid) return; const dx=ev.clientX-st.x, dy=ev.clientY-st.y, d=Math.hypot(dx,dy);
      if(!st.moved){ if(d<5) return; st.bx=dx*5/d; st.by=dy*5/d; }
      st.moved=true; bar.classList.add('dragging'); bar._moved=true; barPlace(bar,st.l+dx-st.bx,st.t+dy-st.by); };
    const up=ev=>{
      if(ev.pointerId!==st.pid) return;
      bar.removeEventListener('pointermove',mv); bar.removeEventListener('pointerup',up); bar.removeEventListener('pointercancel',up);
      bar.classList.remove('dragging');
      const cur=S.ui.barPos&&S.ui.barPos.key===key?S.ui.barPos:{key:key};
      if(st.moved){ const q=bar.getBoundingClientRect(); cur.x=q.left; cur.y=q.top; }
      else if(ev.type==='pointerup'&&st.grip){
        cur.min=!cur.min; bar.classList.toggle('min',cur.min);
        if(bar._moved){ const q=bar.getBoundingClientRect(); barPlace(bar,q.left,q.top); }
      }
      S.ui.barPos=cur;
    };
    bar.addEventListener('pointermove',mv); bar.addEventListener('pointerup',up); bar.addEventListener('pointercancel',up);
  });
}
function clampBar(bar){
  const o=Preview.ovl; if(!o) return;
  if(bar._moved) return;
  const W=parseFloat(o.style.width)||o.offsetWidth, H=parseFloat(o.style.height)||o.offsetHeight;
  if(innerWidth<=860){
    const st=$('#stage').getBoundingClientRect();
    let right=innerWidth-8;
    $$('#rcol .dock-in, #zoomRow > :not([hidden]), #histPill:not([hidden])').forEach(function(n){ if(!n.offsetWidth) return; const q=n.getBoundingClientRect(); right=Math.min(right,q.left-8); });
    const bb=$('#bgBar'), bq=bb&&!bb.hidden&&bb.offsetHeight?bb.getBoundingClientRect():null;
    const topMin=Math.max(st.top+8,bq?bq.bottom+6:0), vis=Math.min(st.bottom,innerHeight)-6;
    bar.style.position='fixed'; bar.style.maxWidth=Math.max(160,right-8)+'px';
    const w=bar.offsetWidth, h=bar.offsetHeight, a=bar._anchor?bar._anchor():null;
    const cx=a?a.left+a.width/2:(right+8)/2;
    bar.style.left=Math.round(Math.max(8,Math.min(cx-w/2,right-w)))+'px';
    let top;
    if(a){ const below=a.bottom+10, above=a.top-h-10; top=below+h<=vis?below:above>=topMin?above:Math.max(topMin,Math.min(below,vis-h)); }
    else top=Math.max(topMin,st.bottom-h-26);
    bar.style.top=Math.round(top)+'px';
    return;
  }
  bar.style.maxWidth=Math.max(150,W-8)+'px';
  const l=clamp(parseFloat(bar.style.left)||0,4,Math.max(4,W-bar.offsetWidth-4));
  const t=clamp(parseFloat(bar.style.top)||0,4,Math.max(4,H-bar.offsetHeight-4));
  bar.style.left=l+'px'; bar.style.top=t+'px';
}
/* 도구함 작은 창: 같은 단추를 다시 누르면 닫히고, 다른 단추면 바꿔 연다 */
function toolPop(anchor,up,kind,build){
  const old=$('.pop-al'); if(old){ const same=old.getAttribute('data-k')===kind; old.remove(); if(same) return; }
  const p=el('div','pop-al pop-'+kind); p.setAttribute('data-k',kind);
  build(p);
  document.body.appendChild(p);
  const r=anchor.getBoundingClientRect();
  if(up){ p.style.left=clamp(r.left+r.width/2-p.offsetWidth/2,8,innerWidth-p.offsetWidth-8)+'px'; p.style.top=Math.max(8,r.top-p.offsetHeight-8)+'px'; }
  else { p.style.left=Math.max(8,r.left-p.offsetWidth-8)+'px'; p.style.top=clamp(r.top+r.height/2-p.offsetHeight/2,8,innerHeight-p.offsetHeight-8)+'px'; }
  const close=function(e){
    if(!p.isConnected){ document.removeEventListener('pointerdown',close,true); return; }
    if(p.contains(e.target)||e.target.closest('[data-pop="'+kind+'"]')||e.target.closest('.cpick')) return;
    p.remove(); document.removeEventListener('pointerdown',close,true);
  };
  setTimeout(()=>document.addEventListener('pointerdown',close,true),0);
  return p;
}
function popRefresh(){ const p=$('.pop-al'); if(!p) return; const k=p.getAttribute('data-k'), a=$('[data-pop="'+k+'"]'); p.remove(); if(a) a.click(); }
function dockPlace(){
  const d=$('#rcol'), bb=$('#bgBar'), st=$('#stage'); if(!d||!st) return;
  d.style.top='8px';
  /* 폰: 도구함은 위 알약 줄 아래에서 시작 — 알약 줄은 오른쪽을 비워 둘 필요 없이 한 줄로 */
  if(bb&&innerWidth<=860){
    bb.style.paddingRight='';
    /* 좁은 폰: 두 줄로 넘어가면 간격 · 글씨를 줄이고(tight), 그래도 넘치면 크기 알약은 숫자만(tighter) */
    const wrapped=()=>{ const t=$$('#bgBar > .bgdot').map(n=>n.offsetTop); return t.length&&Math.max.apply(null,t)>Math.min.apply(null,t)+4; };
    bb.classList.toggle('tight',false); bb.classList.toggle('tighter',false);
    if(wrapped()){ bb.classList.add('tight'); if(wrapped()) bb.classList.add('tighter'); }
    let bot=0; $$('#bgBar > .bgdot').forEach(n=>{ bot=Math.max(bot,n.offsetTop+n.offsetHeight); });
    if(!bb.hidden&&bot) d.style.top=Math.round(bb.offsetTop+bot+8)+'px';
    return;
  }
  if(bb){
    const sr=st.getBoundingClientRect(); let L=sr.right;
    $$('#histPill:not([hidden]), #rcol .dock-in').forEach(n=>{ if(!n.offsetWidth) return; L=Math.min(L,n.getBoundingClientRect().left); });
    const pr=L<sr.right?Math.ceil(sr.right-L+6):0;
    bb.style.paddingRight=pr?pr+'px':'';
  }
}

const Preview={
  scale:1, page:null, wrap:null, ovl:null, drag:null,
  render:function(){
    const host=$('#pageHost'); if(!host||!S.doc) return;
    const d=S.doc;
    const page=renderPage(d,{bg:S.ui.checker?'none':'white',edit:true});
    /* 끄는 중(사진 위치 · 칸 크기)이면 장만 바꿔 끼운다 — 손잡이는 그대로 */
    if(this.drag&&this.page&&this.wrap&&this.wrap.parentNode===host){
      this.wrap.replaceChild(page,this.page); this.page=page;
      settlePage(page); this.fit(); if(this.drag.update) this.drag.update(); return;
    }
    host.innerHTML='';
    this.page=page;
    const wrap=el('div','pagewrap'+(S.ui.checker?' chk':'')); wrap.appendChild(page);
    const ovl=el('div','ovl');
    host.appendChild(wrap); host.appendChild(ovl);
    this.wrap=wrap; this.ovl=ovl;
    settlePage(page);
    this.fit();
    this.overlays();
    this.under();
    if(S.ui.bgOpen!=='keep') bgBarSync();
    if(S.fill){ const fb=$('#paneFill .fill-cnt b'); if(fb) fb.textContent=holeCount(S.doc).filled; }
    Fonts.load(docFontKeys(d),page.textContent).then(()=>{ if(this.page===page){ settlePage(page); this.fit(); this.overlays(); } });
    $$('img',page).forEach(im=>{ if(!im.complete) im.onload=()=>{ if(this.page===page){ this.fit(); this.overlays(); } }; });
  },
  fit:function(){
    const page=this.page; if(!page) return;
    const vp=$('#viewport'), host=$('#pageHost');
    const pw=page.offsetWidth, ph=page.offsetHeight;
    const cs=getComputedStyle(vp);
    const aw=vp.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);
    const ub=$('#underbar'), ubh=ub&&vp.contains(ub)?ub.offsetHeight:0;
    const ah=vp.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)-ubh;
    let s=Math.min(1,aw/pw);
    if(ph*s>ah&&ph/pw<2.2) s=Math.min(s,ah/ph);
    s=Math.max(.05,s);
    this.fitScale=s;
    if(S.ui.zoom) s=S.ui.zoom;
    if(this.drag&&this.drag.keepScale&&this.scale) s=this.scale;
    this.scale=s;
    this.wrap.style.transform='scale('+s+')'; this.wrap.style.transformOrigin='0 0'; this.wrap.style.width=pw+'px';
    host.style.width=Math.floor(pw*s)+'px'; host.style.height=Math.floor(ph*s)+'px';
    this.ovl.style.width=host.style.width; this.ovl.style.height=host.style.height;
    this.zoomUi();
    this.zbPlace();
  },
  zbPlace:function(){
    const zb=this._zb||(this._zb=$('#zoomBar')), stg=$('#stage'), host=$('#pageHost');
    if(!zb||!stg||!host||zb.parentNode!==stg||zb.hidden) return;
    const sr=stg.getBoundingClientRect(), hr=host.getBoundingClientRect(), vp=$('#viewport').getBoundingClientRect();
    const dock=$('#toolDock'), dr=dock&&dock.offsetHeight?dock.getBoundingClientRect():null;
    let top=hr.bottom-sr.top+10;
    const minTop=dr?dr.bottom-sr.top+8:8, maxTop=Math.min(vp.bottom,sr.bottom)-sr.top-zb.offsetHeight-8;
    top=Math.max(minTop,Math.min(top,maxTop));
    zb.style.top=Math.round(top)+'px';
  },
  zoomUi:function(){
    const z=this._zb||(this._zb=$('#zoomBar')); if(!z) return;
    const pct=Math.round((this.scale||1)*100);
    if(z._pct===pct&&z.childNodes.length&&z._fit===!S.ui.zoom&&z._w===(innerWidth<=860)) return;
    z._pct=pct; z._fit=!S.ui.zoom; z._w=innerWidth<=860;
    if(z._dragging){ const v=$('.zv',z); if(v) v.textContent=pct+'%'; return; }
    z.innerHTML='';
    const hp=$('#histPill');
    if(!this.page){ z.hidden=true; if(hp) hp.hidden=true; return; }
    z.hidden=false; if(hp) hp.hidden=innerWidth>860;
    const set=v=>{ S.ui.zoom=clamp(Math.round(v)/100,.1,3); Preview.fit(); Preview.overlays(); };
    /* − / + 는 지금 배율에서 다음 눈금으로 (낮은 배율에서 한 번에 확 뛰지 않게) */
    const STEPS=[10,15,20,25,30,35,40,45,50,60,70,80,90,100,110,125,150,175,200,250,300];
    const step=dir=>dir>0?(STEPS.find(x=>x>pct)||300):(STEPS.slice().reverse().find(x=>x<pct)||10);
    const mn=el('button','zb',gico('minus','−')); mn.title='작게'; on(mn,'click',()=>set(step(-1)));
    const tr=el('input','zr'); tr.type='range'; tr.min=10; tr.max=300; tr.step=5; tr.value=pct; tr.setAttribute('aria-label','미리보기 배율');
    on(tr,'input',()=>{ z._dragging=true; set(+tr.value); });
    on(tr,'change',()=>{ z._dragging=false; z._pct=-1; Preview.zoomUi(); });
    const pl=el('button','zb',gico('plus','+')); pl.title='크게'; on(pl,'click',()=>set(step(1)));
    const v=el('span','zv',pct+'%');
    const fit=el('button','zf'+(S.ui.zoom?'':' on'),'맞춤'); fit.title='화면에 맞추기'; on(fit,'click',()=>{ S.ui.zoom=null; Preview.fit(); Preview.overlays(); });
    if(innerWidth<=860){
      const vb=el('button','zv'+(S.ui.zoom?'':' fit'),pct+'%'); vb.title='누르면 화면에 맞춤'; on(vb,'click',()=>{ S.ui.zoom=null; Preview.fit(); Preview.overlays(); });
      [pl,vb,mn].forEach(n=>z.appendChild(n)); z.classList.add('mini'); return;
    }
    z.classList.remove('mini');
    [mn,tr,pl,v,fit].forEach(n=>z.appendChild(n));
  },
  rectOf:function(n){
    const pr=this.page.getBoundingClientRect(), r=n.getBoundingClientRect(), s=this.scale;
    return {x:(r.left-pr.left)/s,y:(r.top-pr.top)/s,w:r.width/s,h:r.height/s};
  },
  toPage:function(cx,cy){ const pr=this.page.getBoundingClientRect(); return {x:(cx-pr.left)/this.scale,y:(cy-pr.top)/this.scale}; },
  place:function(n,x,y,w,h){ const s=this.scale; n.style.left=(x*s)+'px'; n.style.top=(y*s)+'px'; if(w!=null) n.style.width=(w*s)+'px'; if(h!=null) n.style.height=(h*s)+'px'; },
  /* 틀(그리드) 왼쪽 위의 장 좌표 */
  gridOff:function(){ const g=this.page&&this.page._grid; if(!g) return {x:0,y:0}; const r=this.rectOf(g); return {x:r.x,y:r.y}; },
  geoOf:function(k){ const geo=this.page&&this.page._geo; return geo?geo.cells.find(c=>c.k===k):null; },
  cellRect:function(k){ const G=this.geoOf(k); if(!G) return null; const o=this.gridOff(); return {x:o.x+G.x,y:o.y+G.y,w:G.w,h:G.h,G:G}; },
  overlays:function(){
    const o=this.ovl; if(!o||!this.page) return;
    if(this._hold) return;
    if(renderQ) return;   /* 곧 다시 그린다: 그린 뒤에 손잡이를 놓는다 */
    o.innerHTML='';
    selClean();
    const E=S.ui.edit;
    document.body.classList.toggle('m-edit',!!E);
    if(E&&E.t==='photo'){ this.photoEdit(E.k); return; }
    if(E&&E.t==='text'){ this.txtEdit(E.k); return; }
    if(E&&E.t==='title'){ this.ttlEdit(); return; }
    const s=this.scale, off=this.gridOff(), geo=this.page._geo;
    /* 고른 칸 */
    const keys=new Set(selKeys());
    if(keys.size){
      const NS='http://www.w3.org/2000/svg', sv=document.createElementNS(NS,'svg');
      sv.setAttribute('class','sel-svg'); sv.setAttribute('width',o.style.width); sv.setAttribute('height',o.style.height);
      geo.cells.forEach(function(G){
        if(!keys.has(G.k)) return;
        const P=G.poly?G.poly.map(p=>[(off.x+p[0])*s,(off.y+p[1])*s]):[[G.x,G.y],[G.x+G.w,G.y],[G.x+G.w,G.y+G.h],[G.x,G.y+G.h]].map(p=>[(off.x+p[0])*s,(off.y+p[1])*s]);
        const pg=document.createElementNS(NS,'polygon'); pg.setAttribute('points',P.map(p=>p.join(',')).join(' ')); sv.appendChild(pg);
      });
      o.appendChild(sv);
    }
    const sel=S.ui.sel;
    if(sel&&(sel.t==='title'||sel.t==='cr')){
      const n=sel.t==='title'?$('.im-title .im-tbox',this.page):$('[data-cr="'+sel.id+'"]',this.page);
      if(n){ const r=this.rectOf(n), b=el('div','sel-box'); this.place(b,r.x-4,r.y-4,r.w+8,r.h+8); o.appendChild(b); }
    }
    /* 빈 사진 칸: 사진 넣기 단추 (사진기) */
    geo.cells.forEach(function(G){
      const c=G.cell||{}; if(c.role!=='hole'||c.img||(c.txt&&runsText(c.txt.runs).trim())) return;
      if(S.fill&&c.lock) return;
      const b=el('button','cam-add',ico('img',18)); b.title='사진 넣기'; b.setAttribute('aria-label','사진 넣기');
      const cx=G.poly?G.poly.reduce((a,p)=>a+p[0],0)/G.poly.length:G.x+G.w/2, cy=G.poly?G.poly.reduce((a,p)=>a+p[1],0)/G.poly.length:G.y+G.h/2;
      const sz=Math.min(G.w,G.h)*s<64?28:38;
      b.style.width=b.style.height=sz+'px';
      b.style.left=((off.x+cx)*s-sz/2)+'px'; b.style.top=((off.y+cy)*s-sz/2)+'px';
      on(b,'click',e=>{ e.stopPropagation(); choosePhoto(G.k); });
      o.appendChild(b);
    });
    this.breaks();
    if(S.doc.kind!=='gjp'&&!S.fill) this.heads();
  },
  /* 장 나누기 자리: 줄 사이에 점선 + 'N장' */
  breaks:function(){
    const pl=pagePlan(S.doc), geo=this.page&&this.page._geo; if(!pl||!geo||!geo.Y) return;
    const o=this.ovl, s=this.scale, of=this.gridOff(), W=this.page.offsetWidth*s, g=S.doc.grid;
    const tag=el('div','pg-brk first'); tag.style.top='0px'; tag.style.width=W+'px'; tag.innerHTML='<b>1장</b>'; o.appendChild(tag);
    pl.pages.forEach(function(p,i){
      if(!i) return;
      const r=p[0], end=geo.Y.xs[r-1]+g.rows[r-1], y=(of.y+(end+geo.Y.xs[r])/2)*s;
      const n=el('div','pg-brk'); n.style.top=y+'px'; n.style.width=W+'px'; n.innerHTML='<b>'+(i+1)+'장</b>';
      o.appendChild(n);
    });
  },
  /* 표 머리: 열(A B C …) 위 · 행(1 2 3 …) 왼쪽. 누르면 고르기(Shift 로 넓히기), 머리 사이를 끌면 크기, 끝의 ＋ 로 더하기 */
  heads:function(){
    const o=this.ovl, s=this.scale, g=S.doc.grid, off=this.gridOff(), geo=this.page._geo, self=this;
    if(!g||!geo||!geo.X) return;
    const H=20, gap=6, sel=S.ui.sel;
    const inSel=(ax,i)=>sel&&sel.t===(ax==='c'?'cols':'rows')&&i>=Math.min(sel.a,sel.b)&&i<=Math.max(sel.a,sel.b);
    const hot=(ax,i)=>{ if(!sel||sel.t!=='cells') return false; const a=ax==='c'?[sel.c0,sel.c1]:[sel.r0,sel.r1]; return i>=Math.min(a[0],a[1])&&i<=Math.max(a[0],a[1]); };
    const nodes={c:[],r:[],cg:[],rg:[]};
    ['c','r'].forEach(function(ax){
      const T=ax==='c'?g.cols:g.rows, P=ax==='c'?geo.X:geo.Y;
      T.forEach(function(sz,i){
        const h=el('button','gh gh-'+ax+(inSel(ax,i)?' on':hot(ax,i)?' hot':''),ax==='c'?COL_NAME(i):String(i+1));
        h.title=(ax==='c'?'열 ':'행 ')+(ax==='c'?COL_NAME(i):i+1)+' — 누르면 고르기 · Shift 로 넓히기 · '+Math.round(sz)+'px';
        on(h,'pointerdown',e=>e.stopPropagation());
        on(h,'click',e=>{
          e.stopPropagation();
          const t=ax==='c'?'cols':'rows', cur=S.ui.sel;
          S.ui.sel=e.shiftKey&&cur&&cur.t===t?{t:t,a:cur.a,b:i}:{t:t,a:i,b:i};
          S.ui.edit=null; self.overlays(); refreshInspector(); self.under();
        });
        o.appendChild(h); nodes[ax].push(h);
        /* 크기 손잡이 (이 줄의 끝) */
        const rz=el('div','gh-rz gh-rz-'+ax); rz.title='끌어서 '+(ax==='c'?'폭':'높이')+' · 두 번 누르면 이웃과 같게';
        o.appendChild(rz); nodes[ax+'g'].push(rz);
        self.headDrag(rz,ax,i);
      });
      const add=el('button','gh-add gh-add-'+ax,gico('plus','+')); add.title=ax==='c'?'맨 오른쪽에 열 더하기':'맨 아래에 행 더하기';
      on(add,'pointerdown',e=>e.stopPropagation());
      on(add,'click',e=>{ e.stopPropagation(); change(d=>gridInsert(d.grid,ax==='c'?'c':'r',ax==='c'?d.grid.cols.length:d.grid.rows.length)); refreshInspector(); });
      o.appendChild(add); nodes[ax+'a']=add;
    });
    const place=function(){
      const g2=S.doc.grid, geo2=Preview.page&&Preview.page._geo, of=Preview.gridOff(), s2=Preview.scale;
      if(!g2||!geo2||!geo2.X) return;
      ['c','r'].forEach(function(ax){
        const T=ax==='c'?g2.cols:g2.rows, P=ax==='c'?geo2.X:geo2.Y;
        nodes[ax].forEach(function(h,i){
          if(i>=T.length){ h.hidden=true; return; }
          const a=(ax==='c'?of.x:of.y)+P.xs[i], len=T[i];
          if(ax==='c'){ h.style.left=(a*s2)+'px'; h.style.width=Math.max(4,len*s2)+'px'; h.style.top=-(H+gap)+'px'; h.style.height=H+'px'; }
          else { h.style.top=(a*s2)+'px'; h.style.height=Math.max(4,len*s2)+'px'; h.style.left=-(H+gap)+'px'; h.style.width=H+'px'; }
          const rz=nodes[ax+'g'][i], e=(a+len)*s2;
          if(ax==='c'){ rz.style.left=(e-5)+'px'; rz.style.top=-(H+gap)+'px'; rz.style.height=H+'px'; }
          else { rz.style.top=(e-5)+'px'; rz.style.left=-(H+gap)+'px'; rz.style.width=H+'px'; }
        });
        const ad=nodes[ax+'a'], end=((ax==='c'?of.x:of.y)+P.total)*s2;
        if(ax==='c'){ ad.style.left=(end+4)+'px'; ad.style.top=-(H+gap)+'px'; }
        else { ad.style.top=(end+4)+'px'; ad.style.left=-(H+gap)+'px'; }
      });
    };
    place();
    this._headPlace=place;
  },
  headDrag:function(rz,ax,i){
    const self=this; let st=null;
    on(rz,'pointerdown',function(e){
      e.preventDefault(); e.stopPropagation(); if(st) return;
      try{ rz.setPointerCapture(e.pointerId); }catch(_){}
      const T=ax==='c'?S.doc.grid.cols:S.doc.grid.rows, sel=S.ui.sel, t=ax==='c'?'cols':'rows';
      let idx=[i];
      if(sel&&sel.t===t&&i>=Math.min(sel.a,sel.b)&&i<=Math.max(sel.a,sel.b)){ idx=[]; for(let k=Math.min(sel.a,sel.b);k<=Math.max(sel.a,sel.b);k++) idx.push(k); }
      st={x:e.clientX,y:e.clientY,v:T[i],v0:T.slice(),idx:idx,g:slopNew(e)};
      self.drag={keepScale:true,update:()=>{ if(self._headPlace) self._headPlace(); }};
      self._hold=true; rz.classList.add('drag');
    });
    on(rz,'pointermove',function(e){
      if(!st||!slopOk(st.g,e)) return;
      const dv=(ax==='c'?slopDX(st.g,e,st.x):slopDY(st.g,e,st.y))/self.scale;
      const v=clamp(Math.round(st.v+dv),16,4000);
      change(d=>gridSize(d.grid,ax==='c'?'c':'r',st.idx,v),{hist:false});
      rz.title=v+'px';
      toastTip(rz,(ax==='c'?'폭 ':'높이 ')+v+'px');
    });
    const end=function(e){
      if(!st||(e&&st.g.pid!=null&&e.pointerId!==st.g.pid)) return;
      const q=st; st=null; rz.classList.remove('drag'); self._hold=false; self.drag=null; toastTip(null);
      if(e&&e.type==='pointercancel'&&q.g.go){ change(d=>{ if(ax==='c') d.grid.cols=q.v0; else d.grid.rows=q.v0; },{hist:false}); }
      else if(q.g.go) Hist.commit();
      scheduleRender(); refreshInspector();
    };
    on(rz,'pointerup',end); on(rz,'pointercancel',end);
    on(rz,'dblclick',function(e){
      e.stopPropagation();
      const T=ax==='c'?S.doc.grid.cols:S.doc.grid.rows;
      const nb=T[i+1]!=null?T[i+1]:T[i-1]; if(nb==null) return;
      change(d=>gridSize(d.grid,ax==='c'?'c':'r',[i],nb)); toast((ax==='c'?'폭':'높이')+'을 이웃 줄과 같게');
    });
  },
  /* ---------- 사진 고치기: 두 번 누르기 · 꾹 (먼백업 panelEdit 그대로) ---------- */
  photoEdit:function(k){
    const o=this.ovl, s=this.scale, self=this;
    const R=this.cellRect(k), c0=cellOf(S.doc,k);
    if(!R||!c0||!c0.img){ S.ui.edit=null; return; }
    const r={x:R.x,y:R.y,w:R.w,h:R.h};
    const box=el('div','pnl-edit'); this.place(box,r.x,r.y,r.w,r.h); o.appendChild(box);
    if(R.G.poly){ box.style.clipPath='polygon('+R.G.poly.map(p=>((p[0]-R.G.x)*s)+'px '+((p[1]-R.G.y)*s)+'px').join(',')+')'; box.classList.add('poly'); }
    const P={
      get:()=>Object.assign({ox:50,oy:50,dx:0,dy:0,zoom:1},(cellOf(S.doc,k)||{}).img||{}),
      set:(v,live)=>change(d=>{ const c=cellOf(d,k); if(c&&c.img) Object.assign(c.img,v); },{hist:!live})
    };
    const asset=c0.img.asset, info=asset?Assets.info(asset):null;
    function geo(){
      const nn=$('[data-k="'+k+'"]',Preview.page), im=nn?$('img',nn):null, v=P.get();
      const iw=(im&&im.naturalWidth)||(info&&info.w)||0, ih=(im&&im.naturalHeight)||(info&&info.h)||0;
      const ox=(+v.ox)/100, oy=(+v.oy)/100, z=+v.zoom||1;
      const bw=r.w, bh=r.h, kk=iw&&ih?Math.max(bw/iw,bh/ih):0;
      const Ax=kk?z*iw*kk-bw:0, Ay=kk?z*ih*kk-bh:0;
      return {bw,bh,Ax,Ay,ox,oy,Lx:-ox*Ax+(+v.dx||0)*bw/100,Ly:-oy*Ay+(+v.dy||0)*bh/100};
    }
    function split(L,A,o0,b){ let oo=o0; if(Math.abs(A)>.5) oo=clamp(-L/A,0,1); let px=L+oo*A; if(Math.abs(A)>.5&&Math.abs(px)<28/s) px=0; return {o:oo,d:clamp(px/b*100,-150,150)}; }
    let st=null, v0=null, cancelled=false; const pts=new Map();
    on(box,'pointerdown',function(e){
      if(e.target!==box||pts.size>=2) return;
      e.stopPropagation();
      box.setPointerCapture(e.pointerId); pts.set(e.pointerId,[e.clientX,e.clientY]);
      Preview.drag={update:function(){}};
      const v=P.get();
      if(pts.size===1){ v0={dx:v.dx,dy:v.dy,zoom:v.zoom,ox:v.ox,oy:v.oy}; cancelled=false; }
      if(pts.size===2){ const p=Array.from(pts.values()); st={pinch:Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]),z:v.zoom||1}; return; }
      st={x:e.clientX,y:e.clientY,g:slopNew(e),G:geo()};
    });
    on(box,'pointermove',function(e){
      if(!st||!pts.has(e.pointerId)) return;
      pts.set(e.pointerId,[e.clientX,e.clientY]);
      if(st.pinch){ const p=Array.from(pts.values()); if(p.length<2) return; P.set({zoom:clamp(round(st.z*Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1])/st.pinch,2),.2,5)},true); return; }
      if(!slopOk(st.g,e)) return;
      const G=st.G, X=split(G.Lx+slopDX(st.g,e,st.x)/s,G.Ax,G.ox,G.bw), Y=split(G.Ly+slopDY(st.g,e,st.y)/s,G.Ay,G.oy,G.bh);
      P.set({ox:round(X.o*100,2),oy:round(Y.o*100,2),dx:round(X.d,2),dy:round(Y.d,2)},true);
    });
    const end=e=>{
      if(!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId); if(e.type==='pointercancel') cancelled=true;
      if(pts.size===1&&st&&st.pinch){ const id=pts.keys().next().value, p=pts.get(id); st={x:p[0],y:p[1],g:{pid:id,x0:p[0],y0:p[1],sl:9,go:false,bx:0,by:0},G:geo()}; return; }
      if(!pts.size){ st=null; if(cancelled&&v0) P.set(v0,true); Hist.commit(); Preview.drag=null; scheduleRender(); }
    };
    on(box,'pointerup',end); on(box,'pointercancel',end);
    on(box,'wheel',function(e){ e.preventDefault(); const v=P.get(); P.set({zoom:clamp(round((v.zoom||1)*Math.pow(1.0015,-e.deltaY),2),.2,5)},true); },{passive:false});
    /* 막대 */
    const bar=el('div','pnl-bar');
    bar.appendChild(btn('사진 바꾸기',()=>choosePhoto(k)));
    const mono=!!c0.img.mono, mb=btn('흑백',()=>{ P.set({mono:!mono}); Preview.overlays(); }); if(mono) mb.classList.add('on'); mb.title='흑백 켜고 끄기'; bar.appendChild(mb);
    bar.appendChild(btn('맞춤',()=>{ P.set({dx:0,dy:0,zoom:1,ox:50,oy:50}); Preview.overlays(); }));
    bar.appendChild(btn('사진 빼기',()=>{ change(d=>{ const c=cellOf(d,k); if(c) delete c.img; }); S.ui.edit=null; scheduleRender(); refreshInspector(); }));
    const done=btn('완료',()=>{ S.ui.edit=null; scheduleRender(); }); done.className='pri'; bar.appendChild(done);
    o.appendChild(bar);
    this.pmGrip(o,r,k);
    const bw=bar.offsetWidth;
    bar.style.left=((r.x+r.w/2)*s-bw/2)+'px'; bar.style.top=((r.y+r.h)*s+8)+'px';
    bar._anchor=()=>{ const a=box.getBoundingClientRect(); return {left:a.left,right:a.right,top:a.top,bottom:a.bottom,width:a.width}; };
    clampBar(bar); barGrip(bar,'ph:'+k);
    function btn(t,fn){ const b=el('button',null,esc(t)); on(b,'click',fn); return b; }
  },
  /* 사진 옮기기: 다른 칸에 놓으면 두 칸의 사진을 맞바꾼다 */
  pmGrip:function(o,r,k){
    const s=this.scale, g=el('button','pm-grip',ico('move',14)+'<span>옮기기</span>');
    g.title='끌어서 다른 칸으로 — 놓은 칸과 사진을 맞바꿉니다';
    o.appendChild(g);
    g.style.left=Math.max(4,(r.x+r.w/2)*s-g.offsetWidth/2)+'px'; g.style.top=Math.max(4,r.y*s+8)+'px';
    on(g,'pointerdown',e=>{ e.preventDefault(); e.stopPropagation(); try{ g.setPointerCapture(e.pointerId); }catch(_){} Preview.photoMove(k,e); });
    on(g,'click',e=>e.stopPropagation());
  },
  photoMove:function(k,e){
    if(this.pm||!this.page) return;
    const src=cellOf(S.doc,k); if(!src||!src.img) return;
    const self=this, vp=$('#viewport');
    const pm=this.pm={k:k,pid:e.pointerId,tgt:null};
    const ghost=el('div','pm-ghost'), gim=el('img'); gim.alt=''; gim.src=Assets.url(src.img.asset); ghost.appendChild(gim);
    const lab=el('span',null,'끌어서 놓을 칸으로'); ghost.appendChild(lab); document.body.appendChild(ghost);
    const ind=el('div','pm-ind');
    document.body.classList.add('pm-on');
    this.drag={update:function(){}};
    if(navigator.vibrate) try{ navigator.vibrate(10); }catch(_){}
    const target=function(cx,cy){
      const p=self.toPage(cx,cy), off=self.gridOff();
      const G=self.page._geo.cells.find(G=>G.cell&&G.cell.role==='hole'&&G.k!==k&&p.x>=off.x+G.x&&p.x<=off.x+G.x+G.w&&p.y>=off.y+G.y&&p.y<=off.y+G.y+G.h&&canEditCell(G.k));
      return G||null;
    };
    const draw=function(G){
      const o=self.ovl; if(!o) return;
      if(!G){ ind.remove(); lab.textContent='끌어서 놓을 칸으로'; return; }
      if(ind.parentNode!==o) o.appendChild(ind);
      const off=self.gridOff(); self.place(ind,off.x+G.x,off.y+G.y,G.w,G.h);
      lab.textContent=G.cell.img?'이 칸과 맞바꾸기':'이 칸으로 옮기기';
    };
    const move=function(ev){
      if(ev.pointerId!==pm.pid) return;
      ghost.style.left=(ev.clientX+14)+'px'; ghost.style.top=(ev.clientY+14)+'px';
      if(vp){ const vr=vp.getBoundingClientRect(); if(ev.clientY<vr.top+44) vp.scrollTop-=14; else if(ev.clientY>vr.bottom-44) vp.scrollTop+=14; }
      pm.tgt=target(ev.clientX,ev.clientY); draw(pm.tgt);
    };
    const tm=function(ev){ if(ev.cancelable) ev.preventDefault(); };
    const finish=function(ev){
      if(ev&&ev.pointerId!==pm.pid) return;
      document.removeEventListener('pointermove',move,true); document.removeEventListener('pointerup',finish,true); document.removeEventListener('pointercancel',finish,true);
      document.removeEventListener('touchmove',tm,{capture:true,passive:false});
      ghost.remove(); ind.remove(); document.body.classList.remove('pm-on');
      self.pm=null; self.drag=null;
      const t=ev&&ev.type==='pointerup'?pm.tgt:null;
      if(t){
        change(d=>{ const a=cellOf(d,k), b=cellOf(d,t.k); const ia=a.img, ib=b.img; if(ib) a.img=ib; else delete a.img; b.img=ia; });
        S.ui.edit={t:'photo',k:t.k}; if(/^g/.test(t.k)) S.ui.sel={t:'g',i:+t.k.slice(1)}; else { const p=gPos(t.k); S.ui.sel={t:'cells',r0:p[0],c0:p[1],r1:p[0],c1:p[1]}; }
        toast(t.cell.img?'두 칸의 사진을 맞바꿨습니다':'사진을 옮겼습니다');
        refreshInspector();
      }
      scheduleRender();
    };
    document.addEventListener('pointermove',move,true); document.addEventListener('pointerup',finish,true); document.addEventListener('pointercancel',finish,true);
    document.addEventListener('touchmove',tm,{capture:true,passive:false});
    move(e);
  },
  /* ---------- 칸 글 옮기기 (먼백업 rgnEdit 그대로): 끌면 칸 가장자리 · 가운데에 붙고, 오른쪽 끝으로 폭 ---------- */
  txtEdit:function(k){
    const o=this.ovl, s=this.scale, page=this.page, self=this;
    const cellN=$('[data-k="'+k+'"]',page), tx=cellN&&$('.im-tx',cellN), tt=tx&&$('.im-tt',tx);
    const R=this.cellRect(k);
    if(!tx||!tt||!R){ S.ui.edit=null; this._txSt=null; return; }
    const W=R.w, Hh=R.h, pad=Math.round(clamp(Math.min(W,Hh)*.05,4,24));
    /* 칸 안 좌표 (칸 왼쪽 위 = 0) */
    const cur=()=>{ const q=self.rectOf(tt); return {x:q.x-R.x,y:q.y-R.y,w:q.w,h:q.h}; };
    const makeFree=function(){
      if(tx.classList.contains('free')) return;
      const q=cur();
      tx.classList.add('free'); tx.style.alignItems=''; tx.style.justifyContent='';
      tx.style.left=q.x+'px'; tx.style.top=q.y+'px'; tx.style.width=Math.ceil(q.w+2)+'px';
    };
    const gv=el('div','snap-g v'), gh=el('div','snap-g h'); gv.hidden=gh.hidden=true; o.appendChild(gv); o.appendChild(gh);
    const guide=(gx,gy)=>{ gv.hidden=gx==null; gh.hidden=gy==null; if(gx!=null) gv.style.left=((R.x+gx)*s)+'px'; if(gy!=null) gh.style.top=((R.y+gy)*s)+'px'; };
    const r0=cur();
    const box=el('div','pnl-edit rgn-edit'); this.place(box,R.x+r0.x,R.y+r0.y,r0.w,r0.h); o.appendChild(box);
    const sync=function(){ const q=cur(); self.place(box,R.x+q.x,R.y+q.y,q.w,q.h); };
    const save=function(){
      if(!tx.isConnected||self.page!==page) return;
      const L=parseFloat(tx.style.left)||0, T=parseFloat(tx.style.top)||0, w=parseFloat(tx.style.width)||cur().w;
      change(d=>{ const c=cellOf(d,k); if(c&&c.txt) c.txt.box={x:round(L/W,4),y:round(T/Hh,4),w:round(clamp(w/W,.05,1.5),4)}; });
    };
    const D=this.txtDrag={
      start:function(cx,cy,e){ if(self._txSt) return; const g=slopNew(e); g.x0=cx; g.y0=cy; self._txSt={x:cx,y:cy,moved:false,g:g,kx:null,ky:null,l:null,t:null}; },
      move:function(cx,cy,e){
        const st=self._txSt; if(!st) return;
        if(!slopOk(st.g,e||{pointerId:st.g.pid,clientX:cx,clientY:cy})) return;
        if(st.l==null){ makeFree(); st.l=parseFloat(tx.style.left)||0; st.t=parseFloat(tx.style.top)||0; }
        const w=tx.offsetWidth, h=tx.offsetHeight;
        let L=st.l+(cx-st.x-st.g.bx)/s, T=st.t+(cy-st.y-st.g.by)/s;
        L=clamp(L,Math.min(0,W-w),Math.max(0,W-w)); T=clamp(T,Math.min(0,Hh-h),Math.max(0,Hh-h));
        const tol=8/s, XS=[[pad,pad],[(W-w)/2,W/2],[W-pad-w,W-pad]], YS=[[pad,pad],[(Hh-h)/2,Hh/2],[Hh-pad-h,Hh-pad]];
        let gx=null, gy=null;
        st.kx=snapPick(XS,L,tol,st.kx); st.ky=snapPick(YS,T,tol,st.ky);
        if(st.kx!=null){ L=XS[st.kx][0]; gx=XS[st.kx][1]; }
        if(st.ky!=null){ T=YS[st.ky][0]; gy=YS[st.ky][1]; }
        guide(gx,gy);
        if(Math.abs(L-st.l)+Math.abs(T-st.t)>.5) st.moved=true;
        tx.style.left=L+'px'; tx.style.top=T+'px'; sync();
      },
      end:function(cancel){
        const st=self._txSt; if(!st) return; self._txSt=null; guide(null,null);
        if(cancel){ if(st.moved&&st.l!=null){ tx.style.left=st.l+'px'; tx.style.top=st.t+'px'; sync(); } return; }
        if(st.moved) save();
      },
      live:function(){ return !!self._txSt; }
    };
    on(box,'pointerdown',function(e){ if(e.target!==box) return; e.stopPropagation(); if(self._txSt) return; box.setPointerCapture(e.pointerId); D.start(e.clientX,e.clientY,e); });
    on(box,'pointermove',e=>D.move(e.clientX,e.clientY,e));
    on(box,'pointerup',e=>{ const st=self._txSt; if(st&&st.g.pid!=null&&e.pointerId!==st.g.pid) return; D.end(); });
    on(box,'pointercancel',e=>{ const st=self._txSt; if(st&&st.g.pid!=null&&e.pointerId!==st.g.pid) return; D.end(true); });
    /* 폭: 오른쪽 끝 */
    const rz=el('div','rz'); rz.style.cssText='width:12px;height:40px;top:50%;margin-top:-20px;right:-7px;cursor:ew-resize'; box.appendChild(rz);
    let rs=null;
    on(rz,'pointerdown',e=>{ e.stopPropagation(); e.preventDefault(); if(rs) return; rz.setPointerCapture(e.pointerId); makeFree(); rs={x:e.clientX,w:tx.offsetWidth,moved:false,g:slopNew(e)}; self._rz=true; });
    on(rz,'pointermove',e=>{ if(!rs) return; e.stopPropagation(); if(!slopOk(rs.g,e)) return; const L=parseFloat(tx.style.left)||0; const v=clamp(Math.round(rs.w+slopDX(rs.g,e,rs.x)/s),24,Math.max(24,Math.round(W*1.5-L))); if(Math.abs(v-rs.w)>.5) rs.moved=true; tx.style.width=v+'px'; sync(); });
    const rend=e=>{ if(e) e.stopPropagation(); if(!rs||(e&&e.pointerId!==rs.g.pid)) return; const q=rs; rs=null; self._rz=false;
      if(e&&e.type==='pointercancel'){ if(q.moved){ tx.style.width=q.w+'px'; sync(); } return; }
      if(q.moved) save(); };
    on(rz,'pointerup',rend); on(rz,'pointercancel',rend);
    /* 막대: 가로 · 세로 맞추기, 원래 자리 */
    const c=cellOf(S.doc,k), free=!!(c.txt&&c.txt.box&&c.txt.box.w);
    const bar=el('div','pnl-bar rgn-bar');
    bar.appendChild(el('span','pnl-hint','끌어서 옮기기 · 오른쪽 끝으로 폭'));
    const putAt=(kx,ky)=>{
      makeFree();
      const w=tx.offsetWidth, h=tx.offsetHeight;
      let L=parseFloat(tx.style.left)||0, T=parseFloat(tx.style.top)||0;
      if(kx!=null) L=kx===0?pad:kx===50?(W-w)/2:W-pad-w;
      if(ky!=null) T=ky===0?pad:ky===50?(Hh-h)/2:Hh-pad-h;
      tx.style.left=L+'px'; tx.style.top=T+'px'; sync(); save();
    };
    const at=(v,size,full)=>Math.abs(v-pad)<1.5?0:Math.abs(v-(full-size)/2)<1.5?50:Math.abs(v-(full-pad-size))<1.5?100:null;
    const q0=cur();
    const sx=UI.seg(ART_X,free?at(q0.x,q0.w,W):null,v=>putAt(+v,null)); sx.title='가로 맞추기'; bar.appendChild(sx);
    const sy=UI.seg(ART_Y,free?at(q0.y,q0.h,Hh):null,v=>putAt(null,+v)); sy.title='세로 맞추기'; bar.appendChild(sy);
    if(free){ const a=el('button',null,'원래 자리'); a.title='칸 가운데 정렬로'; on(a,'click',()=>change(d=>{ const cc=cellOf(d,k); if(cc&&cc.txt) delete cc.txt.box; })); bar.appendChild(a); }
    const done=el('button','pri','완료'); on(done,'click',()=>{ S.ui.edit=null; self.txtDrag=null; self._txSt=null; scheduleRender(); }); bar.appendChild(done);
    o.appendChild(bar);
    const ph=page.offsetHeight*s, below=(R.y+R.h)*s+10, above=R.y*s-bar.offsetHeight-10;
    bar.style.left=Math.max(4,(R.x+R.w/2)*s-bar.offsetWidth/2)+'px';
    bar.style.top=(below+bar.offsetHeight<ph?below:above>=6?above:ph+10)+'px';
    bar._anchor=()=>{ const a=box.getBoundingClientRect(); return {left:a.left,right:a.right,top:a.top,bottom:a.bottom,width:a.width}; };
    clampBar(bar); barGrip(bar,'tx:'+k);
  },
  /* ---------- 제목 옮기기 (먼백업 ttlEdit 그대로) ---------- */
  ttlEdit:function(){
    const o=this.ovl, s=this.scale, page=this.page, self=this;
    const wrapN=$('.im-title',page), n=wrapN&&$('.im-tbox',wrapN);
    if(!n){ S.ui.edit=null; return; }
    const PW=page.offsetWidth, PH=page.offsetHeight, pd=+S.doc.frame.pad||0;
    const r=this.rectOf(n);
    const box=el('div','pnl-edit ttl-edit'); this.place(box,r.x,r.y,r.w,r.h); o.appendChild(box);
    const gv=el('div','snap-g v'), gh=el('div','snap-g h'); gv.hidden=gh.hidden=true; o.appendChild(gv); o.appendChild(gh);
    let st=null;
    on(box,'pointerdown',e=>{ e.preventDefault(); e.stopPropagation(); if(st) return; try{ box.setPointerCapture(e.pointerId); }catch(_){} const q=self.rectOf(n); st={x:e.clientX,y:e.clientY,l:q.x,t:q.y,w:q.w,h:q.h,L:q.x,T:q.y,moved:false,g:slopNew(e),kx:null,ky:null,dx:+S.doc.title.dx||0,dy:+S.doc.title.dy||0}; });
    on(box,'pointermove',e=>{
      if(!st||!slopOk(st.g,e)) return;
      let L=clamp(st.l+slopDX(st.g,e,st.x)/s,0,Math.max(0,PW-st.w)), T=clamp(st.t+slopDY(st.g,e,st.y)/s,0,Math.max(0,PH-st.h));
      const tol=8/s; let gx=null, gy=null;
      const XS=[[pd,pd],[(PW-st.w)/2,PW/2],[PW-pd-st.w,PW-pd]], YS=[[pd,pd],[st.t-st.dy,null]];
      st.kx=snapPick(XS,L,tol,st.kx); st.ky=snapPick(YS,T,tol,st.ky);
      if(st.kx!=null){ L=XS[st.kx][0]; gx=XS[st.kx][1]; }
      if(st.ky!=null){ T=YS[st.ky][0]; gy=YS[st.ky][1]; }
      gv.hidden=gx==null; gh.hidden=gy==null; if(gx!=null) gv.style.left=(gx*s)+'px'; if(gy!=null) gh.style.top=(gy*s)+'px';
      if(Math.abs(L-st.l)+Math.abs(T-st.t)>.5) st.moved=true;
      st.L=L; st.T=T; wrapN.style.translate=(st.dx+L-st.l)+'px '+(st.dy+T-st.t)+'px'; self.place(box,L,T,st.w,st.h);
    });
    const end=e=>{
      if(!st||(e&&st.g.pid!=null&&e.pointerId!==st.g.pid)) return; const q=st; st=null; gv.hidden=gh.hidden=true;
      if(!q.moved) return;
      if(e&&e.type==='pointercancel'){ wrapN.style.translate=(q.dx||q.dy)?q.dx+'px '+q.dy+'px':''; self.place(box,q.l,q.t,q.w,q.h); return; }
      change(d=>{ d.title.dx=Math.round(q.dx+q.L-q.l); d.title.dy=Math.round(q.dy+q.T-q.t); });
    };
    on(box,'pointerup',end); on(box,'pointercancel',end);
    const bar=el('div','pnl-bar ttl-bar');
    bar.appendChild(el('span','pnl-hint','끌어서 제목 옮기기'));
    const sx=UI.seg(ART_X.map(a=>[['left','center','right'][[0,50,100].indexOf(a[0])],a[1],a[2]]),S.doc.title.align,v=>{ change(d=>{ d.title.align=v; d.title.dx=0; }); refreshPanes(['style']); });
    sx.title='가로 맞추기'; bar.appendChild(sx);
    if(+S.doc.title.dx||+S.doc.title.dy){ const a=el('button',null,'원래 자리'); on(a,'click',()=>change(d=>{ d.title.dx=0; d.title.dy=0; })); bar.appendChild(a); }
    const done=el('button','pri','완료'); on(done,'click',()=>{ S.ui.edit=null; scheduleRender(); }); bar.appendChild(done);
    o.appendChild(bar);
    const ph=page.offsetHeight*s, below=(r.y+r.h)*s+10, above=r.y*s-bar.offsetHeight-10;
    bar.style.left=Math.max(4,(page.offsetWidth*s-bar.offsetWidth)/2)+'px';
    bar.style.top=(below+bar.offsetHeight<ph?below:above>=6?above:ph+10)+'px';
    bar._anchor=()=>{ const a=box.getBoundingClientRect(); return {left:a.left,right:a.right,top:a.top,bottom:a.bottom,width:a.width}; };
    clampBar(bar); barGrip(bar,'ttl');
  },
  under:function(){ const u=$('#underbar'); if(!u) return; const h0=u.offsetHeight; this._under(u); if(this.page&&u.offsetHeight!==h0){ this.fit(); this.overlays(); } this.zbPlace(); },
  _under:function(u){
    const zb=this._zb||(this._zb=$('#zoomBar')), rc=$('#rcol'), stg=$('#stage');
    if(zb&&rc&&stg){ const wide=innerWidth>860, zr=$('#zoomRow')||rc, want=wide?stg:zr; if(zb.parentNode!==want) want.appendChild(zb); zb.classList.toggle('zb-float',wide); }
    u.innerHTML='';
    const dock=$('#toolDock'); if(dock) dock.innerHTML='';
    if(!S.doc) return;
    const mobile=innerWidth<=860, d=S.doc, grid=d.kind!=='gjp';
    const tl=el('div','dock-in'+(mobile?' mini':''));
    function tb(icon,label,fn,onx,title,dis){ const x=el('button','tb'+(onx?' on':''),ico(icon)+'<span>'+label+'</span>'); x.title=title||label; x.setAttribute('aria-label',title||label); if(dis) x.disabled=true; on(x,'click',fn); tl.appendChild(x); return x; }
    function sep(){ tl.appendChild(el('i','sep')); }
    const keys=selKeys().filter(canEditCell), one=keys.length===1?keys[0]:null, c1=one&&cellOf(d,one);
    tb('img','사진',()=>{ const k=one||firstEmpty(); if(k) choosePhoto(k); else toast('사진을 넣을 칸을 먼저 고르세요'); },false,'고른 칸에 사진 넣기');
    tb('txt','글',()=>{ const k=one||firstEmpty(); if(!k){ toast('글을 넣을 칸을 먼저 고르세요'); return; } addText(k); },false,'고른 칸에 글 쓰기');
    if(grid&&!S.fill){
      const rb=tb('cell','칸 종류',()=>rolePop(rb),false,'사진 · 글 칸 / 제목 칸 / 비운 칸'); rb.setAttribute('data-pop','role');
      sep();
      tb('rowAdd','행 추가',()=>insertNear('r'),false,'고른 칸 아래에 행 더하기');
      tb('colAdd','열 추가',()=>insertNear('c'),false,'고른 칸 오른쪽에 열 더하기');
      const tbb=tb('table','표',()=>tablePop(tbb),false,'합치기 · 같게 · 묶어서 복사'); tbb.setAttribute('data-pop','table');
    }
    sep();
    const fb=tb('tsize','글자',()=>fontPop(fb),false,'글꼴 · 크기 · 색'); fb.setAttribute('data-pop','font');
    const ah=c1&&c1.txt?c1.txt.ah||'c':'c';
    const ab=tb({l:'al',c:'ac',r:'ar'}[ah],'정렬',()=>alignPop(ab),false,'칸 안 글 정렬'); ab.setAttribute('data-pop','align');
    if(dock){ dock.appendChild(tl); dockPlace(); }
    /* 미리보기 아래: 채운 칸 / 도움말 */
    const r1=el('div','ub-row');
    const cnt=holeCount(d);
    if(S.fill){ r1.appendChild(el('span','ub-cnt','<b>'+cnt.filled+'</b> / '+cnt.all+' 칸 채움')); u.appendChild(r1); }
  }
};
function firstEmpty(){ const geo=Preview.page&&Preview.page._geo; if(!geo) return null; const G=geo.cells.find(G=>G.cell&&G.cell.role==='hole'&&!G.cell.img&&canEditCell(G.k)); return G?G.k:null; }
/* 끄는 동안 값 알림 (손가락 옆 작은 말풍선) */
function toastTip(anchor,text){
  let t=$('#imTip');
  if(!anchor){ if(t) t.remove(); return; }
  if(!t){ t=el('div','im-tip'); t.id='imTip'; document.body.appendChild(t); }
  t.textContent=text;
  const r=anchor.getBoundingClientRect();
  t.style.left=clamp(r.left+r.width/2-t.offsetWidth/2,6,innerWidth-t.offsetWidth-6)+'px'; t.style.top=Math.max(6,r.top-t.offsetHeight-8)+'px';
}

/* ---------- 사진 · 글 넣기 ---------- */
async function choosePhoto(k){
  if(!canEditCell(k)){ toast('잠긴 칸입니다','warn'); return; }
  const asset=await PhotoPick.open({kind:'photos',crop:'new',title:'사진 고르기',hint:false});
  if(!asset) return;
  setPhoto(k,asset);
  toast('사진을 넣었습니다 — 사진을 꾹(두 번) 누르면 위치 · 크기를 고칩니다');
}
function setPhoto(k,asset){
  change(d=>{ const c=cellOf(d,k); if(!c) return; if(c.role!=='hole') c.role='hole'; c.img={asset:asset,ox:50,oy:50,dx:0,dy:0,zoom:1}; });
  if(/^g/.test(k)) S.ui.sel={t:'g',i:+k.slice(1)}; else { const p=gPos(k); S.ui.sel={t:'cells',r0:p[0],c0:p[1],r1:p[0],c1:p[1]}; }
  refreshInspector(); Preview.under();
}
async function fileToAsset(f){
  let data=await readFile(f);
  try{ const im=await loadImage(data); const c=toCanvas(im,2400); data=canvasOut(c,hasAlpha(c),.92); return await Assets.add(data,{w:c.width,h:c.height}); }
  catch(e){ return null; }
}
function addText(k){
  if(!canEditCell(k)) return;
  const c=cellOf(S.doc,k);
  if(!c.txt||!runsText(c.txt.runs)) change(d=>{ const x=cellOf(d,k); x.txt=Object.assign({},x.txt||{},{runs:[{t:x.role==='label'?'제목':'글'}]}); });
  if(/^g/.test(k)) S.ui.sel={t:'g',i:+k.slice(1)}; else { const p=gPos(k); S.ui.sel={t:'cells',r0:p[0],c0:p[1],r1:p[0],c1:p[1]}; }
  S.ui.focusTxt=true;
  refreshInspector(); Preview.overlays(); Preview.under();
}
function insertNear(ax){
  const s=S.ui.sel, g=S.doc.grid;
  let at=ax==='r'?g.rows.length:g.cols.length;
  if(s&&s.t==='cells') at=(ax==='r'?Math.max(s.r0,s.r1):Math.max(s.c0,s.c1))+1;
  else if(s&&s.t===(ax==='r'?'rows':'cols')) at=Math.max(s.a,s.b)+1;
  else if(s&&s.t===(ax==='r'?'cols':'rows')) at=ax==='r'?g.rows.length:g.cols.length;
  change(d=>gridInsert(d.grid,ax,at));
  toast(ax==='r'?'행을 더했습니다':'열을 더했습니다');
  refreshInspector();
}
/* 칸 종류: 사진 · 글 칸 / 제목 칸 / 비운 칸 */
const ROLES=[['hole','사진 · 글 칸','hole'],['label','제목 칸','lbl'],['blank','비운 칸','blank']];
function setRole(keys,v){
  if(!keys.length){ toast('칸을 먼저 고르세요'); return; }
  change(d=>keys.forEach(k=>{ const c=cellOf(d,k); if(!c) return; c.role=v; if(v==='blank'){ delete c.img; delete c.txt; } if(v==='label'){ delete c.img; if(!c.txt||!runsText(c.txt.runs)) c.txt={runs:[{t:'제목'}]}; } if(v!=='label') delete c.ls; }));
  refreshInspector(); Preview.under();
}
function rolePop(anchor){
  toolPop(anchor,false,'role',function(p){
    const keys=selKeys(); const cur=keys.length?(cellOf(S.doc,keys[0])||{}).role:null;
    p.appendChild(el('div','pop-t','칸 종류'));
    const row=el('div','pop-btns big');
    ROLES.forEach(function(r){
      const b=el('button',cur===r[0]?'on':'',ico(r[2],20)+'<span>'+r[1]+'</span>'); b.title=r[1];
      on(b,'click',()=>{ setRole(keys,r[0]); $$('button',row).forEach(x=>x.classList.toggle('on',x===b)); });
      row.appendChild(b);
    });
    p.appendChild(row);
    if(!keys.length) p.appendChild(el('p','hint','먼저 칸을 고르세요 (행 · 열 머리를 누르면 한 줄 전체)'));
  });
}
function tablePop(anchor){
  toolPop(anchor,false,'table',function(p){
    const s=S.ui.sel, g=S.doc.grid;
    const B=(icon,t,fn,dis)=>{ const b=el('button','pop-li',ico(icon,18)+'<span>'+t+'</span>'); if(dis) b.disabled=true; on(b,'click',()=>{ fn(); popRefresh(); }); p.appendChild(b); return b; };
    const isRange=s&&s.t==='cells'&&(s.r0!==s.r1||s.c0!==s.c1);
    const one=s&&s.t==='cells'&&!isRange?gridAt(g,s.r0,s.c0):null;
    p.appendChild(el('div','pop-t','칸'));
    B('mergeC','칸 합치기',()=>{ change(d=>{ const m=gridMerge(d.grid,s.r0,s.c0,s.r1,s.c1); if(m) S.ui.sel={t:'cells',r0:m[0],c0:m[1],r1:m[0],c1:m[1]}; }); refreshInspector(); },!isRange);
    B('splitC','칸 나누기',()=>{ change(d=>gridSplit(d.grid,one.r,one.c)); refreshInspector(); },!(one&&((one.cell.rs||1)>1||(one.cell.cs||1)>1)));
    p.appendChild(el('div','pop-t','크기'));
    const idx=(ax)=>{ if(s&&s.t===(ax==='c'?'cols':'rows')){ const a=[]; for(let i=Math.min(s.a,s.b);i<=Math.max(s.a,s.b);i++) a.push(i); return a; } if(s&&s.t==='cells'){ const a=[], q=ax==='c'?[s.c0,s.c1]:[s.r0,s.r1]; for(let i=Math.min(q[0],q[1]);i<=Math.max(q[0],q[1]);i++) a.push(i); return a.length>1?a:null; } return null; };
    B('eqW','열 폭 같게'+(idx('c')?' (고른 열)':' (모두)'),()=>{ change(d=>gridEqual(d.grid,'c',idx('c'))); toast('열 폭을 같게 했습니다'); });
    B('eqH','행 높이 같게'+(idx('r')?' (고른 행)':' (모두)'),()=>{ change(d=>gridEqual(d.grid,'r',idx('r'))); toast('행 높이를 같게 했습니다'); });
    B('eqW','열 번갈아 같게 (홀 · 짝)',()=>{ change(d=>gridAlt(d.grid,'c')); toast('홀수 열끼리 · 짝수 열끼리 같게'); });
    B('eqH','행 번갈아 같게 (홀 · 짝)',()=>{ change(d=>gridAlt(d.grid,'r')); toast('홀수 행끼리 · 짝수 행끼리 같게'); });
    p.appendChild(el('div','pop-t','묶어서 복사'));
    const rr=s&&(s.t==='rows'||s.t==='cells')?[Math.min(s.t==='rows'?s.a:s.r0,s.t==='rows'?s.b:s.r1),Math.max(s.t==='rows'?s.a:s.r0,s.t==='rows'?s.b:s.r1)]:null;
    const cc=s&&(s.t==='cols'||s.t==='cells')?[Math.min(s.t==='cols'?s.a:s.c0,s.t==='cols'?s.b:s.c1),Math.max(s.t==='cols'?s.a:s.c0,s.t==='cols'?s.b:s.c1)]:null;
    B('dupB','고른 행 아래로 복사…',()=>dupAsk('r',rr),!rr);
    B('dupR','고른 열 옆으로 복사…',()=>dupAsk('c',cc),!cc);
    p.appendChild(el('div','pop-t','빼기'));
    B('rowDel','고른 행 빼기',()=>delTracks('r',rr),!rr||g.rows.length<=1);
    B('colDel','고른 열 빼기',()=>delTracks('c',cc),!cc||g.cols.length<=1);
  });
}
function delTracks(ax,r){
  if(!r) return;
  change(d=>{ for(let i=r[1];i>=r[0];i--){ if(!gridRemove(d.grid,ax,i)) break; } });
  S.ui.sel=null; refreshInspector(); toast(ax==='r'?'행을 뺐습니다':'열을 뺐습니다');
}
async function dupAsk(ax,r){
  if(!r) return;
  const body=el('div'); const st={n:1,c:false};
  body.appendChild(el('p','hint',(ax==='r'?(r[0]+1)+'~'+(r[1]+1)+'행':COL_NAME(r[0])+'~'+COL_NAME(r[1])+'열')+'을 한 묶음으로 '+(ax==='r'?'아래':'옆')+'에 이어 붙입니다. 칸 크기 · 종류 · 제목 칸 글은 그대로 따라갑니다.'));
  body.appendChild(UI.fld('몇 번',UI.slider({min:1,max:12,step:1,value:1,onInput:v=>{ st.n=v; },onChange:v=>{ st.n=v; }})));
  body.appendChild(UI.fld('넣은 사진 · 글도',UI.toggle(false,v=>{ st.c=v; })));
  Modal.open({title:'묶어서 복사',body:body,cls:'small',buttons:[{t:'취소'},{t:'붙이기',pri:true,fn:()=>{ change(d=>gridDup(d.grid,ax,r[0],r[1],st.n,st.c)); toast(st.n+'번 붙였습니다'); refreshInspector(); }}]});
}
/* 글자: 고른 칸(없으면 칸 글 기본) 글꼴 · 크기 · 색 */
function fontPop(anchor){
  toolPop(anchor,false,'font',function(p){
    const keys=selKeys().filter(canEditCell), d=S.doc;
    const first=keys.map(k=>cellOf(d,k)).find(c=>c&&c.role!=='blank');
    const isL=first&&first.role==='label', base=isL?d.label:d.text;
    const T=(first&&first.txt)||{};
    const row=(lbl,node)=>{ const r=el('div','pop-row'); r.appendChild(el('span','pop-l',lbl)); r.appendChild(node); p.appendChild(r); };
    p.appendChild(el('div','pop-t',keys.length?(keys.length>1?keys.length+'칸 글':'고른 칸 글'):'칸 글 기본'));
    const set=(o,live)=>{
      if(keys.length) change(dd=>keys.forEach(k=>{ const c=cellOf(dd,k); if(!c||c.role==='blank') return; c.txt=c.txt||{runs:[]}; Object.keys(o).forEach(x=>{ if(o[x]==null||o[x]==='') delete c.txt[x]; else c.txt[x]=o[x]; }); }),{hist:!live});
      else change(dd=>Object.assign(dd.text,o),{hist:!live});
    };
    const fs=UI.select([{v:'',l:'기본 글꼴 ('+fontLabel(base.font)+')'}].concat(Fonts.options()),keys.length?(T.font||''):base.font,v=>set({font:keys.length?v:(v||'pretendard')}));
    fs.classList.add('pop-font'); row('글꼴',fs);
    row('크기',UI.slider({min:10,max:160,step:1,value:+T.size||+base.size,unit:'px',onReset:()=>{ set({size:keys.length?null:40}); return keys.length?+base.size:40; },onInput:v=>set({size:v},true),onChange:v=>set({size:v})}));
    const cur=keys.length?(T.color||''):(d.text.color||'');
    const r3=el('div','pop-row'); r3.appendChild(el('span','pop-l','글자 색'));
    const dot=el('button','pop-cdot'+(cur?' on':'')); dot.style.background=cur||(isL?labelInk(d,first):'#111111'); dot.title='글자 색 고르기';
    const au=el('button','pop-auto'+(cur?'':' on'),'자동'); au.title='바탕에 맞춘 색';
    on(dot,'click',()=>Picker.open({value:cur||'#111111',anchor:dot,onInput:v=>{ dot.style.background=v; dot.classList.add('on'); au.classList.remove('on'); set({color:v},true); },onClose:()=>Hist.commit()}));
    on(au,'click',()=>{ set({color:null}); au.classList.add('on'); dot.classList.remove('on'); });
    r3.appendChild(dot); r3.appendChild(au); p.appendChild(r3);
  });
}
/* 정렬: 칸 안 글 3×3 */
function alignPop(anchor){
  toolPop(anchor,false,'align',function(p){
    const keys=selKeys().filter(canEditCell);
    p.appendChild(el('div','pop-t','칸 안 글 정렬'));
    if(!keys.length){ p.appendChild(el('p','hint','글을 넣은 칸을 먼저 고르세요')); return; }
    p.appendChild(alignGrid(keys));
  });
}
function alignGrid(keys){
  const c0=cellOf(S.doc,keys[0])||{}, T=c0.txt||{}, ah=T.ah||'c', av=T.av||'m';
  const g=el('div','al9');
  ['t','m','b'].forEach(v=>['l','c','r'].forEach(h=>{
    const b=el('button',(h===ah&&v===av&&!(T.box&&T.box.w))?'on':'','<i></i>'); b.title={t:'위',m:'가운데',b:'아래'}[v]+' · '+{l:'왼쪽',c:'가운데',r:'오른쪽'}[h];
    b.setAttribute('data-h',h); b.setAttribute('data-v',v);
    on(b,'click',()=>{ change(d=>keys.forEach(k=>{ const c=cellOf(d,k); if(!c||c.role==='blank') return; c.txt=c.txt||{runs:[]}; c.txt.ah=h; c.txt.av=v; delete c.txt.box; })); $$('button',g).forEach(x=>x.classList.toggle('on',x===b)); });
    g.appendChild(b);
  }));
  return g;
}
function fontLabel(k){ const o=Fonts.options().find(x=>x.v===k); return o?o.l:'기본 글꼴'; }

/* ---------- 누르기 · 두 번 누르기 · 꾹 ---------- */
function pageHit(x,y){
  if(!Preview.page) return null;
  const els=document.elementsFromPoint(x,y);
  for(let i=0;i<els.length;i++) if(Preview.page.contains(els[i])) return els[i];
  return null;
}
/* 그 자리의 칸 열쇠 (틀 SVG 가 위에 있어도 자리로 찾는다) */
function cellHit(x,y){
  if(!Preview.page) return null;
  const p=Preview.toPage(x,y), off=Preview.gridOff(), geo=Preview.page._geo;
  const px=p.x-off.x, py=p.y-off.y;
  const inPoly=(P,X,Y)=>{ let ins=false; for(let i=0,j=P.length-1;i<P.length;j=i++){ const a=P[i],b=P[j]; if(((a[1]>Y)!==(b[1]>Y))&&(X<(b[0]-a[0])*(Y-a[1])/(b[1]-a[1])+a[0])) ins=!ins; } return ins; };
  const G=geo.cells.find(G=>G.poly?inPoly(G.poly,px,py):px>=G.x&&px<=G.x+G.w&&py>=G.y&&py<=G.y+G.h);
  return G?G.k:null;
}
function titleHit(x,y){ const n=Preview.page&&$('.im-title .im-tbox',Preview.page); if(!n) return false; const r=n.getBoundingClientRect(), pd=6; return x>=r.left-pd&&x<=r.right+pd&&y>=r.top-pd&&y<=r.bottom+pd; }
function creditHit(x,y){ const t=pageHit(x,y); const n=t&&t.closest&&t.closest('[data-cr]'); return n?n.getAttribute('data-cr'):null; }
function textHit(k,x,y){ const n=Preview.page&&$('[data-k="'+k+'"] .im-tt',Preview.page); if(!n) return false; const r=n.getBoundingClientRect(); return x>=r.left-4&&x<=r.right+4&&y>=r.top-4&&y<=r.bottom+4; }
/* 두 번 누르기 · 꾹: 글 위면 글 옮기기, 사진이면 사진 고치기, 빈칸이면 사진 고르기, 제목이면 제목 옮기기 */
function openEditAt(x,y){
  if(!Preview.page) return null;
  if(!S.fill&&titleHit(x,y)){ S.ui.sel={t:'title'}; S.ui.edit={t:'title'}; vib(); refreshInspector(); Preview.overlays(); return 'title'; }
  const k=cellHit(x,y); if(!k) return null;
  const c=cellOf(S.doc,k); if(!c||!canEditCell(k)) return null;
  if(/^g/.test(k)) S.ui.sel={t:'g',i:+k.slice(1)}; else { const p=gPos(k); S.ui.sel={t:'cells',r0:p[0],c0:p[1],r1:p[0],c1:p[1]}; }
  const hasT=c.txt&&runsText(c.txt.runs).trim();
  if(c.role==='label'){ S.ui.focusTxt=true; S.ui.edit=hasT?{t:'text',k:k}:null; }
  else if(hasT&&(textHit(k,x,y)||!c.img)) S.ui.edit={t:'text',k:k};
  else if(c.img) S.ui.edit={t:'photo',k:k};
  else if(c.role==='hole'){ S.ui.edit=null; refreshInspector(); Preview.overlays(); choosePhoto(k); return 'pick'; }
  vib();
  refreshInspector(); Preview.overlays(); Preview.under();
  return S.ui.edit&&S.ui.edit.t;
}
function vib(){ if(navigator.vibrate) try{ navigator.vibrate(12); }catch(e){} }
function wireStage(){
  const host=$('#pageHost'), vp=$('#viewport');
  on(vp,'scroll',()=>Preview.zbPlace(),{passive:true});
  let hold=0, hx=0, hy=0, hpid=null, pmHold=null, rangeDrag=null, tapSt=null, holdDone=0;
  on(host,'pointerdown',function(e){
    if(!Preview.page) return;
    if(!Preview.page.contains(e.target)) return;   /* 덮개(단추 · 손잡이) */
    if(e.button>0) return;
    const k=cellHit(e.clientX,e.clientY);
    tapSt={x:e.clientX,y:e.clientY,k:k,shift:e.shiftKey,pid:e.pointerId,t:Date.now()};
    if(e.pointerType==='mouse'){
      /* 마우스: 끌어서 여러 칸 */
      if(k&&!/^g/.test(k)&&!S.fill){ rangeDrag={k:k,on:false}; }
    }else{
      hx=e.clientX; hy=e.clientY; hpid=e.pointerId;
      clearTimeout(hold); hold=setTimeout(()=>{ hold=0; holdDone=Date.now(); tapSt=null;
        const r=openEditAt(hx,hy);
        if(r==='text'&&Preview.txtDrag){ Preview.txtDrag.start(hx,hy); if(Preview._txSt) Preview._txSt.g.pid=hpid; }
        if(r==='photo'){ const kk=S.ui.edit.k; pmHold={k:kk,pid:hpid,x:hx,y:hy}; }
      },480);
    }
  });
  on(host,'pointermove',function(e){
    if(hold&&Math.hypot(e.clientX-hx,e.clientY-hy)>9){ clearTimeout(hold); hold=0; }
    if(pmHold&&e.pointerId===pmHold.pid&&Math.hypot(e.clientX-pmHold.x,e.clientY-pmHold.y)>10){ const h=pmHold; pmHold=null; Preview.photoMove(h.k,e); return; }
    if(S.ui.edit&&S.ui.edit.t==='text'&&Preview.txtDrag&&Preview.txtDrag.live()){ e.preventDefault(); Preview.txtDrag.move(e.clientX,e.clientY,e); return; }
    if(rangeDrag&&(e.buttons&1)){
      const k=cellHit(e.clientX,e.clientY);
      if(k&&!/^g/.test(k)&&(rangeDrag.on||k!==rangeDrag.k)){
        rangeDrag.on=true;
        const a=gPos(rangeDrag.k), b=gPos(k), s=S.ui.sel;
        if(!s||s.t!=='cells'||s.r1!==b[0]||s.c1!==b[1]||s.r0!==a[0]||s.c0!==a[1]){ S.ui.sel={t:'cells',r0:a[0],c0:a[1],r1:b[0],c1:b[1]}; S.ui.edit=null; Preview.overlays(); }
      }
    }
  });
  on(host,'pointerup',function(e){
    clearTimeout(hold); hold=0; pmHold=null;
    if(S.ui.edit&&S.ui.edit.t==='text'&&Preview.txtDrag&&Preview.txtDrag.live()){ Preview.txtDrag.end(); tapSt=null; return; }
    const rd=rangeDrag; rangeDrag=null;
    if(rd&&rd.on){ tapSt=null; refreshInspector(); Preview.under(); return; }
    const t=tapSt; tapSt=null;
    if(!t||t.pid!==e.pointerId||Math.hypot(e.clientX-t.x,e.clientY-t.y)>10||Date.now()-holdDone<600) return;
    /* 한 번 누르기: 고르기 */
    if(!S.fill&&titleHit(e.clientX,e.clientY)){ S.ui.sel={t:'title'}; S.ui.edit=null; Preview.overlays(); refreshInspector(); Preview.under(); return; }
    const cr=!S.fill&&creditHit(e.clientX,e.clientY);
    if(cr){ S.ui.sel={t:'cr',id:cr}; S.ui.edit=null; Preview.overlays(); refreshInspector(); Preview.under(); return; }
    if(t.k){
      if(S.fill&&!canEditCell(t.k)){ toast('만든 사람이 채워 둔 칸입니다'); return; }
      selectCell(t.k,t.shift||(S.ui.multi&&e.pointerType!=='mouse'));
    }else clearSel();
  });
  on(host,'pointercancel',()=>{ clearTimeout(hold); hold=0; pmHold=null; tapSt=null; rangeDrag=null; if(Preview.txtDrag&&Preview.txtDrag.live()) Preview.txtDrag.end(true); });
  on(host,'touchmove',e=>{ if(((S.ui.edit&&Preview.txtDrag&&Preview.txtDrag.live())||pmHold||Preview.pm)&&e.cancelable) e.preventDefault(); },{passive:false});
  on(host,'dblclick',function(e){
    if(!Preview.page||!Preview.page.contains(e.target)) return;
    const s0=getSelection(); if(s0&&!s0.isCollapsed) s0.removeAllRanges();
    openEditAt(e.clientX,e.clientY);
  });
  on(host,'contextmenu',e=>{ if(IS_TOUCH) e.preventDefault(); });
  on(host,'dragstart',e=>e.preventDefault());
  /* 사진 파일을 칸에 끌어 놓기 */
  on(vp,'dragover',e=>{ if(e.dataTransfer&&Array.from(e.dataTransfer.types||[]).indexOf('Files')>=0){ e.preventDefault(); } });
  on(vp,'drop',async function(e){
    const f=e.dataTransfer&&Array.from(e.dataTransfer.files||[]).filter(x=>/^image\//.test(x.type));
    if(!f||!f.length) return;
    e.preventDefault();
    let k=cellHit(e.clientX,e.clientY);
    if(!k||!canEditCell(k)||(cellOf(S.doc,k)||{}).role!=='hole') k=null;
    const keys=k?[k]:Preview.page._geo.cells.filter(G=>G.cell&&G.cell.role==='hole'&&!G.cell.img&&canEditCell(G.k)).map(G=>G.k);
    if(!keys.length){ toast('사진을 넣을 빈칸이 없습니다','warn'); return; }
    busy(true,'사진을 넣는 중…');
    try{ for(let i=0;i<f.length&&i<keys.length;i++){ const a=await fileToAsset(f[i]); if(a) setPhoto(keys[i],a); } toast(Math.min(f.length,keys.length)+'장을 넣었습니다'); }
    finally{ busy(false); }
  });
  on(window,'resize',debounce(()=>{ if(Preview.page){ Preview.under(); Preview.fit(); Preview.overlays(); } },120));
  /* 배율을 바꿔도 손가락(마우스) 밑의 자리가 그대로 있게 */
  function zoomAt(z,cx,cy){
    const host=$('#pageHost'); if(!host||!Preview.page) return;
    const s0=Preview.scale||1, r0=host.getBoundingClientRect(), px=(cx-r0.left)/s0, py=(cy-r0.top)/s0;
    S.ui.zoom=clamp(z,.1,3); Preview.fit();
    const s1=Preview.scale||1, r1=host.getBoundingClientRect();
    vp.scrollLeft+=r1.left+px*s1-cx; vp.scrollTop+=r1.top+py*s1-cy;
    Preview.overlays();
  }
  on(vp,'wheel',function(e){
    if(!(e.ctrlKey||e.metaKey)||!Preview.page) return;
    e.preventDefault();
    const dy=clamp(e.deltaY,-60,60);
    zoomAt((S.ui.zoom||Preview.scale||1)*Math.pow(1.0025,-dy),e.clientX,e.clientY);
  },{passive:false});
  /* 폰: 미리보기를 두 손가락으로 벌리고 오므리면 미리보기만 부드럽게 확대 · 축소 (화면 전체가 확대되지 않게) */
  (function(){
    let pz=null, raf=0, last=null;
    const dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
    const mid=t=>[(t[0].clientX+t[1].clientX)/2,(t[0].clientY+t[1].clientY)/2];
    on(vp,'touchstart',function(e){
      if(e.touches.length!==2||!Preview.page){ return; }
      if(e.target.closest&&e.target.closest('.pnl-edit')) return;
      pz={d0:dist(e.touches),z0:Preview.scale||1};
    },{passive:true});
    on(vp,'touchmove',function(e){
      if(!pz||e.touches.length!==2) return;
      if(e.cancelable) e.preventDefault();
      const m=mid(e.touches); last=[pz.z0*dist(e.touches)/pz.d0,m[0],m[1]];
      if(!raf) raf=requestAnimationFrame(()=>{ raf=0; if(last) zoomAt(last[0],last[1],last[2]); });
    },{passive:false});
    const end=e=>{ if(pz&&e.touches.length<2){ pz=null; last=null; } };
    on(vp,'touchend',end); on(vp,'touchcancel',end);
  })();
  /* 고치는 막대 · 손잡이는 다른 곳을 누르면 닫힌다 */
  on(document,'pointerdown',function(e){
    const t=e.target;
    if(!t.closest) return;
    if(t.closest('.modal,.cpick,.pop-al,#toolDock,.rich-bar')) return;
    if(S.ui.bgOpen&&!t.closest('#bgBar')){ S.ui.bgOpen=false; bgBar(); }
    if(S.ui.edit&&!t.closest('.ovl')&&!t.closest('#railR')&&!t.closest('#bgBar')){
      S.ui.edit=null; Preview.txtDrag=null; Preview._txSt=null; Preview.overlays();
    }
    /* 미리보기 밖 빈 곳(무대 바탕)을 누르면 고르기를 푼다 */
    if(S.ui.sel&&t.closest('#viewport')&&!t.closest('#pageHost')&&!t.closest('#underbar')) clearSel();
  },true);
}
