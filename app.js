/* 이메레스 메이커 — 빌드 1.0.0-a84294bc (src/js 에서 만든 파일. 직접 고치지 마세요) */
(function(){'use strict';
/* ============================================================
   UTIL — 먼백업(Mongmongup) 00_util 그대로 + 이메레스 아이콘
   ============================================================ */
const VERSION='1.0.0-a84294bc';
const $=(s,r)=>(r||document).querySelector(s);
const $$=(s,r)=>Array.prototype.slice.call((r||document).querySelectorAll(s));
function el(tag,cls,html){ const e=document.createElement(tag); if(cls) e.className=cls; if(html!=null) e.innerHTML=html; return e; }
function on(t,ev,fn,opt){ if(t) t.addEventListener(ev,fn,opt||false); return fn; }
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const round=(v,d)=>{ const k=Math.pow(10,d||0); return Math.round(v*k)/k; };
function uid(n){ return Math.random().toString(36).slice(2,2+(n||8))+Date.now().toString(36).slice(-4); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function debounce(fn,ms){ let t=0; const f=function(){ const a=arguments,self=this; clearTimeout(t); t=setTimeout(function(){ fn.apply(self,a); },ms); }; f.flush=function(){ clearTimeout(t); fn(); }; f.cancel=function(){ clearTimeout(t); }; return f; }
function hash(s){ s=String(s); let h=2166136261>>>0; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619)>>>0; } return h.toString(36); }
const clone=o=>o==null?o:JSON.parse(JSON.stringify(o));
const isObj=o=>o&&typeof o==='object'&&!Array.isArray(o);
/* deep merge: arrays and scalars replace, objects merge */
function merge(base){
  const out=clone(base)||{};
  for(let i=1;i<arguments.length;i++){
    const src=arguments[i]; if(!isObj(src)) continue;
    (function m(dst,s){
      Object.keys(s).forEach(function(k){
        const v=s[k];
        if(isObj(v)){ if(!isObj(dst[k])) dst[k]={}; m(dst[k],v); }
        else dst[k]=clone(v);
      });
    })(out,src);
  }
  return out;
}
function getPath(o,p){ const ks=p.split('.'); let c=o; for(let i=0;i<ks.length;i++){ if(c==null) return undefined; c=c[ks[i]]; } return c; }
function setPath(o,p,v){ const ks=p.split('.'); let c=o; for(let i=0;i<ks.length-1;i++){ if(!isObj(c[ks[i]])&&!Array.isArray(c[ks[i]])) c[ks[i]]={}; c=c[ks[i]]; } c[ks[ks.length-1]]=v; }
function delPath(o,p){ const ks=p.split('.'); let c=o; for(let i=0;i<ks.length-1;i++){ if(c==null) return; c=c[ks[i]]; } if(c) delete c[ks[ks.length-1]]; }
/* drop empty objects left behind after delPath */
function prune(o){ if(!isObj(o)) return o; Object.keys(o).forEach(function(k){ if(isObj(o[k])){ prune(o[k]); if(!Object.keys(o[k]).length) delete o[k]; } }); return o; }
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
/* 한 프레임 기다리기 — 화면이 없는 곳(확장 오프스크린 · 숨은 탭)에서는 rAF 가 안 오므로 타이머로도 끝낸다 */
const raf=()=>new Promise(function(r){ let d=false; const f=()=>{ if(!d){ d=true; r(); } }; requestAnimationFrame(f); setTimeout(f,60); });
/* 글을 클립보드로 — 클립보드 API 가 막힌 곳(앱 웹뷰 등)은 숨긴 글 칸을 골라 복사. -> true/false */
async function copyText(t){
  try{ if(navigator.clipboard&&navigator.clipboard.writeText){ await navigator.clipboard.writeText(t); return true; } }catch(e){}
  try{
    const a=document.createElement('textarea'); a.value=t; a.setAttribute('readonly','');
    a.style.cssText='position:fixed;left:-9999px;top:0;opacity:0'; document.body.appendChild(a);
    a.select(); a.setSelectionRange(0,t.length); const ok=document.execCommand('copy'); a.remove(); return !!ok;
  }catch(e){ return false; }
}
const IS_TOUCH=('ontouchstart' in window)||navigator.maxTouchPoints>0;
const IS_WEBKIT=/AppleWebKit/.test(navigator.userAgent)&&!/Chrome|Chromium|Edg|OPR/.test(navigator.userAgent);
const ENV={ ext:false, offscreen:false };
/* where app.js sits — fonts/ and icons/ are found relative to it */
const BASE=(function(){
  const s=document.currentScript&&document.currentScript.src;
  return s ? s.replace(/[^\/]*$/,'') : location.href.replace(/[^\/]*$/,'');
})();
/* 글꼴은 이 사이트의 fonts/ — 없으면(글꼴을 빼고 배포한 경우) 먼백업 사이트에서 받아 온다 */
const FONT_REMOTE='https://sung-undarum.github.io/Mongmongup/';
/* ---------- toast / busy ---------- */
let toastT=0;
function toast(msg,kind){
  if(ENV.offscreen) return;
  let t=$('#mmToast');
  if(!t){ t=el('div','toast'); t.id='mmToast'; document.body.appendChild(t); }
  t.className='toast'+(kind==='warn'?' warn':'');
  t.textContent=msg; t.hidden=false;
  t.style.animation='none'; void t.offsetWidth; t.style.animation='';
  clearTimeout(toastT); toastT=setTimeout(()=>{ t.hidden=true; },kind==='warn'?4200:2400);
}
function busy(onoff,msg){
  if(ENV.offscreen) return;
  let b=$('#mmBusy');
  if(!onoff){ if(b) b.remove(); return; }
  if(!b){ b=el('div','busy'); b.id='mmBusy'; b.appendChild(el('div')); document.body.appendChild(b); }
  b.firstChild.textContent=msg||'잠시만요…';
}

/* ---------- icons (24 grid, stroke) ---------- */
const ICONS={
  bubble:'<path d="M4.5 5.5h15v10.5H10l-5.5 4z"/><path d="M8.5 10.5h7"/>',
  para:'<path d="M5 6.5h14M5 10.5h14M5 14.5h14M5 18.5h8"/>',
  del:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  mask:'<rect x="3" y="8" width="18" height="8" rx="2"/><path d="M7 12h10" stroke-dasharray="2 2"/>',
  hl:'<path d="M14 4l6 6-9 9H5v-6z"/><path d="M4 21h8"/>',
  fx:'<path d="M7 4h6a3.5 3.5 0 0 1 0 7H7zM7 11h7a3.5 3.5 0 0 1 0 7H7z"/><path d="M4 21h16"/>',
  cut:'<circle cx="6" cy="7" r="2.5"/><circle cx="6" cy="17" r="2.5"/><path d="M8 8.5L20 18M8 15.5L20 6"/>',
  merge:'<path d="M6 4v6a6 6 0 0 0 6 6h6M14 12l4 4-4 4"/>',
  img:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 9"/>',
  stk:'<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.3 6L12 16.5 6.6 19.4l1.3-6L3.4 9.3l6-.7z"/>',
  eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  drop:'<path d="M14 4l6 6M4 20l3-1 9-9-2-2-9 9z"/>',
  ch:'<path d="M12 3v18M3 12h18"/>',
  cv:'<path d="M3 12h18"/><path d="M8 7l4-4 4 4M8 17l4 4 4-4"/>',
  chh:'<path d="M12 3v18"/><path d="M7 8l-4 4 4 4M17 8l4 4-4 4"/>',
  up:'<path d="M12 19V5M6 11l6-6 6 6"/>',
  down:'<path d="M12 5v14M6 13l6 6 6-6"/>',
  copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  flip:'<path d="M12 3v18M8 7L3 12l5 5zM16 7l5 5-5 5z"/>',
  trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  grad:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 4v16"/><path d="M12.2 4v16" stroke-opacity=".6"/><path d="M15.8 4v16" stroke-opacity=".3"/>',
  mono:'<circle cx="12" cy="12" r="8.2"/><path d="M12 3.8a8.2 8.2 0 0 1 0 16.4z" fill="currentColor" stroke="none"/>',
  folder:'<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
  grid:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>',
  save:'<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  paste:'<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4h6v3H9z"/>',
  file:'<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4"/>',
  x:'<path d="M6 6l12 12M18 6L6 18"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  minus:'<path d="M5 12h14"/>',
  al:'<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>',
  ac:'<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>',
  ar:'<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>',
  aj:'<path d="M4 6h16M4 10h16M4 14h16M4 18h16"/>',
  pen:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  move:'<path d="M12 3v18M3 12h18M12 3 9.5 5.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5"/>',
  grip:'<circle cx="9" cy="6" r="1.3"/><circle cx="15" cy="6" r="1.3"/><circle cx="9" cy="12" r="1.3"/><circle cx="15" cy="12" r="1.3"/><circle cx="9" cy="18" r="1.3"/><circle cx="15" cy="18" r="1.3"/>',
  up:'<path d="M6 15l6-6 6 6"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  /* 놓는 자리: 가로 좌 · 중 · 우 / 세로 상 · 중 · 하 */
  xl:'<path d="M4 4v16"/><rect x="7.5" y="8" width="9" height="8" rx="1.5"/>',
  xc:'<path d="M12 3.5v4.5M12 16v4.5"/><rect x="7.5" y="8" width="9" height="8" rx="1.5"/>',
  xr:'<path d="M20 4v16"/><rect x="7.5" y="8" width="9" height="8" rx="1.5"/>',
  yt:'<path d="M4 4h16"/><rect x="8" y="7.5" width="8" height="9" rx="1.5"/>',
  ym:'<path d="M3.5 12H8M16 12h4.5"/><rect x="8" y="7.5" width="8" height="9" rx="1.5"/>',
  yb:'<path d="M4 20h16"/><rect x="8" y="7.5" width="8" height="9" rx="1.5"/>',
  fitBand:'<rect x="3" y="4" width="18" height="16" rx="1.5"/><rect x="3" y="9" width="18" height="6" fill="currentColor" stroke="none"/>',
  fitW:'<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M6 12h12M9 9l-3 3 3 3M15 9l3 3-3 3"/>',
  fitH:'<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M12 7v10M9 10l3-3 3 3M9 14l3 3 3-3"/>',
  ratio:'<rect x="4" y="6" width="16" height="12" rx="1.5"/><path d="M15 18v-4h5"/>',
  cols:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16M6.5 8.5h3M6.5 12h3M6.5 15.5h3M14.5 8.5h3M14.5 12h3M14.5 15.5h2"/>',
  reset:'<path d="M4.5 9.5h9a5.5 5.5 0 1 1 0 11H8.5"/><path d="m8.5 5.5-4 4 4 4"/>',
  tsize:'<path d="M3 18 8 5.5h1L14 18M5 13.5h7"/><path d="M15.5 18l3-7.5h.8l3 7.5M16.6 15.5h4.6"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  /* ── 이메레스 ── */
  hole:'<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><rect x="7.5" y="7.5" width="9" height="9" rx="1" fill="currentColor" fill-opacity=".18"/>',
  lbl:'<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M8 9h8M12 9v7"/>',
  blank:'<rect x="3.5" y="3.5" width="17" height="17" rx="2" stroke-dasharray="3 2.4"/>',
  txt:'<path d="M5 6h14M12 6v13M9 19h6"/>',
  rowAdd:'<rect x="3.5" y="4" width="17" height="10" rx="1.5"/><path d="M3.5 9h17"/><path d="M12 16.5v5M9.5 19h5"/>',
  colAdd:'<rect x="4" y="3.5" width="10" height="17" rx="1.5"/><path d="M9 3.5v17"/><path d="M16.5 12h5M19 9.5v5"/>',
  rowDel:'<rect x="3.5" y="4" width="17" height="10" rx="1.5"/><path d="M3.5 9h17"/><path d="M9.5 19h5"/>',
  colDel:'<rect x="4" y="3.5" width="10" height="17" rx="1.5"/><path d="M9 3.5v17"/><path d="M16.5 12h5"/>',
  table:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16M15 4v16"/>',
  mergeC:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 12h10M9.5 9.5 7 12l2.5 2.5M14.5 9.5 17 12l-2.5 2.5"/>',
  splitC:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 5v14"/><path d="M5.5 12h3M15.5 12h3"/>',
  eqW:'<path d="M4 5v14M12 5v14M20 5v14"/><path d="M6 12h4M14 12h4"/>',
  eqH:'<path d="M5 4h14M5 12h14M5 20h14"/><path d="M12 6v4M12 14v4"/>',
  dupR:'<rect x="3" y="6" width="8" height="12" rx="1.5"/><rect x="13" y="6" width="8" height="12" rx="1.5" stroke-dasharray="2.4 2"/>',
  dupB:'<rect x="6" y="3" width="12" height="8" rx="1.5"/><rect x="6" y="13" width="12" height="8" rx="1.5" stroke-dasharray="2.4 2"/>',
  link:'<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
  share:'<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 10.9l7.6-3.8M8.2 13.1l7.6 3.8"/>',
  poly:'<path d="M12 3.5l7.6 5.5-2.9 8.9H7.3L4.4 9z"/>',
  frame:'<rect x="3" y="3" width="18" height="18" rx="2"/><rect x="6.5" y="6.5" width="4.5" height="4.5"/><rect x="13" y="6.5" width="4.5" height="4.5"/><rect x="6.5" y="13" width="4.5" height="4.5"/><rect x="13" y="13" width="4.5" height="4.5"/>',
  src:'<path d="M4 18.5h9"/><path d="M15.5 4.5l4 4-8 8H7.5v-4z"/>',
  lock:'<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  swap:'<path d="M7 7h11l-3-3M17 17H6l3 3"/>',
  cell:'<rect x="4" y="4" width="16" height="16" rx="2"/>',
  checker:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 12h16M12 4v16" /><rect x="4" y="4" width="8" height="8" fill="currentColor" fill-opacity=".35" stroke="none"/><rect x="12" y="12" width="8" height="8" fill="currentColor" fill-opacity=".35" stroke="none"/>',
  size:'<rect x="4" y="6" width="16" height="12" rx="1.5"/><path d="M8 12h8M10 10l-2 2 2 2M14 10l2 2-2 2"/>',
  bold:'<path d="M7 4.5h6a3.6 3.6 0 0 1 0 7.2H7zM7 11.7h7a3.7 3.7 0 0 1 0 7.5H7z"/>',
  stroke:'<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="7.5" y="7.5" width="9" height="9" rx="1" stroke-dasharray="2 2"/>',
  user:'<circle cx="12" cy="8.5" r="3.6"/><path d="M5 20a7 7 0 0 1 14 0"/>',
  users:'<circle cx="9" cy="9" r="3.2"/><path d="M3 19.5a6 6 0 0 1 12 0"/><circle cx="16.5" cy="8" r="2.6"/><path d="M15.5 13.6A5 5 0 0 1 21 18.5"/>'
};
/* 1.11.9 — 글자 아이콘(✕ ＋ − ↺)은 글꼴마다 위아래로 1~2px 치우친다(기기 글꼴이 다르면 더) — 그림으로 그리고 글자는 보이지 않게 남긴다(찾기 · 읽어 주기) */
function gico(n,t){ return '<svg class="gi" viewBox="0 0 24 24" aria-hidden="true">'+(ICONS[n]||'')+'</svg>'+(t?'<span class="gi-t">'+t+'</span>':''); }
function ico(n,sz){ return '<svg viewBox="0 0 24 24" width="'+(sz||15)+'" height="'+(sz||15)+'">'+(ICONS[n]||'')+'</svg>'; }

/* ---------- files / images ---------- */
function readFile(file,as){
  return new Promise(function(res,rej){
    const r=new FileReader();
    r.onload=()=>res(r.result); r.onerror=()=>rej(r.error);
    if(as==='text') r.readAsText(file); else if(as==='buf') r.readAsArrayBuffer(file); else r.readAsDataURL(file);
  });
}
function loadImage(src){
  return new Promise(function(res,rej){
    const im=new Image();
    im.onload=()=>res(im); im.onerror=()=>rej(new Error('image'));
    im.decoding='async'; im.src=src;
  });
}
/* 클립보드 사진: 붙여넣기 이벤트(Ctrl+V)에서 */
function clipImages(dt){
  if(!dt) return [];
  let f=Array.from(dt.files||[]).filter(x=>/^image\//.test(x.type));
  if(!f.length) f=Array.from(dt.items||[]).filter(it=>it.kind==='file'&&/^image\//.test(it.type)).map(it=>it.getAsFile()).filter(Boolean);
  return f;
}
/* 클립보드 사진: 단추로 (폰 — 키보드가 없을 때). 못 읽으면 null, 사진이 없으면 [] */
async function readClipImages(){
  if(!navigator.clipboard||!navigator.clipboard.read) return null;
  try{
    const out=[];
    for(const it of await navigator.clipboard.read()){
      const t=it.types.find(x=>/^image\//.test(x)); if(t) out.push(await it.getType(t));
    }
    return out;
  }catch(e){ return null; }
}
function pickFile(accept,multi){
  return new Promise(function(res){
    /* 안드로이드 앱 속 웹뷰는 여러 장 고르기 결과를 넘기지 못하는 일이 있어(아무것도 안 올라감) 한 장씩 고른다.
       감싼 앱이 여러 장을 넘겨 주면 window.mmMultiPick=true 로 다시 켤 수 있다 */
    const wv=/; wv\)/.test(navigator.userAgent)&&!window.mmMultiPick;
    const i=el('input'); i.type='file'; i.accept=accept||''; if(multi&&!wv) i.multiple=true;
    i.style.cssText='position:fixed;left:-999px;top:0;opacity:0';
    document.body.appendChild(i);
    on(i,'change',function(){ const f=Array.prototype.slice.call(i.files||[]); i.remove(); res(multi?f:f[0]||null); });
    i.click();
  });
}
function bufToB64(buf){
  const u=new Uint8Array(buf); let s=''; const CH=0x8000;
  for(let i=0;i<u.length;i+=CH) s+=String.fromCharCode.apply(null,u.subarray(i,i+CH));
  return btoa(s);
}
function dataUrlToBlob(d){
  const m=/^data:([^;,]+)(;base64)?,(.*)$/.exec(d); if(!m) return null;
  if(!m[2]) return new Blob([decodeURIComponent(m[3])],{type:m[1]});
  const bin=atob(m[3]), arr=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++) arr[i]=bin.charCodeAt(i);
  return new Blob([arr],{type:m[1]});
}
function blobToDataUrl(b){ return readFile(b,'data'); }
function downloadBlob(blob,name){
  const u=URL.createObjectURL(blob);
  const a=el('a'); a.href=u; a.download=name; a.rel='noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(u),60000);
}
function safeName(s){ return String(s||'').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'').replace(/\s+/g,' ').trim().slice(0,60); }
function stamp(){ const d=new Date(),p=n=>('0'+n).slice(-2); return d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+'_'+p(d.getHours())+p(d.getMinutes())+p(d.getSeconds()); }

/* long-press (touch) or double-click (mouse) on an element */
function onHold(target,fn,opts){
  opts=opts||{};
  let t=0,sx=0,sy=0,pid=null;
  on(target,'pointerdown',function(e){
    if(e.pointerType==='mouse') return;
    sx=e.clientX; sy=e.clientY; pid=e.pointerId;
    clearTimeout(t); t=setTimeout(function(){ t=0; fn(e); },opts.ms||480);
  });
  on(target,'pointermove',function(e){ if(t&&e.pointerId===pid&&Math.hypot(e.clientX-sx,e.clientY-sy)>9){ clearTimeout(t); t=0; } });
  ['pointerup','pointercancel','pointerleave'].forEach(ev=>on(target,ev,function(){ clearTimeout(t); t=0; }));
  on(target,'dblclick',function(e){ fn(e); });
  on(target,'contextmenu',function(e){ if(IS_TOUCH) e.preventDefault(); });
}

/* ============================================================
   STORE — 키 하나에 값 하나 (먼백업 Store 의 IndexedDB 쪽 그대로)
   'local:' 로 시작하는 키는 이 기기에만 둔다.
   ============================================================ */
const Store=(function(){
  let backend=null;
  function idb(){
    let dbp=null;
    function db(){
      if(dbp) return dbp;
      dbp=new Promise(function(res,rej){
        const r=indexedDB.open('imeresmaker',1);
        r.onupgradeneeded=()=>r.result.createObjectStore('kv');
        r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error);
      });
      return dbp;
    }
    function tx(mode,fn){
      return db().then(d=>new Promise(function(res,rej){
        const t=d.transaction('kv',mode), s=t.objectStore('kv');
        const out=fn(s);
        t.oncomplete=()=>res(out instanceof IDBRequest?out.result:out);
        t.onerror=()=>rej(t.error); t.onabort=()=>rej(t.error);
      }));
    }
    return {
      get:k=>tx('readonly',s=>s.get(k)),
      set:(k,v)=>tx('readwrite',s=>{ s.put(v,k); }),
      setMany:o=>tx('readwrite',s=>{ Object.keys(o).forEach(k=>s.put(o[k],k)); }),
      del:k=>tx('readwrite',s=>{ s.delete(k); }),
      all:function(){
        return db().then(d=>new Promise(function(res,rej){
          const out={}, t=d.transaction('kv','readonly'), r=t.objectStore('kv').openCursor();
          r.onsuccess=function(){ const c=r.result; if(c){ out[c.key]=c.value; c.continue(); } };
          t.oncomplete=()=>res(out); t.onerror=()=>rej(t.error);
        }));
      }
    };
  }
  function memory(){
    const m={};
    return { get:k=>Promise.resolve(m[k]), set:(k,v)=>{ m[k]=v; return Promise.resolve(); },
      setMany:o=>{ Object.assign(m,o); return Promise.resolve(); }, del:k=>{ delete m[k]; return Promise.resolve(); }, all:()=>Promise.resolve(Object.assign({},m)) };
  }
  const S={
    init:function(){ try{ backend=window.indexedDB?idb():memory(); }catch(e){ backend=memory(); } return backend; },
    get:k=>backend.get(k).catch(()=>undefined),
    set:(k,v)=>backend.set(k,v).catch(e=>{ console.warn('store',e); }),
    setMany:o=>backend.setMany(o).catch(e=>{ console.warn('store',e); }),
    del:k=>backend.del(k).catch(()=>{}),
    all:()=>backend.all().catch(()=>({}))
  };
  return S;
})();

/* ============================================================
   FONTS — 묶어 둔 글꼴(조각) + 직접 올린 글꼴
   ============================================================ */
const FontScheme=(function(){
  const b64='kwf/PhGwAxMBKBARAACTBXseEbADlwE7EhGgAJOVazBRsAIRATIwEbACEQEKMHm4BhMBMBAAgAATAQsQEQAAkwMrEAAAAJMFa3RRsCMTATswEAAAAAAAcBGwAxMAKRARgCEBAAAwFbAOAwEwMAAAAhEBIxAAAAATgWsQEAADEwETEBEwAAEAADBVuCIAAAAwEbAClwf7OhGwAxMBIQAAAAAbDTs4EbADEwEzEQEAABMFKxwRAAEAAAAQEbAAEwEqMBmwAgEAEBAAAAARAQMwEDACEwdrFBEAABMFK3T5uI8TATsQAAAAAAAAcNmwShMBOxARAAMRAAAwWbEqEQEAEAAAAREBCxAAAAATASsQAAABAQAgEBGgAhEBITBZsAIBAAAwGbAHEwE7OBGwAwAAAAAAAAATDTs4EbADAQAQAAAAABMBIBAQAAABAAAQAQAAAAAAMBEYAgAAABAAAAARASMAAAAAkwELEBEwABEBKzARsMcTATswAYACAAAAMBGwgxMBKzARsAMRAAowEbACEQAgAAAAAREBKxARoAITASsQAAABAQAAMBGQAhMBKzARsGYAAAAwEbAC0wdrOhGwBwMBIAAAAAATBWs4EbADEwG4EAAAABsFKxABAAMAAAAQEaACEQEKcHmwohEBChAAAAARAQAQEZAAEQEJAAAAAJMFu/L5sCITATsyASAAAAAAMFmwBpMBOzARoCMRAABwEbACEQAQEAAAARMBAxABAACTBysWEAABAQAAMBEAAhEBKTARsAAAAAAwUbAOEwU7OBGwAwMAAQAAAACTATkQAAACAwA7AAAAABMBIwAAAAAAAAAQAAAAAQAgMBGQAgAAAAAAAAAAAAAQAAACEQEDAAAAABMBK7B5sCMTATswEbACEQEh8NmwQxMBOzARsAMRASBwUbAiEwEgEBGQAREBCzARsAKTAasWAAABEwEhMBGwAgMBKTAxsAIAAAAwGbhCGwEzOBEwAwAAIAAAAAATBTMQEQAAAAAAAAEAAJMFIzABAAEBABAQETAAAQAAMBEwAgEAEBAAAAARAAAAAAACE4UDEBEQABMBKzB3uGMTATswkbCiEQECMHvwVxMBK3DR8OMRARswcbkKEwE7MAGQAhMBKzARsAITByswETADEwEjMBGwAhMBqzARtP4RAQkwcbhH0wV7MBGwA1MBIRARAAATBWswEbACEQEzEAAAABMF6zgQoAIBADAQEbACEwAgMHGwAgEAEBAAAAATAQsQERAAEwErAAAAAJMFazaVsAMTATsQAQACAAAAMBGwAwEAIBAAAAEAAAAwEbAKAwEQEAAAAREBAwAAAAITASMQAAADAAAAEAAAAAEAABAAkAIAAAAwETCGUwF7MBGwA1EBIQAAAAATATswEbACEQAQEAEAAhMBKxARAAIAAAAQEbACAQABMBGwAgEAEBABAAARASsQERACEwErAAAAAJMDKzARsAITATswAAACAAAAMBmwAxMBKxARsAMBAAAwEbACEwEhEAAAAgEBABAAAAATASsQEQACAQAgMBGwAhEBATARMAIAAAAwEbACEwM7MBGwAwEAIAAAAAATBTswEbACEQAQEAEAABMBKxQBAAABAAAQAYACAQAAMBGwAgEAEBAAAAATASMQERACkwULEBEwABMBK3BRsCMTATswAAAAAAAAMBGwAxMBKxARMAMBAQowEbACAQAgAAAAABEAABARoACTBSsQAAACAAAAEBGQABEBKRARsAAAAAAwEbACEyErMBGwAwEAIAAAAAATBSswEbACEwE7EBEgABMhKzIRgAITACgwEaACEQEKMBGSAhEBITARAAITASswEZAC0wMrEhEwAhMBKwA=';
  const bin=atob(b64);
  const COMMON=[], RARE=[];
  const idx=new Int32Array(11172);
  for(let i=0;i<11172;i++){
    const on=(bin.charCodeAt(i>>3)>>(i&7))&1;
    if(on){ idx[i]=COMMON.length; COMMON.push(0xAC00+i); } else { idx[i]=-1-RARE.length; RARE.push(0xAC00+i); }
  }
  const CS=Math.ceil(COMMON.length/4), RS=Math.ceil(RARE.length/8), JS=Math.ceil((0xA000-0x4E00)/6);
  function toRanges(cps){ const out=[]; cps.forEach(function(c){ const l=out[out.length-1]; if(l&&c===l[1]+1) l[1]=c; else out.push([c,c]); }); return out; }
  const R={
    'latin':[[0x0,0x24F]], 'latin-ext':[[0x250,0x52F]],
    'jamo':[[0x1100,0x11FF],[0x3000,0x303F],[0x3130,0x318F],[0xA960,0xA97F],[0xD7B0,0xD7FF],[0xFF00,0xFFEF]],
    'kana':[[0x3040,0x30FF],[0x3190,0x33FF]], 'marks':[[0x2000,0x2BFF]]
  };
  for(let i=0;i<6;i++) R['cjk-'+(i+1)]=[[0x4E00+i*JS, Math.min(0x9FFF,0x4E00+(i+1)*JS-1)]];
  for(let i=0;i<4;i++) R['hangul-common-'+(i+1)]=toRanges(COMMON.slice(i*CS,(i+1)*CS));
  for(let i=0;i<8;i++) R['hangul-rare-'+(i+1)]=toRanges(RARE.slice(i*RS,(i+1)*RS));
  /* symbols = everything else */
  const taken=[]; Object.keys(R).forEach(k=>R[k].forEach(r=>taken.push(r)));
  taken.sort((a,b)=>a[0]-b[0]);
  const sym=[]; let cur=0x20;
  taken.forEach(function(r){ if(r[0]>cur) sym.push([cur,r[0]-1]); cur=Math.max(cur,r[1]+1); });
  if(cur<=0x10FFFF) sym.push([cur,0x10FFFF]);
  R.symbols=sym;
  function sliceOf(cp){
    if(cp>=0xAC00&&cp<=0xD7A3){ const j=idx[cp-0xAC00]; return j>=0?'hangul-common-'+(1+Math.floor(j/CS)):'hangul-rare-'+(1+Math.floor((-1-j)/RS)); }
    if(cp<=0x24F) return 'latin';
    if(cp<=0x52F) return 'latin-ext';
    if(cp>=0x4E00&&cp<=0x9FFF) return 'cjk-'+(1+Math.floor((cp-0x4E00)/JS));
    if(cp>=0x2000&&cp<=0x2BFF) return 'marks';
    const J=R.jamo; for(let i=0;i<J.length;i++) if(cp>=J[i][0]&&cp<=J[i][1]) return 'jamo';
    if((cp>=0x3040&&cp<=0x30FF)||(cp>=0x3190&&cp<=0x33FF)) return 'kana';
    return 'symbols';
  }
  function css(r){ return r.map(p=>p[0]===p[1]?'U+'+p[0].toString(16):'U+'+p[0].toString(16)+'-'+p[1].toString(16)).join(','); }
  return {ranges:R, sliceOf:sliceOf, css:css};
})();

/* 가변 글꼴(굵기 범위가 있는 것, 예: 프리텐다드 45~920)이면 [가장 가는, 가장 굵은] — 굵기를 슬라이더로 곱게 고른다 */
function fontVarRange(key){
  const f=key&&Fonts.byKey[key]; const m=f&&/^\s*(\d+)\s+(\d+)\s*$/.exec(String(f.weight||''));
  return m&&+m[2]>+m[1]?[Math.max(100,+m[1]),Math.min(900,+m[2])]:null;
}
const Fonts={
  list:[], byKey:{}, user:{}, registered:{}, b64:{}, ready:null,
  SYS:[
    {key:'sys-sans',label:'기기 고딕',family:'',stack:'-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif',cat:'기기'},
    {key:'sys-serif',label:'기기 명조',family:'',stack:'"AppleMyungjo","Noto Serif KR","Batang",serif',cat:'기기'}
  ],
  base:BASE,
  init:function(){
    if(this.ready) return this.ready;
    const self=this;
    this.SYS.forEach(f=>{ self.byKey[f.key]=f; });
    /* 이 사이트에 글꼴(fonts/)이 없으면 먼백업 사이트에서 받아 온다 */
    const get=b=>fetch(b+'fonts/fonts.json').then(r=>{ if(!r.ok) throw new Error(r.status); return r.json(); }).then(m=>{ self.base=b; return m; });
    this.ready=get(BASE).catch(e=>get(FONT_REMOTE)).then(function(m){
      self.list=m.fonts||[];
      self.list.forEach(f=>{ self.byKey[f.key]=f; });
    }).catch(function(e){ console.warn('fonts.json',e); });
    return this.ready;
  },
  style:function(){
    let s=$('#mm-ff');
    if(!s){ s=el('style'); s.id='mm-ff'; document.head.appendChild(s); }
    return s;
  },
  /* register @font-face rules for one bundled family (lazy) */
  ensure:function(key){
    if(!key||this.registered[key]) return;
    const f=this.byKey[key];
    if(!f) return;
    if(key.indexOf('u:')===0){ this.registerUser(f); return; }
    if(!f.slices){ this.registered[key]=true; return; }
    const rules=f.slices.map(function(n){
      const r=FontScheme.ranges[n]; if(!r) return '';
      return '@font-face{font-family:"'+f.family+'";font-style:normal;font-weight:'+f.weight+';font-display:swap;'+
        'src:url("'+Fonts.base+'fonts/'+key+'/'+key+'-'+n+'.woff2") format("woff2");unicode-range:'+FontScheme.css(r)+'}';
    }).join('\n');
    this.style().appendChild(document.createTextNode(rules+'\n'));
    this.registered[key]=true;
  },
  stack:function(key){
    const f=this.byKey[key]||this.byKey.pretendard;
    if(!f) return 'sans-serif';
    if(f.stack) return f.stack;
    this.ensure(f.key);
    const serif=/명조|바탕|궁서/.test(f.cat+f.label);
    return '"'+f.family+'",'+(serif?'"Noto Serif KR",serif':'"Apple SD Gothic Neo","Noto Sans KR",sans-serif');
  },
  label:function(key){ const f=this.byKey[key]; return f?f.label:key; },
  /* make the browser fetch the slices this text needs */
  load:async function(keys,text){
    const self=this, sample=(text||'가나다').slice(0,4000);
    await Promise.all(keys.filter(Boolean).map(function(k){
      const f=self.byKey[k]; if(!f||f.stack) return null;
      self.ensure(k);
      const w=String(f.weight||'400').split(' ')[0]==='45'?'400':'400';
      return Promise.all([
        document.fonts.load(w+' 20px "'+f.family+'"',sample).catch(()=>null),
        document.fonts.load('700 20px "'+f.family+'"',sample).catch(()=>null)
      ]);
    }));
  },
  /* @font-face rules with data: URIs for exactly the slices this text touches */
  /* text: 글 전체(모든 글꼴에 같은 글자) 또는 {글꼴: 그 글꼴로 그려지는 글자} — 글자가 없는 글꼴은 심지 않는다 */
  embed:async function(keys,text){
    const self=this, out=[], need={}, per=text&&typeof text==='object';
    const cpsOf=function(t){ const s=new Set(); for(const ch of String(t||'')) s.add(ch.codePointAt(0)); return s; };
    const all=per?null:cpsOf(text);
    keys.filter(Boolean).forEach(function(k){
      const f=self.byKey[k]; if(!f||f.stack) return;
      if(per&&!String(text[k]||'').trim()) return;
      const cps=per?cpsOf(text[k]):all;
      if(k.indexOf('u:')===0){ need[k]=need[k]||{user:true}; return; }
      const have=new Set(f.slices||[]), names=new Set();
      cps.forEach(function(cp){ const n=FontScheme.sliceOf(cp); if(have.has(n)) names.add(n); });
      need[k]={names:Array.from(names)};
    });
    const jobs=[];
    Object.keys(need).forEach(function(k){
      const f=self.byKey[k];
      if(need[k].user){ out.push('@font-face{font-family:"'+f.family+'";src:url("'+f.data+'");font-display:block}'); return; }
      need[k].names.forEach(function(n){
        const url=Fonts.base+'fonts/'+k+'/'+k+'-'+n+'.woff2';
        jobs.push(self.fetchB64(url).then(function(b){
          if(!b) return;
          out.push('@font-face{font-family:"'+f.family+'";font-style:normal;font-weight:'+f.weight+';font-display:block;'+
            'src:url(data:font/woff2;base64,'+b+') format("woff2");unicode-range:'+FontScheme.css(FontScheme.ranges[n])+'}');
        }));
      });
    });
    await Promise.all(jobs);
    return out.join('\n');
  },
  fetchB64:function(url){
    if(this.b64[url]) return this.b64[url];
    const p=fetch(url).then(r=>r.ok?r.arrayBuffer():null).then(b=>b?bufToB64(b):null).catch(()=>null);
    this.b64[url]=p; return p;
  },

  /* ---------- 직접 올린 글꼴 ---------- */
  loadUser:function(items){
    const self=this;
    Object.keys(items).forEach(function(k){
      if(k.indexOf('font:')!==0) return;
      const v=items[k]; const id=k.slice(5);
      if(!v||v.del){ delete self.user[id]; delete self.byKey['u:'+id]; return; }
      const f={key:'u:'+id,id:id,family:'MMU '+id,label:v.name,cat:'올린 글꼴',data:v.data,weight:'400',user:true};
      self.user[id]=f; self.byKey[f.key]=f;
    });
  },
  registerUser:function(f){
    if(this.registered[f.key]) return;
    this.registered[f.key]=true;
    try{
      const buf=dataUrlToBlob(f.data);
      buf.arrayBuffer().then(function(ab){
        const face=new FontFace(f.family,ab,{display:'swap'});
        return face.load().then(()=>{ document.fonts.add(face); if(typeof scheduleRender==='function') scheduleRender(); });
      }).catch(e=>console.warn('font',e));
    }catch(e){ console.warn(e); }
  },
  addFile:async function(file){
    if(!/\.(ttf|otf|woff2?)$/i.test(file.name)) throw new Error('ttf · otf · woff · woff2 파일만 올릴 수 있습니다');
    if(file.size>40*1024*1024) throw new Error('40MB 보다 큰 글꼴은 올릴 수 없습니다');
    const buf=await readFile(file,'buf');
    let name=fontName(buf)||file.name.replace(/\.[^.]+$/,'');
    const face=new FontFace('MMtest'+uid(4),buf);
    await face.load();   /* throws on a broken file */
    const mime=/woff2$/i.test(file.name)?'font/woff2':/woff$/i.test(file.name)?'font/woff':/otf$/i.test(file.name)?'font/otf':'font/ttf';
    const id=uid(6);
    const v={name:name,data:'data:'+mime+';base64,'+bufToB64(buf),t:Date.now()};
    await Store.set('font:'+id,v);
    this.loadUser({['font:'+id]:v});
    return 'u:'+id;
  },
  removeUser:async function(key){
    const id=key.slice(2);
    await Store.set('font:'+id,{del:true,t:Date.now()});
    this.loadUser({['font:'+id]:{del:true}});
  },
  options:function(){
    const self=this, out=[];
    this.list.forEach(f=>out.push({v:f.key,l:f.label,g:f.cat||'기타'}));
    Object.keys(this.user).forEach(id=>out.push({v:'u:'+id,l:self.user[id].label,g:'올린 글꼴'}));
    this.SYS.forEach(f=>out.push({v:f.key,l:f.label,g:'기기'}));
    /* 분류마다 한 묶음으로 (목록 순서대로 늘어놓으면 같은 분류가 여러 번 나온다) */
    const ORDER=['고딕','명조','제목','손글씨','픽셀','기타','올린 글꼴','기기'];
    const rank=g=>{ const i=ORDER.indexOf(g); return i<0?ORDER.length-3:i; };
    return out.map((o,i)=>({o:o,i:i})).sort((a,b)=>rank(a.o.g)-rank(b.o.g)||a.i-b.i).map(x=>x.o);
  }
};
/* read the family name from a TTF/OTF 'name' table */
function fontName(buf){
  try{
    const dv=new DataView(buf);
    const tag=dv.getUint32(0);
    if(tag===0x774F4646||tag===0x774F4632) return '';     /* woff/woff2: compressed — use the file name */
    const n=dv.getUint16(4);
    for(let i=0;i<n;i++){
      const o=12+i*16;
      const t=String.fromCharCode(dv.getUint8(o),dv.getUint8(o+1),dv.getUint8(o+2),dv.getUint8(o+3));
      if(t!=='name') continue;
      const off=dv.getUint32(o+8);
      const cnt=dv.getUint16(off+2), so=off+dv.getUint16(off+4);
      let best='',score=-1;
      for(let j=0;j<cnt;j++){
        const r=off+6+j*12;
        const pid=dv.getUint16(r), lid=dv.getUint16(r+4), nid=dv.getUint16(r+6), len=dv.getUint16(r+8), po=dv.getUint16(r+10);
        if(nid!==1&&nid!==16&&nid!==4) continue;
        let s='';
        if(pid===3||pid===0){ for(let k=0;k<len;k+=2) s+=String.fromCharCode(dv.getUint16(so+po+k)); }
        else { for(let k=0;k<len;k++) s+=String.fromCharCode(dv.getUint8(so+po+k)); }
        const sc=(nid===16?3:nid===4?1:2)+(lid===0x412?10:0);
        if(s&&sc>score){ score=sc; best=s; }
      }
      return best.trim();
    }
  }catch(e){}
  return '';
}

/* ============================================================
   ASSETS — 먼백업 Assets 그대로 (사진은 data: 로 이 기기에 저장)
   ============================================================ */
const Assets={
  map:{},
  load:function(items){
    const self=this;
    Object.keys(items).forEach(function(k){
      if(k.indexOf('asset:')!==0) return;
      const v=items[k], id=k.slice(6);
      if(!v||v.del) delete self.map[id]; else self.map[id]=v;
    });
  },
  url:function(id){ const a=id&&this.map[id]; return a?a.data:''; },
  info:function(id){ return this.map[id]||null; },
  add:async function(data,meta){
    const id='a'+hash(data.slice(0,4096)+data.length)+uid(3);
    const v=Object.assign({data:data,t:Date.now()},meta||{});
    if(!v.w){ try{ const im=await loadImage(data); v.w=im.naturalWidth; v.h=im.naturalHeight; }catch(e){} }
    this.map[id]=v;
    await Store.set('asset:'+id,v);
    return id;
  },
  remove:async function(id){ delete this.map[id]; await Store.set('asset:'+id,{del:true,t:Date.now()}); }
};

/* 이미지 → 캔버스 (긴 변 max 로 줄임) */
function toCanvas(img,max){
  const w=img.naturalWidth||img.width, h=img.naturalHeight||img.height;
  const s=max?Math.min(1,max/Math.max(w,h)):1;
  const c=document.createElement('canvas'); c.width=Math.max(1,Math.round(w*s)); c.height=Math.max(1,Math.round(h*s));
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  return c;
}
function hasAlpha(c){
  const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  for(let i=3;i<d.length;i+=16) if(d[i]<250) return true;
  return false;
}
function canvasOut(c,alpha,q){ return alpha?c.toDataURL('image/png'):c.toDataURL('image/jpeg',q||.92); }
/* 투명 픽셀을 걷어 낸 경계 (알파 > th) */
function alphaBounds(c,th){
  th=th==null?8:th;
  const w=c.width,h=c.height,d=c.getContext('2d').getImageData(0,0,w,h).data;
  let x0=w,y0=h,x1=-1,y1=-1;
  for(let y=0;y<h;y++){ const r=y*w*4; for(let x=0;x<w;x++){ if(d[r+x*4+3]>th){ if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; y1=y; } } }
  if(x1<0) return null;
  return {x:x0,y:y0,w:x1-x0+1,h:y1-y0+1};
}
function trimCanvas(c,th){
  const b=alphaBounds(c,th); if(!b) return c;
  if(b.x===0&&b.y===0&&b.w===c.width&&b.h===c.height) return c;
  const o=document.createElement('canvas'); o.width=b.w; o.height=b.h;
  o.getContext('2d').drawImage(c,b.x,b.y,b.w,b.h,0,0,b.w,b.h);
  return o;
}

/* 흑백: 사진을 미리 회색조로 깎아 둔다 (PNG 로 만들 때 CSS 필터를 믿지 않는다 — 먼백업 사진 효과처럼 처리본을 쓴다) */
const Mono={
  cache:{}, jobs:{},
  url:function(id){
    if(this.cache[id]) return this.cache[id];
    if(!this.jobs[id]){
      const self=this;
      this.jobs[id]=this.make(id).then(function(u){ self.cache[id]=u; delete self.jobs[id]; if(typeof scheduleRender==='function') scheduleRender(); return u; }).catch(function(){ delete self.jobs[id]; return ''; });
    }
    return '';
  },
  ready:function(id){ return this.cache[id]?Promise.resolve(this.cache[id]):(this.url(id),this.jobs[id]||Promise.resolve('')); },
  make:async function(id){
    const a=Assets.info(id); if(!a) return '';
    const im=await loadImage(a.data), c=toCanvas(im,2400), x=c.getContext('2d');
    const d=x.getImageData(0,0,c.width,c.height), p=d.data;
    for(let i=0;i<p.length;i+=4){ const v=Math.round(.2126*p[i]+.7152*p[i+1]+.0722*p[i+2]); p[i]=p[i+1]=p[i+2]=v; }
    x.putImageData(d,0,0);
    return canvasOut(c,hasAlpha(c),.92);
  }
};
/* 링크에 담을 사진: 긴 변을 줄이고 다시 굳힌다 (투명이면 PNG, 아니면 WebP/JPEG) */
async function shrinkImage(data,maxSide,q){
  const im=await loadImage(data), c=toCanvas(im,maxSide), alpha=hasAlpha(c);
  let out='';
  if(alpha) out=c.toDataURL('image/png');
  else{ out=c.toDataURL('image/webp',q); if(!/^data:image\/webp/.test(out)) out=c.toDataURL('image/jpeg',q); }
  return out.length<data.length?out:data;
}

/* ============================================================
   COLOR — 계산 + 직접 만든 색 선택기 (기본 선택기는 쓰지 않는다)
   ============================================================ */
function parseColor(s){
  s=String(s==null?'':s).trim();
  let m=/^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(s);
  if(m){
    let h=m[1];
    if(h.length<=4) h=h.split('').map(c=>c+c).join('');
    return {r:parseInt(h.slice(0,2),16),g:parseInt(h.slice(2,4),16),b:parseInt(h.slice(4,6),16),a:h.length===8?parseInt(h.slice(6,8),16)/255:1};
  }
  m=/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/i.exec(s);
  if(m){ let a=m[4]==null?1:(/%$/.test(m[4])?parseFloat(m[4])/100:+m[4]); return {r:+m[1],g:+m[2],b:+m[3],a:a}; }
  return {r:0,g:0,b:0,a:s==='transparent'?0:1};
}
const hx=n=>('0'+Math.round(clamp(n,0,255)).toString(16)).slice(-2);
function toHex(c,alpha){ return '#'+hx(c.r)+hx(c.g)+hx(c.b)+(alpha&&c.a<1?hx(c.a*255):''); }
function colorCss(c,mul){ const a=c.a*(mul==null?1:mul); return a>=1?toHex(c):'rgba('+Math.round(c.r)+','+Math.round(c.g)+','+Math.round(c.b)+','+round(a,3)+')'; }
function withAlpha(hex,a){ const c=parseColor(hex); return colorCss(c,a); }
function mix(a,b,t){ const A=parseColor(a),B=parseColor(b); return toHex({r:A.r+(B.r-A.r)*t,g:A.g+(B.g-A.g)*t,b:A.b+(B.b-A.b)*t,a:1}); }
function lum(c){ c=typeof c==='string'?parseColor(c):c; const f=v=>{ v/=255; return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4); }; return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b); }
function contrast(a,b){ const x=lum(a),y=lum(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); }
function inkOn(bg){ return lum(bg)>.42?'#1b1b1f':'#ffffff'; }
function rgbToHsv(r,g,b){ r/=255; g/=255; b/=255; const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn; let h=0;
  if(d){ if(mx===r) h=((g-b)/d)%6; else if(mx===g) h=(b-r)/d+2; else h=(r-g)/d+4; h*=60; if(h<0) h+=360; }
  return {h:h,s:mx?d/mx:0,v:mx}; }
function hsvToRgb(h,s,v){ const f=n=>{ const k=(n+h/60)%6; return v-v*s*Math.max(0,Math.min(k,4-k,1)); }; return {r:f(5)*255,g:f(3)*255,b:f(1)*255}; }
const PRESET_COLORS=['#000000','#3a3a3c','#6e6e73','#aeaeb2','#d1d1d6','#e5e5ea','#f2f2f7','#ffffff','#fbfaf7','#13070f',
  '#ff3b30','#ff9500','#ffcc00','#34c759','#00c7be','#30b0c7','#0a84ff','#5856d6','#af52de','#ff2d55',
  '#f9d5d3','#ffe4c2','#fff3b0','#d8f3dc','#cdf7ec','#d7ecff','#e2dcff','#f6d6ff','#fde2e4','#b2c7d9'];

/* 미리보기 스포이드: 지금 장을 그림으로 그려 두고, 미리보기를 누른 자리의 색을 돌려준다 */
async function previewEyedrop(){
  if(typeof Preview==='undefined'||!Preview.page){ toast('미리보기에서만 색을 딸 수 있습니다','warn'); return null; }
  toast('스포이드 — 미리보기를 누른 채 움직이면 픽셀 미리보기, 떼면 그 색 (밖을 누르면 그만둡니다)');
  let why='';
  const draw=async function(){
    const r=await renderCanvas(S.doc,{scale:1,bg:'white'});
    const c=r.canvas;
    c.getContext('2d').getImageData(0,0,1,1);   /* 읽을 수 있는지 미리 */
    return c;
  };
  /* 한 번 실패하면 한 번 더(글꼴 · 사진이 덜 올라왔을 때) */
  const cv=draw().catch(()=>new Promise(r=>setTimeout(r,500)).then(draw)).catch(e=>{ why=(e&&e.message)||String(e||''); return null; });
  /* 픽셀 미리보기(돋보기): 누른 채 움직이면 손가락 위에 둘레 픽셀을 크게 — 떼면 그 색. PC 는 마우스만 올려도 보이고 누르면 그 색 */
  const N=11, Z=10, hexAt=function(d){ return '#'+[d[0],d[1],d[2]].map(v=>('0'+v.toString(16)).slice(-2)).join(''); };
  let canvas=null; cv.then(c=>{ canvas=c; });
  const lp=el('div','eye-loupe'); lp.innerHTML='<canvas width="'+(N*Z)+'" height="'+(N*Z)+'"></canvas><i></i><b>…</b>'; lp.hidden=true; document.body.appendChild(lp);
  const lc=$('canvas',lp).getContext('2d'); lc.imageSmoothingEnabled=false;
  const pg=Preview.page;
  const rel=function(e){ const r=pg.getBoundingClientRect(); return {in:e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom,x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height}; };
  const show=function(e){
    const q=rel(e); if(!q.in){ lp.hidden=true; return null; }
    lp.hidden=false;
    const off=e.pointerType==='mouse'?24:90, sz=N*Z+8;
    let lx=e.clientX-sz/2, ly=e.clientY-off-sz; if(ly<6) ly=e.clientY+(e.pointerType==='mouse'?24:60);
    lp.style.left=clamp(lx,6,innerWidth-sz-6)+'px'; lp.style.top=clamp(ly,6,innerHeight-sz-30)+'px';
    if(!canvas){ $('b',lp).textContent='준비 중…'; return q; }
    const cx=clamp(Math.round(q.x*canvas.width),0,canvas.width-1), cy=clamp(Math.round(q.y*canvas.height),0,canvas.height-1), h=(N-1)/2;
    lc.fillStyle='#fff'; lc.fillRect(0,0,N*Z,N*Z);
    try{
      const sx=Math.max(0,cx-h), sy=Math.max(0,cy-h), sw=Math.min(canvas.width,cx+h+1)-sx, sh=Math.min(canvas.height,cy+h+1)-sy;
      lc.drawImage(canvas,sx,sy,sw,sh,(sx-(cx-h))*Z,(sy-(cy-h))*Z,sw*Z,sh*Z);
      const d=canvas.getContext('2d').getImageData(cx,cy,1,1).data, hx=hexAt(d);
      $('b',lp).textContent=hx.toUpperCase(); $('i',lp).style.boxShadow='0 0 0 1px '+(lum(hx)>.55?'#000':'#fff');
    }catch(err){}
    return q;
  };
  const stage=pg.closest('.stage')||pg.parentNode, ta0=stage.style.touchAction; stage.style.touchAction='none';
  const de=document.documentElement, ta1=de.style.touchAction; de.style.touchAction='none';
  const pt=await new Promise(function(res){
    let down=false, last=null;
    /* 폰: 끌기가 화면 밀기로 넘어가면 pointercancel 이 와서 끊긴다 → 터치 시작부터 밀기를 막고, 그래도 끊기면 touch 이벤트로 이어 간다 */
    const ts=function(e){ const t=e.touches&&e.touches[0]; if(t&&rel(t).in&&e.cancelable) e.preventDefault(); };
    const tm=function(e){ if(!down) return; if(e.cancelable) e.preventDefault(); const t=e.touches&&e.touches[0]; if(t){ last={clientX:t.clientX,clientY:t.clientY,pointerType:'touch'}; show(last); } };
    const te=function(e){ if(!down) return; const t=(e.changedTouches&&e.changedTouches[0])||last; if(t) up({clientX:t.clientX,clientY:t.clientY,pointerType:'touch',preventDefault(){},stopPropagation(){}}); };
    const end=function(v){ document.removeEventListener('pointerdown',dn,true); document.removeEventListener('pointermove',mv,true); document.removeEventListener('pointerup',up,true); document.removeEventListener('pointercancel',cc,true);
      document.removeEventListener('touchstart',ts,true); document.removeEventListener('touchmove',tm,true); document.removeEventListener('touchend',te,true);
      lp.remove(); stage.style.touchAction=ta0; de.style.touchAction=ta1; res(v); };
    const eat=function(){ const f=function(ev){ ev.preventDefault(); ev.stopPropagation(); document.removeEventListener('click',f,true); }; document.addEventListener('click',f,true); setTimeout(()=>document.removeEventListener('click',f,true),700); };
    const dn=function(e){
      if(!rel(e).in){ end(null); return; }
      e.preventDefault(); e.stopPropagation(); down=true; last={clientX:e.clientX,clientY:e.clientY,pointerType:e.pointerType}; show(e);
    };
    const mv=function(e){ if(down||e.pointerType==='mouse'){ if(down){ e.preventDefault(); e.stopPropagation(); last={clientX:e.clientX,clientY:e.clientY,pointerType:e.pointerType}; } show(e); } };
    const up=function(e){
      if(!down) return; down=false; e.preventDefault(); e.stopPropagation();
      /* 뒤따르는 click 도 삼킨다 — 미리보기의 누르기 동작(글상자 고치기 · 제목 정렬 등)이 이어 일어나 색 고르기를 덮지 않게 */
      eat();
      const q=rel(e); if(!q.in){ lp.hidden=true; return; }   /* 미리보기 밖에서 떼면 다시 고르기 */
      end({x:q.x,y:q.y});
    };
    const cc=function(){ /* 끊겨도 손가락을 뗄 때까지(touchend) 이어서 고른다 */ };
    setTimeout(()=>{ document.addEventListener('pointerdown',dn,true); document.addEventListener('pointermove',mv,true); document.addEventListener('pointerup',up,true); document.addEventListener('pointercancel',cc,true);
      document.addEventListener('touchstart',ts,{capture:true,passive:false}); document.addEventListener('touchmove',tm,{capture:true,passive:false}); document.addEventListener('touchend',te,true); },0);
  });
  if(!pt) return null;
  const c=await cv; if(!c){ toast('스포이드: 미리보기를 그림으로 만들지 못해 색을 따지 못했습니다'+(why?' ('+why+')':''),'warn'); return null; }
  let d;
  try{ d=c.getContext('2d').getImageData(clamp(Math.round(pt.x*c.width),0,c.width-1),clamp(Math.round(pt.y*c.height),0,c.height-1),1,1).data; }
  catch(e){ toast('스포이드: 색을 읽지 못했습니다 ('+((e&&e.message)||e)+')','warn'); return null; }
  toast('스포이드: '+hexAt(d)+' 을(를) 땄습니다');
  return hexAt(d);
}
const Picker={
  el:null, st:null, recent:[],
  build:function(){
    if(this.el) return this.el;
    const p=el('div','cpick'); p.hidden=true;
    p.innerHTML='<div class="cp-sv"><div class="cp-dot"></div></div>'+
      '<div class="cp-bar cp-hue"><div class="cp-dot"></div></div>'+
      '<div class="cp-bar cp-alpha"><i></i><div class="cp-dot"></div></div>'+
      '<div class="cp-row"><span class="cp-prev"><i></i></span><input class="cp-hex" spellcheck="false" maxlength="9" inputmode="text">'+
      '<button class="cp-eye" title="스포이드 — 화면(미리보기)에서 색 따기">'+ico('drop')+'</button></div>'+
      '<div class="cp-sw"></div><div class="cp-done"><button class="btn primary sm">완료</button></div>';
    document.body.appendChild(p);
    this.el=p;
    const self=this, sv=$('.cp-sv',p), hue=$('.cp-hue',p), al=$('.cp-alpha',p);
    function drag(target,fn){
      on(target,'pointerdown',function(e){ e.preventDefault(); target.setPointerCapture(e.pointerId); fn(e); });
      on(target,'pointermove',function(e){ if(target.hasPointerCapture(e.pointerId)) fn(e); });
    }
    drag(sv,function(e){ const r=sv.getBoundingClientRect(); self.st.s=clamp((e.clientX-r.left)/r.width,0,1); self.st.v=1-clamp((e.clientY-r.top)/r.height,0,1); self.commit(); });
    drag(hue,function(e){ const r=hue.getBoundingClientRect(); self.st.h=clamp((e.clientX-r.left)/r.width,0,1)*360; self.commit(); });
    drag(al,function(e){ const r=al.getBoundingClientRect(); self.st.a=round(clamp((e.clientX-r.left)/r.width,0,1),2); self.commit(); });
    const hexI=$('.cp-hex',p);
    on(hexI,'change',function(){ const c=parseColor(hexI.value); Object.assign(self.st,rgbToHsv(c.r,c.g,c.b),{a:self.st.alpha?c.a:1}); self.commit(); });
    on(hexI,'keydown',e=>{ if(e.key==='Enter') hexI.blur(); });
    const eye=$('.cp-eye',p);
    const take=function(hex){ if(!hex) return; const c=parseColor(hex); Object.assign(self.st,rgbToHsv(c.r,c.g,c.b)); self.commit(); };
    if(eye) on(eye,'click',function(){
      /* 브라우저 스포이드: 고르는 동안(확인 ✓ 누르기 포함) 화면을 누른 것으로 색 고르기 창이 닫히지 않게 — 닫히면 고른 색이 저장되지 않았다 */
      /* 폰의 브라우저 스포이드(✓ 로 확인)는 고른 색을 돌려주지 않고 열린 채 남아 다음엔 열리지도 않는 일이 있어 — 폰 · 터치는 늘 미리보기 스포이드 */
      const viaPreview=function(){
        self.sampling=true; p.style.visibility='hidden';
        previewEyedrop().then(take).catch(e=>toast('스포이드: '+((e&&e.message)||e),'warn')).finally(()=>{ self.sampling=false; p.style.visibility=''; });
      };
      /* 뷰어앱(안드로이드 웹뷰) · 확장앱 창 · 터치 기기는 늘 먼백업 자체 스포이드 */
      const own=IS_TOUCH||ENV.ext||/; wv\)/.test(navigator.userAgent);
      if(window.EyeDropper&&!own){
        if(self.eyeAbort){ try{ self.eyeAbort.abort(); }catch(e){} }
        const ac=typeof AbortController!=='undefined'?new AbortController():null; self.eyeAbort=ac;
        self.sampling=true;
        new EyeDropper().open(ac?{signal:ac.signal}:undefined).then(r=>take(r.sRGBHex))
          .catch(e=>{ if(e&&e.name!=='AbortError'){ self.sampling=false; viaPreview(); } })
          .finally(()=>{ if(self.eyeAbort===ac) self.eyeAbort=null; setTimeout(()=>{ self.sampling=false; },400); });
        return;
      }
      /* 브라우저 스포이드가 없거나 폰: 미리보기를 한 장 그려 두고, 누른 자리의 색 */
      viaPreview();
    });
    on($('.cp-done button',p),'click',()=>self.close());
    on(document,'pointerdown',function(e){
      if(p.hidden||self.sampling) return;
      if(p.contains(e.target)||(self.st&&self.st.anchor&&self.st.anchor.contains(e.target))) return;
      self.close();
    },true);
    on(document,'keydown',e=>{ if(e.key==='Escape'&&!p.hidden) self.close(); });
    return p;
  },
  /* opts: {value, alpha, onInput(hex), anchor, extra:[colors]} */
  open:function(opts){
    const p=this.build();
    const c=parseColor(opts.value||'#000000');
    this.st=Object.assign(rgbToHsv(c.r,c.g,c.b),{a:opts.alpha?c.a:1,alpha:!!opts.alpha,fn:opts.onInput,anchor:opts.anchor,start:opts.value,onClose:opts.onClose||null});   /* onClose: 닫을 때 (골라 닫은 색으로 칠하기 등) */
    $('.cp-alpha',p).hidden=!opts.alpha;
    const sw=$('.cp-sw',p); sw.innerHTML='';
    const self=this;
    function row(lbl,list){
      if(!list||!list.length) return;
      sw.appendChild(el('div','cp-lbl',lbl));
      const g=el('div','cp-picks');
      list.slice(0,20).forEach(function(col){
        const b=el('button'); b.style.background=col; b.title=col;
        on(b,'click',function(){ const k=parseColor(col); Object.assign(self.st,rgbToHsv(k.r,k.g,k.b),{a:self.st.alpha?k.a:1}); self.commit(); });
        g.appendChild(b);
      });
      sw.appendChild(g);
    }
    const ex=(opts.extra||[]).filter((v,i,a)=>v&&a.indexOf(v)===i);
    row('지금 테마',ex);
    row('최근',this.recent);
    row('기본',PRESET_COLORS);
    p.hidden=false;
    this.draw();
    this.place(opts.anchor);
  },
  place:function(a){
    const p=this.el;
    if(window.innerWidth<=860||!a){ p.style.left=''; p.style.top=''; return; }
    const r=a.getBoundingClientRect(), pw=p.offsetWidth, ph=p.offsetHeight;
    let x=r.right-pw, y=r.bottom+6;
    if(x<8) x=8; if(x+pw>innerWidth-8) x=innerWidth-pw-8;
    if(y+ph>innerHeight-8) y=Math.max(8,r.top-ph-6);
    p.style.left=x+'px'; p.style.top=y+'px';
  },
  hex:function(){ const c=hsvToRgb(this.st.h,this.st.s,this.st.v); c.a=this.st.a; return toHex(c,this.st.alpha); },
  draw:function(){
    const p=this.el, st=this.st;
    const base=hsvToRgb(st.h,1,1), c=hsvToRgb(st.h,st.s,st.v);
    $('.cp-sv',p).style.background='linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,rgb('+Math.round(base.r)+','+Math.round(base.g)+','+Math.round(base.b)+'))';
    const d=$('.cp-sv .cp-dot',p); d.style.left=(st.s*100)+'%'; d.style.top=((1-st.v)*100)+'%'; d.style.background=toHex(c);
    const hd=$('.cp-hue .cp-dot',p); hd.style.left=(st.h/360*100)+'%'; hd.style.background=toHex(base);
    $('.cp-alpha i',p).style.background='linear-gradient(90deg,transparent,'+toHex(c)+')';
    $('.cp-alpha .cp-dot',p).style.left=(st.a*100)+'%';
    $('.cp-prev i',p).style.background=colorCss(Object.assign({a:st.a},c));
    const hi=$('.cp-hex',p); if(document.activeElement!==hi) hi.value=this.hex();
  },
  commit:function(){ this.draw(); if(this.st.fn) this.st.fn(this.hex()); },
  close:function(){
    if(!this.el||this.el.hidden) return;
    this.el.hidden=true;
    const v=this.hex();
    if(v&&v!==this.st.start){ this.recent=[v].concat(this.recent.filter(x=>x!==v)).slice(0,20); try{ localStorage.setItem('mm.recentColors',JSON.stringify(this.recent)); }catch(e){} }
    if(this.st.onClose) this.st.onClose();
  }
};
try{ Picker.recent=JSON.parse(localStorage.getItem('mm.recentColors')||'[]'); }catch(e){}

/* ============================================================
   RICH — 범위마다 색 · 글꼴 · 굵게 등을 따로 둔 글 (runs)
   run: {t:글, c:색, f:글꼴 키, b:굵게, i:기울임, u:밑줄, s:취소선, z:크기 %}
   글 칸은 contenteditable 하나 — 줄바꿈은 <br>, 꾸민 곳은 span(data-*). 링크로 받은 글도
   HTML 로 넣지 않고 늘 runs → textContent 로만 그린다.
   ============================================================ */
const RK=['c','f','b','i','u','s','z'];
function runsOf(x){ if(!x) return []; if(typeof x==='string') return x?[{t:x}]:[]; return Array.isArray(x)?x.filter(r=>r&&typeof r.t==='string'):[]; }
function runsText(runs){ return runsOf(runs).map(r=>r.t).join(''); }
function runSame(a,b){ return RK.every(k=>(a[k]||null)===(b[k]||null)); }
function runsNorm(runs){
  const out=[];
  runsOf(runs).forEach(function(r){
    if(!r.t) return;
    const n={t:String(r.t)}; RK.forEach(k=>{ if(r[k]!=null&&r[k]!==''&&r[k]!==false) n[k]=r[k]; });
    const l=out[out.length-1];
    if(l&&runSame(l,n)) l.t+=n.t; else out.push(n);
  });
  return out;
}
/* a~b 범위에 patch (값이 null 이면 그 꾸밈을 뺀다) */
function runsApply(runs,a,b,patch){
  const out=[]; let pos=0;
  runsOf(runs).forEach(function(r){
    const s=pos, e=pos+r.t.length; pos=e;
    const cut=[[s,Math.min(e,Math.max(s,a))],[Math.max(s,a),Math.min(e,b)],[Math.max(s,Math.min(e,b)),e]];
    cut.forEach(function(q,i){
      if(q[1]<=q[0]) return;
      const n=Object.assign({},r,{t:r.t.slice(q[0]-s,q[1]-s)});
      if(i===1) Object.keys(patch).forEach(k=>{ if(patch[k]==null||patch[k]===false||patch[k]==='') delete n[k]; else n[k]=patch[k]; });
      out.push(n);
    });
  });
  return runsNorm(out);
}
/* 범위 안 글자들이 모두 같은 꾸밈이면 그 값 */
function runsStyleAt(runs,a,b){
  const st={}; let first=true, pos=0;
  runsOf(runs).forEach(function(r){
    const s=pos, e=pos+r.t.length; pos=e;
    if(e<=a||s>=b) return;
    if(first){ RK.forEach(k=>{ st[k]=r[k]==null?null:r[k]; }); first=false; return; }
    RK.forEach(k=>{ if((st[k]||null)!==(r[k]||null)) st[k]=undefined; });
  });
  return st;
}
/* runs → 그리기 (글자색은 바깥에서 정한 색 위에 덮는다) */
function runsDom(runs,into){
  const L=runsOf(runs);
  L.forEach(function(r,ri){
    const styled=RK.some(k=>r[k]);
    let host=into;
    if(styled){
      host=el('span');
      if(r.c) host.style.color=r.c;
      if(r.f){ host.style.fontFamily=Fonts.stack(r.f); }
      if(r.b) host.style.fontWeight='800';
      if(r.i) host.style.fontStyle='italic';
      const dec=[r.u?'underline':'',r.s?'line-through':''].filter(Boolean).join(' ');
      if(dec){ host.style.textDecorationLine=dec; host.style.textDecorationThickness='.07em'; host.style.textUnderlineOffset='.12em'; }
      if(r.z) host.style.fontSize=(+r.z)+'%';
      RK.forEach(k=>{ if(r[k]) host.setAttribute('data-'+k,String(r[k])); });
      into.appendChild(host);
    }
    const parts=r.t.split('\n');
    parts.forEach(function(p,i){
      if(i) host.appendChild(el('br'));
      if(p) host.appendChild(document.createTextNode(p));
    });
  });
  /* 맨 끝 줄바꿈이 보이게 */
  if(L.length&&/\n$/.test(L[L.length-1].t)) into.appendChild(el('br'));
  return into;
}
function runsFonts(runs){ return runsOf(runs).map(r=>r.f).filter(Boolean); }

/* contenteditable → runs */
function domRuns(root){
  const out=[];
  (function walk(n,st){
    n.childNodes.forEach(function(c){
      if(c.nodeType===3){ if(c.nodeValue) out.push(Object.assign({t:c.nodeValue.replace(/ /g,' ').replace(/​/g,'')},st)); return; }
      if(c.nodeType!==1) return;
      const tag=c.tagName;
      if(tag==='BR'){ out.push(Object.assign({t:'\n'},st)); return; }
      const s2=Object.assign({},st);
      RK.forEach(k=>{ const v=c.getAttribute&&c.getAttribute('data-'+k); if(v!=null) s2[k]=k==='z'?+v:(k==='c'||k==='f')?v:true; });
      const block=/^(DIV|P|LI)$/.test(tag);
      if(block&&out.length&&!/\n$/.test(out[out.length-1].t)) out.push(Object.assign({t:'\n'},st));
      walk(c,s2);
    });
  })(root,{});
  const r=runsNorm(out);
  const l=r[r.length-1];
  if(l&&/\n$/.test(l.t)&&root.lastChild&&(root.lastChild.nodeName==='BR'||(root.lastChild.lastChild&&root.lastChild.lastChild.nodeName==='BR'))){ l.t=l.t.slice(0,-1); if(!l.t) r.pop(); }
  return r;
}
/* 글 칸 안 (노드, 자리) ↔ 글자 수 (줄바꿈 = 1) */
function richOffset(root,node,off){
  let n=0, done=false;
  (function walk(p){
    for(let i=0;i<p.childNodes.length&&!done;i++){
      const c=p.childNodes[i];
      if(p===node&&i===off){ done=true; return; }
      if(c===node&&c.nodeType===3){ n+=off; done=true; return; }
      if(c.nodeType===3) n+=c.nodeValue.length;
      else if(c.nodeName==='BR') n+=1;
      else walk(c);
    }
    if(p===node&&!done&&off>=p.childNodes.length){ done=true; }
  })(root);
  return n;
}
function richSelect(root,a,b){
  function at(x){
    let left=x, res=null;
    (function walk(p){
      for(let i=0;i<p.childNodes.length&&!res;i++){
        const c=p.childNodes[i];
        if(c.nodeType===3){ if(left<=c.nodeValue.length){ res=[c,left]; return; } left-=c.nodeValue.length; }
        else if(c.nodeName==='BR'){ if(left===0){ res=[p,i]; return; } left-=1; }
        else walk(c);
      }
    })(root);
    return res||[root,root.childNodes.length];
  }
  const A=at(a), B=at(b), sel=getSelection(), rg=document.createRange();
  try{ rg.setStart(A[0],A[1]); rg.setEnd(B[0],B[1]); sel.removeAllRanges(); sel.addRange(rg); }catch(e){}
}

/* ---------- 글 칸: 범위를 골라 꾸미는 contenteditable ----------
   o:{runs, ph, onInput(runs,live), base:{font,color}, rows} — 고르면 위에 꾸미기 막대(먼백업 효과 막대 모양) */
const Rich={
  field:function(o){
    const f=el('div','rich tx');
    f.contentEditable='true'; f.spellcheck=false; f.setAttribute('role','textbox'); f.setAttribute('aria-multiline','true');
    if(o.ph) f.setAttribute('data-ph',o.ph);
    if(o.rows) f.style.minHeight=(o.rows*1.6+1)+'em';
    let runs=runsNorm(o.runs);
    const paint=function(){ f.innerHTML=''; runsDom(runs,f); f.classList.toggle('empty',!runsText(runs)); };
    paint();
    const emit=debounce(function(){ o.onInput(runs,false); },350);
    on(f,'input',function(){ runs=domRuns(f); f.classList.toggle('empty',!runsText(runs)); o.onInput(runs,true); emit(); });
    on(f,'keydown',function(e){
      if(e.key==='Enter'&&!e.isComposing){
        e.preventDefault();
        if(!document.execCommand('insertLineBreak')) document.execCommand('insertHTML',false,'<br>');
      }
    });
    on(f,'paste',function(e){
      const t=(e.clipboardData&&e.clipboardData.getData('text/plain'))||''; e.preventDefault();
      if(t) document.execCommand('insertText',false,t.replace(/\r\n?/g,'\n'));
    });
    on(f,'blur',()=>{ emit.flush&&emit.flush(); });
    f._set=function(r){ runs=runsNorm(r); paint(); };
    f._apply=function(a,b,patch){ runs=runsApply(runs,a,b,patch); paint(); richSelect(f,a,b); o.onInput(runs,false); };
    f._runs=()=>runs;
    f._base=o.base||{};
    Rich.watch();
    return f;
  },
  /* 글 칸 안에서 글을 고르면 꾸미기 막대 */
  watched:false, bar:null, cur:null,
  watch:function(){
    if(this.watched) return; this.watched=true;
    const self=this;
    const check=debounce(function(){
      const sel=getSelection();
      if(!sel||!sel.rangeCount){ return; }
      const rg=sel.getRangeAt(0), host=rg.commonAncestorContainer.nodeType===1?rg.commonAncestorContainer:rg.commonAncestorContainer.parentNode;
      const f=host&&host.closest&&host.closest('.rich');
      if(!f||sel.isCollapsed){ if(self.bar&&!self.keep) self.hide(); return; }
      const a=richOffset(f,rg.startContainer,rg.startOffset), b=richOffset(f,rg.endContainer,rg.endOffset);
      if(b<=a){ if(self.bar&&!self.keep) self.hide(); return; }
      self.show(f,a,b,rg.getBoundingClientRect());
    },120);
    document.addEventListener('selectionchange',check);
    document.addEventListener('pointerdown',function(e){
      if(!self.bar) return;
      if(self.bar.contains(e.target)||e.target.closest('.cpick,.rich')) return;
      self.hide();
    },true);
  },
  hide:function(){ if(this.bar){ this.bar.remove(); this.bar=null; } this.cur=null; this.keep=false; },
  show:function(f,a,b,rect){
    const same=this.cur&&this.cur.f===f&&this.cur.a===a&&this.cur.b===b&&this.bar;
    if(same) return;
    this.hide();
    this.cur={f:f,a:a,b:b};
    const self=this, st=runsStyleAt(f._runs(),a,b);
    const bar=el('div','mkbar rich-bar'); this.bar=bar;
    on(bar,'mousedown',e=>{ if(!e.target.closest('select')) e.preventDefault(); });
    const apply=function(p){ const c=self.cur; if(!c) return; self.keep=true; c.f._apply(c.a,c.b,p); setTimeout(()=>{ self.keep=false; },200); };
    const tg=function(k,html,title){
      const x=el('button','tx fx'+(st[k]?' on':''),html); x.title=title; x.setAttribute('aria-label',title); x.setAttribute('aria-pressed',!!st[k]);
      on(x,'click',()=>{ st[k]=!st[k]; x.classList.toggle('on',!!st[k]); apply({[k]:st[k]?true:null}); });
      bar.appendChild(x);
    };
    tg('b','<b>B</b>','굵게'); tg('i','<i>I</i>','기울임'); tg('s','<s>S</s>','취소선'); tg('u','<u>U</u>','밑줄');
    /* 글자색 */
    const cb=el('button','tx fx col','<i></i><span>글자색</span>'); cb.title='고른 글자 색 바꾸기'; const cw=$('i',cb);
    const paintC=()=>{ cw.style.background=st.c||'transparent'; cw.classList.toggle('none',!st.c); };
    paintC();
    on(cb,'click',()=>{
      const v0=st.c||f._base.color||'#e5484d';
      self.keep=true;
      Picker.open({value:v0,anchor:cb,onInput:v=>{ st.c=v; paintC(); const c=self.cur; if(c){ c.f._apply(c.a,c.b,{c:v}); } },onClose:()=>{ self.keep=false; }});
    });
    bar.appendChild(cb);
    /* 글꼴 */
    const fs=UI.select([{v:'',l:'글꼴 그대로'}].concat(Fonts.options()),st.f||'',v=>apply({f:v||null}));
    fs.classList.add('rich-font'); fs.title='고른 글자 글꼴';
    on(fs,'focus',()=>{ self.keep=true; }); on(fs,'blur',()=>{ setTimeout(()=>{ self.keep=false; },150); });
    bar.appendChild(fs);
    /* 크기 */
    const z=+st.z||100;
    const zm=el('button','tx fx',gico('minus','−')); zm.title='고른 글자 작게';
    const zv=el('span','rich-z',z+'%');
    const zp=el('button','tx fx',gico('plus','+')); zp.title='고른 글자 크게';
    const setZ=v=>{ v=clamp(Math.round(v/10)*10,40,300); st.z=v; zv.textContent=v+'%'; apply({z:v===100?null:v}); };
    on(zm,'click',()=>setZ((+st.z||100)-10)); on(zp,'click',()=>setZ((+st.z||100)+10));
    bar.appendChild(zm); bar.appendChild(zv); bar.appendChild(zp);
    const cx=el('button','tx fx cx','꾸밈 빼기'); cx.title='고른 글자의 색 · 글꼴 · 굵게 등을 모두 빼기';
    on(cx,'click',()=>{ const p={}; RK.forEach(k=>{ p[k]=null; }); apply(p); self.hide(); });
    bar.appendChild(cx);
    document.body.appendChild(bar);
    const bw=bar.offsetWidth, bh=bar.offsetHeight, gap=IS_TOUCH?30:10;
    let y=IS_TOUCH?rect.bottom+gap:rect.top-bh-gap;
    if(y<8) y=rect.bottom+gap; if(y+bh>innerHeight-8) y=Math.max(8,rect.top-bh-gap);
    bar.style.left=clamp(rect.left+rect.width/2-bw/2,8,Math.max(8,innerWidth-bw-8))+'px'; bar.style.top=clamp(y,8,Math.max(8,innerHeight-bh-8))+'px';
  }
};

/* ============================================================
   UI 부품 — 모달 · 슬라이더 · 토글 · 색 칸 · 폼 · 자르기 · 사진 고르기
   ============================================================ */
const Modal={
  stack:[],
  open:function(o){
    const m=el('div','modal'+(o.cls?' '+o.cls:''));
    const card=el('div','modal-card');
    const h=el('div','modal-h'); h.appendChild(el('h3',null,esc(o.title||'')));
    const x=el('button','x',gico('x','✕')); x.setAttribute('aria-label','닫기'); h.appendChild(x);
    const b=el('div','modal-b'); if(typeof o.body==='string') b.innerHTML=o.body; else if(o.body) b.appendChild(o.body);
    card.appendChild(h); card.appendChild(b);
    let f=null;
    if(o.buttons&&o.buttons.length){
      f=el('div','modal-f');
      o.buttons.forEach(function(bt){
        const btn=el('button','btn '+(bt.pri?'primary':bt.danger?'danger':'ghost'),esc(bt.t));
        on(btn,'click',function(){ const r=bt.fn?bt.fn():undefined; if(r!==false) close(bt.v); });
        f.appendChild(btn);
      });
      card.appendChild(f);
    }
    m.appendChild(card);
    $('#modals').appendChild(m);
    let downOnBack=false;
    on(m,'pointerdown',e=>{ downOnBack=e.target===m; });
    on(m,'click',e=>{ if(e.target===m&&downOnBack&&!o.sticky) close(); });
    on(x,'click',()=>close());
    const self=this;
    function close(v){ if(!m.parentNode) return; m.remove(); self.stack=self.stack.filter(s=>s!==api); if(o.onClose) o.onClose(v); }
    const api={el:m,body:b,foot:f,close:close};
    this.stack.push(api);
    return api;
  },
  /* 두세 갈래 고르기 — 기본 confirm 대신 */
  choice:function(title,desc,opts){
    return new Promise(function(res){
      const body=el('div');
      if(desc) body.appendChild(el('p','hint',desc)).style.marginBottom='10px';
      const box=el('div','choice');
      let done=false;
      const m=Modal.open({title:title,body:body,cls:'small',onClose:()=>{ if(!done) res(null); }});
      opts.forEach(function(o){
        const b=el('button'); b.innerHTML='<b>'+esc(o.t)+'</b>'+(o.d?'<span>'+esc(o.d)+'</span>':'');
        on(b,'click',()=>{ done=true; m.close(); res(o.v); });
        box.appendChild(b);
      });
      body.appendChild(box);
    });
  },
  confirm:function(title,text,ok){
    return this.choice(title,text,[{t:ok||'확인',v:true},{t:'취소',v:false}]).then(v=>!!v);
  },
  prompt:function(title,value,ph){
    return new Promise(function(res){
      const i=el('input','tx'); i.value=value||''; i.placeholder=ph||'';
      let ok=false;
      const m=Modal.open({title:title,body:i,cls:'small',buttons:[{t:'취소'},{t:'확인',pri:true,fn:()=>{ ok=true; }}],onClose:()=>res(ok?i.value.trim():null)});
      on(i,'keydown',e=>{ if(e.key==='Enter'){ ok=true; m.close(); } });
      setTimeout(()=>{ i.focus(); i.select(); },30);
    });
  }
};

/* 꾸미기 세부 요소 그림표 — 이름(라벨)의 낱말로 고른다(앞의 것이 먼저). 꾸미기 탭에서만 보인다 */
const FLD_ICO=[
  [/글꼴/,'<path d="M3.5 19 8.5 5h1l5 14M5.5 14h7"/><path d="M16 11.5c.9-1.2 4.4-1.2 4.4 1.3V19M20.4 15.4c-2.8-.3-4.9.3-4.9 1.9 0 1.6 2.6 2 4.9.3"/>'],
  [/행간|줄 간격|줄 사이/,'<path d="M10 6h10M10 12h10M10 18h10"/><path d="M5 4v16M3 6.5 5 4l2 2.5M3 17.5 5 20l2-2.5"/>'],
  [/자간|글자 사이/,'<path d="M9 5v14M15 5v14"/><path d="M2.5 12h4M17.5 12h4M4.5 10l-2 2 2 2M19.5 10l2 2-2 2"/>'],
  [/문단 (간격|사이)|문단 띄우기|사이 간격|간격/,'<path d="M4 4.5h16M4 8.5h11M4 15.5h16M4 19.5h11"/><path d="M19 10.5v3"/>'],
  [/들여쓰기|내어쓰기/,'<path d="M4 5h16M11 10h9M11 14h9M4 19h16M4 9.5l3.5 2.5L4 14.5"/>'],
  [/정렬|맞춤/,'<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>'],
  [/굵기|굵게/,'<path d="M7 4.5h6a3.6 3.6 0 0 1 0 7.2H7zM7 11.7h7a3.7 3.7 0 0 1 0 7.5H7z"/>'],
  [/기울임/,'<path d="M10 5h8M6 19h8M14 5l-4 14"/>'],
  [/밑줄/,'<path d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14"/>'],
  [/취소선/,'<path d="M4 12h16M16.5 7.5C15.7 6 14.1 5 12 5 9.4 5 7.5 6.4 7.5 8.4M7.5 16.5c.8 1.6 2.6 2.5 4.7 2.5 2.7 0 4.5-1.4 4.5-3.5"/>'],
  [/크기|글자$/,'<path d="M3 18 8 5.5h1L14 18M5 13.5h7"/><path d="M15.5 18l3-8h1l3 8M16.6 15.4h4.8"/>'],
  [/진하기|투명|불투명|흐리기/,'<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>'],
  [/흐림|번짐/,'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.5" stroke-dasharray="2 2.4"/><circle cx="12" cy="12" r="9.5" stroke-dasharray="1.5 3"/>'],
  [/밝기/,'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>'],
  [/대비/,'<circle cx="12" cy="12" r="8.2"/><path d="M12 3.8a8.2 8.2 0 0 1 0 16.4z" fill="currentColor"/>'],
  [/그라데이션|번지게/,'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 9h16M4 13.5h16M4 17.5h16" stroke-dasharray="2 2"/>'],
  [/둥글기|모서리|둥근/,'<path d="M4 20v-8a8 8 0 0 1 8-8h8"/>'],
  [/그림자/,'<rect x="4" y="4" width="12.5" height="12.5" rx="2"/><path d="M20 8.5V20H8.5"/>'],
  [/테두리|선 두께|선 색|외곽선/,'<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="7.5" y="7.5" width="9" height="9" rx="1" stroke-dasharray="2 2"/>'],
  [/여백|안쪽|가장자리|둘레/,'<rect x="3" y="3" width="18" height="18" rx="2"/><rect x="8" y="8" width="8" height="8" rx="1"/>'],
  [/폭|너비|가로/,'<path d="M4 12h16M7 9l-3 3 3 3M17 9l3 3-3 3M3 5v14M21 5v14"/>'],
  [/높이|세로/,'<path d="M12 4v16M9 7l3-3 3 3M9 17l3 3 3-3M5 3h14M5 21h14"/>'],
  [/각도|회전|기울기/,'<path d="M4 20h16M4 20 15 7"/><path d="M10.5 20a6.5 6.5 0 0 0-2-4.6"/>'],
  [/자리|위치/,'<path d="M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>'],
  [/말풍선|꼬리/,'<path d="M4.5 5.5h15v10.5H10l-5.5 4z"/>'],
  [/따옴표|대사/,'<path d="M6 17c-1.2-3.6 0-8 4-10M14 17c-1.2-3.6 0-8 4-10"/>'],
  [/지문|속마음/,'<path d="M12 5v14M6 8.5l12 7M18 8.5l-12 7"/>'],
  [/프로필|프사|이름|화자|사람/,'<circle cx="12" cy="8.5" r="3.6"/><path d="M5 20a7 7 0 0 1 14 0"/>'],
  [/서명|제작자/,'<path d="M3 17c2.5 0 3.5-9 6-9s-1 10 2 10 3-5 5-5 2 3 5 3"/>'],
  [/제목/,'<path d="M5 5h14M12 5v14M9 19h6"/>'],
  [/오버레이|덮개/,'<rect x="3" y="3" width="13" height="13" rx="2"/><rect x="8" y="8" width="13" height="13" rx="2" fill="currentColor" fill-opacity=".25"/>'],
  [/사진|그림/,'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M3 17l5-4 4 3 3-2 6 4"/>'],
  [/무늬/,'<circle cx="7" cy="7" r="1.6"/><circle cx="17" cy="7" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="7" cy="17" r="1.6"/><circle cx="17" cy="17" r="1.6"/>'],
  [/바탕|배경|종류/,'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 15l5-4 4 3 3-2 6 4"/>'],
  [/시계|시각|날짜|시간/,'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'],
  [/색/,'<path d="M12 3.5c3 3.6 6 6.9 6 10.2a6 6 0 0 1-12 0c0-3.3 3-6.6 6-10.2z"/>'],
  [/켜기|넣기|보이기|쓰기$/,'<rect x="3" y="7" width="18" height="10" rx="5"/><circle cx="16" cy="12" r="3"/>']
];
function fldIco(label){ const s=String(label||''); for(let i=0;i<FLD_ICO.length;i++) if(FLD_ICO[i][0].test(s)) return FLD_ICO[i][1]; return ''; }
const UI={
  fld:function(label,ctrl,o){
    o=o||{};
    const f=el('div','fld'+(o.stack?' stack':''));
    if(label!=null){ const l=el('span','lb'); l.textContent=label; const ic=fldIco(label); if(ic) l.insertAdjacentHTML('afterbegin','<i class="fi" aria-hidden="true"><svg viewBox="0 0 24 24">'+ic+'</svg></i>'); f.appendChild(l); }
    const v=el('div','v'); if(ctrl) v.appendChild(ctrl); f.appendChild(v);
    if(o.hint){ const h=el('div','hint',o.hint); h.style.cssText='flex-basis:100%;margin-top:2px'; f.style.flexWrap='wrap'; f.appendChild(h); }
    return f;
  },
  /* 슬라이더: 터치에서는 손잡이를 잡아야만 움직인다 (트랙 톡 = 무시, 세로로 쓸면 스크롤) */
  slider:function(o){
    const min=+o.min,max=+o.max,step=+o.step||1;
    const w=el('div','sld');
    const dec=el('button','step',gico('minus','−')), inc=el('button','step',gico('plus','+'));
    const tr=el('div','sld-track'), fill=el('div','sld-fill'), th=el('div','sld-thumb');
    tr.appendChild(fill); tr.appendChild(th);
    const num=el('input','num'); num.type='text'; num.inputMode='decimal';
    let val=+o.value;
    const dec_=String(step).indexOf('.')>=0?String(step).split('.')[1].length:0;
    function fmt(v){ return dec_?(+v).toFixed(dec_):String(Math.round(v)); }
    function pos(v){ const t=clamp((v-min)/(max-min),0,1)*100; th.style.left=t+'%'; fill.style.width=t+'%'; }
    function setV(v,fire,done){
      v=clamp(Math.round(v/step)*step,min,max); v=+v.toFixed(dec_+1);
      val=v; pos(v); if(document.activeElement!==num) num.value=fmt(v);
      if(fire&&o.onInput) o.onInput(v);
      if(done&&o.onChange) o.onChange(v);
    }
    let drag=null;
    on(th,'pointerdown',function(e){ e.preventDefault(); e.stopPropagation(); th.setPointerCapture(e.pointerId); drag={x:e.clientX,v:val,started:e.pointerType==='mouse'}; w.classList.add('drag'); });
    on(th,'pointermove',function(e){
      if(!drag||!th.hasPointerCapture(e.pointerId)) return;
      if(!drag.started){ if(Math.abs(e.clientX-drag.x)<3) return; drag.started=true; }
      const r=tr.getBoundingClientRect();
      setV(drag.v+(e.clientX-drag.x)/r.width*(max-min),true);
    });
    function end(){ if(!drag) return; drag=null; w.classList.remove('drag'); setV(val,false,true); }
    on(th,'pointerup',end); on(th,'pointercancel',end);
    on(tr,'pointerdown',function(e){
      if(e.target===th||e.pointerType!=='mouse') return;     /* 손가락으로 트랙을 톡 — 무시 */
      const r=tr.getBoundingClientRect(); setV(min+(e.clientX-r.left)/r.width*(max-min),true,true);
    });
    on(num,'change',function(){ const v=parseFloat(num.value); if(isFinite(v)) setV(v,true,true); else num.value=fmt(val); });
    on(num,'keydown',function(e){
      if(e.key==='ArrowUp'||e.key==='ArrowDown'){ e.preventDefault(); setV(val+(e.key==='ArrowUp'?1:-1)*step*(e.shiftKey?10:1),true,true); }
      if(e.key==='Enter') num.blur();
    });
    on(dec,'click',()=>setV(val-step,true,true)); on(inc,'click',()=>setV(val+step,true,true));
    w.appendChild(tr); if(!o.noSteps) w.appendChild(dec); w.appendChild(num); if(!o.noSteps) w.appendChild(inc);
    if(o.unit) w.appendChild(el('span','sld-u',esc(o.unit)));
    /* 두 번 누르면(톡톡 · 더블클릭) 기본으로: o.onReset() → o.def → 이 슬라이더가 바꾸는 테마 값을 지워 테마 기본으로 */
    const reset=function(){
      drag=null; w.classList.remove('drag');   /* 엄지를 놓을 때 다시 값을 넣지 않게 */
      if(o.onReset){ const nv=o.onReset(); if(nv!=null&&isFinite(nv)) setV(+nv,false); return; }
      if(o.def!=null){ setV(+(typeof o.def==='function'?o.def():o.def),true,true); return; }
      if(typeof Themes==='undefined') return;
      const got=[]; UI._cap=got;
      try{ if(o.onInput) o.onInput(val); if(!got.length&&o.onChange) o.onChange(val); }catch(e){}
      UI._cap=null;
      if(!got.length) return;
      got.forEach(g=>Themes.setOv(g[0],g[1],undefined));
      try{ Hist.commit(); }catch(e){}
      const nv=typeof TH==='function'?+getPath(TH(),got[0][1]):NaN;
      if(got.length===1&&isFinite(nv)) setV(nv,false);
      scheduleRender();
      setTimeout(function(){ try{ refreshOvNote(); if(S.ui.tab==='style') paneStyle(); else stySums(); if(S.ui.bgOpen) bgBar(); }catch(e){} },0);
      toast('기본값으로 되돌렸습니다');
    };
    let tap0=null, lastTap=0;
    tr.addEventListener('pointerdown',function(e){ tap0={x:e.clientX,y:e.clientY,t:Date.now()}; },true);
    tr.addEventListener('pointerup',function(e){
      if(!tap0) return; const q=tap0; tap0=null;
      if(Math.abs(e.clientX-q.x)>6||Math.abs(e.clientY-q.y)>6||Date.now()-q.t>350){ lastTap=0; return; }
      const now=Date.now();
      if(now-lastTap<380){ lastTap=0; reset(); } else lastTap=now;
    },true);
    w.title=w.title||'두 번 누르면 기본값';
    setV(val,false);
    w.set=v=>setV(v,false);
    return w;
  },
  num:function(o){
    const i=el('input','num'); i.type='text'; i.inputMode='decimal'; i.value=o.value;
    on(i,'change',function(){ const v=parseFloat(i.value); if(isFinite(v)) o.onChange(clamp(v,o.min==null?-1e9:o.min,o.max==null?1e9:o.max)); });
    on(i,'keydown',function(e){ if(e.key==='ArrowUp'||e.key==='ArrowDown'){ e.preventDefault(); const v=(parseFloat(i.value)||0)+(e.key==='ArrowUp'?1:-1)*(o.step||1)*(e.shiftKey?10:1); i.value=v; o.onChange(v); } if(e.key==='Enter') i.blur(); });
    return i;
  },
  toggle:function(val,fn){
    const t=el('button','tgl'+(val?' on':''),'<i></i>'); t.setAttribute('role','switch'); t.setAttribute('aria-checked',!!val);
    on(t,'click',function(){ val=!val; t.classList.toggle('on',val); t.setAttribute('aria-checked',val); fn(val); });
    return t;
  },
  seg:function(opts,val,fn,wide){
    const s=el('div','seg'+(wide?' wide':''));
    opts.forEach(function(o){
      const b=el('button',String(o[0])===String(val)?'on':'',o[2]?ico(o[2]):esc(o[1]));
      if(o[2]) b.title=o[1];
      on(b,'click',function(){ $$('button',s).forEach(x=>x.classList.remove('on')); b.classList.add('on'); fn(o[0]); });
      s.appendChild(b);
    });
    return s;
  },
  color:function(val,fn,o){
    o=o||{};
    const w=el('div','colf');
    const dot=el('button','ccz','<i></i>'); dot.setAttribute('aria-label','색 고르기');
    const hex=el('input','hex'); hex.spellcheck=false; hex.maxLength=9; if(o.ph) hex.placeholder=o.ph;   /* 비우면 자동 */
    function show(v){ $('i',dot).style.background=v||'transparent'; if(document.activeElement!==hex) hex.value=v||''; }
    show(val);
    on(dot,'click',function(){ Picker.open({value:val||'#000000',alpha:o.alpha,anchor:dot,extra:o.extra?o.extra():[],onInput:function(v){ val=v; show(v); fn(v); }}); });
    on(hex,'change',function(){ if(!hex.value.trim()&&o.allowEmpty){ val=''; show(''); fn(''); return; } const c=parseColor(hex.value); val=toHex(c,o.alpha); show(val); fn(val); });
    w.appendChild(dot); w.appendChild(hex);
    return w;
  },
  select:function(opts,val,fn){
    const s=el('select','tx');
    const grps={};   /* 같은 분류는 한 묶음에 */
    opts.forEach(function(o){
      let grp=null;
      if(o.g){ grp=grps[o.g]; if(!grp){ grp=grps[o.g]=el('optgroup'); grp.label=o.g; s.appendChild(grp); } }
      const op=el('option'); op.value=o.v; op.textContent=o.l; (grp||s).appendChild(op);
    });
    s.value=val;
    on(s,'change',()=>fn(s.value));
    return s;
  },
  text:function(val,fn,o){
    o=o||{};
    const i=el(o.area?'textarea':'input','tx'); i.value=val||''; if(o.ph) i.placeholder=o.ph; if(o.rows) i.rows=o.rows;
    i.spellcheck=false;
    on(i,o.live?'input':'change',()=>fn(i.value));
    return i;
  },
  /* 포토샵식 그라데이션 편집: 막대를 누르면 중간색 추가 · 멈춤을 끌어 옮김 · 아래로 끌거나 삭제로 빼기 */
  gradient:function(g0,fn){
    const g=clone(g0)||{};
    g.stops=gradStops(g).map(s=>({c:s.c,p:s.p}));
    let sel=0;
    const w=el('div','gedit');
    const bar=el('div','g-bar'), fill=el('i'); bar.appendChild(fill);
    const track=el('div','g-track');
    const row=el('div','g-row');
    w.appendChild(bar); w.appendChild(track); w.appendChild(row);
    w.appendChild(el('div','hint','막대를 누르면 그 자리에 중간색이 생깁니다. 색 점을 끌어 옮기고, 아래로 끌어내면 빠집니다.'));
    function sorted(){ return g.stops.slice().sort((a,b)=>a.p-b.p); }
    function emit(live){ g.a=sorted()[0].c; g.b=sorted()[sorted().length-1].c; g.mid=''; fn(clone(g),live); }
    function colorAt(p){
      const s=sorted();
      if(p<=s[0].p) return s[0].c; if(p>=s[s.length-1].p) return s[s.length-1].c;
      for(let i=0;i<s.length-1;i++){ if(p>=s[i].p&&p<=s[i+1].p){ const t=(p-s[i].p)/Math.max(.001,s[i+1].p-s[i].p); const A=parseColor(s[i].c),B=parseColor(s[i+1].c);
        return toHex({r:A.r+(B.r-A.r)*t,g:A.g+(B.g-A.g)*t,b:A.b+(B.b-A.b)*t,a:A.a+(B.a-A.a)*t},true); } }
      return s[0].c;
    }
    function paintBar(){ fill.style.background='linear-gradient(90deg,'+sorted().map(s=>colorCss(parseColor(s.c))+' '+s.p+'%').join(',')+')'; }
    function paintStops(){
      track.innerHTML='';
      g.stops.forEach(function(s,i){
        const m=el('button','g-stop'+(i===sel?' on':''),'<i></i>'); m.style.left=s.p+'%'; $('i',m).style.background=colorCss(parseColor(s.c));
        m.setAttribute('aria-label','색 멈춤 '+(i+1));
        let d=null;
        on(m,'pointerdown',function(e){ e.preventDefault(); e.stopPropagation(); m.setPointerCapture(e.pointerId); if(sel!==i){ sel=i; paintStops(); paintRow(); } d={y:e.clientY,out:false}; });
        on(m,'pointermove',function(e){
          if(!d||!m.hasPointerCapture(e.pointerId)) return;
          const r=track.getBoundingClientRect();
          s.p=round(clamp((e.clientX-r.left)/r.width*100,0,100),1); m.style.left=s.p+'%';
          d.out=g.stops.length>2&&(e.clientY-d.y)>34; m.style.opacity=d.out?.3:1;
          paintBar(); emit(true);
        });
        const up=function(){ if(!d) return; if(d.out){ g.stops.splice(i,1); sel=0; } d=null; paintStops(); paintRow(); emit(false); };
        on(m,'pointerup',up); on(m,'pointercancel',up);
        track.appendChild(m);
      });
    }
    function paintRow(){
      row.innerHTML='';
      const s=g.stops[sel]; if(!s) return;
      row.appendChild(UI.color(s.c,function(v){ s.c=v; paintBar(); const mi=$$('.g-stop i',track)[sel]; if(mi) mi.style.background=colorCss(parseColor(v)); emit(true); },{alpha:true}));
      const pos=UI.num({value:s.p,min:0,max:100,onChange:function(v){ s.p=v; paintBar(); paintStops(); emit(false); }}); row.appendChild(pos); row.appendChild(el('span','sld-u','%'));
      const del=UI.btn('삭제',function(){ if(g.stops.length<=2){ toast('색은 두 개 이상 있어야 합니다','warn'); return; } g.stops.splice(sel,1); sel=0; paintAll(); emit(false); },'ghost sm');
      const rev=UI.btn('⇄ 뒤집기',function(){ g.stops.forEach(x=>{ x.p=round(100-x.p,1); }); paintAll(); emit(false); },'ghost sm');
      row.appendChild(el('span','sp')); row.appendChild(rev); row.appendChild(del);
    }
    function paintAll(){ paintBar(); paintStops(); paintRow(); }
    function addAt(e){
      const r=bar.getBoundingClientRect(), p=round(clamp((e.clientX-r.left)/r.width*100,0,100),1);
      g.stops.push({c:colorAt(p),p:p}); sel=g.stops.length-1; paintAll(); emit(false);
    }
    on(bar,'click',addAt);
    on(track,'click',e=>{ if(e.target===track) addAt(e); });
    paintAll();
    return w;
  },
  btn:function(label,fn,cls){ const b=el('button','btn '+(cls||'ghost'),label); on(b,'click',fn); return b; },
  grp:function(title,o){
    o=o||{};
    const g=el('section','grp'+(o.fold?' fold':'')+(o.open?' open':''));
    const t=el('h3','grp-t'); t.innerHTML=title; g.appendChild(t);
    if(o.help) t.appendChild(UI.help(o.help));
    const b=el('div','grp-b'); g.appendChild(b);
    if(o.fold){
      const key='mm.fold.'+(o.key||title);
      try{ if(localStorage.getItem(key)==='1') g.classList.add('open'); if(localStorage.getItem(key)==='0') g.classList.remove('open'); }catch(e){}
      on(t,'click',e=>{ if(e.target.closest('button,input,select')) return; g.classList.toggle('open'); try{ localStorage.setItem(key,g.classList.contains('open')?'1':'0'); }catch(e2){} });
    }
    g.body=b;
    return g;
  },
  /* 도움말: ? 단추를 누르면 설명이 뜬다 (밖을 누르면 닫힘) */
  help:function(html,label){
    const b=el('button','qh'+(label?' lbl':''),'<span class="q">?</span>'+(label?'<span>'+esc(label)+'</span>':''));
    b.type='button'; b.setAttribute('aria-label','도움말');
    on(b,'pointerdown',e=>e.stopPropagation());
    on(b,'click',function(e){
      e.stopPropagation(); e.preventDefault();
      const old=$('.pop-help'); if(old){ const same=old._a===b; old.remove(); if(same) return; }
      const p=el('div','pop-al pop-help',html); p._a=b;
      document.body.appendChild(p);
      const r=b.getBoundingClientRect();
      p.style.left=clamp(r.left+r.width/2-p.offsetWidth/2,8,innerWidth-p.offsetWidth-8)+'px';
      let top=r.bottom+6; if(top+p.offsetHeight>innerHeight-8) top=Math.max(8,r.top-p.offsetHeight-6);
      p.style.top=top+'px';
      const close=function(ev){ if(!p.isConnected||(!p.contains(ev.target)&&ev.target!==b&&!b.contains(ev.target))){ p.remove(); document.removeEventListener('pointerdown',close,true); } };
      setTimeout(()=>document.addEventListener('pointerdown',close,true),0);
    });
    return b;
  },
  /* 스키마 → 폼. f:{p,l,t,min,max,step,u,opts,if,hint,alpha} */
  form:function(fields,get,set,into){
    const rows=[];
    fields.forEach(function(f){
      if(f.t==='h'){ const h=el('div','cp-lbl',esc(f.l)); h.style.margin='12px 0 4px'; into.appendChild(h); rows.push({f:f,n:h}); return; }
      if(f.t==='note'){ const h=el('div','qh-row'); h.appendChild(UI.help(f.l,'도움말')); into.appendChild(h); rows.push({f:f,n:h}); return; }
      const v=get(f.p);
      let c;
      const done=x=>{ set(f.p,x); refresh(); };
      switch(f.t){
        case 'slider': c=UI.slider({min:f.min,max:f.max,step:f.step,value:v==null||v===''||v===0&&f.def!=null?(f.def!=null?(typeof f.def==='function'?f.def(get):f.def):f.min):v,unit:f.u,onInput:x=>set(f.p,x,true),onChange:done}); break;
        case 'num': c=UI.num({value:v,min:f.min,max:f.max,step:f.step,onChange:done}); break;
        case 'color': c=UI.color(v,x=>set(f.p,x,true),{alpha:f.alpha,allowEmpty:f.empty,extra:f.extra,ph:f.emptyLabel}); break;
        case 'toggle': c=UI.toggle(!!v,done); break;
        case 'seg': c=UI.seg(f.opts,v,done,f.wide); break;
        case 'select': c=UI.select(f.opts.map?f.opts.map(o=>Array.isArray(o)?{v:o[0],l:o[1]}:o):f.opts,v,done); break;
        case 'font': c=UI.select([{v:'',l:f.inherit||'본문과 같게'}].filter(()=>!!f.inherit).concat(Fonts.options()),v||'',done); break;
        case 'text': c=UI.text(v,done,{ph:f.ph}); break;
        case 'area': c=UI.text(v,done,{area:true,rows:f.rows||3,ph:f.ph}); break;
        case 'grad': c=UI.gradient(v,(x,live)=>live?set(f.p,x,true):done(x)); break;
      }
      const row=UI.fld(f.l,c,{stack:f.stack||f.t==='area'||f.t==='grad'||f.t==='text'&&f.stack,hint:f.hint});
      into.appendChild(row); rows.push({f:f,n:row});
    });
    function refresh(){ rows.forEach(r=>{ if(r.f.if) r.n.hidden=!r.f.if(get); }); }
    refresh();
    return refresh;
  }
};

/* ---------- 자르기 ---------- */
const Crop={
  /* src: dataURL. o:{aspect:null|n, title, maxSide, start, guide} -> Promise<{data,w,h,crop}|null>
     start: 지난번 자르기(crop) — {a: 90° 돌린 횟수, f: 뒤집기, x,y,w,h: 돌리고 뒤집은 사진에서의 비율}. 주면 그 배치에서 시작한다
     guide: 'circle' | 'round' — 프사가 동그라미(둥근 네모)면 보이는 자리를 흰 점선으로, 그 밖 모서리는 옅게 가린다 */
  open:function(src,o){
    o=o||{};
    return loadImage(src).then(im=>new Promise(function(res){
      let base=toCanvas(im,o.maxIn||4000);
      const alpha=hasAlpha(base);
      const wrap=el('div');
      const st=el('div','crop-stage'); const cv=el('canvas'); st.appendChild(cv); wrap.appendChild(st);
      const tools=el('div','crop-tools');
      const ratios=[['free','자유'],['1','1:1'],['0.8','4:5'],['0.75','3:4'],['0.6667','2:3'],['1.7778','16:9'],['orig','원본']];
      if(o.aspect&&!ratios.some(r=>Math.abs(+r[0]-o.aspect)<.01)) ratios.unshift([String(o.aspect),'맞춤']);
      let asp=o.aspect||null;
      const seg=UI.seg(ratios,o.aspect?String(ratios.find(r=>Math.abs(+r[0]-o.aspect)<.01)[0]):'free',function(v){
        asp=v==='free'?null:v==='orig'?base.width/base.height:+v; fitRect(); draw();
      });
      tools.appendChild(seg);
      const row2=el('div','crop-tools');
      row2.appendChild(UI.btn('⟲ 90°',()=>rotate(-1),'ghost sm'));
      row2.appendChild(UI.btn('⟳ 90°',()=>rotate(1),'ghost sm'));
      row2.appendChild(UI.btn('↔ 뒤집기',()=>flip(),'ghost sm'));
      if(alpha) row2.appendChild(UI.btn('투명 여백 떼기',()=>trimAlpha(),'ghost sm'));
      row2.appendChild(UI.btn('전체',()=>{ rect={x:0,y:0,w:base.width,h:base.height}; if(asp) fitRect(); draw(); },'ghost sm'));
      wrap.appendChild(tools); wrap.appendChild(row2);
      /* 프사: 크기(원본 픽셀 대비 확대율 — 100% = 사진 1픽셀이 프사 1픽셀) · 가로 · 세로 위치(50 = 가운데) */
      let sl=null;
      if(o.prof){
        const box=el('div','crop-sl'), REF=o.maxSide||512;
        const row=function(label,o2){ const r=el('div','crop-sl-r'); r.appendChild(el('span','lbl',label)); const s=UI.slider(o2); r.appendChild(s); box.appendChild(r); return s; };
        sl={
          z:row('크기',{min:5,max:800,step:1,unit:'%',value:100,def:100,onInput:v=>{ const f=REF*100/v/Math.max(rect.w,rect.h); let nw=rect.w*f, nh=rect.h*f;
            const mw=bx1()-bx0(), mh=by1()-by0(), g=Math.min(1,mw/nw,mh/nh); nw*=g; nh*=g;
            const cx=rect.x+rect.w/2, cy=rect.y+rect.h/2; rect={x:clamp(cx-nw/2,bx0(),bx1()-nw),y:clamp(cy-nh/2,by0(),by1()-nh),w:nw,h:nh}; seeAll(); draw(); }}),
          x:row('가로 위치',{min:-50,max:150,step:1,value:50,def:50,onInput:v=>{ rect.x=clamp(base.width/2-v/100*rect.w,bx0(),bx1()-rect.w); seeAll(); draw(); }}),
          y:row('세로 위치',{min:-50,max:150,step:1,value:50,def:50,onInput:v=>{ rect.y=clamp(base.height/2-v/100*rect.h,by0(),by1()-rect.h); seeAll(); draw(); }})
        };
        wrap.appendChild(box);
      }
      /* 슬라이더로 틀이 화면 밖으로 나가면 사진 · 틀이 다 보이게 물러선다 */
      function seeAll(){ const a=toS(rect.x,rect.y); if(a[0]>=4&&a[1]>=4&&a[0]+rect.w*view.k<=W-4&&a[1]+rect.h*view.k<=H-4) return;
        const x0=Math.min(0,rect.x), y0=Math.min(0,rect.y), x1=Math.max(base.width,rect.x+rect.w), y1=Math.max(base.height,rect.y+rect.h);
        const k=Math.min((W-40)/(x1-x0),(H-40)/(y1-y0)); view={k:k,x:W/2-(x0+x1)/2*k,y:H/2-(y0+y1)/2*k}; }
      function slSync(){ if(!sl) return; const REF=o.maxSide||512; sl.z.set(REF*100/Math.max(rect.w,rect.h)); sl.x.set((base.width/2-rect.x)/rect.w*100); sl.y.set((base.height/2-rect.y)/rect.h*100); }
      wrap.appendChild(el('div','crop-hint','틀 안을 끌면 옮기고, 모서리를 끌면 크기를 바꿉니다. 틀 밖을 끌면 사진이 움직이고, 휠 · 두 손가락으로 확대합니다.'+(alpha?' 투명 배경 사진은 틀을 사진 밖으로 넓혀 그림을 작게 담을 수 있어요.':'')));
      let done=false;
      const m=Modal.open({title:o.title||'사진 자르기',body:wrap,sticky:true,buttons:[{t:'취소'},{t:'이대로 쓰기',pri:true,fn:()=>{ done=true; finish(); }}],onClose:()=>{ if(!done) res(null); }});
      let rect={x:0,y:0,w:base.width,h:base.height}, view={k:1,x:0,y:0}, W=0,H=0, dpr=Math.min(2,window.devicePixelRatio||1);
      /* 투명 배경 사진은 틀을 사진 밖으로 넓힐 수 있다 — 넓힌 자리는 투명 배경 (프사에서 그림을 작게 담기) */
      const EXT=alpha?1.5:0;
      const bx0=()=>-EXT*base.width, by0=()=>-EXT*base.height, bx1=()=>base.width*(1+EXT), by1=()=>base.height*(1+EXT);
      /* 돌리기 · 뒤집기 기록: 지금 사진 = R^rotQ(F^flipQ(원본)) — 다음에 같은 배치로 다시 열 수 있게 */
      let rotQ=0, flipQ=false, started=false;
      function layout(){ const r=st.getBoundingClientRect(); W=r.width; H=r.height; cv.width=W*dpr; cv.height=H*dpr; fitView(); }
      function fitView(){ const k=Math.min((W-40)/base.width,(H-40)/base.height); view={k:k,x:(W-base.width*k)/2,y:(H-base.height*k)/2}; }
      function fitRect(){
        if(!asp){ return; }
        let w=base.width,h=w/asp; if(h>base.height){ h=base.height; w=h*asp; }
        rect={x:(base.width-w)/2,y:(base.height-h)/2,w:w,h:h};
      }
      function toS(x,y){ return [view.x+x*view.k,view.y+y*view.k]; }
      function draw(){
        const c=cv.getContext('2d'); c.setTransform(dpr,0,0,dpr,0,0); c.clearRect(0,0,W,H);
        if(alpha){ c.fillStyle='#2c2c2e'; for(let yy=0;yy<H;yy+=16) for(let xx=(yy/16%2)*16;xx<W;xx+=32) c.fillRect(xx,yy,16,16); }
        c.drawImage(base,view.x,view.y,base.width*view.k,base.height*view.k);
        const a=toS(rect.x,rect.y), rw=rect.w*view.k, rh=rect.h*view.k;
        c.fillStyle='rgba(0,0,0,.55)'; c.beginPath(); c.rect(0,0,W,H); c.rect(a[0],a[1],rw,rh); c.fill('evenodd');
        c.strokeStyle='rgba(255,255,255,.95)'; c.lineWidth=1.5; c.strokeRect(a[0],a[1],rw,rh);
        c.strokeStyle='rgba(255,255,255,.35)'; c.lineWidth=1; c.beginPath();
        for(let i=1;i<3;i++){ c.moveTo(a[0]+rw*i/3,a[1]); c.lineTo(a[0]+rw*i/3,a[1]+rh); c.moveTo(a[0],a[1]+rh*i/3); c.lineTo(a[0]+rw,a[1]+rh*i/3); }
        c.stroke();
        if(o.guide==='circle'||o.guide==='round'){
          /* 프사로 보이는 자리: 바깥 모서리는 옅게 가리고 흰 점선 */
          const shape=()=>{ c.beginPath(); if(o.guide==='circle') c.ellipse(a[0]+rw/2,a[1]+rh/2,rw/2,rh/2,0,0,Math.PI*2); else if(c.roundRect) c.roundRect(a[0],a[1],rw,rh,Math.min(rw,rh)*.28); else c.rect(a[0],a[1],rw,rh); };
          c.save(); c.beginPath(); c.rect(a[0],a[1],rw,rh); if(o.guide==='circle') c.ellipse(a[0]+rw/2,a[1]+rh/2,rw/2,rh/2,0,0,Math.PI*2); else if(c.roundRect) c.roundRect(a[0],a[1],rw,rh,Math.min(rw,rh)*.28);
          c.fillStyle='rgba(0,0,0,.32)'; c.fill('evenodd');
          shape(); c.setLineDash([6,5]); c.strokeStyle='rgba(255,255,255,.95)'; c.lineWidth=1.6; c.stroke(); c.restore();
        }
        c.fillStyle='#fff';
        handles().forEach(h=>{ c.beginPath(); c.arc(h[0],h[1],6,0,Math.PI*2); c.fill(); });
        slSync();
        st.setAttribute('data-crop',[rect.x/base.width,rect.y/base.height,rect.w/base.width,rect.h/base.height].map(v=>v.toFixed(4)).join(','));
        if(o.guide) st.setAttribute('data-guide',o.guide);
      }
      function handles(){ const a=toS(rect.x,rect.y), b=toS(rect.x+rect.w,rect.y+rect.h), mx=(a[0]+b[0])/2, my=(a[1]+b[1])/2;
        return [[a[0],a[1],'nw'],[b[0],a[1],'ne'],[a[0],b[1],'sw'],[b[0],b[1],'se'],[mx,a[1],'n'],[mx,b[1],'s'],[a[0],my,'w'],[b[0],my,'e']]; }
      function rotate(d,quiet){
        const c=document.createElement('canvas'); c.width=base.height; c.height=base.width;
        const x=c.getContext('2d'); x.translate(c.width/2,c.height/2); x.rotate(d*Math.PI/2); x.drawImage(base,-base.width/2,-base.height/2);
        base=c; rotQ=(rotQ+d+4)%4; rect={x:0,y:0,w:base.width,h:base.height}; if(asp) fitRect(); if(quiet) return; fitView(); draw();
      }
      function flip(quiet){ const c=document.createElement('canvas'); c.width=base.width; c.height=base.height; const x=c.getContext('2d'); x.translate(c.width,0); x.scale(-1,1); x.drawImage(base,0,0); base=c;
        flipQ=!flipQ; rotQ=(4-rotQ)%4; if(quiet) return; draw(); }
      /* 지난 배치에서 시작: 뒤집고 → 돌리고 → 그 자리 틀 */
      if(o.start&&typeof o.start==='object'){
        try{
          const s0=o.start;
          if(s0.f) flip(true);
          for(let i=0;i<((s0.a|0)%4+4)%4;i++) rotate(1,true);
          const W0=base.width,H0=base.height, cl=(v,a,b)=>Math.max(a,Math.min(b,+v||0));
          const w=cl(s0.w,.01,1+2*EXT)*W0, h=cl(s0.h,.01,1+2*EXT)*H0;
          rect={x:cl(s0.x,-EXT,1)*W0,y:cl(s0.y,-EXT,1)*H0,w:w,h:h};
          rect.x=Math.min(rect.x,W0*(1+EXT)-rect.w); rect.y=Math.min(rect.y,H0*(1+EXT)-rect.h);
          started=true;
        }catch(e){ started=false; rect={x:0,y:0,w:base.width,h:base.height}; }
      }
      function trimAlpha(){ const b=alphaBounds(base,8); if(b){ rect={x:b.x,y:b.y,w:b.w,h:b.h}; asp=null; $$('button',seg).forEach((x,i)=>x.classList.toggle('on',ratios[i][0]==='free'));
        /* 틀을 바깥으로 넓힐 자리가 보이게 한 발 물러서서 */
        const k=Math.min((W-40)/(b.w*1.8),(H-40)/(b.h*1.8)); view={k:k,x:W/2-(b.x+b.w/2)*k,y:H/2-(b.y+b.h/2)*k}; draw(); } }
      const pts=new Map(); let act=null;
      on(st,'pointerdown',function(e){
        st.setPointerCapture(e.pointerId);
        const r=st.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top;
        pts.set(e.pointerId,{x:x,y:y});
        if(pts.size===2){ const p=Array.from(pts.values()); act={m:'pinch',d:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y),k:view.k,cx:(p[0].x+p[1].x)/2,cy:(p[0].y+p[1].y)/2,vx:view.x,vy:view.y}; return; }
        const hit=handles().find(h=>Math.hypot(h[0]-x,h[1]-y)<(e.pointerType==='mouse'?12:22));
        const a=toS(rect.x,rect.y);
        if(hit) act={m:'rs',h:hit[2],r:Object.assign({},rect)};
        else if(x>a[0]&&y>a[1]&&x<a[0]+rect.w*view.k&&y<a[1]+rect.h*view.k) act={m:'mv',x:x,y:y,r:Object.assign({},rect)};
        else act={m:'pan',x:x,y:y,vx:view.x,vy:view.y};
      });
      on(st,'pointermove',function(e){
        if(!pts.has(e.pointerId)||!act) return;
        const r=st.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top;
        pts.set(e.pointerId,{x:x,y:y});
        if(act.m==='pinch'){ const p=Array.from(pts.values()); if(p.length<2) return; const d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y); const k=clamp(act.k*d/act.d,.05,20); view.x=act.cx-(act.cx-act.vx)*k/act.k; view.y=act.cy-(act.cy-act.vy)*k/act.k; view.k=k; draw(); return; }
        if(act.m==='pan'){ view.x=act.vx+(x-act.x); view.y=act.vy+(y-act.y); draw(); return; }
        if(act.m==='mv'){ rect.x=clamp(act.r.x+(x-act.x)/view.k,bx0(),bx1()-rect.w); rect.y=clamp(act.r.y+(y-act.y)/view.k,by0(),by1()-rect.h); draw(); return; }
        const ix=clamp((x-view.x)/view.k,bx0(),bx1()), iy=clamp((y-view.y)/view.k,by0(),by1()), R=act.r, h=act.h;
        let x0=R.x,y0=R.y,x1=R.x+R.w,y1=R.y+R.h;
        if(/w/.test(h)) x0=Math.min(ix,x1-8); if(/e/.test(h)) x1=Math.max(ix,x0+8);
        if(/n/.test(h)) y0=Math.min(iy,y1-8); if(/s/.test(h)) y1=Math.max(iy,y0+8);
        if(asp){
          let w=x1-x0,hh=y1-y0;
          if(h==='n'||h==='s') w=hh*asp; else hh=w/asp;
          if(/w/.test(h)) x0=x1-w; else x1=x0+w;
          if(/n/.test(h)) y0=y1-hh; else y1=y0+hh;
          if(x0<bx0()||y0<by0()||x1>bx1()||y1>by1()) return;
        }
        rect={x:x0,y:y0,w:x1-x0,h:y1-y0}; draw();
      });
      function up(e){ pts.delete(e.pointerId); if(pts.size<2&&act&&act.m==='pinch') act=null; if(!pts.size) act=null; }
      on(st,'pointerup',up); on(st,'pointercancel',up);
      on(st,'wheel',function(e){ e.preventDefault(); const r=st.getBoundingClientRect(); const k=view.k*Math.pow(1.0015,-e.deltaY); const cx=e.clientX-r.left, cy=e.clientY-r.top; view.x=cx-(cx-view.x)*k/view.k; view.y=cy-(cy-view.y)*k/view.k; view.k=k; draw(); },{passive:false});
      function finish(){
        const max=o.maxSide||2400;
        const s=o.prof?max/Math.max(rect.w,rect.h):Math.min(1,max/Math.max(rect.w,rect.h));   /* 프사: 늘 같은 크기로 — 크기 % 가 그대로 */
        const c=document.createElement('canvas'); c.width=Math.max(1,Math.round(rect.w*s)); c.height=Math.max(1,Math.round(rect.h*s));
        c.getContext('2d').drawImage(base,-rect.x*s,-rect.y*s,base.width*s,base.height*s);   /* 틀이 사진 밖까지면 그 자리는 투명 */
        /* 투명 여백 자동 떼기는 틀을 손대지 않았을 때(사진 전체)만 — 틀로 일부러 담은 여백 · 넓힌 여백은 그대로 */
        const whole=Math.abs(rect.x)<=.5&&Math.abs(rect.y)<=.5&&Math.abs(rect.w-base.width)<=1&&Math.abs(rect.h-base.height)<=1;
        const out=o.trim&&alpha&&whole?trimCanvas(c,8):c;
        res({data:canvasOut(out,alpha),w:out.width,h:out.height,alpha:alpha,
          crop:{a:rotQ,f:flipQ,x:+(rect.x/base.width).toFixed(5),y:+(rect.y/base.height).toFixed(5),w:+(rect.w/base.width).toFixed(5),h:+(rect.h/base.height).toFixed(5)}});
      }
      requestAnimationFrame(()=>{ layout(); if(asp&&!started) fitRect(); draw(); });
    }));
  }
};

/* ---------- 사진 고르기 (목록에 추가 / 이번만) — 먼백업 사진 창 그대로 ---------- */
/* 올려 둔 사진 · 스티커 목록 — 하나씩 따로(lp:종류:id) 남겨, 기기끼리 · 깃헙 백업을 불러올 때 하나하나 합쳐진다.
   예전에는 목록 한 덩어리(lib:종류)라 다른 기기 목록이 더 새것이면 통째로 밀려 이 기기에서 올린 사진이 목록에서 빠졌다
   — 그 목록은 읽을 때마다 아직 없는 것만 옮겨 오고(지운 것은 지운 표시가 남아 되살아나지 않음), 예전 판이 읽게 계속 같이 적는다 */
const Lib={
  photos:[], stickers:[], m:{photos:{},stickers:{}},
  load:function(items){
    const self=this;
    Object.keys(items).forEach(function(k){ const mm=k.match(/^lp:(photos|stickers):(.+)$/); if(mm&&items[k]) self.m[mm[1]][mm[2]]=items[k]; });
    ['photos','stickers'].forEach(function(kind){
      const L=items['lib:'+kind];
      if(L&&Array.isArray(L.ids)){
        const base=+L.t||Date.now();
        L.ids.forEach(function(id,i){ if(!id||self.m[kind][id]) return; const v={ct:base-i,t:Date.now()}; self.m[kind][id]=v; Store.set('lp:'+kind+':'+id,v); });
      }
      self.list(kind);
    });
  },
  list:function(kind){ const M=this.m[kind]; this[kind]=Object.keys(M).filter(id=>M[id]&&!M[id].del).sort((a,b)=>(M[b].ct||0)-(M[a].ct||0)); return this[kind]; },
  save:function(kind){ Store.set('lib:'+kind,{ids:this[kind],t:Date.now()}); },
  add:function(kind,id){ const M=this.m[kind]; if(M[id]&&!M[id].del) return; const v={ct:Date.now(),t:Date.now()}; M[id]=v; Store.set('lp:'+kind+':'+id,v); this.list(kind); this.save(kind); },
  remove:function(kind,id){ const v={del:true,t:Date.now()}; this.m[kind][id]=v; Store.set('lp:'+kind+':'+id,v); this.list(kind); this.save(kind); }
};
const PhotoPick={
  builtins:null, cur:null,
  /* o:{title, kind:'photos'|'stickers', aspect, crop:'always'|'new'|'never', maxSide, trim} -> Promise<assetId|null> */
  open:function(o){
    o=o||{}; const kind=o.kind||'photos';
    return new Promise(function(res){
      const body=el('div');
      if(o.hint!==false) body.appendChild(el('p','hint',o.hint||'미리 골라 둔 사진에서 고르거나 새로 올리세요. 새로 올린 사진은 <b>목록에 추가</b>하거나 <b>이번만</b> 쓸 수 있습니다.')).style.marginBottom='10px';
      const grid=el('div','photo-grid'+(kind==='stickers'?' stk':''));
      body.appendChild(grid);
      let done=false;
      const m=Modal.open({title:o.title||(kind==='stickers'?'스티커 고르기':'사진 고르기'),body:body,onClose:()=>{ PhotoPick.cur=null; if(!done) res(null); }});
      function finish(id){ done=true; PhotoPick.cur=null; m.close(); res(id); }
      PhotoPick.cur={take:function(f){ if(Modal.stack[Modal.stack.length-1]===m) fromFile(f); }};
      async function useExisting(id){
        if(o.crop==='always'){
          const r=await Crop.open(Assets.url(id),{aspect:o.aspect,maxSide:o.maxSide,trim:o.trim,prof:o.prof,guide:o.guide});
          if(!r) return;
          if(o.onSource) o.onSource(id,r.crop||null);      /* 자르기 전 사진(목록의 것) + 이번 배치 — 프사를 나중에 다시 고칠 때 그 자리에서 */
          finish(await Assets.add(r.data,{w:r.w,h:r.h}));
        } else finish(id);
      }
      function paint(){
        grid.innerHTML='';
        const add=el('button','add','<b>＋</b>새로 올리기');
        on(add,'click',upload);
        grid.appendChild(add);
        const pst=el('button','add','<b>'+ico('paste')+'</b>붙여넣기'); pst.title='복사해 둔 사진 붙여넣기 (Ctrl+V 도 됩니다)';
        on(pst,'click',function(){
          /* 폰: 붙여넣는 칸을 열고 바로 눌러 둔다 → 키보드가 뜨면 키보드의 클립보드 목록에서 사진을 고르면 들어온다.
             (키보드는 글 쓰는 칸이 눌려 있을 때만 붙여 준다. 이 칸 안에 놓을 때는 누른 그 순간에 해야 한다) */
          /* 먼저 붙여넣는 칸을 눌러 두고(꾹 눌러 붙여넣기용), 브라우저가 허락하면 클립보드의 사진을 바로 가져온다 */
          pasteBox(true);
          readClipImages().then(L=>{
            if(L&&L.length){ fromFile(L[0]); return; }
            if(pbox) pbox.setAttribute('data-ph',L===null?'클립보드를 바로 읽지 못했습니다 — 여기를 꾹 눌러 「붙여넣기」':'클립보드에 사진이 없습니다 — 사진을 꾹 눌러 「복사」한 뒤 여기를 꾹 눌러 「붙여넣기」');
          });
        });
        grid.appendChild(pst);
        Lib[kind].forEach(function(id){
          const u=Assets.url(id); if(!u) return;
          const b=el('button'); b.innerHTML='<img alt="" src="'+u+'">';
          const x=el('span','x',gico('x','✕')); x.title='목록에서 빼기';
          on(x,'click',function(e){ e.stopPropagation(); Lib.remove(kind,id); paint(); });
          b.appendChild(x);
          on(b,'click',()=>useExisting(id));
          grid.appendChild(b);
        });
      }
      /* 붙여넣는 칸: 키보드 클립보드 · 꾹 눌러 붙여넣기 · Ctrl+V 모두 여기로 */
      let pbox=null;
      function pasteBox(focus){
        if(!pbox){
          pbox=el('div','paste-box'); pbox.contentEditable='true'; pbox.setAttribute('role','textbox');
          pbox.setAttribute('aria-label','사진 붙여넣는 칸'); pbox.setAttribute('data-ph','여기를 꾹 눌러 「붙여넣기」');
          pbox.setAttribute('autocorrect','off'); pbox.setAttribute('autocapitalize','off'); pbox.spellcheck=false;
          const got=f=>{ pbox.innerHTML=''; pbox.blur(); fromFile(f); };
          const fromHtml=async function(html){
            const mm=/<img[^>]+src=["']([^"']+)["']/i.exec(html||''); if(!mm) return false;
            try{ const r=await fetch(mm[1].replace(/&amp;/g,'&')); const bl=await r.blob(); if(!/^image\//.test(bl.type)) throw 0; got(bl); }
            catch(e){ pbox.innerHTML=''; toast('이 사진은 가져오지 못했습니다 — 저장한 뒤 새로 올려 주세요','warn'); }
            return true;
          };
          on(pbox,'paste',function(e){
            e.stopPropagation();
            const fs=clipImages(e.clipboardData);
            if(fs.length){ e.preventDefault(); got(fs[0]); return; }
            const h=e.clipboardData&&e.clipboardData.getData('text/html');
            if(h&&/<img/i.test(h)){ e.preventDefault(); fromHtml(h); return; }
            e.preventDefault(); toast('클립보드에 사진이 없습니다','warn');
          });
          on(pbox,'drop',function(e){ const fs=clipImages(e.dataTransfer); if(fs.length){ e.preventDefault(); got(fs[0]); } });
          /* 키보드가 사진을 곧장 끼워 넣는 경우: 칸에 들어온 그림을 꺼낸다. 글자만 들어오면 지운다 */
          on(pbox,'input',function(){
            const im=$('img',pbox);
            if(im&&im.src){ fromHtml('<img src="'+im.src+'">'); return; }
            if(pbox.textContent.trim()){ pbox.textContent=''; toast('사진만 붙여넣을 수 있습니다','warn'); }
          });
          body.insertBefore(pbox,grid);
        }
        if(focus){ pbox.focus(); }
      }
      async function upload(){
        const f=await pickFile('image/*'); if(!f) return;
        fromFile(f);
      }
      async function fromFile(f){
        let data=await readFile(f);
        let w=0,h=0,cropK=null;
        const orig=data;
        if(o.crop!=='never'){
          const r=await Crop.open(data,{aspect:o.aspect,maxSide:o.maxSide||2400,trim:kind==='stickers'||o.trim,title:kind==='stickers'?'스티커 다듬기':'사진 자르기',guide:o.guide,prof:o.prof});
          if(!r) return; data=r.data; w=r.w; h=r.h; cropK=r.crop;
        }else if(kind==='stickers'){
          const im=await loadImage(data); const c=trimCanvas(toCanvas(im,1600),8); data=c.toDataURL('image/png'); w=c.width; h=c.height;
        }
        const keep=await Modal.choice('이 사진을 어떻게 쓸까요?','',[
          {t:'목록에 추가하기',d:'다음에도 이 창에서 바로 고를 수 있습니다',v:'keep'},
          {t:'이번만 쓰기',d:'목록에는 넣지 않습니다',v:'once'}]);
        if(!keep) return;
        const id=await Assets.add(data,w?{w:w,h:h}:{});
        if(keep==='keep') Lib.add(kind,id);
        /* 프사: 자르기 전 사진도 (긴 변 1600 으로 줄여) 남겨 두어 나중에 「사진 고치기」 로 다시 넓게 자를 수 있게 */
        if(o.onSource&&o.crop!=='never'){ try{ const im=await loadImage(orig), c=toCanvas(im,1600); o.onSource(await Assets.add(canvasOut(c,hasAlpha(c),.92),{w:c.width,h:c.height}),cropK); }catch(e){} }
        finish(id);
      }
      paint();
    });
  }
};

/* 화면 설정: 메뉴 글자 크기 · 여백 · 단추 크기 (%) — app.css 의 px 값을 그 비율로 바꿔 쓴다.
   그림(.mm- · .L-)과 텍스트 결과 글(.tx-doc · .tx-src)은 건드리지 않는다. 이 기기에만 저장 */
const UIScale={
  key:'mm.ui', orig:new Map(),
  get:function(){ let o={}; try{ o=JSON.parse(localStorage.getItem(this.key)||'{}')||{}; }catch(e){} return {fs:+o.fs||100,pad:+o.pad||100,btn:+o.btn||100}; },
  set:function(k,v){ const o=this.get(); o[k]=+v; try{ localStorage.setItem(this.key,JSON.stringify(o)); }catch(e){} this.apply(); },
  reset:function(){ try{ localStorage.removeItem(this.key); }catch(e){} this.apply(); },
  sheet:function(){ return Array.prototype.find.call(document.styleSheets,s=>/app\.css/.test(s.href||'')); },
  apply:function(){
    const sh=this.sheet(); if(!sh) return;
    let rules; try{ rules=sh.cssRules; }catch(e){ return; }
    const o=this.get(), K={fs:o.fs/100,pad:o.pad/100,btn:o.btn/100}, self=this;
    const SKIP=/\.mm-|\.im-|\.L-|\.tx-doc|\.tx-src|:root|^html|^body$/, BTN=/button|\.btn|\.chip|\.seg|\.tb\b|\.pill|\.pchip|\.ico\b|\.sec-h|\.bgc\b|\.szx-b/;
    const PAD=['padding','padding-top','padding-right','padding-bottom','padding-left','margin','margin-top','margin-right','margin-bottom','margin-left','gap','row-gap','column-gap'];
    const BT=['height','min-height','width','min-width'];
    const walk=function(list){
      Array.prototype.forEach.call(list,function(r){
        if(r.cssRules&&!r.selectorText){ walk(r.cssRules); return; }
        if(!r.style||!r.selectorText||SKIP.test(r.selectorText)) return;
        const isB=BTN.test(r.selectorText);
        const props=[['font-size',K.fs]].concat([['line-height',isB?K.btn:K.fs]],PAD.map(p=>[p,K.pad]),isB?BT.map(p=>[p,K.btn]):[]);
        let m=self.orig.get(r);
        props.forEach(function(pk){
          const p=pk[0];
          if(!m){ m={}; self.orig.set(r,m); }
          if(!(p in m)) m[p]=[r.style.getPropertyValue(p),r.style.getPropertyPriority(p)];
          const ov=m[p][0]; if(!ov||ov.indexOf('px')<0) return;
          if((p==='width'||p==='min-width')&&/\b(\d{3,})px/.test(ov)) return;   /* 넓은 상자 폭은 그대로 */
          const nv=pk[1]===1?ov:ov.replace(/(-?\d*\.?\d+)px/g,(x,n)=>(+(n*pk[1]).toFixed(2))+'px');
          if(r.style.getPropertyValue(p)!==nv) r.style.setProperty(p,nv,m[p][1]);
        });
      });
    };
    walk(rules);
  }
};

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

/* ============================================================
   GRID — 표처럼 다루기: 행 · 열 넣기 / 빼기 · 크기 · 같게 · 번갈아 같게 ·
   묶어서 옆 / 아래로 복사 · 칸 합치기 / 나누기 · 칸 사이 간격 종류
   g = {cols:[px], rows:[px], cg:[], rg:[] ('o' 칸 사이 · 'i' 묶음 안 · 'z' 붙임), cells:{'r,c':칸}}
   ============================================================ */
function gPos(k){ const p=k.split(','); return [+p[0],+p[1]]; }
/* 축: r = 행(위아래), c = 열(옆) */
function gAx(g,ax){ return ax==='r'?{T:g.rows,G:g.rg,si:0,sp:'rs'}:{T:g.cols,G:g.cg,si:1,sp:'cs'}; }
/* 자리마다 그 자리를 덮는 칸의 열쇠 */
function gridOwner(g){
  const R=g.rows.length, C=g.cols.length, own=[];
  for(let r=0;r<R;r++) own.push(new Array(C).fill(null));
  Object.keys(g.cells).sort((a,b)=>{ const A=gPos(a),B=gPos(b); return A[0]-B[0]||A[1]-B[1]; }).forEach(function(k){
    const p=gPos(k), x=g.cells[k];
    if(p[0]>=R||p[1]>=C||own[p[0]][p[1]]!=null){ delete g.cells[k]; return; }
    const rs=Math.max(1,Math.min(x.rs||1,R-p[0])), cs=Math.max(1,Math.min(x.cs||1,C-p[1]));
    /* 다른 칸과 겹치면 겹치지 않는 만큼만 */
    let rr=rs, cc=cs;
    for(let i=0;i<rr;i++) for(let j=0;j<cc;j++) if(own[p[0]+i][p[1]+j]!=null){ if(i===0) cc=j; else rr=i; }
    rr=Math.max(1,rr); cc=Math.max(1,cc);
    if(rr>1) x.rs=rr; else delete x.rs;
    if(cc>1) x.cs=cc; else delete x.cs;
    for(let i=0;i<rr;i++) for(let j=0;j<cc;j++) own[p[0]+i][p[1]+j]=k;
  });
  return own;
}
/* 빈 자리는 새 칸으로 메우고, 겹친 칸은 정리한다 */
function gridFix(g){
  const own=gridOwner(g);
  for(let r=0;r<own.length;r++) for(let c=0;c<own[r].length;c++) if(own[r][c]==null){ g.cells[ck(r,c)]=newCell(gridRoleNear(g,r,c)); own[r][c]=ck(r,c); }
  while(g.cg.length<g.cols.length-1) g.cg.push('o'); g.cg.length=Math.max(0,g.cols.length-1);
  while(g.rg.length<g.rows.length-1) g.rg.push('o'); g.rg.length=Math.max(0,g.rows.length-1);
  return own;
}
function gridRoleNear(g,r,c){
  const t=g.cells[ck(r-1,c)]||g.cells[ck(r,c-1)]||g.cells[ck(r+1,c)]||g.cells[ck(r,c+1)];
  return t&&t.role==='label'?'label':t&&t.role==='blank'?'blank':'hole';
}
/* 칸을 덮는 칸 (합친 칸이면 그 왼쪽 위) */
function gridAt(g,r,c){
  const own=gridOwner(g); const k=own[r]&&own[r][c];
  return k?{k:k,r:gPos(k)[0],c:gPos(k)[1],cell:g.cells[k]}:null;
}
/* 빈 칸에 쓸 뼈대 (사진 · 글은 빼고 종류만) */
function cellShell(x){ const o={role:x.role}; if(x.ls) o.ls=x.ls; return o; }
function cellCopy(x,withContent){
  const o=clone(x); delete o.rs; delete o.cs;
  if(!withContent&&o.role==='hole'){ delete o.img; delete o.txt; delete o.lock; }
  return o;
}

/* ---------- 넣기 · 빼기 ---------- */
/* at 자리에 새 줄 (at=길이면 맨 끝). 크기는 옆 줄과 같게, 칸 종류는 옆 줄을 따라 */
function gridInsert(g,ax,at,size,cls){
  const A=gAx(g,ax), n=A.T.length;
  at=clamp(at,0,n);
  const ref=at>0?at-1:0;
  const sz=size||A.T[ref]||300;
  const keys=Object.keys(g.cells), moved={};
  keys.forEach(function(k){
    const p=gPos(k), x=g.cells[k], a=p[A.si], s=x[A.sp]||1;
    if(a>=at){ p[A.si]++; moved[ck(p[0],p[1])]=x; }
    else { if(a+s>at) x[A.sp]=s+1; moved[k]=x; }
  });
  g.cells=moved;
  A.T.splice(at,0,sz);
  A.G.splice(Math.min(at,A.G.length),0,cls||(A.G[Math.min(at,A.G.length)-1]||A.G[0]||'o'));
  /* 새 줄의 칸: 옆 줄 칸의 종류를 따라 */
  const own=gridOwner(g), other=ax==='r'?g.cols.length:g.rows.length;
  for(let j=0;j<other;j++){
    const r=ax==='r'?at:j, c=ax==='r'?j:at;
    if(own[r][c]!=null) continue;
    const nb=ax==='r'?(g.cells[ck(at-1,c)]||g.cells[ck(at+1,c)]):(g.cells[ck(r,at-1)]||g.cells[ck(r,at+1)]);
    g.cells[ck(r,c)]=nb?cellShell(nb):newCell('hole');
  }
  gridFix(g);
}
function gridRemove(g,ax,i){
  const A=gAx(g,ax), n=A.T.length;
  if(n<=1) return false;
  const moved={};
  Object.keys(g.cells).forEach(function(k){
    const p=gPos(k), x=g.cells[k], a=p[A.si], s=x[A.sp]||1;
    if(a===i){ if(s>1){ x[A.sp]=s-1; if(x[A.sp]<=1) delete x[A.sp]; moved[k]=x; } return; }
    if(a>i){ p[A.si]--; moved[ck(p[0],p[1])]=x; return; }
    if(a+s>i){ x[A.sp]=s-1; if(x[A.sp]<=1) delete x[A.sp]; }
    moved[k]=x;
  });
  g.cells=moved;
  A.T.splice(i,1);
  A.G.splice(i===0?0:i-1,1);
  gridFix(g);
  return true;
}
/* ---------- 크기 ---------- */
function gridSize(g,ax,idx,v){ const A=gAx(g,ax); idx.forEach(i=>{ if(i>=0&&i<A.T.length) A.T[i]=clamp(Math.round(v),16,4000); }); }
function gridEqual(g,ax,idx){
  const A=gAx(g,ax); idx=idx&&idx.length>1?idx:A.T.map((_,i)=>i);
  const avg=idx.reduce((s,i)=>s+A.T[i],0)/idx.length;
  idx.forEach(i=>{ A.T[i]=Math.round(avg); });
}
/* 짝수 줄끼리 · 홀수 줄끼리 같게 (사진 줄 · 제목 줄이 번갈아 있는 틀) */
function gridAlt(g,ax){
  const A=gAx(g,ax);
  [0,1].forEach(function(m){ const idx=A.T.map((_,i)=>i).filter(i=>i%2===m); if(idx.length>1) gridEqual(g,ax,idx); });
}
/* ---------- 묶어서 복사 ----------
   a..b 줄을 n 번 바로 뒤에 붙인다. 묶음 사이 간격은 묶음 앞 간격 종류, 안쪽 간격은 그대로 */
function gridDup(g,ax,a,b,n,withContent){
  const A=gAx(g,ax);
  a=clamp(a,0,A.T.length-1); b=clamp(b,a,A.T.length-1); n=clamp(Math.round(n)||1,1,30);
  const L=b-a+1, add=n*L;
  const block=[];
  Object.keys(g.cells).forEach(function(k){ const p=gPos(k); if(p[A.si]>=a&&p[A.si]<=b) block.push([p,g.cells[k]]); });
  const moved={};
  Object.keys(g.cells).forEach(function(k){
    const p=gPos(k), x=g.cells[k], at=p[A.si], s=x[A.sp]||1;
    if(at>b){ p[A.si]+=add; moved[ck(p[0],p[1])]=x; return; }
    if(at+s-1>b&&at<a) x[A.sp]=s+add;   /* 묶음을 넘어 걸친 칸은 늘린다 */
    moved[k]=x;
  });
  g.cells=moved;
  const sizes=A.T.slice(a,b+1), inner=A.G.slice(a,b), sep=a>0?A.G[a-1]:(A.G[b]||'o');
  const T2=[], G2=[];
  for(let k=0;k<n;k++){ T2.push.apply(T2,sizes); G2.push(sep); G2.push.apply(G2,inner); }
  A.T.splice.apply(A.T,[b+1,0].concat(T2));
  A.G.splice.apply(A.G,[b,0].concat(G2));
  for(let k=1;k<=n;k++) block.forEach(function(q){
    const p=q[0].slice(), x=q[1]; p[A.si]+=k*L;
    const c=cellCopy(x,withContent), s=x[A.sp]||1, s2=Math.min(s,b-q[0][A.si]+1);
    const o=ax==='r'?'cs':'rs';
    if(x[o]>1) c[o]=x[o];
    if(s2>1) c[A.sp]=s2;
    g.cells[ck(p[0],p[1])]=c;
  });
  /* 원래 묶음 칸도 묶음 밖으로 넘치지 않게 */
  block.forEach(function(q){ const x=q[1], s=x[A.sp]||1; if(q[0][A.si]+s-1>b){ const s2=b-q[0][A.si]+1; if(s2>1) x[A.sp]=s2; else delete x[A.sp]; } });
  gridFix(g);
}
/* ---------- 합치기 · 나누기 ---------- */
function gridMerge(g,r0,c0,r1,c1){
  let R0=Math.min(r0,r1), R1=Math.max(r0,r1), C0=Math.min(c0,c1), C1=Math.max(c0,c1);
  /* 걸친 합친 칸까지 넓힌다 */
  let grew=true;
  while(grew){
    grew=false;
    Object.keys(g.cells).forEach(function(k){
      const p=gPos(k), x=g.cells[k], e0=p[0]+(x.rs||1)-1, e1=p[1]+(x.cs||1)-1;
      if(p[0]>R1||e0<R0||p[1]>C1||e1<C0) return;
      if(p[0]<R0){ R0=p[0]; grew=true; } if(e0>R1){ R1=e0; grew=true; }
      if(p[1]<C0){ C0=p[1]; grew=true; } if(e1>C1){ C1=e1; grew=true; }
    });
  }
  if(R0===R1&&C0===C1) return null;
  let keep=null, first=null;
  Object.keys(g.cells).forEach(function(k){
    const p=gPos(k); if(p[0]<R0||p[0]>R1||p[1]<C0||p[1]>C1) return;
    const x=g.cells[k]; if(!first) first=x;
    if(!keep&&(x.img||x.txt)) keep=x;
    delete g.cells[k];
  });
  const c=clone(keep||g.cells[ck(R0,C0)]||first||newCell('hole'));
  delete c.rs; delete c.cs;
  if(R1>R0) c.rs=R1-R0+1; if(C1>C0) c.cs=C1-C0+1;
  g.cells[ck(R0,C0)]=c;
  gridFix(g);
  return [R0,C0,R1,C1];
}
function gridSplit(g,r,c){
  const x=g.cells[ck(r,c)]; if(!x) return;
  const rs=x.rs||1, cs=x.cs||1;
  delete x.rs; delete x.cs;
  for(let i=0;i<rs;i++) for(let j=0;j<cs;j++) if(i||j) g.cells[ck(r+i,c+j)]=cellShell(x);
  gridFix(g);
}
/* 고른 칸들(사각형)의 칸 열쇠 */
function gridKeysIn(g,r0,c0,r1,c1){
  const R0=Math.min(r0,r1), R1=Math.max(r0,r1), C0=Math.min(c0,c1), C1=Math.max(c0,c1);
  const own=gridOwner(g), set=new Set();
  for(let r=R0;r<=R1;r++) for(let c=C0;c<=C1;c++) if(own[r]&&own[r][c]) set.add(own[r][c]);
  return Array.from(set);
}
/* 사진 · 글 칸 수 / 채운 칸 수 */
function holeCount(d){
  const list=d.kind==='gjp'?d.gjp.cells:Object.keys(d.grid.cells).map(k=>d.grid.cells[k]);
  const holes=list.filter(c=>c&&c.role==='hole');
  return {all:holes.length,filled:holes.filter(c=>c.img||(d.bake&&c.lock)||(c.txt&&runsText(c.txt.runs).trim())).length};
}

/* ---------- 장 나누기 (이메레스 · 첫인상표) ----------
   한 줄(캐릭터 칸 + 그 빈칸처럼 붙어 있는 줄 묶음)은 쪼개지 않는다.
   줄 묶음 n 개를 P 장에: 앞 장부터 하나씩 더 (7줄 · 2장 → 4 + 3, 10줄 · 3장 → 4 + 3 + 3).
   옆 형식의 머리 줄(캐릭터 · 첫인상 · 현인상)은 장마다 다시 넣는다 */
function pageUnits(d){
  const g=d.grid, R=g.rows.length, head=d.first&&d.first.fmt==='side'?1:0;
  const cross=new Array(R).fill(false);   /* cross[r]: r 과 r+1 사이를 합친 칸이 걸침 */
  Object.keys(g.cells).forEach(function(k){
    const p=gPos(k), c=g.cells[k], rs=c.rs||1;
    for(let r=p[0];r<p[0]+rs-1;r++) cross[r]=true;
  });
  const units=[]; let a=head;
  for(let r=head;r<R;r++){
    const last=r===R-1;
    if(last||(g.rg[r]==='o'&&!cross[r])){ units.push([a,r]); a=r+1; }
  }
  return {head:head,units:units};
}
function pagePlan(d){
  if(d.kind==='gjp'||!d.grid||d.bake) return null;
  const P0=Math.round(+d.pages||1);
  if(P0<=1) return null;
  const U=pageUnits(d), n=U.units.length, P=Math.min(P0,n);
  if(P<=1) return null;
  const base=Math.floor(n/P), rem=n%P, pages=[];
  let i=0;
  for(let p=0;p<P;p++){ const c=base+(p<rem?1:0); pages.push([U.units[i][0],U.units[i+c-1][1]]); i+=c; }
  return {head:U.head,pages:pages};
}
/* 장 하나의 문서: 고른 줄(+ 머리 줄)만 남긴 표 */
function pageDoc(d,head,a,b){
  const g=d.grid, keep=[];
  for(let r=0;r<head;r++) keep.push(r);
  for(let r=a;r<=b;r++) keep.push(r);
  const map={}; keep.forEach((r,i)=>{ map[r]=i; });
  const ng={cols:g.cols.slice(),cg:g.cg.slice(),rows:keep.map(r=>g.rows[r]),rg:[],cells:{}};
  for(let i=1;i<keep.length;i++) ng.rg.push(keep[i]===keep[i-1]+1?g.rg[keep[i-1]]:'o');
  Object.keys(g.cells).forEach(function(k){
    const p=gPos(k); if(map[p[0]]==null) return;
    const c=clone(g.cells[k]);
    if(c.rs>1){ let rs=1; while(rs<c.rs&&map[p[0]+rs]===map[p[0]]+rs) rs++; if(rs>1) c.rs=rs; else delete c.rs; }
    ng.cells[ck(map[p[0]],p[1])]=c;
  });
  const nd=clone(d); nd.grid=ng; nd.pages=1;
  return nd;
}
/* 저장할 장들 (나누지 않으면 [d]) */
function docPages(d){
  const pl=pagePlan(d); if(!pl) return [d];
  return pl.pages.map(p=>pageDoc(d,pl.head,p[0],p[1]));
}

/* ============================================================
   LAYOUT — 칸 자리 계산 (표 · 구절판)
   좌표는 틀(그리드) 왼쪽 위가 0,0 — 제목 · 출처 · 여백은 페이지가 흐름으로 둘러싼다
   ============================================================ */
function gapPx(d,cls){ return cls==='z'?0:cls==='i'?(+d.gap.in||0):(+d.gap.out||0); }
function trackPos(T,G,d){
  const xs=[]; let x=0;
  T.forEach(function(w,i){ xs.push(x); x+=w; if(i<T.length-1) x+=gapPx(d,G[i]); });
  return {xs:xs,total:x};
}
/* 표: 칸마다 자리 */
function gridGeo(d){
  const g=d.grid; gridFix(g);
  const X=trackPos(g.cols,g.cg,d), Y=trackPos(g.rows,g.rg,d);
  const cells=Object.keys(g.cells).map(function(k){
    const p=gPos(k), c=g.cells[k], rs=c.rs||1, cs=c.cs||1;
    const x=X.xs[p[1]], y=Y.xs[p[0]];
    const w=X.xs[p[1]+cs-1]+g.cols[p[1]+cs-1]-x, h=Y.xs[p[0]+rs-1]+g.rows[p[0]+rs-1]-y;
    return {k:k,r:p[0],c:p[1],rs:rs,cs:cs,x:x,y:y,w:w,h:h,cell:c};
  }).sort((a,b)=>a.r-b.r||a.c-b.c);
  return {W:X.total,H:Y.total,X:X,Y:Y,cells:cells};
}

/* ---------- 구절판 ----------
   가운데 정n각형: 위가 평평하게 (꼭짓점 θk = -90° - 180/n + k·360/n + 돌림)
   꼭짓점에서 가운데 → 바깥 방향으로 정사각형 끝까지 선을 긋고, 이웃한 두 선 사이가 한 칸 */
function gjpVerts(n,R,cx,cy,rot){
  const V=[];
  for(let k=0;k<n;k++){ const a=(-90-180/n+k*360/n+(rot||0))*Math.PI/180; V.push([cx+R*Math.cos(a),cy+R*Math.sin(a),a]); }
  return V;
}
function rayToSquare(cx,cy,a,S){
  const dx=Math.cos(a), dy=Math.sin(a), h=S/2;
  let t=Infinity;
  if(Math.abs(dx)>1e-9) t=Math.min(t,h/Math.abs(dx));
  if(Math.abs(dy)>1e-9) t=Math.min(t,h/Math.abs(dy));
  return [cx+dx*t,cy+dy*t];
}
const norm360=a=>((a%360)+360)%360;
/* 볼록 다각형을 변마다 다른 거리로 안쪽으로 줄인다 (inset[i] = i번째 변 P[i]→P[i+1]) */
function polyInset(P,inset){
  const n=P.length; if(n<3) return P;
  /* 방향(화면 좌표, 시계 방향이면 넓이 > 0) */
  let A=0; for(let i=0;i<n;i++){ const p=P[i],q=P[(i+1)%n]; A+=p[0]*q[1]-q[0]*p[1]; }
  const sg=A>0?1:-1;
  const L=[];
  for(let i=0;i<n;i++){
    const p=P[i], q=P[(i+1)%n], dx=q[0]-p[0], dy=q[1]-p[1], len=Math.hypot(dx,dy)||1;
    /* 안쪽 법선 */
    const nx=-dy/len*sg, ny=dx/len*sg, d=inset[i]||0;
    L.push({p:[p[0]+nx*d,p[1]+ny*d],v:[dx/len,dy/len]});
  }
  const out=[];
  for(let i=0;i<n;i++){
    const a=L[(i-1+n)%n], b=L[i];
    const den=a.v[0]*b.v[1]-a.v[1]*b.v[0];
    if(Math.abs(den)<1e-9){ out.push(b.p.slice()); continue; }
    const t=((b.p[0]-a.p[0])*b.v[1]-(b.p[1]-a.p[1])*b.v[0])/den;
    out.push([a.p[0]+a.v[0]*t,a.p[1]+a.v[1]*t]);
  }
  return out;
}
function dedupe(P){ const o=[]; P.forEach(p=>{ const l=o[o.length-1]; if(!l||Math.hypot(l[0]-p[0],l[1]-p[1])>.01) o.push(p); }); if(o.length>2){ const f=o[0],l=o[o.length-1]; if(Math.hypot(f[0]-l[0],f[1]-l[1])<=.01) o.pop(); } return o; }
function gjpGeo(d){
  const G=d.gjp, S=+G.size||1080, n=G.n, c=S/2;
  const ap=S*clamp(+G.center||40,10,90)/200;          /* 가운데 칸: 변까지 거리(내접원 반지름) */
  const R=ap/Math.cos(Math.PI/n);
  const V=gjpVerts(n,R,c,c,G.rot);
  const gin=(+d.gap.in||0)/2, gout=+d.gap.out||0;
  const corners=[[-135,[0,0]],[-45,[S,0]],[45,[S,S]],[135,[0,S]]];
  const polys=[];
  /* 가운데 */
  polys.push(dedupe(polyInset(V.map(v=>[v[0],v[1]]),V.map(()=>gin))));
  for(let k=0;k<n;k++){
    const a=V[k], b=V[(k+1)%n];
    const A=a[2]*180/Math.PI, B=b[2]*180/Math.PI;
    const Pa=rayToSquare(c,c,a[2],S), Pb=rayToSquare(c,c,b[2],S);
    const span=norm360(B-A);
    const mid=corners.filter(q=>{ const t=norm360(q[0]-A); return t>1e-6&&t<span-1e-6; }).sort((x,y)=>norm360(x[0]-A)-norm360(y[0]-A)).map(q=>q[1]);
    const P=[[a[0],a[1]],Pa].concat(mid).concat([Pb,[b[0],b[1]]]);
    const Q=dedupe(P);
    /* 변 종류: 정사각형 테두리 위의 변은 바깥 간격, 나머지(선 · 가운데 칸 변)는 안 간격의 반 */
    const onB=(p,q)=>(Math.abs(p[0]-q[0])<.01&&(Math.abs(p[0])<.01||Math.abs(p[0]-S)<.01))||(Math.abs(p[1]-q[1])<.01&&(Math.abs(p[1])<.01||Math.abs(p[1]-S)<.01));
    const ins=Q.map((p,i)=>onB(p,Q[(i+1)%Q.length])?gout:gin);
    polys.push(dedupe(polyInset(Q,ins)));
  }
  const cells=polys.map(function(P,i){
    const xs=P.map(p=>p[0]), ys=P.map(p=>p[1]);
    const x=Math.min.apply(null,xs), y=Math.min.apply(null,ys);
    return {k:'g'+i,i:i,poly:P,x:x,y:y,w:Math.max.apply(null,xs)-x,h:Math.max.apply(null,ys)-y,cell:G.cells[i]||{role:'hole'}};
  });
  return {W:S,H:S,cells:cells,poly:true};
}
function docGeo(d){ return d.kind==='gjp'?gjpGeo(d):gridGeo(d); }

/* 둥근 사각형 경로 */
function rrPath(x,y,w,h,r){
  r=Math.max(0,Math.min(r||0,w/2,h/2));
  if(!r) return 'M'+x+' '+y+'h'+w+'v'+h+'h'+(-w)+'z';
  return 'M'+(x+r)+' '+y+'h'+(w-2*r)+'a'+r+' '+r+' 0 0 1 '+r+' '+r+'v'+(h-2*r)+'a'+r+' '+r+' 0 0 1 '+(-r)+' '+r+'h'+(-(w-2*r))+'a'+r+' '+r+' 0 0 1 '+(-r)+' '+(-r)+'v'+(-(h-2*r))+'a'+r+' '+r+' 0 0 1 '+r+' '+(-r)+'z';
}
function polyPath(P){ return 'M'+P.map(p=>round(p[0],2)+' '+round(p[1],2)).join('L')+'z'; }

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

/* ============================================================
   EXPORT — 먼백업 그대로: 페이지 DOM → SVG foreignObject → canvas → PNG
   렌더 CSS 한 장 + 쓰인 글자가 든 글꼴 조각만 data: 로 심는다
   ============================================================ */
const RENDER_CSS=".im-page{position:relative;overflow:hidden;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;\n  width:max-content;font-family:var(--f-ui,sans-serif);word-break:keep-all;overflow-wrap:anywhere;\n  -webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;-webkit-text-size-adjust:100%;text-size-adjust:100%;\n  line-height:1.3;letter-spacing:0;color:#111}\n.im-page *{box-sizing:border-box;margin:0;padding:0}\n.im-page img{display:block;max-width:none}\n.im-mid{display:flex;align-items:stretch;position:relative}\n.im-grid{position:relative;flex:none}\n.im-frame{position:absolute;left:0;top:0;overflow:visible;z-index:2;pointer-events:none}\n.im-lines{position:absolute;left:0;top:0;overflow:visible;z-index:4;pointer-events:none}\n.im-hole{position:absolute;overflow:hidden;z-index:1}\n.im-hole>img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover}\n.im-lbl{position:absolute;overflow:hidden;z-index:3}\n.im-tx{position:absolute;left:0;top:0;right:0;bottom:0;display:flex;flex-direction:column;z-index:2;padding:var(--tp,8px)}\n.im-tx.free{right:auto;bottom:auto;display:block;padding:0}\n.im-tt{white-space:pre-wrap;min-width:0;max-width:100%}\n.im-lbl .im-tx{z-index:1}\n.im-title{position:relative;z-index:5;flex:none}\n.im-title .im-tbox{display:inline-block;white-space:pre-wrap;max-width:100%;vertical-align:top}\n.im-cr{position:relative;z-index:5;flex:none;white-space:pre-wrap;line-height:1.35}\n.im-cr.v{writing-mode:vertical-rl}\n.im-cr+.im-cr{margin-top:.3em}\n.im-crs{display:flex;flex-direction:column;flex:none;position:relative;z-index:5}\n.im-crs.v{flex-direction:row}\n.im-crs.v .im-cr+.im-cr{margin-top:0;margin-left:.3em}\n.im-border{position:absolute;pointer-events:none;z-index:6}\n.im-page b,.im-page strong{font-weight:700}\n.im-page i,.im-page em{font-style:italic}\n.im-page.baked{display:block}\n.im-bake{position:absolute;left:0;top:0;width:100%;height:100%;z-index:6;pointer-events:none;user-select:none}";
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

/* ============================================================
   SHARE — 서버 없이 주소 하나로: 틀 + 넣은 사진을 줄이고 묶어(압축) 주소 끝(#)에 담는다.
   #f=… 참여 링크(빈칸 채우기) · #e=… 편집 링크(틀 복사)
   너무 길면 틀 파일(.imeres)로 주고받는다
   ============================================================ */
function b64url(u8){ return bufToB64(u8).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }
function unb64url(s){
  s=s.replace(/-/g,'+').replace(/_/g,'/'); while(s.length%4) s+='=';
  const bin=atob(s), u=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i);
  return u;
}
async function zipBytes(u8,inflate){
  const CS=inflate?window.DecompressionStream:window.CompressionStream;
  const s=new Blob([u8]).stream().pipeThrough(new CS('deflate-raw'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
function docCells(d){ return d.kind==='gjp'?d.gjp.cells:Object.keys(d.grid.cells).map(k=>d.grid.cells[k]); }
function docAssets(d){ const s=new Set(); docCells(d).forEach(c=>{ if(c&&c.img&&c.img.asset) s.add(c.img.asset); }); return Array.from(s); }
/* 참여 링크로 낼 틀: 만든 사람이 채운 칸은 잠근다 (참여하는 사람은 빈칸만) */
function shareDoc(d,fill,q){
  const x=clone(d);
  docCells(x).forEach(function(c){
    if(!c) return;
    if(q==='none'&&c.img) delete c.img;
    if(fill&&c.role==='hole'&&(c.img||(c.txt&&runsText(c.txt.runs).trim()))) c.lock=1;
  });
  delete x.t;
  return x;
}
/* 링크에 담는 사진: 칸에 실제로 보이는 부분만, 칸 크기 × k 로 (화면과 똑같이 cover · 위치 · 확대를 적용해 그린다).
   원본을 통째로 보내는 것보다 몇 배 작다. k: 칸 1px 당 사진 px · max: 긴 변 상한 · q: 화질 */
const SHARE_Q={normal:{k:1.5,max:1100,q:.8},small:{k:1,max:720,q:.66},none:null};
async function cropForCell(src,o,W,H,Q){
  const im=await loadImage(src), iw=im.naturalWidth||im.width, ih=im.naturalHeight||im.height;
  const k=Math.min(Q.k,Q.max/Math.max(W,H));
  const cw=Math.max(1,Math.round(W*k)), ch=Math.max(1,Math.round(H*k));
  const ox=o.ox==null?50:+o.ox, oy=o.oy==null?50:+o.oy, z=+o.zoom||1, dx=+o.dx||0, dy=+o.dy||0;
  /* 칸 좌표: cover 로 놓고(object-position) → 기준점(ox%,oy%) 둘레로 z 배 → dx%,dy% 만큼 옮김 */
  const s0=Math.max(W/iw,H/ih), dw=iw*s0, dh=ih*s0;
  const px=(W-dw)*ox/100, py=(H-dh)*oy/100, Ox=W*ox/100, Oy=H*oy/100, Tx=W*dx/100, Ty=H*dy/100;
  const c=document.createElement('canvas'); c.width=cw; c.height=ch;
  const x=c.getContext('2d'); x.imageSmoothingQuality='high';
  x.setTransform(k,0,0,k,0,0);
  x.translate(Ox+Tx,Oy+Ty); x.scale(z,z); x.translate(-Ox,-Oy);
  x.beginPath(); x.rect(0,0,W,H); x.clip();   /* cover 는 칸 상자에서 먼저 잘린 뒤 확대 · 이동된다 */
  x.drawImage(im,px,py,dw,dh);
  const alpha=hasAlpha(c);
  let out=c.toDataURL('image/webp',Q.q);
  if(!/^data:image\/webp/.test(out)) out=alpha?c.toDataURL('image/png'):c.toDataURL('image/jpeg',Q.q);
  return out;
}
/* 올린 글꼴(이 기기에만 있는 글꼴)을 쓰는 곳 */
function docUserFonts(d){ return docFontKeys(Object.assign({},d,{bake:null})).filter(k=>k.indexOf('u:')===0); }
/* -> 주소 끝에 붙일 글 (z…: 압축, r…: 그대로). o.bake: 참여 링크를 그림 한 장으로 굳혀 보냄 */
async function packShare(d,fill,q,o){
  if(fill&&o&&o.bake) return packBaked(d,q);
  const doc=shareDoc(d,fill,q), Q=SHARE_Q[q]||SHARE_Q.normal;
  const parts=[], list=[];
  if(q!=='none'){
    const geo=docGeo(doc), done={};
    for(const G of geo.cells){
      const c=cellOf(doc,G.k); if(!c||!c.img||!c.img.asset) continue;
      const src=Assets.url(c.img.asset); if(!src){ delete c.img; continue; }
      let data='';
      try{ data=await cropForCell(src,c.img,G.w,G.h,Q); }catch(e){ data=''; }
      if(data){ c.img={asset:'p'+list.length,ox:50,oy:50,dx:0,dy:0,zoom:1,mono:c.img.mono}; if(!c.img.mono) delete c.img.mono; }
      else{ /* 못 자르면 원본을 줄여서 */
        if(!done[c.img.asset]){ try{ data=await shrinkImage(src,Math.round(Q.max),Q.q); }catch(e){ data=src; } }
        else continue;
        done[c.img.asset]=1;
      }
      if(addPart(list,parts,c.img.asset,data)===false) continue;
    }
  }
  return packBytes(doc,list,parts);
}
function addPart(list,parts,id,data){
  const m=/^data:([^;,]+);base64,(.*)$/.exec(data); if(!m) return false;
  const bin=unb64url(m[2].replace(/\+/g,'-').replace(/\//g,'_'));
  list.push({id:id,m:m[1],n:bin.length}); parts.push(bin);
}
async function packBytes(doc,list,parts){
  const json=new TextEncoder().encode(JSON.stringify({v:1,doc:doc,a:list}));
  let total=5+json.length; parts.forEach(p=>{ total+=p.length; });
  const out=new Uint8Array(total), dv=new DataView(out.buffer);
  out[0]=1; dv.setUint32(1,json.length); out.set(json,5);
  let o=5+json.length; parts.forEach(p=>{ out.set(p,o); o+=p.length; });
  if(window.CompressionStream){ try{ return 'z'+b64url(await zipBytes(out)); }catch(e){} }
  return 'r'+b64url(out);
}
/* 구워 보내기: 틀 · 제목 · 제목 칸 · 출처 · 채운 칸을 그림 한 장으로 (빈칸은 투명). 받는 쪽은 빈칸 자리만 안다 */
const BAKE_Q={normal:{s:2,q:.86},small:{s:1.5,q:.76},none:{s:2,q:.86}};
async function packBaked(d,q){
  const doc=shareDoc(d,true,q), Q=BAKE_Q[q]||BAKE_Q.normal;
  const r=await renderCanvas(doc,{scale:Q.s,bg:'none'});
  let data=r.canvas.toDataURL('image/webp',Q.q);
  if(!/^data:image\/webp/.test(data)) data=r.canvas.toDataURL('image/png');
  const nd=clone(doc);
  nd.bake={asset:'bk',w:round(r.pw,2),h:round(r.ph,2),gx:round(r.gx,2),gy:round(r.gy,2)};
  nd.title.runs=[]; nd.credits=[]; nd.pages=1;
  docCells(nd).forEach(c=>{ if(c&&(c.role!=='hole'||c.lock)){ delete c.img; delete c.txt; } });
  const U=k=>k&&k.indexOf('u:')===0;
  ['title','label','text'].forEach(x=>{ if(U(nd[x].font)) nd[x].font='pretendard'; });
  docCells(nd).forEach(c=>{ if(c&&c.txt&&U(c.txt.font)) c.txt.font='pretendard'; });
  const list=[], parts=[]; addPart(list,parts,'bk',data);
  return packBytes(nd,list,parts);
}
async function unpackShare(s){
  let u=unb64url(s.slice(1));
  if(s[0]==='z') u=await zipBytes(u,true);
  const dv=new DataView(u.buffer,u.byteOffset,u.byteLength), jl=dv.getUint32(1);
  const meta=JSON.parse(new TextDecoder().decode(u.subarray(5,5+jl)));
  let o=5+jl; const map={};
  for(const a of meta.a||[]){
    const bin=u.subarray(o,o+a.n); o+=a.n;
    const data='data:'+a.m+';base64,'+bufToB64(bin);
    map[a.id]=await Assets.add(data,{shared:1});
  }
  const doc=fixDoc(meta.doc);
  if(doc.bake){ doc.bake.asset=map[doc.bake.asset]||doc.bake.asset; if(!Assets.url(doc.bake.asset)) delete doc.bake; }
  docCells(doc).forEach(c=>{ if(c&&c.img&&c.img.asset){ if(map[c.img.asset]) c.img.asset=map[c.img.asset]; else if(!Assets.url(c.img.asset)) delete c.img; } });
  return doc;
}
function shareUrl(kind,payload){ return location.origin+location.pathname+'#'+kind+'='+payload; }

/* ---------- 틀 파일 (.imeres) ---------- */
async function saveFrameFile(){
  const d=clone(S.doc), assets={};
  docAssets(d).forEach(id=>{ const u=Assets.url(id); if(u) assets[id]=u; });
  const blob=new Blob([JSON.stringify({imeres:1,doc:d,assets:assets})],{type:'application/json'});
  downloadBlob(blob,(safeName(d.name||runsText(d.title.runs))||KIND_NAME[d.kind])+'.imeres');
  toast('틀 파일을 저장했습니다 — 받은 사람은 [저장 ▾ → 틀 파일 열기]로 엽니다');
}
async function openFrameFile(){
  const f=await pickFile('.imeres,.json,application/json'); if(!f) return;
  try{
    const j=JSON.parse(await readFile(f,'text'));
    if(!j||!j.doc) throw new Error('form');
    const map={};
    for(const id of Object.keys(j.assets||{})) map[id]=await Assets.add(j.assets[id]);
    const doc=fixDoc(j.doc);
    docCells(doc).forEach(c=>{ if(c&&c.img&&c.img.asset){ if(map[c.img.asset]) c.img.asset=map[c.img.asset]; else if(!Assets.url(c.img.asset)) delete c.img; } });
    openDoc(doc);
    toast('틀 파일을 열었습니다');
  }catch(e){ console.error(e); toast('틀 파일을 읽지 못했습니다','warn'); }
}

/* ---------- 공유 창 ---------- */
function shareModal(){
  const body=el('div','share-b');
  const uf=docUserFonts(S.doc);
  const st={kind:'f',q:'normal',bake:uf.length>0};
  const cnt=holeCount(S.doc);
  const kindRow=el('div','share-kinds');
  const KD=[['f','users','참여 링크','받은 사람이 바로 빈칸을 채워 이미지로 저장 — 내가 채운 칸은 잠김'],['e','frame','편집 링크','받은 사람이 이 틀을 복사해 고쳐 씀 (칸 · 제목 모두)']];
  const kb=[];
  KD.forEach(function(k){
    const b=el('button','share-k'+(st.kind===k[0]?' on':''),'<i>'+ico(k[1],20)+'</i><b>'+k[2]+'</b><span>'+k[3]+'</span>');
    on(b,'click',()=>{ st.kind=k[0]; kb.forEach(x=>x.classList.toggle('on',x===b)); syncBk(); reset(); });
    kb.push(b); kindRow.appendChild(b);
  });
  body.appendChild(kindRow);
  const qr=el('div','fld'); qr.appendChild(el('span','lb','사진'));
  const qv=el('div','v'); qv.appendChild(UI.seg([['normal','보통'],['small','작게'],['none','빼기']],st.q,v=>{ st.q=v; reset(); })); qr.appendChild(qv);
  body.appendChild(qr);
  const bk=el('div','fld share-bake');
  if(uf.length){
    bk.appendChild(el('span','lb','올린 글꼴'));
    const bv=el('div','v'); bv.appendChild(UI.toggle(st.bake,v=>{ st.bake=v; reset(); }));
    bv.appendChild(UI.help('<b>'+uf.map(k=>esc(Fonts.label(k))).join(', ')+'</b>은(는) 이 기기에만 있는 글꼴이라 받는 사람에게는 기본 글꼴로 보입니다. 켜면 틀 · 제목 · 제목 칸 · 채운 칸을 <b>그림 한 장으로 굳혀</b> 보내 글꼴이 그대로 보여요 (링크가 길어짐). 편집 링크에는 쓸 수 없어요.'));
    bk.appendChild(bv); body.appendChild(bk);
  }
  const syncBk=()=>{ bk.hidden=!uf.length||st.kind!=='f'; };
  syncBk();
  const info=el('p','hint'); info.textContent='빈칸 '+(cnt.all-cnt.filled)+' / '+cnt.all+'칸 · 넣은 사진 '+docAssets(S.doc).length+'장';
  body.appendChild(info);
  const out=el('div','share-out');
  body.appendChild(out);
  const mk=el('button','btn primary',ico('link')+'링크 만들기');
  on(mk,'click',make);
  out.appendChild(mk);
  let busyNow=false;
  function reset(){ out.innerHTML=''; out.appendChild(mk); }
  async function make(){
    if(busyNow) return; busyNow=true; mk.disabled=true; mk.textContent='만드는 중…';
    try{
      const p=await packShare(S.doc,st.kind==='f',st.q,{bake:st.kind==='f'&&st.bake&&uf.length>0}), url=shareUrl(st.kind,p);
      out.innerHTML='';
      const ta=el('textarea','tx share-url'); ta.readOnly=true; ta.rows=3; ta.value=url;
      out.appendChild(ta);
      const len=url.length, kb_=Math.round(len/1024);
      const warn=el('p','hint');
      warn.innerHTML='링크 길이 <b>'+(len<10000?len.toLocaleString()+'자':kb_.toLocaleString()+'KB')+'</b>'+
        (len>60000?' — <b class="warn-t">너무 깁니다.</b> 메신저 · SNS 에서 잘릴 수 있어요. 사진을 <b>작게</b>나 <b>빼기</b>로 하거나 <b>틀 파일</b>로 보내세요.':
         len>8000?' — 카카오톡 · 디스코드는 대개 되지만, 트위터(X) 같은 곳에선 잘릴 수 있어요.':' — 어디에 붙여도 괜찮은 길이예요.');
      out.appendChild(warn);
      const row=el('div','row wrap');
      const cp=el('button','btn primary',ico('copy')+'복사');
      on(cp,'click',async()=>{ ta.select(); const ok=await copyText(url); toast(ok?'링크를 복사했습니다':'복사하지 못했습니다 — 글을 길게 눌러 복사하세요',ok?'':'warn'); });
      row.appendChild(cp);
      if(navigator.share){ const sh=el('button','btn',ico('share')+'보내기'); on(sh,'click',()=>navigator.share({title:runsText(S.doc.title.runs)||'이메레스',url:url}).catch(()=>{})); row.appendChild(sh); }
      const op=el('button','btn ghost','새 창에서 보기'); on(op,'click',()=>window.open(url,'_blank','noopener')); row.appendChild(op);
      out.appendChild(row);
    }catch(e){ console.error(e); toast('링크를 만들지 못했습니다','warn'); reset(); }
    finally{ busyNow=false; mk.disabled=false; mk.innerHTML=ico('link')+'링크 만들기'; }
  }
  const ff=el('div','share-file');
  ff.appendChild(el('span','hint','링크가 너무 길거나 잘리면'));
  ff.appendChild(UI.btn(ico('save')+'틀 파일 저장',()=>saveFrameFile(),'ghost sm'));
  body.appendChild(ff);
  Modal.open({title:'링크로 공유',body:body,buttons:[{t:'닫기'}]});
}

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
  g.body.appendChild(UI.btn(ico('reset')+'새 틀로 시작',async()=>{ if(!(await confirmReplace('처음부터 다시 만들까요?'))) return; replaceDoc(newDoc(d.kind)); toast('새 틀입니다'); },'ghost'));
  p.appendChild(g);
  if(sc) sc.scrollTop=keep;
}
function frameGrid(p,d){
  const g=UI.grp('기본 틀',{help:'골라서 시작하세요. 미리보기 위 <b>열 머리(A B C)</b> · 왼쪽 <b>행 머리(1 2 3)</b>를 누르면 줄을 고르고, 머리 사이를 끌면 폭 · 높이가 바뀝니다. 두 번 누르면 이웃과 같은 크기로.'});
  const list=el('div','tpl-grid');
  GRID_PRESETS.forEach(function(pr){
    const b=el('button','tpl'+(d.preset===pr.id?' on':''),thumbSvg(gridFromPreset(pr),92)+'<span>'+esc(pr.name)+'</span>');
    on(b,'click',async()=>{ if(!(await confirmReplace())) return; const nd=gridFromPreset(pr); nd.name=S.doc.name; nd.credits=clone(S.doc.credits||[]); replaceDoc(nd); });
    list.appendChild(b);
  });
  g.body.appendChild(list);
  p.appendChild(g);
  pagesGrp(p,d);
  p.appendChild(unitDesigner(d));
}
/* 한 칸 디자인: 묶음 하나(사진 · 글 칸 / 제목 칸 / 비운 칸)를 먼저 만들고 몇 행 × 몇 열로 늘어놓는다 */
function unitDesigner(d){
  const g=UI.grp('한 칸 디자인',{fold:true,open:true,key:'unit',help:'반복할 <b>한 칸</b>(여러 칸 묶음도 됨)을 먼저 만들고, 몇 행 × 몇 열로 복사할지 정합니다. 작은 칸을 누를 때마다 <b>사진 · 글 칸 → 제목 칸 → 비운 칸</b>으로 바뀝니다. 만든 뒤에는 <b>표</b> 도구로 합치기 · 같게 · 묶어서 복사.'});
  const U=S.ui.unit=S.ui.unit||clone(d.unit||{u:GRID_PRESETS[0].unit,R:2,C:3,labels:''});
  const u=U.u;
  u.rgap=u.rgap||[]; u.cgap=u.cgap||[];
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
  pagesGrp(p,d);
  const g2=UI.grp('칸 크기',{fold:true,key:'firstSize'});
  g2.body.appendChild(UI.fld('캐릭터 칸 폭',UI.slider({min:80,max:800,step:2,value:F.cw,unit:'px',onChange:v=>rebuildFirst({cw:v})})));
  g2.body.appendChild(UI.fld('캐릭터 칸 높이',UI.slider({min:80,max:800,step:2,value:F.ch,unit:'px',onChange:v=>rebuildFirst({ch:v})})));
  if(F.fmt==='below') g2.body.appendChild(UI.fld('빈칸 높이',UI.slider({min:30,max:600,step:2,value:F.bh,unit:'px',onChange:v=>rebuildFirst({bh:v})})));
  else { g2.body.appendChild(UI.fld('빈칸 폭',UI.slider({min:80,max:900,step:2,value:F.sw,unit:'px',onChange:v=>rebuildFirst({sw:v})}))); g2.body.appendChild(UI.fld('머리 칸 높이',UI.slider({min:30,max:300,step:2,value:F.headH,unit:'px',onChange:v=>rebuildFirst({headH:v})}))); }
  p.appendChild(g2);
  const g3=UI.grp('캐릭터 사진',{help:'여러 장을 고르면 캐릭터 칸에 차례로 들어갑니다. 첫인상 칸은 비워 두면 받은 사람이 채웁니다. 수 · 크기를 바꾸면 표를 다시 짜고, 넣은 사진 · 글은 차례대로 남습니다.'});
  g3.body.appendChild(UI.btn(ico('img')+'캐릭터 사진 한꺼번에 넣기',()=>bulkPhotos(k=>{ const c=cellOf(S.doc,k); return c&&c.ch; }),'primary'));
  p.appendChild(g3);
}
/* 장 나누기: 줄은 쪼개지 않고, 앞 장부터 한 줄씩 더 */
function pagesGrp(p,d){
  const U=pageUnits(d), nU=U.units.length, pg=Math.max(1,Math.min(Math.round(+d.pages||1),nU));
  const gp=UI.grp('장 나누기',{help:'저장할 때 여러 장으로 나눕니다. 한 줄은 쪼개지 않고, 딱 나누어지지 않으면 <b>앞 장이 한 줄 더</b> 많습니다. 미리보기의 파란 점선이 나뉘는 자리예요.'});
  const pl=pagePlan(d);
  gp.body.appendChild(UI.fld('장 수',UI.slider({min:1,max:Math.max(2,Math.min(10,nU)),step:1,value:pg,unit:'장',onChange:v=>{ change(dd=>{ dd.pages=v; }); paneFrame(); }})));
  if(pl) gp.body.appendChild(el('p','hint',pl.pages.map(q=>U.units.filter(x=>x[0]>=q[0]&&x[1]<=q[1]).length+'줄').join(' + ')));
  p.appendChild(gp);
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
  const g=UI.grp('구절판',{help:'가운데 정다각형에 <b>현 최애</b>, 꼭짓점에서 뻗은 선이 나눈 칸에 <b>기존 최애</b>. 기존 최애 수만큼 칸이 나뉩니다 (넷이면 5절판).'});
  const big=el('div','gjp-n','<b>'+(G.n+1)+'절판</b><span>현 최애 1 + 기존 최애 '+G.n+'</span>');
  g.body.appendChild(big);
  g.body.appendChild(UI.fld('기존 최애',UI.slider({min:3,max:12,step:1,value:G.n,unit:'명',onChange:v=>setGjpN(v)})));
  const ch=el('div','chips');
  GJP_PRESETS.forEach(function(q){ const b=el('button','chip'+(G.n===q.n?' on':''),esc(q.name)); on(b,'click',()=>setGjpN(q.n)); ch.appendChild(b); });
  g.body.appendChild(ch);
  p.appendChild(g);
  const g2=UI.grp('사진',{help:'칸을 눌러 하나씩 넣고, 사진을 꾹(PC는 두 번) 눌러 위치 · 크기를 고칩니다. <b>옮기기</b>로 칸끼리 맞바꿔요.'});
  const c0=G.cells[0]||{};
  const r=el('div','row wrap');
  r.appendChild(UI.btn(ico('user')+(c0.img?'현 최애 바꾸기':'현 최애 (가운데)'),()=>choosePhoto('g0'),c0.img?'ghost':'primary'));
  r.appendChild(UI.btn(ico('users')+'기존 최애 한꺼번에',()=>bulkPhotos(k=>k!=='g0'),'primary'));
  g2.body.appendChild(r);
  const cnt=G.cells.slice(1).filter(c=>c&&c.img).length;
  g2.body.appendChild(el('p','hint','기존 최애 '+cnt+' / '+G.n+'칸'));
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
    b.appendChild(UI.fld('모양',UI.seg([['frame','틀 색 바탕'],['box','상자 (선으로 나눔)']],d.label.style,v=>{ set('label.style',v); paneStyle(); },true)));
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
      {p:'text.color',l:'글자 색',t:'color',empty:true,emptyLabel:'자동(검정)'}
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
  b.appendChild(UI.fld(null,rf,{stack:true}));
  { const hr=el('div','qh-row'); hr.appendChild(UI.help('글자 일부를 끌어 고르면 그 부분만 색 · 글꼴 · 굵기 · 크기를 바꾸는 막대가 떠요.','부분 꾸미기')); b.appendChild(hr); }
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
  g2.body.appendChild(UI.fld('배율',UI.seg([[1,'1×'],[2,'2×'],[3,'3×']],Settings.scale,v=>{ Settings.scale=+v; saveSettings(); })));
  p.appendChild(g2);
  const g3=UI.grp('글꼴',{fold:true,key:'fonts',help:'가진 글꼴 파일(ttf · otf · woff · woff2)을 올리면 이 기기에서만 씁니다. 링크로 받은 사람에게는 기본 글꼴로 보여요.'});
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
  const g=UI.grp('빈칸 채우기',{help:'빈칸을 눌러 <b>사진</b>이나 <b>글</b>을 넣으세요. 사진은 꾹(PC는 두 번) 눌러 위치 · 크기를 고치고, <b>옮기기</b>로 칸끼리 맞바꿉니다. 만든 사람이 채운 칸은 잠겨 있고, 채운 것은 이 기기에 저장됩니다.'});
  g.body.appendChild(el('div','fill-cnt','<b>'+cnt.filled+'</b><span>/ '+cnt.all+' 칸 채움</span>'));
  const r=el('div','col');
  r.appendChild(UI.btn(ico('save')+'흰 배경 PNG 저장',()=>exportPng('white'),'primary'));
  r.appendChild(UI.btn(ico('save')+'투명 배경 PNG 저장',()=>exportPng('none'),'ghost'));
  g.body.appendChild(r);
  p.appendChild(g);
  const g2=UI.grp('더 하기',{fold:true,key:'fillMore'});
  if(!S.doc.bake) g2.body.appendChild(UI.btn(ico('frame')+'이 틀로 내 틀 만들기',async()=>{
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
  }
  b.appendChild(pill);
}
function sizeLabel(){ const pg=Preview.page; if(!pg) return '—'; const pl=pagePlan(S.doc); return pg.offsetWidth+'×'+pg.offsetHeight+(pl?' · '+pl.pages.length+'장':''); }
function bgBarSync(){
  /* 펼친 칸이 없으면 통째로 다시 (되돌리기 · 다른 곳에서 바꾼 값까지 맞춘다) — 펼쳐 둔 동안은 슬라이더를 끊지 않게 숫자만 */
  if(!S.ui.bgOpen){ const sig=JSON.stringify([S.doc.kind,S.doc.frame.color,S.doc.hole.line.on,S.doc.title.on,S.ui.checker,S.fill?1:0]); if(sig!==bgBarSync.sig){ bgBarSync.sig=sig; bgBar(); return; } }
  const v=$('#bgBar .szv'); if(v){ const t=sizeLabel(); if(v.textContent!==t){ v.textContent=t; dockPlace(); } }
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
  { const hr=el('div','qh-row'); hr.appendChild(UI.help('칸 사이 = 꾸미기 ‘칸 사이 간격’, 묶음 안 = ‘묶음 안 간격’, 붙임 = 0 (사진과 제목 칸을 붙일 때).','도움말')); s3.appendChild(hr); }
  box.appendChild(s3);
  const s4=el('div','insp-sec'); s4.appendChild(el('div','insp-t','칸 종류 (고른 줄 모두)'));
  const sg=el('div','role-seg');
  ROLES.forEach(function(r){ const bt=el('button',null,ico(r[2],18)+'<span>'+r[1]+'</span>'); on(bt,'click',()=>setRole(selKeys(),r[0])); sg.appendChild(bt); });
  s4.appendChild(sg); box.appendChild(s4);
}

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

})();
