(function () {
  "use strict";
  const key = 'alisia-planner-theme-v1';
  const defaults = { page: '#f8f7fb', cards: '#ffffff', accent: '#7257ac', banner: '#e8def8', sidebar: '#ffffff' };
  const colors = Object.entries({page:'Page background',cards:'Cards & components',accent:'Buttons & highlights',banner:'Welcome & page banners',sidebar:'Navigation sidebar'});
  const valid = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
  const envelopeItems = [
    ['calendar','Calendar','#dfd3ef'],['priorities','Priorities','#efdbc2'],['trips','Trips','#cdddf0'],
    ['finances','Finances','#cbe1d1'],['wellness','Wellness','#edd0d9'],['notebook','Notebook','#dcd0e7'],['groceries','Groceries','#e4e4bf']
  ];
  const iconItems = [
    ['tasks','Tasks for the day','#eee7fb'],['completed','Completed','#e5f4ec'],
    ['priorities','High priorities','#fdf0df'],['wellness','Wellness habits','#f9e7ec']
  ];
  const pages = [['tasks','To-do list'],...envelopeItems.map(([k,l])=>[k,l])];
  const sections = [
    {title:'At a glance envelopes',kind:'envelope',items:envelopeItems},
    {title:'Daily summary icons',kind:'icon',items:iconItems},
    {title:'Overview panels',kind:'panel',items:[
      ...iconItems.map(([k,l])=>[k,l+' card','#ffffff']),
      ['todo','Daily to-do list','#ffffff'],['stamp','Welcome completion badge','#ffffff'],['progress','Daily progress bar','#7257ac']
    ]},
    {title:'Individual page banners',kind:'banner',items:[['overview','Welcome banner'],...pages]},
    {title:'Individual page icons',kind:'pageicon',items:pages},
    {title:'Individual page panels',kind:'pagepanel',items:pages},
    {title:'Page progress bars',kind:'pageprogress',items:[['priorities','Priority progress bar'],['wellness','Wellness progress bar'],['groceries','Shopping progress bar']]}
  ];
  const textSections = [
    {title:'Envelope lettering',kind:'text-envelope',items:envelopeItems},
    {title:'Daily summary & overview text',kind:'text-panel',items:[
      ...iconItems.map(([k,l])=>[k,l+' text']),
      ['todo','Daily to-do list text'],['stamp','Completion badge text'],['progress','Daily progress text']
    ]},
    {title:'Welcome & page banner text',kind:'text-banner',items:[['overview','Welcome banner'],...pages]},
    {title:'Category page text',kind:'text-pagepanel',items:pages},
    {title:'Page progress text',kind:'text-pageprogress',items:[['priorities','Priority progress text'],['wellness','Wellness progress text'],['groceries','Shopping progress text']]},
    {title:'Navigation & general text',kind:'text-general',items:[['navigation','Sidebar labels'],['page','Page headings & dates'],['buttons','Button labels']]}
  ];
  const groups = [['envelopes','All envelopes'],['icons','All daily summary icons'],['text','All section text']];
  const itemKeys=[...sections,...textSections].flatMap(({kind,items})=>items.map(([k])=>kind+'-'+k));
  const pick=(obj,keys)=>Object.fromEntries(keys.filter(k=>valid(obj?.[k])).map(k=>[k,obj[k]]));
  const sanitize = obj => ({...Object.fromEntries(colors.map(([k]) => [k, valid(obj?.[k]) ? obj[k] : defaults[k]])),groups:pick(obj?.groups,groups.map(([k])=>k)),individual:pick(obj?.individual,itemKeys)});
  let saved = sanitize(defaults);
  try { saved = sanitize(JSON.parse(localStorage.getItem(key))); } catch {}
  const rgb = h => h.match(/[0-9a-f]{2}/gi).map(n=>parseInt(n,16));
  const lum = h => rgb(h).map(n => {n/=255;return n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4)}).reduce((s,n,i)=>s+n*[.2126,.7152,.0722][i],0);
  const contrast = (a,b) => (Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
  const ink = bg => contrast('#29253b',bg)>=4.5?'#29253b':contrast('#ffffff',bg)>=4.5?'#ffffff':'#000000';
  const mix = (a,b,t) => '#'+rgb(a).map((n,i)=>Math.round(n*(1-t)+rgb(b)[i]*t).toString(16).padStart(2,'0')).join('');
  const readable = (candidate,bg) => contrast(candidate,bg)>=4.5?candidate:ink(bg);
  const custom = t => colors.some(([k])=>t[k]!==defaults[k]);
  const clone = t => sanitize(t);
  const style = document.createElement('style');
  style.id='individual-theme-rules';
  document.head.append(style);
  function inherited(t,kind,k,fallback){
    if(kind==='envelope') return t.groups.envelopes || (custom(t)?mix(t.cards,t.accent,.25):fallback);
    if(kind==='icon') return t.groups.icons || (custom(t)?mix(t.cards,t.accent,.11):fallback);
    if(kind==='banner') return t.banner;
    if(kind==='panel' && k==='progress')return t.accent;
    if(kind==='pageprogress')return custom(t)?t.accent:'#ab8bd9';
    return t.cards;
  }
  function textBase(t,kind,k){
    if(t.groups.text)return t.groups.text;
    const part=kind.slice(5);
    if(part==='general')return ink(k==='navigation'?t.sidebar:k==='buttons'?t.accent:t.page);
    if(part==='envelope'){
      const bg=t.individual['envelope-'+k]||t.groups.envelopes;
      if(bg)return ink(mix(bg,'#ffffff',.16));
      if(!custom(t))return {calendar:'#49365b',priorities:'#644021',trips:'#344c68',finances:'#345340',wellness:'#703d51',notebook:'#564261',groceries:'#4e532c'}[k];
      return ink(t.cards);
    }
    if(part==='banner')return ink(t.individual['banner-'+k]||t.banner);
    if((part==='panel' && k==='progress')||part==='pageprogress')return readable(t.accent,mix(t.cards,t.accent,.11));
    return ink(t.individual[part+'-'+k]||t.cards);
  }
  function surface(bg,accent){
    const fg=ink(bg),soft=mix(bg,accent,.11);
    return 'background:'+bg+';color:'+fg+';--surface:'+bg+';--text:'+fg+';--muted:'+readable(mix(fg,bg,.30),bg)+';--line:'+mix(bg,fg,.13)+';--soft:'+soft+';--soft-ink:'+readable(accent,soft);
  }
  function individualRules(t){
    const rules=[];
    const add=(sel,body)=>rules.push(sel+'{'+body+'}');
    for(const {kind,items} of sections)for(const [k,,fallback] of items){
      const group=kind==='envelope'?'envelopes':kind==='icon'?'icons':null;
      const bg=t.individual[kind+'-'+k] || (group && t.groups[group]);
      if(!bg)continue;
      if(kind==='envelope'){
        const light=mix(bg,'#ffffff',.32),dark=mix(bg,'#000000',.16),wax=mix(bg,'#000000',.35);
        const fg=ink(mix(bg,light,.5));
        add('body .glance-envelope[href="'+k+'.html"]','--paper:'+bg+';--paper-light:'+light+';--paper-dark:'+dark+';--paper-fold:'+mix(bg,'#ffffff',.13)+';--paper-ink:'+fg+';--wax:'+wax+';--wax-dark:'+mix(wax,'#000000',.34));
        add('body .glance-envelope[href="'+k+'.html"] .envelope-seal','color:'+ink(wax));
      }else if(kind==='icon'){
        add('body .summary-icon[data-color-part="'+k+'"]','background:'+bg+';color:'+ink(bg));
      }else if(kind==='panel' && k==='progress'){
        add('body[data-page="overview"] #progressBar','background:'+bg);
      }else if(kind==='panel'){
        const sel=k==='todo'?'body[data-page="overview"] #tasks':k==='stamp'?'body[data-page="overview"] .progress-stamp':'body[data-page="overview"] .summary-card[data-color-part="'+k+'"]';
        add(sel,surface(bg,t.accent));
        add(sel+' small','color:'+readable(mix(ink(bg),bg,.24),bg));
        if(k==='stamp')add(sel+' strong','color:'+readable(t.accent,bg));
      }else if(kind==='banner'){
        const sel='body[data-page="'+k+'"] '+(k==='overview'?'.hero':'.page-hero');
        add(sel,'background:linear-gradient(110deg,'+bg+','+mix(bg,t.accent,.11)+');--banner-ink:'+ink(bg)+';--banner-muted:'+readable(mix(ink(bg),bg,.25),bg));
        add(sel+' h1,'+sel+' h1 span,'+sel+' p','color:'+ink(bg));
      }else if(kind==='pageicon'){
        add('body[data-page="'+k+'"] .page-icon','background:'+bg+';color:'+ink(bg));
      }else if(kind==='pageprogress'){
        add('body[data-page="'+k+'"] .section-progress .progress-track>div','background:'+bg);
      }else if(kind==='pagepanel'){
        add('body[data-page="'+k+'"] main .card',surface(bg,t.accent));
      }
    }
    // Text-specific overrides apply after background colors. No color change
    // is forced until the user chooses one; auto contrast remains the default.
    const words=':is(h1,h2,h3,h4,h5,p,small,strong,label,li,dt,dd,.tag,.empty,.amount,.selected-note,.calendar-key,.weekdays span,.day,.mood-button,.item-title,.item-meta,.note-meta,.countdown)';
    for(const {kind,items} of textSections)for(const [k] of items){
      const color=t.individual[kind+'-'+k]||t.groups.text;
      if(!color)continue;
      const declaration='color:'+color+';--text:'+color+';--muted:'+color+';--soft-ink:'+color;
      if(kind==='text-envelope'){
        const sel='body .glance-envelope[href="'+k+'.html"]';
        add(sel,'--paper-ink:'+color);
        add(sel+' .envelope-caption,'+sel+' .envelope-caption :is(h3,strong,small)','color:'+color+';opacity:1');
      }else if(kind==='text-panel'){
        const sel=k==='todo'?'body[data-page="overview"] #tasks':k==='stamp'?'body[data-page="overview"] .progress-stamp':k==='progress'?'body[data-page="overview"] #tasks .progress-area':'body[data-page="overview"] .summary-card[data-color-part="'+k+'"]';
        add(sel,declaration);
        add(sel+' '+words,'color:'+color);
        if(k==='progress')add(sel+' span','color:'+color);
      }else if(kind==='text-banner'){
        const sel='body[data-page="'+k+'"] '+(k==='overview'?'.hero-text':'.page-hero-content');
        add(sel,declaration);
        add(sel+' :is(h1,h1 span,p)','color:'+color);
      }else if(kind==='text-pageprogress'){
        const sel='body[data-page="'+k+'"] main .card .section-progress';
        add(sel,declaration);
        add(sel+' :is(span,strong,small)','color:'+color);
      }else if(kind==='text-pagepanel'){
        const sel='body[data-page="'+k+'"] main .card';
        add(sel,declaration);
        add(sel+' '+words,'color:'+color);
      }else if(kind==='text-general'){
        if(k==='navigation'){
          add('body .sidebar,body .sidebar nav a,body .sidebar nav a.active,body .sidebar :is(a,small,strong,p,.nav-label,.navicon)','color:'+color);
        }else if(k==='page'){
          add('body main :is(.topbar,.breadcrumb,.breadcrumb span,.breadcrumb strong,.current-date,.glance-section>h2,footer,footer span,footer small)','color:'+color);
        }else{
          add('body main button:not(.day):not(.check),body .sidebar button','color:'+color);
        }
      }
    }
    style.textContent=rules.join('\n');
  }
  function apply(theme) {
    const root=document.documentElement;
    const surfaceInk=ink(theme.cards), sideInk=ink(theme.sidebar), bannerInk=ink(theme.banner), pageInk=ink(theme.page);
    const changes = {
      '--bg':theme.page,'--surface':theme.cards,'--side-surface':theme.sidebar,'--purple':theme.accent,'--purple-dark':mix(theme.accent,ink(theme.accent),.16),
      '--banner':theme.banner,'--banner-end':mix(theme.banner,theme.accent,.15),'--button-ink':ink(theme.accent),
      '--text':surfaceInk,'--page-ink':pageInk,'--sidebar-ink':sideInk,'--banner-ink':bannerInk,
      '--muted':readable(mix(surfaceInk,theme.cards,.32),theme.cards),'--line':mix(theme.cards,surfaceInk,.13),
      '--soft':mix(theme.cards,theme.accent,.11),'--soft-ink':readable(theme.accent,mix(theme.cards,theme.accent,.11)),
      '--nav-soft':mix(theme.sidebar,theme.accent,.15),'--nav-ink':readable(theme.accent,mix(theme.sidebar,theme.accent,.15)),
      '--banner-muted':readable(mix(bannerInk,theme.banner,.25),theme.banner),'--page-muted':readable(mix(pageInk,theme.page,.28),theme.page)
    };
    for(const [k,v] of Object.entries(changes))root.style.setProperty(k,v);
    root.classList.toggle('custom-theme',custom(theme));
    individualRules(theme);
  }
  apply(saved);
  document.addEventListener('DOMContentLoaded',()=>{
    const open=document.getElementById('themeOpen');
    if(!open)return;
    const dialog=document.createElement('dialog');
    dialog.id='themeDialog';
    dialog.setAttribute('aria-labelledby','themeTitle');
    let draft=clone(saved);
    const globalRows=colors.map(([k,label])=>'<label class="theme-row" for="theme-'+k+'"><span>'+label+'<small id="hex-'+k+'"></small></span><input type="color" id="theme-'+k+'" data-global="'+k+'"></label>').join('');
    function optionalRow(kind,k,label) {
      const id='theme-'+kind+'-'+k;
      return '<div class="theme-row theme-optional"><label for="'+id+'">'+label+'<small id="status-'+kind+'-'+k+'"></small></label><input type="color" id="'+id+'" data-kind="'+kind+'" data-part="'+k+'"><button type="button" class="secondary theme-inherit" data-reset-kind="'+kind+'" data-reset-part="'+k+'" title="Use shared theme for '+label+'">Use theme</button></div>';
    }
    dialog.innerHTML='<form id="themeForm"><div class="dialog-head"><h2 id="themeTitle">Make it yours</h2><button type="button" class="icon-button" data-theme-cancel aria-label="Close">×</button></div><p class="theme-help">Customize your whole planner or choose colors for individual pieces.</p><div class="theme-tabs" role="group" aria-label="Color settings"><button type="button" class="theme-tab active" data-theme-tab="global" aria-pressed="true">Whole planner</button><button type="button" class="theme-tab" data-theme-tab="individual" aria-pressed="false">Individual colors</button><button type="button" class="theme-tab" data-theme-tab="text" aria-pressed="false">Text colors</button></div><div class="theme-scroll"><div data-theme-panel="global"><div class="theme-master"><label for="theme-master-color">One color for everything<small>Creates a matching palette and clears individual overrides.</small></label><div class="theme-master-actions"><input type="color" id="theme-master-color" value="#7257ac"><button class="secondary" type="button" id="themeApplyAll">Apply to all</button></div></div><h3 class="theme-section-heading">Shared palette</h3><div class="theme-fields">'+globalRows+'</div><h3 class="theme-section-heading">Shared component colors</h3><div class="theme-fields">'+groups.filter(([k])=>k!=='text').map(([k,l])=>optionalRow('group',k,l)).join('')+'</div></div><div data-theme-panel="individual" hidden><p class="theme-help">Each item can have a different color. Items set to “Use theme” follow your shared palette.</p>'+sections.map(({title,kind,items},i)=>'<details class="theme-detail" '+(i<2?'open':'')+'><summary>'+title+'</summary><div class="theme-fields">'+items.map(([k,l])=>optionalRow(kind,k,l)).join('')+'</div></details>').join('')+'<button type="button" class="secondary" id="themeClearIndividual">Clear individual colors</button></div><div data-theme-panel="text" hidden><p class="theme-help">Choose a lettering color separately from backgrounds. Use the automatic theme for readable contrast, or pick your own color.</p><div class="theme-fields theme-text-global">'+optionalRow('group','text','All section text')+'</div>'+textSections.map(({title,kind,items},i)=>'<details class="theme-detail" '+(i<1?'open':'')+'><summary>'+title+'</summary><div class="theme-fields">'+items.map(([k,l])=>optionalRow(kind,k,l)).join('')+'</div></details>').join('')+'<button type="button" class="secondary" id="themeClearText">Clear text colors</button></div></div><p id="themeStatus" role="status" class="theme-help" hidden></p><div class="dialog-actions theme-actions"><button type="button" class="secondary" id="themeReset">Reset defaults</button><div class="spacer"></div><button type="button" class="secondary" data-theme-cancel>Cancel</button><button class="primary" type="submit">Save colors</button></div></form>';
    document.body.append(dialog);
    const form=dialog.querySelector('form'), status=dialog.querySelector('#themeStatus');
    function fill(){
      for(const [k] of colors){form.querySelector('[data-global="'+k+'"]').value=draft[k];dialog.querySelector('#hex-'+k).textContent=draft[k].toUpperCase();}
      for(const input of form.querySelectorAll('[data-kind]')){
        const {kind,part}=input.dataset;
        const isGroup=kind==='group', key=isGroup?part:kind+'-'+part;
        const values=isGroup?draft.groups:draft.individual;
        const fallback=sections.find(s=>s.kind===kind)?.items.find(i=>i[0]===part)?.[2];
        const base=isGroup?(part==='text'?ink(draft.cards):part==='envelopes'?mix(draft.cards,draft.accent,.25):mix(draft.cards,draft.accent,.11)):kind.startsWith('text-')?textBase(draft,kind,part):inherited(draft,kind,part,fallback);
        input.value=values[key]||base;
        dialog.querySelector('#status-'+kind+'-'+part).textContent=values[key]?'Custom · '+values[key].toUpperCase():'Using shared theme';
        form.querySelector('[data-reset-kind="'+kind+'"][data-reset-part="'+part+'"]').disabled=!values[key];
      }
    }
    function update(){apply(draft);fill()}
    function tab(name){
      for(const b of form.querySelectorAll('[data-theme-tab]')){const active=b.dataset.themeTab===name;b.classList.toggle('active',active);b.setAttribute('aria-pressed',active)}
      for(const p of form.querySelectorAll('[data-theme-panel]'))p.hidden=p.dataset.themePanel!==name;
      dialog.querySelector('.theme-scroll').scrollTop=0;
    }
    open.addEventListener('click',()=>{draft=clone(saved);fill();tab('global');status.hidden=true;dialog.querySelector('#theme-master-color').value=draft.accent;dialog.showModal()});
    form.addEventListener('input',e=>{
      const el=e.target;if(!valid(el.value))return;
      if(el.dataset.global){draft[el.dataset.global]=el.value;update()}
      else if(el.dataset.kind){const {kind,part}=el.dataset;if(kind==='group')draft.groups[part]=el.value;else draft.individual[kind+'-'+part]=el.value;update()}
    });
    form.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.dataset.themeTab)tab(b.dataset.themeTab);
      if(b.dataset.resetKind){const {resetKind:k,resetPart:p}=b.dataset;if(k==='group')delete draft.groups[p];else delete draft.individual[k+'-'+p];update()}
    });
    dialog.querySelector('#themeApplyAll').addEventListener('click',()=>{
      const a=dialog.querySelector('#theme-master-color').value;
      draft=sanitize({accent:a,page:mix(a,'#ffffff',.94),cards:mix(a,'#ffffff',.97),sidebar:mix(a,'#ffffff',.90),banner:mix(a,'#ffffff',.65),groups:{envelopes:mix(a,'#ffffff',.55),icons:mix(a,'#ffffff',.65)}});update();
    });
    dialog.querySelector('#themeClearIndividual').addEventListener('click',()=>{draft.individual=Object.fromEntries(Object.entries(draft.individual).filter(([k])=>k.startsWith('text-')));update()});
    dialog.querySelector('#themeClearText').addEventListener('click',()=>{delete draft.groups.text;draft.individual=Object.fromEntries(Object.entries(draft.individual).filter(([k])=>!k.startsWith('text-')));update()});
    dialog.querySelector('#themeReset').addEventListener('click',()=>{draft=sanitize(defaults);dialog.querySelector('#theme-master-color').value=draft.accent;update()});
    dialog.querySelectorAll('[data-theme-cancel]').forEach(b=>b.addEventListener('click',()=>{apply(saved);dialog.close()}));
    dialog.addEventListener('cancel',()=>apply(saved));
    form.addEventListener('submit',e=>{
      e.preventDefault();const next=clone(draft);
      try {localStorage.setItem(key,JSON.stringify(next));saved=next;apply(saved);dialog.close();} catch {status.hidden=false;status.textContent='Unable to save your colors. Browser storage may be disabled.';}
    });
    window.addEventListener('storage',e=>{if(e.key===key){try{saved=sanitize(JSON.parse(e.newValue));if(!dialog.open)apply(saved)}catch{}}});
  });
})();
