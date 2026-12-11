/* ============================================================
   MAIN — 부팅 · 탭(이메레스 | 첫인상 | 구절판) · 저장 메뉴 · 링크 열기 · 키보드
   ============================================================ */
const KIND_NAME={grid:'이메레스',first:'첫인상표',gjp:'구절판'};
async function loadKind(kind){
  saveDoc.flush&&saveDoc.flush();
  S.kind=kind;
  try{ localStorage.setItem('im.kind',kind); }catch(e){}
  let d=null;
  try{ d=await Promise.race([Store.get('local:doc:'+kind),new Promise(r=>setTimeout(()=>r(null),1500))]); }catch(e){}
  S.doc=(d&&fixDoc(d))||newDoc(kind);
  S.ui.sel=null; S.ui.edit=null; S.ui.unit=null; S.ui.zoom=null;
  Hist.reset();
}
async function switchKind(kind){
  if(S.fill||kind===S.kind) return;
  await loadKind(kind);
  refreshAll();
}
/* 받은 틀 · 틀 파일 열기: 그 탭의 틀로 */
function openDoc(d){
  saveDoc.flush&&saveDoc.flush();
  S.kind=d.kind; try{ localStorage.setItem('im.kind',d.kind); }catch(e){}
  S.doc=d; S.ui.sel=null; S.ui.edit=null; S.ui.unit=null;
  Store.set(docKey(),S.doc);
  Hist.reset();
  refreshAll();
}
function modeUi(){
  $$('#modeSw button').forEach(b=>{ const on_=b.getAttribute('data-mode')===S.kind; b.classList.toggle('on',on_); b.setAttribute('aria-selected',on_); });
  document.body.classList.toggle('fill',!!S.fill);
  document.body.classList.toggle('k-grid',S.doc&&S.doc.kind!=='gjp'&&!S.fill);
  document.body.classList.toggle('k-gjp',S.doc&&S.doc.kind==='gjp');
}
function leaveFill(){
  saveDoc.flush&&saveDoc.flush();
  S.fill=null;
  try{ history.replaceState(null,'',location.pathname+location.search); }catch(e){}
  loadKind(S.kind).then(()=>{ let t='frame'; try{ t=localStorage.getItem('im.tab')||'frame'; }catch(e){} setTab(t); refreshAll(); });
}
/* 주소 끝(#f= · #e=)의 틀 */
async function fromHash(){
  const m=/^#([fe])=([zr][A-Za-z0-9_-]+)/.exec(location.hash||'');
  if(!m) return false;
  const kind=m[1], payload=m[2], sig=hash(payload);
  busy(true,'받은 틀을 여는 중…');
  try{
    if(kind==='f'){
      S.fill={sig:sig};
      const saved=await Store.get('local:fill:'+sig);
      let d=saved&&fixDoc(saved);
      if(!d) d=await unpackShare(payload);
      S.kind=d.kind; S.doc=d;
      Store.set(docKey(),S.doc);
      Hist.reset();
      return true;
    }
    const d=await unpackShare(payload);
    try{ history.replaceState(null,'',location.pathname+location.search); }catch(e){}
    const cur=await Store.get('local:doc:'+d.kind);
    if(cur&&hasContent(fixDoc(cur)||newDoc(d.kind))){
      busy(false);
      const ok=await Modal.confirm('받은 틀을 열까요?','지금 '+KIND_NAME[d.kind]+' 탭에서 만들던 틀은 받은 틀로 바뀝니다.','열기');
      if(!ok) return false;
    }
    openDoc(d);
    toast('받은 틀을 열었습니다 — 마음대로 고쳐 쓰세요');
    return 'open';
  }catch(e){
    console.error(e);
    S.fill=null;
    toast('링크를 읽지 못했습니다 — 주소가 잘렸을 수 있어요','warn');
    return false;
  }finally{ busy(false); }
}
/* 저장 메뉴 */
function exportMenu(){
  const m=$('#expMenu');
  if(!m.hidden){ m.hidden=true; return; }
  m.innerHTML='';
  const item=(icon,t,sub,fn)=>{ const b=el('button',null,ico(icon,16)+'<span><b>'+t+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</span>'); on(b,'click',()=>{ m.hidden=true; fn(); }); m.appendChild(b); };
  m.appendChild(el('div','mh','이미지'));
  item('checker','투명 배경 PNG','빈칸 · 틀 밖이 투명',()=>exportPng('none'));
  item('save','흰 배경 PNG','빈칸이 흰색',()=>exportPng('white'));
  m.appendChild(el('hr'));
  m.appendChild(el('div','mh','배율'));
  const sr=el('div','mrow');
  [1,2,3].forEach(function(k){ const b=el('button',Settings.scale===k?'on':'',k+'×'); on(b,'click',()=>{ Settings.scale=k; saveSettings(); $$('button',sr).forEach(x=>x.classList.toggle('on',x===b)); bgBar(); }); sr.appendChild(b); });
  m.appendChild(sr);
  if(!S.fill){
    m.appendChild(el('hr'));
    m.appendChild(el('div','mh','틀 파일'));
    item('file','틀 파일 저장 (.imeres)','링크가 너무 길 때 파일로 주고받기',()=>saveFrameFile());
    item('folder','틀 파일 열기','받은 .imeres 파일',()=>openFrameFile());
  }
  m.hidden=false;
  setTimeout(()=>{ const off=e=>{ if(!m.contains(e.target)&&!e.target.closest('#btnExportOpt')){ m.hidden=true; document.removeEventListener('pointerdown',off,true); } }; document.addEventListener('pointerdown',off,true); },0);
}
const HELP_TABS=[
['basic','기본',
 '<h4>이메레스 메이커</h4><ul>'+
 '<li>위쪽 <b>이메레스 | 첫인상 | 구절판</b> 으로 틀 종류를 고릅니다. 탭마다 만들던 틀이 따로 남아요.</li>'+
 '<li>왼쪽 <b>틀</b>에서 기본 모양을 고르거나 <b>한 칸 디자인</b>으로 묶음을 만들어 행 × 열로 늘어놓습니다.</li>'+
 '<li><b>꾸미기</b>: 틀 색(검정 · 흰색 · 무지개 칩으로 직접) · 여백 · 칸 사이 간격 · 칸 선 · 제목 · 제목 칸 · 출처.</li>'+
 '<li><b>저장 ▾</b>: 투명 배경 PNG · 흰 배경 PNG · 틀 파일. <b>공유</b>: 받은 사람이 바로 빈칸을 채우는 <b>참여 링크</b>, 틀을 복사해 고쳐 쓰는 <b>편집 링크</b>.</li></ul>'],
['cells','칸 · 표',
 '<ul>'+
 '<li><b>칸 종류</b>: <b>사진 · 글 칸</b>(뚫린 칸 — 비워 두면 투명한 빈칸), <b>제목 칸</b>(틀 색 바탕에 반전 글자, 또는 상자), <b>비운 칸</b>(틀 색으로 메움).</li>'+
 '<li>미리보기 위 <b>열 머리(A B C)</b> · 왼쪽 <b>행 머리(1 2 3)</b>를 누르면 줄을 고르고, Shift 로 넓힙니다. 머리 사이를 끌면 폭 · 높이, 두 번 누르면 이웃과 같게. 끝의 ＋ 로 줄을 더합니다.</li>'+
 '<li>칸을 끌거나 Shift 로 여러 칸을 고른 뒤 <b>표</b> 도구: 합치기 · 나누기 · 같게 · 홀짝 번갈아 같게 · <b>묶어서 복사</b>(고른 행을 아래로 / 열을 옆으로 n번).</li>'+
 '<li>행 · 열을 고르면 오른쪽에서 <b>줄 사이 간격</b>(칸 사이 · 묶음 안 · 붙임)을 줄마다 정합니다.</li></ul>'],
['edit','사진 · 글',
 '<ul>'+
 '<li>빈칸 가운데 <b>사진기</b>를 누르거나, 칸을 고르고 <b>사진</b>. 사진 파일을 칸에 끌어 놓아도 됩니다.</li>'+
 '<li>사진을 <b>꾹(PC는 두 번)</b> 누르면 위치 · 크기 고치기: 끌어서 보이는 곳, 두 손가락 · 휠로 확대, <b>옮기기</b>를 끌어 다른 칸과 맞바꾸기.</li>'+
 '<li>칸을 고르고 <b>글</b>: 오른쪽에 글을 쓰면 칸 가운데에 들어갑니다. 정렬 3×3 · 크기 · 글꼴 · 색. 글을 <b>꾹(두 번)</b> 누르면 칸 안에서 옮기고 오른쪽 끝으로 폭을 바꿉니다.</li>'+
 '<li>제목 · 출처 · 칸 글은 <b>글자 일부를 끌어 고르면</b> 그 부분만 색 · 글꼴 · 굵게 · 크기를 바꾸는 막대가 떠요. 제목을 꾹(두 번) 누르면 옮깁니다.</li></ul>'],
['share','공유',
 '<ul>'+
 '<li>서버 없이 <b>주소 하나</b>에 틀과 사진(링크용으로 줄여서)을 담습니다. 사진이 많으면 링크가 길어져요 — 사진 <b>작게</b> · <b>빼기</b>, 또는 <b>틀 파일</b>.</li>'+
 '<li><b>참여 링크</b>를 연 사람은 빈칸만 채우고(내가 채운 칸은 잠김) 바로 PNG 로 저장합니다. 채운 것은 그 사람 기기에 남아요.</li>'+
 '<li>모든 것은 이 브라우저에만 저장됩니다.</li></ul>']
];
function showHelp(){
  const b=el('div','help-b');
  let cur=S.ui.helpTab||'basic';
  const tabs=el('div','help-tabs'), pane=el('div','help-pane');
  const paint=function(){ const t=HELP_TABS.find(x=>x[0]===cur)||HELP_TABS[0]; pane.innerHTML=t[2]; };
  tabs.appendChild(UI.seg(HELP_TABS.map(t=>[t[0],t[1]]),cur,v=>{ cur=v; S.ui.helpTab=v; paint(); pane.scrollTop=0; }));
  b.appendChild(tabs); b.appendChild(pane);
  paint();
  Modal.open({title:'이메레스 메이커 사용법',body:b,buttons:[{t:'글꼴 저작권',fn:()=>{ showLicenses(); return false; }},{t:'닫기',pri:true}]});
}
function injectRenderCss(){
  if($('#im-render')) return;
  const s=el('style'); s.id='im-render'; s.textContent=RENDER_CSS; document.head.appendChild(s);
}
function kbWatch(){
  const FIELD='input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=button]):not([type=file]):not([type=color]),textarea,[contenteditable="true"]';
  const vv=window.visualViewport;
  const inRail=n=>!!(n&&n.matches&&n.matches(FIELD)&&n.closest('.rail'));
  let base=vv?vv.height:innerHeight, t=0;
  const kbUp=()=>!vv||vv.height<base-120;
  const sync=function(){
    const field=inRail(document.activeElement);
    if(vv&&!field) base=vv.height;
    const on_=innerWidth<=860&&field&&kbUp();
    if(document.body.classList.contains('kb-open')!==on_){
      document.body.classList.toggle('kb-open',on_);
      if(Preview.page) requestAnimationFrame(()=>Preview.zbPlace());
    }
    if(on_){
      const a=document.activeElement, r=a.getBoundingClientRect();
      const H=vv?vv.offsetTop+vv.height:innerHeight, top=($('.topbar')||{offsetHeight:48}).offsetHeight;
      if(r.bottom>H-10||r.top<top+6) a.scrollIntoView({block:'center'});
    }
  };
  const soon=d=>{ clearTimeout(t); t=setTimeout(sync,d); };
  on(document,'focusin',()=>soon(60));
  on(document,'focusout',()=>soon(150));
  if(vv) on(vv,'resize',()=>soon(60));
  const drop=function(){ const a=document.activeElement; if(a&&a!==document.body&&a.matches&&a.matches(FIELD)){ try{ a.blur(); }catch(e){} } };
  on(document,'visibilitychange',()=>{ if(document.visibilityState==='hidden') drop(); });
  on(window,'pagehide',drop);
  on(window,'blur',()=>{ if(IS_TOUCH) drop(); });
}
async function boot(){
  Store.init();
  injectRenderCss();
  loadSettings();
  try{ if(localStorage.getItem('mm.dark')==='1'||(localStorage.getItem('mm.dark')==null&&matchMedia('(prefers-color-scheme: dark)').matches)) setDark(true); }catch(e){}
  try{ UIScale.apply(); }catch(e){}
  if(IS_TOUCH) document.body.classList.add('touch');
  const items=await Promise.race([Store.all(),new Promise(r=>setTimeout(()=>r({}),2500))])||{};
  Assets.load(items); Lib.load(items); Fonts.loadUser(items);
  Fonts.init().then(()=>{ if(S.doc){ scheduleRender(); refreshPanes(['style']); } });
  let kind='grid'; try{ kind=localStorage.getItem('im.kind')||'grid'; }catch(e){}
  if(['grid','first','gjp'].indexOf(kind)<0) kind='grid';
  await loadKind(kind);
  wire();
  if(/[?&]debug\b/.test(location.search)) window.__im={S:S,Preview:Preview,change:change,renderCanvas:renderCanvas,packShare:packShare,unpackShare:unpackShare,shareDoc:shareDoc,shareUrl:shareUrl,Assets:Assets,setPhoto:setPhoto,newDoc:newDoc,fixDoc:fixDoc,refreshAll:refreshAll,switchKind:switchKind,GRID_PRESETS:GRID_PRESETS,replaceDoc:replaceDoc,gridMerge:gridMerge,gridDup:gridDup,setGjpN:setGjpN,rebuildFirst:rebuildFirst,firstDoc:firstDoc,FIRST_PRESETS:FIRST_PRESETS,setDark:setDark,docUserFonts:docUserFonts,Fonts:Fonts,docPages:docPages,pagePlan:pagePlan,rebuildFirst:rebuildFirst,gridFromPreset:gridFromPreset,docGeo:docGeo,Hist:Hist};
  const h=await fromHash();
  let tab='frame'; try{ tab=localStorage.getItem('im.tab')||'frame'; }catch(e){}
  setTab(S.fill?'fill':tab);
  refreshAll();
  if(S.fill) setTimeout(()=>toast('빈칸을 눌러 채우고, 저장 ▾ 으로 PNG 를 받으세요'),400);
  on(window,'hashchange',async()=>{ if(/^#[fe]=/.test(location.hash)&&!(S.fill&&hash((/^#[fe]=(.*)$/.exec(location.hash)||[])[1]||'')===S.fill.sig)){ const r=await fromHash(); if(r===true){ setTab('fill'); refreshAll(); } } });
}
function wire(){
  $$('#tabs button').forEach(b=>on(b,'click',()=>setTab(b.getAttribute('data-tab'))));
  $$('#modeSw button').forEach(b=>on(b,'click',()=>switchKind(b.getAttribute('data-mode'))));
  on($('#btnRailL'),'click',()=>{ document.body.classList.toggle('rail-l-off'); requestAnimationFrame(()=>{ if(Preview.page){ Preview.fit(); Preview.overlays(); } }); });
  on($('#btnUndo'),'click',()=>Hist.undo()); on($('#btnRedo'),'click',()=>Hist.redo());
  on($('#btnUndoM'),'click',()=>Hist.undo()); on($('#btnRedoM'),'click',()=>Hist.redo());
  on($('#btnDark'),'click',()=>setDark(!document.documentElement.classList.contains('dark')));
  on($('#btnHelp'),'click',showHelp);
  on($('#btnShare'),'click',()=>shareModal());
  on($('#btnExport'),'click',()=>exportPng('none'));
  on($('#btnExportOpt'),'click',exportMenu);
  const ti=$('#docTitle'); ti.value=S.doc.name||'';
  on(ti,'input',debounce(()=>change(d=>{ d.name=ti.value; },{render:false}),300));
  on(document,'keydown',function(e){
    if(e.key==='Escape'&&Modal.stack.length){ e.preventDefault(); Modal.stack[Modal.stack.length-1].close(); return; }
    const a=document.activeElement||{};
    const typing=/INPUT|TEXTAREA|SELECT/.test(a.tagName||'')||a.isContentEditable;
    const mod=e.ctrlKey||e.metaKey;
    if(mod&&e.key.toLowerCase()==='s'){ e.preventDefault(); exportPng('none'); return; }
    if(typing) return;
    if(mod&&e.key.toLowerCase()==='z'){ e.preventDefault(); if(e.shiftKey) Hist.redo(); else Hist.undo(); return; }
    if(mod&&e.key.toLowerCase()==='y'){ e.preventDefault(); Hist.redo(); return; }
    if(e.key==='Escape'){ if(S.ui.edit){ S.ui.edit=null; Preview.overlays(); } else clearSel(); return; }
    if((e.key==='Delete'||e.key==='Backspace')&&S.ui.sel){
      const keys=selKeys().filter(canEditCell).filter(k=>{ const c=cellOf(S.doc,k); return c&&(c.img||c.txt); });
      if(keys.length){ e.preventDefault(); change(d=>keys.forEach(k=>{ const c=cellOf(d,k); delete c.img; if(c.role==='hole') delete c.txt; })); refreshInspector(); Preview.under(); }
      return;
    }
    if(e.key==='Enter'&&S.ui.sel){ const k=selOne(); if(k){ e.preventDefault(); const c=cellOf(S.doc,k); if(c&&c.role==='hole'&&!c.img&&!c.txt) choosePhoto(k); else { S.ui.focusTxt=true; refreshInspector(); } } }
  });
  /* 사진 붙여넣기: 고른 칸(없으면 첫 빈칸)에 */
  on(document,'paste',async function(e){
    const t=e.target; if(t&&(/INPUT|TEXTAREA/.test(t.tagName)||t.isContentEditable)) return;
    const fs=clipImages(e.clipboardData);
    if(!fs.length) return;
    e.preventDefault();
    /* 사진 고르기 창이 열려 있으면 그 창으로 (새로 올리기와 같은 순서: 자르기 → 목록에 넣을지) */
    if(PhotoPick.cur){ PhotoPick.cur.take(fs[0]); return; }
    if($('.modal')) return;
    let k=selOne(); if(!k||!canEditCell(k)||(cellOf(S.doc,k)||{}).role!=='hole') k=null;
    const keys=[]; if(k) keys.push(k);
    if(fs.length>1||!k){ const geo=Preview.page&&Preview.page._geo; ((geo&&geo.cells)||[]).forEach(G=>{ if(keys.length<fs.length&&G.k!==k&&G.cell&&G.cell.role==='hole'&&!G.cell.img&&canEditCell(G.k)) keys.push(G.k); }); }
    if(!keys.length){ toast('사진을 넣을 빈칸이 없습니다','warn'); return; }
    busy(true,'사진을 넣는 중…');
    let n=0;
    try{ for(let i=0;i<keys.length&&i<fs.length;i++){ const a=await fileToAsset(fs[i]); if(a){ setPhoto(keys[i],a); n++; } } }
    finally{ busy(false); }
    if(n) toast(n>1?n+'장을 붙여넣었습니다':'붙여넣었습니다');
  });
  wireStage(); kbWatch(); wireGrips();
}
function wireGrips(){
  const root=document.documentElement;
  try{ const w=+localStorage.getItem('im.railW'); if(w) root.style.setProperty('--rail',w+'px'); const h=+localStorage.getItem('im.stageH'); if(h) root.style.setProperty('--stage-h',h+'px');
    const r=+localStorage.getItem('im.railRW'); if(r) root.style.setProperty('--rail-r',r+'px'); const sh=+localStorage.getItem('im.sheetH'); if(sh) root.style.setProperty('--sheet-h',sh+'px'); }catch(e){}
  const refit=()=>{ if(Preview.page){ Preview.fit(); Preview.overlays(); } };
  (function(){
    const n=$('#rszR'); if(!n) return; let st=null;
    on(n,'pointerdown',e=>{ e.preventDefault(); n.setPointerCapture(e.pointerId); n.classList.add('drag'); st={p:e.clientX,b:$('#railR').getBoundingClientRect().width}; st.v=st.b; });
    on(n,'pointermove',e=>{ if(!st) return; st.v=clamp(st.b-(e.clientX-st.p),240,Math.max(260,Math.min(620,innerWidth-480))); root.style.setProperty('--rail-r',Math.round(st.v)+'px'); refit(); });
    const up=()=>{ if(!st) return; n.classList.remove('drag'); try{ localStorage.setItem('im.railRW',Math.round(st.v)); }catch(e){} st=null; refit(); };
    on(n,'pointerup',up); on(n,'pointercancel',up);
    on(n,'dblclick',()=>{ root.style.removeProperty('--rail-r'); try{ localStorage.removeItem('im.railRW'); }catch(e){} refit(); });
  })();
  (function(){
    const g=$('#railR .sheet-grip'); if(!g) return; let st=null, last=0;
    const MIN=64, setH=v=>{ root.style.setProperty('--sheet-h',Math.round(v)+'px'); document.body.classList.toggle('sheet-min',v<=MIN+2); };
    on(g,'pointerdown',e=>{ if(innerWidth>860) return; e.preventDefault(); g.setPointerCapture(e.pointerId); g.classList.add('drag'); st={p:e.clientY,b:$('#railR').getBoundingClientRect().height,moved:false}; st.v=st.b; });
    on(g,'pointermove',e=>{ if(!st) return; if(Math.abs(e.clientY-st.p)>4) st.moved=true; if(!st.moved) return; st.v=clamp(st.b-(e.clientY-st.p),MIN,innerHeight*.78); setH(st.v); refit(); });
    const up=()=>{ if(!st) return; g.classList.remove('drag');
      if(!st.moved){ const cur=st.b; if(cur>MIN+2){ last=cur; st.v=MIN; } else st.v=last||innerHeight*.36; setH(st.v); }
      try{ localStorage.setItem('im.sheetH',Math.round(st.v)); }catch(e){} st=null; refit(); };
    on(g,'pointerup',up); on(g,'pointercancel',up);
  })();
  [[$('#rszX'),'x'],[$('#rszY'),'y']].forEach(function(g){
    const n=g[0], ax=g[1]; if(!n) return;
    let st=null;
    on(n,'pointerdown',function(e){ e.preventDefault(); n.setPointerCapture(e.pointerId); n.classList.add('drag');
      st={p:ax==='x'?e.clientX:e.clientY,b:ax==='x'?$('#railL').getBoundingClientRect().width:$('#stage').getBoundingClientRect().height}; st.v=st.b; });
    on(n,'pointermove',function(e){
      if(!st) return;
      if(ax==='x'){ st.v=clamp(st.b+e.clientX-st.p,240,Math.max(260,Math.min(640,innerWidth-420))); root.style.setProperty('--rail',Math.round(st.v)+'px'); }
      else if(document.body.classList.contains('insp-open')){
        st.v=clamp(st.b+e.clientY-st.p,160,innerHeight-$('#stage').getBoundingClientRect().top-64);
        const sh=Math.round(innerHeight-$('#stage').getBoundingClientRect().top-st.v); root.style.setProperty('--sheet-h',sh+'px'); st.sheet=sh;
      }
      else { st.v=clamp(st.b+e.clientY-st.p,200,Math.max(220,innerHeight-120)); root.style.setProperty('--stage-h',Math.round(st.v)+'px'); }
      refit();
    });
    const up=function(){ if(!st) return; n.classList.remove('drag'); try{ if(st.sheet) localStorage.setItem('im.sheetH',st.sheet); else localStorage.setItem(ax==='x'?'im.railW':'im.stageH',Math.round(st.v)); }catch(e){} st=null; refit(); };
    on(n,'pointerup',up); on(n,'pointercancel',up);
    on(n,'dblclick',function(){ root.style.removeProperty(ax==='x'?'--rail':'--stage-h'); try{ localStorage.removeItem(ax==='x'?'im.railW':'im.stageH'); }catch(e){} refit(); });
  });
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
