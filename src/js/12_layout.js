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
