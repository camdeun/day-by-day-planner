(function(){
  'use strict';
  const key='alisia-planner-welcome-font-v1';
  const phrase='Welcome, '+(window.PlannerAccount?.username||'you')+'!';
  const safePhrase=phrase.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // Retain all previous IDs so existing user preferences continue working.
  const local=[
    ['original','Original handwritten','Handwritten','Caveat · relaxed and natural'],
    ['bold','Bold handwritten','Handwritten','Caveat Bold · expressive'],
    ['soft','Soft script','Handwritten','Segoe Script if installed'],
    ['classic','Classic calligraphy','Calligraphy','Chancery · graceful pen strokes'],
    ['airy','Airy calligraphy','Calligraphy','Chancery · widely spaced'],
    ['brush','Brush script','Brush','Brush Script MT if installed'],
    ['elegant','Elegant italic','Elegant','Cormorant Garamond · serif alternative'],
    ['journal','Journal script','Handwritten','Caveat · airy everyday handwriting'],
    ['signature','Signature script','Handwritten','Caveat · sweeping slant'],
    ['ink','Ink brush','Brush','Caveat Bold · wide, angled strokes'],
    ['royal','Royal calligraphy','Calligraphy','Chancery · dramatic weight'],
    ['compact','Petite calligraphy','Calligraphy','Chancery · delicately condensed'],
    ['flourish','Flourished calligraphy','Calligraphy','Chancery · generous flourish spacing'],
    ['cursive-italic','Soft italic','Elegant','Cormorant · light, spaced lettering']
  ].map(([id,name,group,detail])=>({id,name,group,detail}));
  const online=[
    ['Allura','Calligraphy'],['Alex Brush','Calligraphy'],['Great Vibes','Calligraphy'],['Parisienne','Calligraphy'],
    ['Pinyon Script','Calligraphy'],['Tangerine','Calligraphy'],['Italianno','Calligraphy'],['Qwigley','Calligraphy'],
    ['Mrs Saint Delafield','Calligraphy'],['Herr Von Muellerhoff','Calligraphy'],['The Nautigal','Calligraphy'],
    ['Dancing Script','Handwritten'],['Sacramento','Handwritten'],['Marck Script','Handwritten'],['Kalam','Handwritten'],
    ['Bad Script','Handwritten'],['Homemade Apple','Handwritten'],['Cookie','Handwritten'],['Caveat Brush','Handwritten'],
    ['Pacifico','Brush'],['Satisfy','Brush'],['Lobster','Brush'],['Yellowtail','Brush'],['Courgette','Brush'],
    ['Kaushan Script','Brush'],['Mr Dafoe','Brush']
  ].map(([name,group])=>({id:'web-'+name.toLowerCase().replace(/ /g,'-'),name,group,detail:'Online font',family:name}));
  const options=[...local,...online];
  const get=value=>options.find(o=>o.id===value)||options[0];
  let saved='original', sheetPromise=null;
  try{saved=get(localStorage.getItem(key)).id}catch{}
  const fallback=o=>o.group==='Calligraphy'?'PlannerChancery, cursive':o.group==='Brush'?'Caveat, cursive':'Caveat, cursive';
  function loadOnline(){
    if(sheetPromise)return sheetPromise;
    sheetPromise=new Promise(resolve=>{
      const link=document.createElement('link');
      link.rel='stylesheet';
      const families=online.map(o=>o.name).sort().map(name=>'family='+encodeURIComponent(name).replace(/%20/g,'+')).join('&');
      // Do not send the user’s chosen name to the font provider.
      link.href='https://fonts.googleapis.com/css2?'+families+'&display=swap';
      link.onload=()=>resolve(true);link.onerror=()=>resolve(false);
      document.head.append(link);
      setTimeout(()=>resolve(false),9000);
    });
    return sheetPromise;
  }
  function apply(value){
    const o=get(value),root=document.documentElement;
    root.dataset.welcomeFont=o.id;
    root.classList.toggle('online-welcome-font',!!o.family);
    if(o.family){
      root.style.setProperty('--online-welcome-family','"'+o.family+'", '+fallback(o));
      loadOnline();
    }else root.style.removeProperty('--online-welcome-family');
  }
  apply(saved);
  document.addEventListener('DOMContentLoaded',()=>{
    const open=document.getElementById('welcomeFontOpen');if(!open)return;
    const dialog=document.createElement('dialog');dialog.id='welcomeFontDialog';dialog.setAttribute('aria-labelledby','welcomeFontTitle');
    const groups=['All','Calligraphy','Handwritten','Brush','Elegant','Built-in'];
    dialog.innerHTML='<form id="welcomeFontForm"><div class="dialog-head"><h2 id="welcomeFontTitle">Choose your welcome font</h2><button type="button" class="icon-button" data-font-cancel aria-label="Close">×</button></div><p class="theme-help">Try '+options.length+' styles for your welcome message. Your planner colors and other fonts stay the same.</p><div class="font-search-row"><input id="fontSearch" type="search" aria-label="Search fonts" placeholder="Search font names"><span id="fontCount" class="font-count" aria-live="polite"></span></div><div class="font-filters" role="group" aria-label="Filter font styles">'+groups.map(g=>'<button type="button" class="category-chip" data-font-group="'+g+'" aria-pressed="'+(g==='All')+'">'+g+'</button>').join('')+'</div><p class="font-online-status" id="fontOnlineStatus" role="status">Online fonts use an internet connection; built-in styles are always available.</p><div class="font-preview-area" aria-label="Selected style preview"><span id="fontPreviewName"></span><span id="fontPreview" class="font-preview-text">'+safePhrase+'</span></div><div class="font-scroll"><fieldset class="font-options"><legend class="sr-only">Welcome font style</legend>'+options.map(o=>'<label class="font-choice" data-id="'+o.id+'" data-group="'+o.group+'"><input type="radio" name="welcomeFont" value="'+o.id+'"><span class="font-choice-copy"><span class="font-choice-name">'+o.name+'</span><span class="font-sample font-'+o.id+(o.family?' online-font-sample':'')+'" '+(o.family?'style=\'font-family:"'+o.family+'", '+fallback(o)+'\'':'')+' aria-hidden="true">'+safePhrase+'</span><span class="font-choice-detail">'+o.detail+'</span></span></label>').join('')+'<p id="fontEmpty" class="theme-help" hidden>No matching fonts. Try a different search.</p></fieldset></div><p class="theme-help" id="fontStatus" role="status" hidden></p><div class="dialog-actions theme-actions"><button type="button" class="secondary" id="fontReset">Reset font</button><div class="spacer"></div><button type="button" class="secondary" data-font-cancel>Cancel</button><button class="primary" type="submit">Save font</button></div></form>';
    document.body.append(dialog);
    const form=dialog.querySelector('form'),status=dialog.querySelector('#fontStatus'),notice=dialog.querySelector('#fontOnlineStatus');
    const search=dialog.querySelector('#fontSearch'),cards=[...dialog.querySelectorAll('.font-choice')],preview=dialog.querySelector('#fontPreview');
    let group='All';
    function choose(value){
      const o=get(value);form.elements.welcomeFont.value=o.id;apply(o.id);
      preview.className='font-preview-text font-'+o.id;
      preview.style.fontFamily=o.family?'"'+o.family+'", '+fallback(o):'';
      dialog.querySelector('#fontPreviewName').textContent=o.name;
    }
    function filter(){
      const q=search.value.trim().toLowerCase();let count=0;
      cards.forEach(card=>{const o=get(card.dataset.id),show=(group==='All'||(group==='Built-in'?!o.family:o.group===group))&&(!q||(o.name+' '+o.group+' '+o.detail).toLowerCase().includes(q));card.hidden=!show;if(show)count++});
      dialog.querySelector('#fontCount').textContent=count+' of '+options.length;dialog.querySelector('.font-scroll').scrollTop=0;
      dialog.querySelector('#fontEmpty').hidden=count!==0;
      dialog.querySelectorAll('[data-font-group]').forEach(b=>{const active=b.dataset.fontGroup===group;b.classList.toggle('chosen',active);b.setAttribute('aria-pressed',active)});
    }
    async function verifyOnline(){
      notice.textContent='Loading online script fonts… Built-in styles are already available.';
      const loaded=await loadOnline();
      if(!loaded){
        notice.textContent='Online fonts could not load. Their previews use built-in fallback lettering; you can try again on a connected browser.';
        cards.filter(c=>get(c.dataset.id).family).forEach(c=>c.querySelector('.font-choice-detail').textContent='Online · fallback preview');
        return;
      }
      const results=await Promise.all(online.map(async o=>{try{const faces=await document.fonts.load('32px "'+o.family+'"',phrase);return {o,ok:faces.length>0}}catch{return {o,ok:false}}}));
      const count=results.filter(r=>r.ok).length;
      results.forEach(({o,ok})=>{const card=cards.find(c=>c.dataset.id===o.id);card.querySelector('.font-choice-detail').textContent=ok?'Online font':'Online · fallback preview'});
      notice.textContent=count===online.length?'All '+online.length+' online fonts are ready. Built-in styles also work offline.':count+' of '+online.length+' online fonts loaded. Unavailable previews use built-in fallback lettering.';
    }
    open.addEventListener('click',()=>{search.value='';group='All';filter();choose(saved);status.hidden=true;dialog.showModal();verifyOnline()});
    dialog.querySelectorAll('[data-font-group]').forEach(b=>b.addEventListener('click',()=>{group=b.dataset.fontGroup;filter()}));
    search.addEventListener('input',filter);
    form.addEventListener('change',e=>{if(e.target.name==='welcomeFont')choose(e.target.value)});
    dialog.querySelector('#fontReset').addEventListener('click',()=>{group='All';search.value='';filter();choose('original')});
    dialog.querySelectorAll('[data-font-cancel]').forEach(b=>b.addEventListener('click',()=>{apply(saved);dialog.close()}));
    dialog.addEventListener('cancel',()=>apply(saved));
    form.addEventListener('submit',e=>{e.preventDefault();const next=get(form.elements.welcomeFont.value).id;try{localStorage.setItem(key,next);saved=next;apply(next);dialog.close()}catch{status.hidden=false;status.textContent='Your browser could not save the font. Check browser storage settings.'}});
    window.addEventListener('storage',e=>{if(e.key===key){saved=get(e.newValue).id;if(!dialog.open)apply(saved)}});
  });
})();
