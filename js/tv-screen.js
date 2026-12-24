/* RADIUM V138: TV screen for both scoreboards.
   This page stays the only place where scoring and timing happen. The TV window is a
   picture of it, redrawn 20 times a second, with the buttons hidden. No internet needed. */
(function(){
  const combat=!!document.getElementById('blueScore');
  const name='radium_tv_'+(combat?'combat':'anyo');
  let tv=null,loop=null,openBtn,startBtn;

  const css=`
  html.rx-tv,html.rx-tv body{overflow:hidden!important;background:#07142d}
  html.rx-tv body *{pointer-events:none!important;caret-color:transparent}
  html.rx-tv button,html.rx-tv .rx-tv-hide{display:none!important}
  html.rx-tv input,html.rx-tv select{appearance:none!important;-webkit-appearance:none!important;-moz-appearance:textfield!important;outline:0!important}
  html.rx-tv input::-webkit-inner-spin-button{-webkit-appearance:none}
  /* combative */
  html.rx-tv .score-section .controls,html.rx-tv .center>.controls,html.rx-tv .winner-buttons,html.rx-tv .penalty:has(button){display:none!important}
  html.rx-tv body .scoreboard{height:100vh;height:100dvh;min-height:0}
  html.rx-tv body .top{grid-template-columns:minmax(0,1fr) 36vw minmax(0,1fr)}
  html.rx-tv body .panel h2{font-size:min(3.4vw,7vh)}
  html.rx-tv body .panel .score-input{font-size:min(17vw,40vh)!important}
  html.rx-tv body .center .timer{font-size:min(7.6vw,19vh)!important}
  html.rx-tv body .penalties{grid-template-columns:repeat(3,minmax(0,1fr))}
  html.rx-tv body .penalty{min-height:8vh;opacity:.45}
  html.rx-tv body .penalty:has(.check:checked){opacity:1}
  html.rx-tv body .penalty-title{font-size:min(1.5vw,3vh)}
  html.rx-tv body .center>#matchFormat{font-size:min(1vw,2.2vh);text-align:center}
  html.rx-tv body .center>#round{font-size:min(3vw,6vh);height:auto;text-align:center}
  html.rx-tv body .center>.round-label{font-size:min(1.2vw,2.4vh)}
  html.rx-tv body .round-card :is(h3,.winner-display,.round-score,div){font-size:min(1.5vw,3vh)}
  /* anyo */
  html.rx-tv .deduction-settings,html.rx-tv .overlay,html.rx-tv .timer-controls,html.rx-tv .actions{display:none!important}
  html.rx-tv body .deduct-row{justify-content:center;gap:2vw}
  html.rx-tv body .deduct-row :is(span,b,output){font-size:min(2vw,3.6vh)!important}
  html.rx-tv body .screen{height:100vh;height:100dvh;min-height:0}
  html.rx-tv body .screen .top{flex:1 1 0;min-height:0}
  html.rx-tv body .screen .eventbar{height:11vh;flex:0 0 11vh}
  html.rx-tv body .screen .judges{height:27vh;flex:0 0 27vh;min-height:0}
  html.rx-tv body .screen .judge{min-height:0}
  html.rx-tv body .screen .judge-head{height:6vh;flex:none;font-size:min(1.8vw,3vh)}
  html.rx-tv body .screen .judge-score{flex:1;min-height:0;height:auto}
  html.rx-tv body .screen .judge-score input{height:100%;min-height:0;padding:0;font-size:min(9vw,16vh)!important}
  html.rx-tv body .screen .bottom-info{height:10vh;flex:0 0 10vh}
  html.rx-tv body .screen .bottom-info .info-value,html.rx-tv body .screen .name-hidden strong{font-size:min(2.6vw,4.6vh)}
  .rx-tv-note{position:fixed;left:50%;bottom:3vh;transform:translateX(-50%);z-index:2147483647;background:#f6c21a;color:#07142d;font:700 16px system-ui,sans-serif;padding:12px 20px;border-radius:10px;text-align:center;max-width:90vw}
  :fullscreen .rx-tv-note.rx-hint{display:none}
  `;
  const skip=n=>n.nodeType===1&&(n.tagName==='SCRIPT'||n.tagName==='STYLE'||n.tagName==='LINK'||n.tagName==='AUDIO'||n.hasAttribute('data-rx-control'));

  /* Make the TV copy match this page, changing only what differs. */
  function mirror(from,to){
    if(from.nodeType!==1){if(to.nodeValue!==from.nodeValue)to.nodeValue=from.nodeValue;return}
    for(const a of from.attributes)if(!a.name.startsWith('on')&&to.getAttribute(a.name)!==a.value)to.setAttribute(a.name,a.value);
    for(const a of [...to.attributes])if(!from.hasAttribute(a.name))to.removeAttribute(a.name);
    const kids=[...from.childNodes].filter(n=>!skip(n));
    kids.forEach((kid,i)=>{
      let copy=to.childNodes[i];
      if(!copy){copy=to.appendChild(to.ownerDocument.importNode(kid,false))}
      else if(copy.nodeName!==kid.nodeName){const fresh=to.ownerDocument.importNode(kid,false);copy.replaceWith(fresh);copy=fresh}
      mirror(kid,copy);
    });
    while(to.childNodes.length>kids.length)to.lastChild.remove();
    if(from.tagName==='INPUT'){if(to.value!==from.value&&from.type!=='file')to.value=from.value;to.checked=from.checked}
    if(from.tagName==='SELECT'||from.tagName==='TEXTAREA')to.value=from.value;
  }

  function note(doc,text,cls){
    doc.querySelectorAll('.rx-tv-note').forEach(n=>n.remove());
    if(!text)return;const n=doc.createElement('div');n.className='rx-tv-note '+(cls||'');n.textContent=text;doc.documentElement.append(n);
  }

  function build(){
    const d=tv.document;
    d.documentElement.className='rx-tv';
    d.head.innerHTML='';
    const meta=d.createElement('meta');meta.setAttribute('charset','utf-8');d.head.append(meta);
    const base=d.createElement('base');base.href=location.href;d.head.append(base);
    /* copy the style rules as text, in the same order, so the TV needs no downloads */
    for(const sheet of document.styleSheets){
      if(sheet.ownerNode?.hasAttribute('data-rx-control'))continue;
      try{const copy=d.createElement('style');copy.textContent=[...sheet.cssRules].map(r=>r.cssText).join('\n');d.head.append(copy)}catch(e){}
    }
    const st=d.createElement('style');st.textContent=css;d.head.append(st);
    d.title='RADIUM TV SCREEN';
    d.body.innerHTML='';
    note(d,'Drag this window to the TV, then click it once for full screen.','rx-hint');
    const full=()=>{if(!d.fullscreenElement)d.documentElement.requestFullscreen?.().catch(()=>{})};
    d.addEventListener('click',full);
    d.addEventListener('keydown',e=>{
      e.preventDefault();
      if(e.key.toLowerCase()==='f')return full();
      /* keys pressed while the TV window has focus still control the match */
      document.body.dispatchEvent(new KeyboardEvent('keydown',{key:e.key,code:e.code,bubbles:true,cancelable:true}));
    });
  }

  function draw(){
    if(startBtn){const on=typeof isRunning!=='undefined'&&isRunning;const t=on?'❚❚ PAUSE':'▶ START';if(startBtn.textContent!==t){startBtn.textContent=t;startBtn.classList.toggle('running',on)}}
    if(!tv)return;
    if(tv.closed){tv=null;openBtn.textContent='📺 TV SCREEN';return}
    try{
      if(!tv.document.documentElement.classList.contains('rx-tv')||!tv.document.body)build();
      mirror(document.body,tv.document.body);
    }catch(e){console.warn('TV screen:',e)}
  }

  function openTv(){
    const w=window.open('',name,'popup=yes,width=1280,height=720');
    if(!w)return alert('The browser blocked the TV window. Allow pop-ups for this site, then press TV SCREEN again.');
    tv=w;build();draw();openBtn.textContent='📺 TV SCREEN OPEN';tv.focus();
  }

  function control(tag,cls,text,fn){const b=document.createElement(tag);b.type='button';b.className=cls;b.textContent=text;b.setAttribute('data-rx-control','');b.addEventListener('click',()=>{b.blur();fn()});return b}

  openBtn=control('button','fullscreen-btn rx-tv-open','📺 TV SCREEN',openTv);
  if(combat){
    openBtn.id='rxTvBtn';
    document.querySelector('.center>.controls').append(openBtn);
    startBtn=control('button','rx-start','▶ START',()=>{if(isRunning)pauseTimer();else startTimer();draw()});
    startBtn.id='rxStartBtn';
    document.querySelector('.center>.controls').before(startBtn);
  }else{
    openBtn.className='fullscreen fullscreen-top rx-tv-open';openBtn.id='rxTvBtn';
    document.getElementById('fullscreenBtn').before(openBtn);
  }
  const own=document.createElement('style');own.setAttribute('data-rx-control','');
  own.textContent=`
  html body .center>.rx-start{min-height:52px;border:0;border-radius:10px;background:#1f9d55;color:#fff;font-size:20px;font-weight:800;cursor:pointer}
  html body .center>.rx-start.running{background:#f6c21a;color:#07142d}
  html body .center .rx-tv-open{grid-column:1/-1;background:transparent;color:#fff;border:1px solid #f6c21a}
  html body .header .rx-tv-open{right:170px!important}
  @media (max-width:900px){html body .rx-tv-open{display:none!important}}`;
  document.head.append(own);

  loop=setInterval(draw,50);
  window.addEventListener('pagehide',()=>{if(tv&&!tv.closed)try{note(tv.document,'The scoreboard on the laptop was closed. Open it again and press TV SCREEN.')}catch(e){}});
})();
