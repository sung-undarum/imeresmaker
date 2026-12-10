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
