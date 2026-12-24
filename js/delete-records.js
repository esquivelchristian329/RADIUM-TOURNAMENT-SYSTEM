/* RADIUM V142: deleting a player, team, category or Anyo group entry also deletes everything
   connected to it. The database does it in one step (radium_delete_cascade), so it is all or nothing. */
(function(){
  const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const SQL='supabase/migrations/20261224_radium_v142_delete_cascade.sql';
  const data=()=>window.__RADIUM_GET_DATA?.();
  const role=()=>String(window.RADIUM_AUTH?.role||'').toUpperCase();
  let busy=false;

  async function cascade(tid,kind,id,dryRun){
    const r=await window.RADIUM_DB.rpc('radium_delete_cascade',{p_tournament_id:tid,p_kind:kind,p_id:id,p_dry_run:dryRun});
    if(r.error){
      if(/PGRST202|42883|Could not find the function/i.test(r.error.code+' '+r.error.message))
        throw new Error('The database needs a one-time update before anything can be deleted.\nIn Supabase, open SQL Editor and run:\n'+SQL);
      throw r.error;
    }
    return r.data;
  }

  const LABELS=[['players','player(s)'],['anyoEntries','Anyo entry(ies)'],['groupEntries','   of these, Synchronized / Mixed group entry(ies)'],
    ['anyoScores','Anyo score sheet(s)'],['matches','combat match(es)'],['playedMatches','   of these, ALREADY PLAYED or running'],
    ['registrations','category registration(s)'],['drawLots','draw lot(s)'],['weighIns','weigh-in record(s)'],['medals','medal(s)'],
    ['attendance','team attendance record(s)'],['payments','PAYMENT record(s)'],['courtAssignments','court assignment(s)']];
  function question(kind,name,preview){
    const n=preview.counts,lines=LABELS.filter(([key])=>n[key]&&!(key==='players'&&kind==='player')).map(([key,label])=>label.startsWith(' ')?'   - '+n[key]+' '+label.trim():'• '+n[key]+' '+label);
    let text='DELETE '+kind+': '+name+'?';
    if(lines.length)text+='\n\nThis also permanently deletes:\n'+lines.join('\n');
    if(n.matches&&preview.bracketNames?.length)text+='\n\nThe whole bracket is removed (other players\' results too) for:\n'+preview.bracketNames.join('\n');
    if(n.groupEntries&&(kind==='player'||kind==='team'))text+='\n\nGroup entries are removed completely. Register the remaining members again if needed.';
    return text+'\n\nThis cannot be undone.';
  }

  // Take the deleted records off this screen, so nothing is saved back.
  function forgetOnScreen(kind,id,result){
    const d=data();
    const gone={players:new Set(result.players||[]),teams:new Set(kind==='team'?[id]:[]),categories:new Set(kind==='category'?[id]:[]),anyo_entries:new Set(result.entries||[])};
    window.RADIUM_CLOUD.dropDeleted(d,gone);
    d.registrations=(d.registrations||[]).filter(r=>!gone.teams.has(r.teamId));
    const reset=new Set(result.brackets||[]);
    for(const c of d.categories||[])if(reset.has(c.id))c.bracket=null;
    d.results=(d.results||[]).filter(r=>!reset.has(r.categoryId));
    d.medals=(d.medals||[]).filter(m=>!reset.has(m.categoryId)||m.source==='anyo');
    for(const p of d.players||[])if(p.categorySeeds&&kind==='category')delete p.categorySeeds[id];
    window.log?.(kind.toUpperCase()+' DELETED',id);
    window.renderAll?.();
  }

  async function run(kind,type,id,name){
    const cloud=window.RADIUM_CLOUD,tid=cloud?.getId?.();
    if(busy)return;busy=true;
    try{
      // Not saved to the database yet: it only exists on this screen.
      if(!tid||!UUID.test(String(id))){
        if(confirm('Delete '+kind+': '+name+'?')){forgetOnScreen(type,id,{players:type==='player'?[id]:type==='team'?data().players.filter(p=>p.teamId===id).map(p=>p.id):[],entries:type==='anyo_entry'?[id]:[]});cloud?.scheduleSync?.()}
        return;
      }
      if(!navigator.onLine)throw new Error('There is no internet connection. Deleting needs the database; try again when connected.');
      await window.RADIUM_DB.init();
      await cloud.exclusively(async()=>{
        const preview=await cascade(tid,type,id,true);
        if(preview?.found===false){forgetOnScreen(type,id,{players:type==='player'?[id]:[],entries:type==='anyo_entry'?[id]:[]});return}
        if(!confirm(question(kind,name,preview)))return;
        forgetOnScreen(type,id,await cascade(tid,type,id,false));
        window.toast?.('Deleted.');
      });
    }catch(e){
      console.error('RADIUM delete failed:',e);
      alert('NOT deleted: '+kind+' '+name+'\n\n'+(e?.message||e));
    }finally{busy=false}
  }

  function allowed(){
    if(['TABLE_OFFICIAL','ACCOUNTANT'].includes(role())){alert('Only an Admin or Tournament Manager can delete this.');return false}
    if(data().locked){alert('Unlock first');return false}
    return true;
  }
  const find=(list,id)=>(data()[list]||[]).find(x=>String(x.id)===String(id));
  window.deletePlayer=id=>{if(allowed())return run('player','player',id,find('players',id)?.name||'')};
  window.deleteTeam=id=>{if(allowed())return run('team','team',id,find('teams',id)?.name||'')};
  window.deleteCategory=id=>{if(allowed())return run('category','category',id,find('categories',id)?.name||'')};
  window.deleteAnyoEntry=id=>{
    if(!allowed())return;
    const e=find('anyoEntries',id);if(!e)return;
    const names=(e.memberIds||[]).map(x=>find('players',x)?.name).filter(Boolean).join(' + ');
    return run('group entry','anyo_entry',id,names||e.number||'');
  };
})();
