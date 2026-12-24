/* RADIUM V137: the add/edit forms open in popup windows.
   The original fields and buttons are MOVED into <dialog> elements, so the save and
   validation code is unchanged. Remove this file's <script> tag to get the old pages back. */
(function(){
  const $=id=>document.getElementById(id);
  if(!window.HTMLDialogElement||!$('savePlayer'))return;
  const role=()=>String(window.RADIUM_AUTH?.role||'').toUpperCase();
  const viewOnly=()=>['TABLE_OFFICIAL','ACCOUNTANT'].includes(role());
  const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e};
  const button=(text,cls,fn)=>{const b=el('button',cls,text);b.type='button';b.addEventListener('click',fn);return b};

  function popup(name,pageId,card,opts){
    const d=el('dialog','rx-dialog');d.id='rx-'+name;
    const head=el('div','rx-head'),title=el('h3'),x=button('✕','rx-close',()=>api.close());
    x.setAttribute('aria-label','Close');head.append(title,x);
    const body=el('div','rx-body');card.removeAttribute('data-player-tab-panel');card.hidden=false;body.append(card);d.append(head,body);
    document.querySelector('#'+pageId+' .content').append(d);
    let dirty=false;
    const edited=e=>{if(e.isTrusted)dirty=true;setTimeout(syncSegments,0)};
    d.addEventListener('input',edited);d.addEventListener('change',edited);d.addEventListener('click',()=>setTimeout(syncSegments,0));
    const api={dialog:d,
      open(text){title.textContent=text;dirty=false;if(!d.open)d.showModal();const t=$('toast');if(t)d.append(t);syncSegments();body.scrollTop=0},
      saved(){dirty=false;api.finish()},
      clean(){dirty=false},
      close(){
        if(opts.confirmClose&&!opts.confirmClose(dirty))return;
        if(!opts.confirmClose&&dirty&&!confirm('Close without saving your changes?'))return;
        opts.reset?.();api.finish()},
      finish(){const t=$('toast');if(t)document.body.append(t);d.close()}};
    d.addEventListener('cancel',e=>{e.preventDefault();api.close()});
    return api;
  }

  /* Dropdowns with few choices become tap buttons. The <select> stays and holds the value. */
  const segments=[];
  function segment(id){
    const s=$(id);if(!s)return;const box=el('span','rx-seg');box.setAttribute('role','group');
    [...s.options].forEach(o=>{const b=button(o.textContent,'',e=>{e.preventDefault();s.value=o.value;s.dispatchEvent(new Event('change',{bubbles:true}));syncSegments()});b.dataset.value=o.value;box.append(b)});
    s.classList.add('rx-sr');s.tabIndex=-1;s.after(box);segments.push([s,box]);
  }
  function syncSegments(){segments.forEach(([s,box])=>{[...box.children].forEach((b,i)=>{const on=s.value===b.dataset.value;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.disabled=s.disabled||!!s.options[i]?.disabled})})}
  const addButtons=[];
  function addButton(text,fn,needsEdit){const b=button(text,'btn primary rx-add',()=>{if(needsEdit&&viewOnly())return alert('This staff role has view-only player access.');fn()});if(needsEdit)addButtons.push(b);return b}
  const locked=()=>{try{return !!window.__RADIUM_GET_DATA?.().locked}catch(e){return false}};

  /* A save worked when the name box had text before the click and the save code emptied it.
     A failed check leaves the text there, so the popup stays open. */
  function whenSaved(buttonId,nameId,fn){let had=false;$(buttonId).addEventListener('click',()=>{had=$(nameId).value.trim()!==''},true);$(buttonId).addEventListener('click',()=>{if(had&&$(nameId).value==='')fn()})}

  /* ---------- Players ---------- */
  const pCard=document.querySelector('#playersPage .player-registration-card');
  const grid=pCard.querySelector('.player-info-grid');
  const more=el('details','rx-more field full');more.append(el('summary','', 'More details (player ID, nickname, seed, coach, photo)'));
  const moreGrid=el('div','rx-more-grid');more.append(moreGrid);
  ['pId','pNick','pSeed','pCoach','pPhoto'].forEach(i=>moreGrid.append($(i).closest('label')));grid.append(more);
  const optionalFilled=()=>['pNick','pSeed','pCoach','pPhoto'].some(i=>String($(i).value||'').trim());
  const players=popup('player','playersPage',pCard,{reset:()=>$('clearPlayer').click()});
  segment('pSex');
  pCard.querySelector('.section-header h3').textContent='';
  pCard.querySelector('.section-header').hidden=true;
  let addNext=false,keep=null;
  const next=button('SAVE AND ADD NEXT','btn rx-next',()=>{addNext=true;keep={team:$('pTeam').value,sex:$('pSex').value};$('savePlayer').click();addNext=false});
  $('savePlayer').after(next);
  if($('samplePlayers')){const extra=el('div','rx-extra');extra.append($('samplePlayers'));pCard.querySelector('.player-action-buttons').before(extra)}
  whenSaved('savePlayer','pName',()=>{
    if(addNext){players.clean();$('pTeam').value=keep.team;$('pSex').value=keep.sex;more.open=false;syncSegments();players.dialog.querySelector('.rx-body').scrollTop=0;$('pName').focus()}
    else players.saved();
  });
  $('clearPlayer').addEventListener('click',()=>{more.open=false;next.hidden=false;setTimeout(syncSegments,0)});
  function newPlayer(){$('clearPlayer').click();next.hidden=false;players.open('Add player');$('pName').focus()}
  const originalEditPlayer=window.editPlayer;
  window.editPlayer=id=>{originalEditPlayer(id);if($('playerId').value!==String(id))return;next.hidden=true;more.open=optionalFilled();players.open('Edit player: '+$('pName').value)};
  const master=document.querySelector('#playersPage .registered-players-card .section-header');
  master.append(addButton('+ ADD PLAYER',newPlayer,true));
  const entry=$('anyoEntryRegistrationCard');
  const entryBar=el('div','rx-bar');entryBar.dataset.playerTabPanel='registration';entryBar.hidden=true;entryBar.append(addButton('+ ADD PLAYER',newPlayer,true));
  entry?.before(entryBar);
  const regTab=document.querySelector('[data-player-tab="registration"]');if(regTab)regTab.textContent='GROUP ENTRIES';

  /* ---------- Categories ---------- */
  const catCard=$('catName').closest('.card');
  const createPanel=catCard.parentElement;
  const tools=el('div','card rx-presets');
  const h=el('div','section-header');h.append(el('h3','', 'Add categories'),addButton('+ NEW CATEGORY',newCategory));
  tools.append(h);
  const tip=catCard.querySelector('.tip');if(tip)tools.append(tip);
  const presetRow=el('div','button-grid three');
  ['depedCombativesPreset','depedAnyoElementaryPreset','depedAnyoSecondaryPreset'].forEach(i=>{if($(i))presetRow.append($(i))});
  tools.append(presetRow);
  const help=catCard.querySelector('.button-grid .help-text.full');if(help)tools.append(help);
  createPanel.prepend(tools);
  const categories=popup('category','categoriesPage',catCard,{reset:()=>$('clearCategory').click()});
  ['catSex','catEvent','catDraw'].forEach(segment);
  whenSaved('saveCategory','catName',()=>categories.saved());
  function newCategory(){if(locked())return alert('Tournament is locked. Unlock first.');$('clearCategory').click();categories.open('New category');$('catName').focus()}
  const originalEditCategory=window.editCategory;
  window.editCategory=id=>{originalEditCategory(id);if($('catId').value!==String(id))return;$('catEvent').dispatchEvent(new Event('change'));
    /* showing the matching fields must not replace the saved draw, sex or weigh-in values */
    originalEditCategory(id);categories.open('Edit category: '+$('catName').value)};
  const listHead=document.querySelector('[data-category-panel="list"] .section-header');
  listHead?.append(addButton('+ NEW CATEGORY',newCategory));

  /* ---------- Teams ---------- */
  const teamCard=$('teamName').closest('.card');
  const teamBar=el('div','rx-bar');teamCard.before(teamBar);
  const teams=popup('team','teamsPage',teamCard,{reset:()=>{$('teamName').value='';$('teamCoach').value=''}});
  teamBar.append(addButton('+ ADD TEAM',()=>{teams.open('Add team');$('teamName').focus()}));
  whenSaved('saveTeam','teamName',()=>teams.saved());

  /* ---------- Staff accounts ---------- */
  if($('createStaffBtn')){
    const staffCard=$('staffName').closest('.card'),result=$('staffCreateResult');
    const staffBar=el('div','rx-bar');staffCard.before(staffBar);
    const refresh=$('refreshStaffBtn');
    const staff=popup('staff','staffPage',staffCard,{
      confirmClose:dirty=>result.textContent.trim()?confirm('Close? Make sure you have copied the email and temporary password.'):(!dirty||confirm('Close without creating the account?')),
      reset:()=>{$('staffName').value='';$('staffEmail').value='';$('staffPassword').value='';result.innerHTML=''}});
    staffBar.append(addButton('+ NEW STAFF ACCOUNT',()=>{staff.open('New staff account');$('staffName').focus()}));
    if(refresh)staffBar.append(refresh);
  }

  /* ---------- Tabs (the buttons had no click code) ---------- */
  function tabs(kind){
    const buttons=[...document.querySelectorAll('[data-'+kind+'-tab]')];
    const show=name=>{
      buttons.forEach(b=>{const on=b.getAttribute('data-'+kind+'-tab')===name;b.classList.toggle('active',on);b.setAttribute('aria-selected',on);if(b.classList.contains('btn'))b.classList.toggle('primary',on)});
      document.querySelectorAll('[data-'+kind+'-panel],[data-'+kind+'-tab-panel]').forEach(p=>{p.hidden=(p.getAttribute('data-'+kind+'-panel')||p.getAttribute('data-'+kind+'-tab-panel'))!==name});
    };
    buttons.forEach(b=>b.addEventListener('click',()=>show(b.getAttribute('data-'+kind+'-tab'))));
    const first=buttons.find(b=>b.classList.contains('active'))||buttons[0];
    if(first)show(first.getAttribute('data-'+kind+'-tab'));
  }
  tabs('player');tabs('category');

  const applyRole=()=>addButtons.forEach(b=>{b.hidden=viewOnly()});
  if($('playersTable'))new MutationObserver(applyRole).observe($('playersTable'),{childList:true});
  applyRole();
})();
