/* RADIUM DB bridge: online-only Supabase database connection. */
(function(){
  const cfg = window.RADIUM_SUPABASE_CONFIG || {};
  const state = { enabled:false, client:null, online:typeof navigator==='undefined'||navigator.onLine, lastError:null, initPromise:null };
  window.RADIUM_DB = {
    state,
    isConfigured(){ return !!(cfg.url && cfg.anonKey && !cfg.url.includes('YOUR_PROJECT') && !cfg.anonKey.includes('YOUR_')); },
    async init(){
      if(!this.isConfigured()) return {enabled:false, reason:'not-configured'};

      // Reuse one Supabase client for the lifetime of this page. Many parts of
      // RADIUM call init() during boot and normal actions; creating a new client
      // each time can race Auth/session initialization and cause opaque runtime
      // errors during the tournament lookup.
      if(state.client && state.enabled) return {enabled:true};
      if(state.initPromise) return state.initPromise;

      state.initPromise=(async()=>{
        try{
          const mod = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
          // Another init may have completed while the module was loading.
          if(!state.client){
            state.client = mod.createClient(cfg.url, cfg.anonKey, {
              auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true},
              global:{fetch:(u,o={})=>fetch(u,o.signal||!window.AbortSignal?.timeout?o:{...o,signal:AbortSignal.timeout(60000)})}
            });
          }
          state.enabled = true;
          state.lastError = null;
          return {enabled:true};
        }catch(e){
          state.lastError=e;
          state.enabled=!!state.client;
          return {enabled:state.enabled, reason:e?.message||String(e)};
        }
      })();
      try{
        return await state.initPromise;
      }finally{
        state.initPromise=null;
      }
    },
    client(){ if(!state.client) throw new Error('Supabase is not initialized'); return state.client; },
    async signIn(email,password){
      // Use a direct Auth request so Android/local-server failures return the
      // real HTTP status/message instead of the generic "Failed to fetch".
      const base=String(cfg.url||'').replace(/\/+$/,'');
      const key=cfg.anonKey;
      const controller=new AbortController();
      const timer=setTimeout(()=>controller.abort(),15000);
      try{
        const res=await fetch(base+'/auth/v1/token?grant_type=password',{
          method:'POST',
          headers:{'Content-Type':'application/json','apikey':key,'Authorization':'Bearer '+key},
          body:JSON.stringify({email,password}),
          signal:controller.signal,
          cache:'no-store'
        });
        const text=await res.text();
        let data=null; try{data=text?JSON.parse(text):null;}catch(e){}
        if(!res.ok){
          const msg=data?.msg||data?.message||data?.error_description||data?.error||text||('HTTP '+res.status);
          console.warn('RADIUM sign-in service response:',res.status,msg); const err=new Error(res.status===400?'Sign-in failed. Check your email and password.':res.status===429?'Too many sign-in attempts. Please wait and try again.':'Sign-in could not be completed. Please check the tournament connection and try again.');
          err.status=res.status; err.details=data||text;
          return {data:null,error:err};
        }
        if(!data?.access_token || !data?.refresh_token){
          const err=new Error('Sign-in could not be completed. Please try again.');
          err.details=data;
          return {data:null,error:err};
        }
        // Hand the tokens to the normal Supabase client so the rest of RADIUM
        // keeps using the existing session/profile/RLS/realtime code.
        const set=await this.client().auth.setSession({access_token:data.access_token,refresh_token:data.refresh_token});
        if(set.error) return {data:null,error:set.error};
        return {data:{user:set.data?.user||data.user,session:set.data?.session||data},error:null};
      }catch(e){
        if(e?.name==='AbortError'){
          return {data:null,error:new Error('Sign-in timed out. Check the device internet connection and try again.')};
        }
        const detail=e?.message||String(e); console.warn('RADIUM sign-in request failed:',detail);
        return {data:null,error:new Error('Sign-in could not be completed. Check the tournament connection and try again.')};
      }finally{clearTimeout(timer);}
    },
    async resetPassword(email,redirectTo){ return this.client().auth.resetPasswordForEmail(email,{redirectTo}); },
    async updatePassword(password){ return this.client().auth.updateUser({password}); },
    async signOut(){ return this.client().auth.signOut(); },
    async session(){ return this.client().auth.getSession(); },
    async select(table, query){
      const build=()=>{
        let q=this.client().from(table).select(query?.select||'*');
        if(query?.eq) Object.entries(query.eq).forEach(([k,v])=>q=q.eq(k,v));
        if(query?.order) q=q.order(query.order.column,{ascending:query.order.ascending!==false});
        return q;
      };
      if(query?.limit) return build().limit(query.limit);
      return readAll(table,build);
    },
    async selectIn(table, query, column, values){
      const list=Array.isArray(values)?[...new Set(values.filter(v=>v!==null&&v!==undefined))]:[];
      const out=[];
      // Long id lists are split so the request URL stays within limits.
      for(let i=0;i<list.length;i+=100){
        const chunk=list.slice(i,i+100);
        const build=()=>{
          let q=this.client().from(table).select(query?.select||'*');
          if(query?.eq) Object.entries(query.eq).forEach(([k,v])=>q=q.eq(k,v));
          q=q.in(column,chunk);
          if(query?.order) q=q.order(query.order.column,{ascending:query.order.ascending!==false});
          return q;
        };
        const r=await (query?.limit?build().limit(query.limit):readAll(table,build));
        if(r.error)return r;
        out.push(...(r.data||[]));
      }
      return {data:out,error:null};
    },
    async upsert(table, rows, options){ return this.client().from(table).upsert(rows,options||{onConflict:'id'}).select(); },
    async insert(table, rows){ return this.client().from(table).insert(rows).select(); },
    async insertOne(table, row){ const r=await this.client().from(table).insert(row).select().single(); return r; },
    async insertNoReturn(table, rows){ return this.client().from(table).insert(rows); },
    async upsertNoReturn(table, rows, options){ return this.client().from(table).upsert(rows,options||{onConflict:'id'}); },
    async update(table, values, filters){
      let q=this.client().from(table).update(values); Object.entries(filters||{}).forEach(([k,v])=>q=q.eq(k,v)); return q.select();
    },
    async rpc(functionName, args){ return this.client().rpc(functionName, args || {}); },
    async remove(table, filters){
      let q=this.client().from(table).delete(); Object.entries(filters||{}).forEach(([k,v])=>q=q.eq(k,v)); return q;
    },
    async removeIn(table, column, values, filters){
      const ids=Array.isArray(values)?values.filter(v=>v!==null&&v!==undefined):[];
      let result={data:null,error:null};
      for(let i=0;i<ids.length;i+=100){
        let q=this.client().from(table).delete();
        Object.entries(filters||{}).forEach(([k,v])=>q=q.eq(k,v));
        result=await q.in(column,ids.slice(i,i+100));
        if(result.error)return result;
      }
      return result;
    },
    subscribeMatches(tournamentId, callback){
      if(!state.enabled) return null;
      return this.client().channel('radium-matches-'+tournamentId).on('postgres_changes',{event:'*',schema:'public',table:'matches',filter:'tournament_id=eq.'+tournamentId},callback).subscribe();
    },
    subscribeAudit(tournamentId, callback){
      if(!state.enabled) return null;
      return this.client().channel('radium-audit-'+tournamentId).on('postgres_changes',{event:'INSERT',schema:'public',table:'audit_logs',filter:'tournament_id=eq.'+tournamentId},callback).subscribe();
    },
    statusText(){ return state.enabled && state.online ? 'CLOUD CONNECTED' : 'CLOUD DISCONNECTED'; }
  };
  // Supabase returns at most 1,000 rows per request, so read in pages.
  const PAGE_KEYS={category_players:['category_id','player_id']};
  async function readAll(table,build){
    const size=1000;
    const first=await build().range(0,size-1);
    if(first.error||(first.data||[]).length<size)return first;
    const out=[];
    for(let from=0;;from+=size){
      let q=build();
      (PAGE_KEYS[table]||['id']).forEach(k=>q=q.order(k,{ascending:true}));
      const r=await q.range(from,from+size-1);
      if(r.error)return r;
      out.push(...r.data);
      if(r.data.length<size)return {data:out,error:null};
    }
  }
  window.addEventListener('online',()=>{state.online=true;document.dispatchEvent(new CustomEvent('radium-db-status',{detail:state}));});
  window.addEventListener('offline',()=>{state.online=false;document.dispatchEvent(new CustomEvent('radium-db-status',{detail:state}));});
})();

/* Keep the app's own files on this device, so it opens fast on a slow connection. */
(function(){
  const me=document.currentScript?.src;
  if(!me||!('serviceWorker' in navigator)||!/^https?:$/.test(location.protocol))return;
  addEventListener('load',()=>{
    navigator.serviceWorker.register(new URL('../sw.js',me)).then(()=>navigator.serviceWorker.ready).then(r=>{
      setTimeout(()=>r.active?.postMessage({keep:[location.href,...performance.getEntriesByType('resource').map(e=>e.name)]}),3000);
    }).catch(e=>console.warn('RADIUM offline files:',e));
  });
})();
