/* ============================================================
   EXPORT — 먼백업 그대로: 페이지 DOM → SVG foreignObject → canvas → PNG
   렌더 CSS 한 장 + 쓰인 글자가 든 글꼴 조각만 data: 로 심는다
   ============================================================ */
const RENDER_CSS=__RENDER_CSS__;
const MAX_PX=16000000, MAX_SIDE=16000;
function exportHost(){
  let h=$('#imExportHost');
  if(!h){ h=el('div'); h.id='imExportHost'; h.style.cssText='position:fixed;left:0;top:0;width:0;height:0;overflow:hidden;pointer-events:none;z-index:-1'; document.body.appendChild(h); }
  const inner=el('div'); inner.style.cssText='position:absolute;left:0;top:0;transform:translateX(-30000px)';
  h.appendChild(inner);
  return inner;
}
function xmlText(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;'); }
function fitScale(w,h,want){
  let s=want;
  if(w*h*s*s>MAX_PX) s=Math.sqrt(MAX_PX/(w*h));
  s=Math.min(s,MAX_SIDE/w,MAX_SIDE/h);
  return Math.max(.1,Math.floor(s*100)/100);
}
async function pageToCanvas(page,want,fontCss){
  const br=page.getBoundingClientRect(), w=br.width||page.offsetWidth, h=br.height||page.offsetHeight;
  const s=fitScale(w,h,want);
  const W=Math.max(1,Math.floor(w*s+.01)), H=Math.max(1,Math.floor(h*s+.01));
  const xml=new XMLSerializer().serializeToString(page);
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'"><foreignObject x="0" y="0" width="'+W+'" height="'+H+'">'+
    '<div xmlns="http://www.w3.org/1999/xhtml" style="width:'+w+'px;height:'+h+'px;transform:scale('+s+');transform-origin:0 0;-webkit-text-size-adjust:100%">'+
    '<style>'+xmlText(fontCss+'\n'+RENDER_CSS+'\n.im-page{box-shadow:none!important;margin:0!important}')+'</style>'+xml+'</div></foreignObject></svg>';
  const url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  async function draw(){
    const im=new Image();
    im.decoding='sync';
    await new Promise((res,rej)=>{ im.onload=res; im.onerror=()=>rej(new Error('svg')); im.src=url; });
    try{ await im.decode(); }catch(e){}
    const c=document.createElement('canvas'); c.width=W; c.height=H;
    c.getContext('2d').drawImage(im,0,0,W,H);
    return c;
  }
  let c=await draw();
  if(IS_WEBKIT){ await sleep(120); c=await draw(); }   /* 사파리는 첫 장에서 글꼴을 빠뜨릴 때가 있다 */
  return {canvas:c,scale:s,w:W,h:H};
}
function canvasToBlob(c,type,q){
  type=type||'image/png';
  return new Promise(function(res,rej){
    if(c.toBlob) c.toBlob(b=>b?res(b):rej(new Error('blob')),type,q);
    else{ try{ res(dataUrlToBlob(c.toDataURL(type,q))); }catch(e){ rej(e); } }
  });
}
/* 장에 실제로 쓰인 글꼴과 그 글꼴로 그려지는 글자만 */
function fontTextMap(pages,keys){
  const fam={}, map={};
  keys.forEach(function(k){ const f=Fonts.byKey[k]; if(f&&f.family&&!f.stack){ fam[f.family.toLowerCase()]=k; map[k]=''; } });
  const cover=function(k,cp){ const f=Fonts.byKey[k]; if(!f||!f.slices) return true; const n=FontScheme.sliceOf(cp); return f.slices.indexOf(n)>=0; };
  const ksOf=function(cs){ return String(cs.fontFamily||'').split(',').map(s=>fam[s.trim().replace(/^["']|["']$/g,'').toLowerCase()]).filter(Boolean); };
  const add=function(ks,t){
    if(!ks.length||!t) return;
    for(const ch of t){ const cp=ch.codePointAt(0); if(cp<32) continue; const k=ks.find(k=>cover(k,cp))||ks[0]; map[k]+=ch; }
  };
  const seen=new Map();
  pages.forEach(function(pg){
    const w=document.createTreeWalker(pg,NodeFilter.SHOW_TEXT); let n;
    while((n=w.nextNode())){
      const t=n.nodeValue, e=n.parentElement; if(!e||!t||!t.trim()) continue;
      let ks=seen.get(e); if(!ks){ ks=ksOf(getComputedStyle(e)); seen.set(e,ks); }
      add(ks,t);
    }
  });
  return map;
}
/* 문서를 캔버스로 — bg: 'white' | 'none' */
async function renderCanvas(doc,o){
  o=o||{};
  await Fonts.init();
  /* 흑백 사진은 미리 만들어 둔다 */
  const cells=doc.kind==='gjp'?doc.gjp.cells:Object.keys(doc.grid.cells).map(k=>doc.grid.cells[k]);
  await Promise.all(cells.filter(c=>c&&c.img&&c.img.mono&&c.img.asset).map(c=>Mono.ready(c.img.asset).catch(()=>'')));
  const page=renderPage(doc,{bg:o.bg||'none'});
  const host=exportHost();
  host.appendChild(page);
  try{
    const keys=docFontKeys(doc);
    await Fonts.load(keys,page.textContent);
    await Promise.all($$('img',page).map(im=>im.complete?null:new Promise(res=>{ im.onload=im.onerror=res; })));
    await raf();
    settlePage(page);
    const fontCss=await Fonts.embed(keys,fontTextMap([page],keys));
    const pr=page.getBoundingClientRect(), gr=page._grid.getBoundingClientRect(), sx=pr.width/(page.offsetWidth||pr.width)||1;
    const r=await pageToCanvas(page,o.scale||2,fontCss);
    r.pw=page.offsetWidth; r.ph=page.offsetHeight; r.gx=(gr.left-pr.left)/sx; r.gy=(gr.top-pr.top)/sx;
    return r;
  }finally{ host.remove(); }
}
async function exportPng(bg){
  const docs=docPages(S.doc), N=docs.length;
  busy(true,N>1?'이미지 '+N+'장을 만드는 중…':'이미지를 만드는 중…');
  try{
    const base=(safeName(S.doc.name||runsText(S.doc.title.runs))||KIND_NAME[S.doc.kind])+'_'+(bg==='white'?'흰배경':'투명')+'_'+stamp();
    const out=[]; let low=false;
    for(let i=0;i<N;i++){
      const r=await renderCanvas(docs[i],{scale:Settings.scale||2,bg:bg});
      const blob=await canvasToBlob(r.canvas,'image/png');
      const name=base+(N>1?'_'+(i+1)+'장':'')+'.png';
      downloadBlob(blob,name);
      out.push({name:name,blob:blob,w:r.w,h:r.h});
      if(r.scale<(Settings.scale||2)-.01) low=r.scale;
      if(N>1) await new Promise(res=>setTimeout(res,250));   /* 여러 장을 한 번에 받을 때 브라우저가 막지 않게 */
    }
    if(IS_TOUCH||N>1) showOutputs(out);
    else toast('저장했습니다 · '+out[0].w+'×'+out[0].h+(bg==='white'?' · 흰 배경':' · 투명 배경'));
    if(low) toast('틀이 너무 커서 배율을 '+low+'× 로 낮췄습니다','warn');
  }catch(e){
    console.error(e);
    toast('이미지를 만들지 못했습니다 — 브라우저를 최신으로 올려 주세요','warn');
  }finally{ busy(false); }
}
let DL_URLS=[];
function showOutputs(files){
  DL_URLS.forEach(u=>{ try{ URL.revokeObjectURL(u); }catch(e){} }); DL_URLS=[];
  const body=el('div');
  body.appendChild(el('p','hint','자동 저장이 막혔다면 아래를 눌러 받으세요. 휴대폰은 <b>길게 눌러 이미지 저장</b>도 됩니다.'));
  const list=el('div','outlist');
  files.forEach(function(f){
    const u=URL.createObjectURL(f.blob); DL_URLS.push(u);
    const a=el('a'); a.href=u; a.download=f.name; a.target='_blank'; a.rel='noopener';
    a.innerHTML='<img alt="" src="'+u+'" class="chk"><span>'+esc(f.name)+'</span><span>'+f.w+'×'+f.h+' · '+Math.round(f.blob.size/1024)+'KB</span>';
    list.appendChild(a);
  });
  body.appendChild(list);
  const btns=[];
  if(navigator.share&&typeof File==='function'){
    btns.push({t:'공유 · 저장',pri:true,fn:function(){
      const fl=files.map(f=>new File([f.blob],f.name,{type:'image/png'}));
      if(navigator.canShare&&!navigator.canShare({files:fl})){ toast('이 브라우저는 공유로 저장을 지원하지 않습니다','warn'); return false; }
      navigator.share({files:fl}).catch(e=>{ if(e&&e.name!=='AbortError') toast('공유를 열지 못했습니다','warn'); });
      return false;
    }});
  }
  btns.push({t:'닫기'});
  Modal.open({title:'만들어진 이미지',body:body,buttons:btns});
}
