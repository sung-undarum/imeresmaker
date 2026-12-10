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
