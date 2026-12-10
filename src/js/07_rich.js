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
