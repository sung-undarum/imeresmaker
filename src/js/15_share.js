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
