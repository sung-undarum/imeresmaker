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
