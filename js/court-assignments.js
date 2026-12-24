/* RADIUM V141: fills Categories > Court Assignment. This code was in script_18.js,
   which the page never loaded. */
(function(){
  const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  const state=()=>window.__RADIUM_GET_DATA?.()||{};
  const empty=(host,text)=>{host.innerHTML='<div class="empty">'+esc(text)+'</div>'};
  let run=0;
  async function render(){
    const host=$('v31CategoryAssignments');if(!host)return;const mine=++run;
    const cats=state().categories||[],tid=window.RADIUM_CLOUD?.getId?.();
    if(!cats.length)return empty(host,'Create categories first.');
    if(!tid||!window.RADIUM_DB)return empty(host,'Open a tournament first.');
    empty(host,'Loading courts…');
    try{
      await window.RADIUM_DB.init();
      const [cr,ar]=await Promise.all([
        window.RADIUM_DB.select('courts',{select:'id,court_number,name,active',eq:{tournament_id:tid,active:true},order:{column:'court_number',ascending:true}}),
        window.RADIUM_DB.select('category_court_assignments',{select:'id,category_id,court_id',eq:{tournament_id:tid,active:true}})]);
      if(mine!==run)return;
      if(cr.error)throw cr.error;
      const courts=cr.data||[],rows=ar.error?[]:ar.data||[],map=new Map(rows.map(x=>[String(x.category_id),x]));
      /* categories are listed even if something else is missing, with the reason on top */
      const notes=[];
      if(!courts.length)notes.push('No courts are saved yet. Set the number of courts in Tournament Setup and save.');
      if(ar.error)notes.push('Saved assignments could not be read: '+ar.error.message);
      host.innerHTML=notes.map(n=>'<div class="empty">'+esc(n)+'</div>').join('')+cats.map(c=>{const a=map.get(String(c.id));return '<div class="v31-court-card"><b style="min-width:0;flex:1">'+esc(c.name)+'</b><select data-v31-cat="'+esc(c.id)+'"><option value="">No court</option>'+courts.map(x=>'<option value="'+esc(x.id)+'"'+(String(a?.court_id||'')===String(x.id)?' selected':'')+'>'+esc(x.name||('COURT '+x.court_number))+'</option>').join('')+'</select><button type="button" class="btn small primary" data-v31-assign="'+esc(c.id)+'">ASSIGN</button></div>'}).join('');
      host.querySelectorAll('[data-v31-assign]').forEach(btn=>btn.onclick=async()=>{
        const cid=btn.dataset.v31Assign,courtId=btn.parentElement.querySelector('select').value;
        if(!courtId)return alert('Select a court first.');
        btn.disabled=true;btn.textContent='SAVING…';
        try{
          const existing=map.get(String(cid)),by=window.RADIUM_AUTH?.user?.id||null;
          const r=existing
            ?await window.RADIUM_DB.update('category_court_assignments',{court_id:courtId,active:true,updated_at:new Date().toISOString(),assigned_by:by},{id:existing.id})
            :await window.RADIUM_DB.insert('category_court_assignments',{tournament_id:tid,category_id:cid,court_id:courtId,active:true,assigned_by:by});
          if(r.error)throw r.error;
          await applyToMatches(tid,cid,courtId);
          alert('Court assignment saved.');
          await render();
        }catch(e){alert('Unable to save the court assignment. '+(e?.message||e));btn.disabled=false;btn.textContent='ASSIGN'}
      });
    }catch(e){if(mine===run){console.error('Court assignment load failed:',e);empty(host,'Unable to load courts: '+(e?.message||e))}}
  }
  async function applyToMatches(tid,categoryId,courtId){
    if((state().categories||[]).find(c=>String(c.id)===String(categoryId))?.event==='Arnis Anyo')return;
    const r=await window.RADIUM_DB.select('matches',{select:'id,status',eq:{tournament_id:tid,category_id:categoryId}});if(r.error)throw r.error;
    for(const m of r.data||[]){
      if(['LIVE','COMPLETED','CANCELLED'].includes(String(m.status)))continue;
      const u=await window.RADIUM_DB.update('matches',{court_id:courtId,updated_at:new Date().toISOString()},{id:m.id});if(u.error)throw u.error;
    }
  }
  document.addEventListener('click',e=>{if(e.target.closest('[data-category-tab="courts"]'))setTimeout(render,0)});
  window.RADIUM_COURTS={render};
})();
