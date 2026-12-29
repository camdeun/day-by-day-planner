"use strict";
if(window.PlannerAccount?.authorized){
const $=id=>document.getElementById(id);
const setText=(id,v)=>{const e=$(id);if(e)e.textContent=v};
const setHtml=(id,v)=>{const e=$(id);if(e)e.innerHTML=v};
const on=(id,event,fn)=>{const e=$(id);if(e)e.addEventListener(event,fn)};

const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const dateFrom=k=>new Date(k+'T12:00:00');
const formatted=(d,opts)=>d.toLocaleDateString('en-US',opts);
let today=dateKey(new Date());
let selected=today;
try{const savedDate=JSON.parse(sessionStorage.getItem('alisia-planner-selected-date'));if(savedDate?.today===today&&/^\d{4}-\d{2}-\d{2}$/.test(savedDate.selected)&&!isNaN(dateFrom(savedDate.selected)))selected=savedDate.selected}catch{}
let month=dateFrom(selected), filter='all', editing=null, noteQuery='';
const categoryDefaults={
 tasks:[{id:'general',name:'General'}],
 trips:[{id:'general',name:'General'}],
 finances:[{id:'transactions',name:'Transactions'},{id:'bills',name:'Bills'},{id:'subscriptions',name:'Subscriptions'}],
 habits:[{id:'self-care',name:'Self-care'}],
 notes:[{id:'general',name:'General'},{id:'ideas',name:'Ideas'},{id:'personal',name:'Personal'}],
 groceries:[{id:'general',name:'General'},{id:'produce',name:'Produce'},{id:'dairy',name:'Dairy'},{id:'pantry',name:'Pantry'},{id:'meat',name:'Meat & seafood'},{id:'household',name:'Household'}]
};
const categoryViews={tasks:'tasks',priorities:'tasks',trips:'trips',finances:'finances',habits:'habits',notes:'notes',groceries:'groceries'};
const categoryFilter=Object.fromEntries(Object.keys(categoryViews).map(k=>[k,'all']));
const categoryLabels={tasks:'Daily tasks & calendar',priorities:'Priorities',trips:'Trips',finances:'Finances',habits:'Wellness',notes:'Notebook',groceries:'Groceries'};
const defaults={tasks:[],trips:[],finances:[],notes:[],groceries:[],habits:[{id:'water',name:'Drink water'},{id:'movement',name:'Move my body'},{id:'pause',name:'Take a mindful break'}],checks:{},moods:{}};
let state;
try{state=JSON.parse(localStorage.getItem('alisia-planner-v1'))||structuredClone(defaults)}catch{state=structuredClone(defaults)}
state.notes??=[];
if(!Array.isArray(state.groceries))state.groceries=[];
// Preserve older universal lists by assigning them to today once.
let groceryDatesMigrated=false;
for(const item of state.groceries){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(item.date||'')||isNaN(dateFrom(item.date))){item.date=today;groceryDatesMigrated=true}
}
state.categories??=structuredClone(categoryDefaults);
for(const [kind,defaultsForKind] of Object.entries(categoryDefaults)){
 state.categories[kind]??=structuredClone(defaultsForKind);
 for(const cat of defaultsForKind)if(!state.categories[kind].some(c=>c.id===cat.id))state.categories[kind].push({...cat});
 for(const entry of state[kind])if(!state.categories[kind].some(c=>c.id===entry.category))entry.category=defaultsForKind[0].id;
}
for(const entry of state.finances)entry.status??='recorded';
function save(){try{localStorage.setItem('alisia-planner-v1',JSON.stringify(state));return true}catch{toast('Storage unavailable. Changes may not persist.');return false}}
if(groceryDatesMigrated)save();
const uid=()=>crypto.randomUUID?.()||String(Date.now())+Math.random();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2}).format(n);
const fullDate=d=>formatted(d,{weekday:'long',month:'long',day:'numeric',year:'numeric'});
const shortDate=k=>formatted(dateFrom(k),{month:'short',day:'numeric',year:'numeric'});
const timeLabel=t=>t?new Date('2000-01-01T'+t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}):'Anytime';
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('visible');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').classList.remove('visible'),2200)}
function listEmpty(text){return '<div class="empty">'+esc(text)+'</div>'}
function editBtn(kind,id){return '<button class="edit" data-edit="'+kind+'" data-id="'+esc(id)+'" aria-label="Edit entry" title="Edit entry">⋯</button>'}
function categoryName(kind,entry){return state.categories[kind].find(c=>c.id===entry.category)?.name||'General'}
function matchesCategory(view,entry){return categoryFilter[view]==='all'||entry.category===categoryFilter[view]}
function renderCategories(id,view){
 if(!$(id))return;
 const cats=state.categories[categoryViews[view]];
 $(id).innerHTML='<div class="category-chips"><button class="category-chip '+(categoryFilter[view]==='all'?'chosen':'')+'" data-category-view="'+view+'" data-category="all" aria-pressed="'+(categoryFilter[view]==='all')+'">All</button>'+cats.map(c=>'<button class="category-chip '+(categoryFilter[view]===c.id?'chosen':'')+'" data-category-view="'+view+'" data-category="'+esc(c.id)+'" aria-pressed="'+(categoryFilter[view]===c.id)+'">'+esc(c.name)+'</button>').join('')+'</div><button class="category-add" data-add-category="'+view+'" aria-label="Add subcategory to '+esc(categoryLabels[view])+'">＋ Subcategory</button>';
}
function tripCountdown(t){
 const days=Math.round((Date.parse(t.date+'T00:00:00Z')-Date.parse(today+'T00:00:00Z'))/86400000);
 if(days>0)return days+' '+(days===1?'day':'days')+' left until '+t.name;
 if(days===0)return t.name+' is today!';
 return t.name+' was scheduled '+Math.abs(days)+' '+(days===-1?'day':'days')+' ago';
}
function deleteListItem(kind,id){
 const task=state[kind].find(t=>t.id===id);
 if(!task||!confirm('Delete "'+task.name+'"? This removes it from your planner.'))return false;
 const before=state[kind];
 state[kind]=before.filter(t=>t.id!==id);
 if(!save()){state[kind]=before;return false}
 render();toast(kind==='groceries'?'Item deleted':'Task deleted');return true;
}
function taskActions(t,kind='tasks'){
 const id=esc(t.id),name=esc(t.name),grocery=kind==='groceries',label=grocery?'item':'task';
 return '<div class="task-actions"><button type="button" class="edit task-menu-toggle" data-task-menu aria-expanded="false" aria-label="'+(grocery?'Item':'Task')+' options for '+name+'" title="'+(grocery?'Item':'Task')+' options">⋯</button><div class="task-action-menu" role="group" aria-label="Actions for '+name+'" hidden><button type="button" data-edit="'+kind+'" data-id="'+id+'">Edit '+label+'</button><button type="button" class="delete-task" data-delete-'+(grocery?'grocery':'task')+'="'+id+'">Delete '+label+'</button></div></div>';
}
function closeTaskMenus(except=null){
 document.querySelectorAll('[data-task-menu][aria-expanded="true"]').forEach(button=>{
  if(button===except)return;
  button.setAttribute('aria-expanded','false');button.nextElementSibling.hidden=true;
 });
}
function toggleTaskMenu(button){
 const wasOpen=button.getAttribute('aria-expanded')==='true';
 closeTaskMenus();
 if(!wasOpen){button.setAttribute('aria-expanded','true');button.nextElementSibling.hidden=false;button.nextElementSibling.querySelector('button').focus()}
}
function taskRow(t){return '<div class="item '+(t.done?'done':'')+'"><input type="checkbox" class="check" data-task="'+esc(t.id)+'" aria-label="Complete '+esc(t.name)+'" '+(t.done?'checked':'')+'><div class="item-main"><strong>'+esc(t.name)+'</strong><small>'+esc(timeLabel(t.time)+' · '+categoryName('tasks',t))+'</small></div><span class="tag '+(t.priority==='high'?'high':'normal')+'">'+(t.priority==='high'?'High':'Normal')+'</span>'+taskActions(t)+'</div>'}
function renderSectionProgress(prefix,completed,total,noun){
 const percent=total?Math.round(completed/total*100):0;
 setText(prefix+'ProgressText',percent+'%');
 const label=total===1?({priorities:'priority',habits:'habit',items:'item'}[noun]||noun):noun;
 const count=completed+' of '+total+' '+label+' complete';
 setText(prefix+'ProgressCount',count);
 const bar=$(prefix+'ProgressBar'),track=$(prefix+'ProgressTrack');
 if(bar)bar.style.width=percent+'%';
 if(track){track.setAttribute('aria-valuenow',percent);track.setAttribute('aria-valuetext',count+' ('+percent+'%)')}
}
function render(){
 const d=dateFrom(selected), tasks=state.tasks.filter(t=>t.date===selected).sort((a,b)=>(a.done-b.done)||(a.time||'99').localeCompare(b.time||'99'));
 const done=tasks.filter(t=>t.done).length, allHigh=tasks.filter(t=>t.priority==='high'), high=allHigh.filter(t=>!t.done), percent=tasks.length?Math.round(done/tasks.length*100):0;
 setText('heroDate',fullDate(d));setText('heroProgress',percent+'%');setText('heroProgressCount',done+' of '+tasks.length+' tasks');if($('heroProgressBar'))$('heroProgressBar').style.width=percent+'%';if($('heroProgress'))$('heroProgress').closest('[role=progressbar]').setAttribute('aria-valuenow',percent);if($('pageDate'))$('pageDate').value=$('pageDate').type==='month'?selected.slice(0,7):selected;
 setText('taskDate',selected===today?'Today · '+formatted(d,{month:'long',day:'numeric'}):fullDate(d));
 setText('taskTotal',tasks.length);setText('completed',done);setText('priorityTotal',high.length);
 setText('progressText',percent+'%');if($('progressBar'))$('progressBar').style.width=percent+'%';
 renderCategories('taskCategories','tasks');renderCategories('priorityCategories','priorities');renderCategories('tripCategories','trips');renderCategories('financeCategories','finances');renderCategories('habitCategories','habits');renderCategories('noteCategories','notes');renderCategories('groceryCategories','groceries');renderNotes();renderGroceries();
 const visible=tasks.filter(t=>matchesCategory('tasks',t)&&(filter==='all'||(filter==='done'?t.done:!t.done)));
 const shownHigh=allHigh.filter(t=>matchesCategory('priorities',t));
 renderSectionProgress('priority',allHigh.length-high.length,allHigh.length,'priorities');
 if($('taskList'))$('taskList').innerHTML=visible.length?visible.map(taskRow).join(''):listEmpty(tasks.length?'No tasks match this filter.':'Your day is open. Add a task to get started.');
 if($('priorityList'))$('priorityList').innerHTML=shownHigh.length?shownHigh.map(taskRow).join(''):listEmpty(allHigh.length?'No priorities in this subcategory.':'Add a high-priority task to focus your day.');
 document.querySelectorAll('.filter').forEach(b=>b.classList.toggle('active',b.dataset.filter===filter));
 renderCalendar();
 const trips=state.trips.filter(t=>matchesCategory('trips',t)).sort((a,b)=>((a.date<today)-(b.date<today))||a.date.localeCompare(b.date));
 if($('tripList'))$('tripList').innerHTML=trips.length?trips.map(t=>'<div class="item trip-item"><span class="entry-icon">✈</span><div class="item-main"><strong>'+esc(t.name)+'</strong><small>'+esc(shortDate(t.date)+' · '+categoryName('trips',t)+(t.notes?' · '+t.notes:''))+'</small><span class="countdown '+(t.date<today?'past':'')+'">'+esc(tripCountdown(t))+'</span></div>'+editBtn('trips',t.id)+'</div>').join(''):listEmpty(state.trips.length?'No trips in this subcategory.':'No trips planned yet. Add your next adventure.');
 const monthKey=selected.slice(0,7), entries=state.finances.filter(t=>t.date.slice(0,7)===monthKey).sort((a,b)=>b.date.localeCompare(a.date));
 const recorded=entries.filter(t=>t.status!=='upcoming'),income=recorded.filter(t=>t.kind==='income').reduce((s,t)=>s+Number(t.amount),0),expenses=recorded.filter(t=>t.kind==='expense').reduce((s,t)=>s+Number(t.amount),0);
 const upcoming=entries.filter(t=>t.status==='upcoming'&&t.kind==='expense'),outstanding=upcoming.reduce((s,t)=>s+Number(t.amount),0);
 setText('financeMonth',formatted(d,{month:'long',year:'numeric'})+' overview');setText('income',money(income));setText('expenses',money(expenses));setText('balance',money(income-expenses));
 if($('dueSummary')){$('dueSummary').hidden=!upcoming.length;setText('dueSummary',upcoming.length+' upcoming '+(upcoming.length===1?'payment':'payments')+' · '+money(outstanding)+' not yet recorded')}
 const shownEntries=entries.filter(t=>matchesCategory('finances',t));
 if($('financeList'))$('financeList').innerHTML=shownEntries.length?shownEntries.map(t=>'<div class="item"><div class="item-main"><strong>'+esc(t.name)+'</strong><small>'+esc((t.status==='upcoming'?'Due ':'')+shortDate(t.date)+' · '+categoryName('finances',t))+'</small></div>'+(t.status==='upcoming'?'<span class="tag high">Upcoming</span>':'')+'<span class="amount '+(t.kind==='expense'?'expense':'')+'">'+(t.kind==='expense'?'−':'+')+money(Number(t.amount))+'</span>'+editBtn('finances',t.id)+'</div>').join(''):listEmpty(entries.length?'No entries in this subcategory.':'No entries this month. Add income, expenses or upcoming payments.');
 const checks=state.checks[selected]||{};
 const habitDone=state.habits.filter(h=>checks[h.id]).length;
 setText('habitTotal',habitDone+'/'+state.habits.length);
 renderSectionProgress('wellness',habitDone,state.habits.length,'habits');
 const shownHabits=state.habits.filter(h=>matchesCategory('habits',h));
 if($('habitList'))$('habitList').innerHTML=shownHabits.length?shownHabits.map(h=>'<div class="item '+(checks[h.id]?'done':'')+'"><input class="check" type="checkbox" data-habit="'+esc(h.id)+'" aria-label="Complete '+esc(h.name)+'" '+(checks[h.id]?'checked':'')+'><div class="item-main"><strong>'+esc(h.name)+'</strong><small>'+esc(categoryName('habits',h))+'</small></div>'+editBtn('habits',h.id)+'</div>').join(''):listEmpty(state.habits.length?'No habits in this subcategory.':'Add a wellness habit to check off each day.');
 if($('glanceCalendar')){
  const next=state.tasks.filter(t=>t.date>selected&&!t.done).sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'99').localeCompare(b.time||'99'))[0];
  const upcomingTrip=state.trips.filter(t=>t.date>=today).sort((a,b)=>a.date.localeCompare(b.date))[0];
  setText('glanceCalendar',next?shortDate(next.date):'No upcoming tasks');
  setText('glanceCalendarDetail',next?next.name:'Plan your next day');
  setText('glancePriorities',high.length+' open '+(high.length===1?'priority':'priorities'));
  setText('glancePriorityDetail',high[0]?.name||'Nothing urgent for this day');
  setText('glanceTrips',upcomingTrip?tripCountdown(upcomingTrip):'No upcoming trips');
  setText('glanceTripDetail',upcomingTrip?shortDate(upcomingTrip.date):'Plan your next adventure');
  setText('glanceFinances',money(income-expenses)+' balance');
  setText('glanceFinanceDetail',formatted(d,{month:'short'})+' · '+upcoming.length+' upcoming '+(upcoming.length===1?'payment':'payments'));
  setText('glanceWellness',state.habits.filter(h=>checks[h.id]).length+'/'+state.habits.length+' habits complete');
  setText('glanceWellnessDetail',state.moods[selected]?'Mood: '+state.moods[selected]:'Mood not logged');
  const latest=sortedNotes()[0];setText('glanceNotebook',state.notes.length+' '+(state.notes.length===1?'note':'notes'));setText('glanceNotebookDetail',latest?latest.name:'Capture an idea');
 }
 const moods=[['😞','Low'],['😕','A little down'],['😐','Okay'],['🙂','Good'],['😄','Great']];
 if($('moodList'))$('moodList').innerHTML=moods.map(([icon,label])=>'<button class="mood-button '+(state.moods[selected]===label?'selected':'')+'" data-mood="'+label+'" aria-label="'+label+'" title="'+label+'" aria-pressed="'+(state.moods[selected]===label)+'">'+icon+'</button>').join('');
}
function renderGroceries(){
 const all=state.groceries.filter(g=>g.date===selected), done=all.filter(g=>g.done).length, left=all.length-done;
 const summary=left+' '+(left===1?'item':'items')+' to buy';
 setText('groceryCount',summary);
 setText('glanceGroceries',summary);
 setText('glanceGroceryDetail',all.length?done+' of '+all.length+' purchased · '+shortDate(selected):'No list for '+shortDate(selected));
 renderSectionProgress('grocery',done,all.length,'items');
 const list=$('groceryList');if(!list)return;
 const shown=all.filter(g=>matchesCategory('groceries',g)&&(filter==='all'||(filter==='done'?g.done:!g.done))).sort((a,b)=>Number(!!a.done)-Number(!!b.done));
 list.innerHTML=shown.length?shown.map(g=>'<div class="item '+(g.done?'done':'')+'"><input class="check" type="checkbox" data-grocery="'+esc(g.id)+'" aria-label="Purchased '+esc(g.name)+'" '+(g.done?'checked':'')+'><div class="item-main"><strong>'+esc(g.name)+'</strong><small>'+esc([g.quantity,categoryName('groceries',g)].filter(Boolean).join(' · '))+'</small></div>'+taskActions(g,'groceries')+'</div>').join(''):listEmpty(all.length?'No items match this filter.':'No grocery items for this date. Add your first item.');
}
function sortedNotes(){return [...state.notes].sort((a,b)=>(b.updatedAt||'').localeCompare(a.updatedAt||''))}
function renderNotes(){
 if(!$('noteList'))return;
 const all=sortedNotes(),matches=all.filter(n=>matchesCategory('notes',n)&&(!noteQuery||[n.name,n.content,categoryName('notes',n)].some(v=>String(v||'').toLowerCase().includes(noteQuery))));
 setText('noteCount',all.length+' '+(all.length===1?'note':'notes'));
 $('noteList').innerHTML=matches.length?matches.map(n=>'<article class="note-paper"><div class="note-meta"><span class="tag normal">'+esc(categoryName('notes',n))+'</span><small>'+esc(n.updatedAt?formatted(new Date(n.updatedAt),{month:'short',day:'numeric',year:'numeric'}):'')+'</small></div><h3>'+esc(n.name)+'</h3><p>'+esc(n.content||'')+'</p><button class="small-button note-open" data-edit="notes" data-id="'+esc(n.id)+'" aria-label="Open note '+esc(n.name)+'">Open note</button></article>').join(''):listEmpty(all.length?'No notes match your search or subcategory.':'Your notebook is empty. Add your first note.');
}
on('noteSearch','input',e=>{noteQuery=e.target.value.trim().toLowerCase();renderNotes()});
function renderCalendar(){
 if(!$('calendarGrid'))return;
 renderCategories('calendarCategories','tasks');
 $('monthName').textContent=formatted(month,{month:'long',year:'numeric'});
 const first=new Date(month.getFullYear(),month.getMonth(),1), start=new Date(first);start.setDate(1-first.getDay());let grid='';
 const end=new Date(month.getFullYear(),month.getMonth()+1,0).getDate(), cells=Math.ceil((first.getDay()+end)/7)*7;
 for(let i=0;i<cells;i++){const d=new Date(start);d.setDate(start.getDate()+i);const k=dateKey(d),tasks=state.tasks.some(t=>t.date===k&&matchesCategory('tasks',t)),classes=['day',d.getMonth()!==month.getMonth()?'other':'',k===today?'today':'',k===selected?'selected':'',tasks?'has-tasks':''].join(' ');grid+='<button class="'+classes+'" data-date="'+k+'" aria-label="'+esc(fullDate(d))+(tasks?', tasks planned':'')+'" aria-pressed="'+(k===selected)+'">'+d.getDate()+'</button>'}
 $('calendarGrid').innerHTML=grid;$('selectedDate').textContent=formatted(dateFrom(selected),{weekday:'long',month:'long',day:'numeric'});const n=state.tasks.filter(t=>t.date===selected&&matchesCategory('tasks',t)).length;$('selectedCount').textContent=n+' '+(n===1?'task':'tasks')+' planned';
}
function choose(k){selected=k;month=dateFrom(k);filter='all';try{sessionStorage.setItem('alisia-planner-selected-date',JSON.stringify({selected,today}))}catch{}render()}
on('pageDate','change',e=>{const v=e.target.value;if(v)choose(e.target.type==='month'?v+'-01':v)});
on('pageToday','click',()=>choose(today));
on('todayButton','click',()=>choose(today));
on('prevMonth','click',()=>{month=new Date(month.getFullYear(),month.getMonth()-1,1);renderCalendar()});
on('nextMonth','click',()=>{month=new Date(month.getFullYear(),month.getMonth()+1,1);renderCalendar()});
const dialog=$('editor'),form=$('editForm');
const input=(name,label,type='text',value='',extra='')=>'<label>'+label+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+extra+'></label>';
const select=(name,label,options,value)=>'<label>'+label+'<select name="'+name+'">'+options.map(([v,l])=>'<option value="'+esc(v)+'" '+(v===value?'selected':'')+'>'+esc(l)+'</option>').join('')+'</select></label>';
function openEditor(kind,id=null,priority='normal',view=kind){
 const e=id?state[kind].find(t=>t.id===id):null;editing={kind,id,view};const labels={tasks:'task',trips:'trip',finances:'transaction',habits:'habit',notes:'note',groceries:'grocery item'};
 $('dialogTitle').textContent=(e?'Edit ':'Add ')+labels[kind];$('deleteEntry').hidden=!e;
 let fields=input('name',kind==='trips'?'Destination':kind==='finances'?'Description':kind==='habits'?'Habit':kind==='notes'?'Note title':kind==='groceries'?'Item name':'Task','text',e?.name,'required maxlength="120" placeholder="'+(kind==='tasks'?'e.g. Finish a project':kind==='trips'?'e.g. Weekend getaway':kind==='finances'?'e.g. Groceries':kind==='notes'?'e.g. Weekend ideas':kind==='groceries'?'e.g. Apples':'e.g. Go for a walk')+'"');
 const defaultCategory=categoryFilter[view]!=='all'?categoryFilter[view]:state.categories[kind][0].id;
 fields+=select('category','Subcategory',state.categories[kind].map(c=>[c.id,c.name]),e?.category||defaultCategory);
 if(kind==='groceries')fields+=input('date','Shopping date','date',e?.date||selected,'required')+input('quantity','Quantity (optional)','text',e?.quantity,'maxlength="60" placeholder="e.g. 2 bags"');
 if(kind==='notes')fields+='<label>Write your note<textarea name="content" rows="10" maxlength="20000" placeholder="Let your thoughts flow…">'+esc(e?.content)+'</textarea></label>';
 if(kind==='tasks')fields+=input('date','Date','date',e?.date||selected,'required')+input('time','Time (optional)','time',e?.time)+select('priority','Priority',[['normal','Normal'],['high','High']],e?.priority||priority);
 if(kind==='trips')fields+=input('date','Departure date','date',e?.date||selected,'required')+input('notes','Notes (optional)','text',e?.notes,'maxlength="200"');
 if(kind==='finances')fields+=select('kind','Type',[['expense','Expense'],['income','Income']],e?.kind||'expense')+input('amount','Amount ($)','number',e?.amount,'required min="0.01" max="999999999" step="0.01"')+input('date','Date / due date','date',e?.date||selected,'required')+select('status','Payment status',[['recorded','Recorded / paid'],['upcoming','Upcoming / unpaid']],e?.status||(['bills','subscriptions'].includes(defaultCategory)?'upcoming':'recorded'));
 $('formFields').innerHTML=fields;dialog.showModal();form.elements.name.focus();
}
on('heroAdd','click',()=>openEditor('tasks'));on('taskAdd','click',()=>openEditor('tasks'));
on('groceryAdd','click',()=>openEditor('groceries'));on('groceryHeroAdd','click',()=>openEditor('groceries'));
on('noteAdd','click',()=>openEditor('notes'));on('noteHeroAdd','click',()=>openEditor('notes'));
on('priorityAdd','click',()=>openEditor('tasks',null,'high','priorities'));
on('tripAdd','click',()=>openEditor('trips'));on('financeAdd','click',()=>openEditor('finances'));on('habitAdd','click',()=>openEditor('habits'));
$('closeDialog').onclick=$('cancelDialog').onclick=()=>dialog.close();
function openCategory(view){
 editing={kind:'category',view};$('dialogTitle').textContent='Add subcategory';$('deleteEntry').hidden=true;
 $('formFields').innerHTML='<p class="form-context">Add a subcategory to '+esc(categoryLabels[view])+'.</p>'+input('name','Subcategory name','text','','required maxlength="40" placeholder="e.g. Personal"');
 dialog.showModal();form.elements.name.focus();
}
form.onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(form));f.name=f.name.trim();if(!f.name){form.elements.name.setCustomValidity('Enter a name.');form.elements.name.reportValidity();return}const {kind,id,view}=editing;if(kind==='category'){
 const group=categoryViews[view],cats=state.categories[group];
 if(cats.some(c=>c.name.toLowerCase()===f.name.toLowerCase())||f.name.toLowerCase()==='all'){form.elements.name.setCustomValidity('Choose a different subcategory name.');form.elements.name.reportValidity();return}
 const cat={id:uid(),name:f.name};cats.push(cat);categoryFilter[view]=cat.id;const saved=save();dialog.close();render();if(saved)toast('Subcategory added');return;
 }const old=id?state[kind].find(t=>t.id===id):null;const entry={...old,...f,id:id||uid()};if(kind==='tasks'||kind==='groceries')entry.done=old?.done||false;if(kind==='finances')entry.amount=Number(entry.amount);if(kind==='notes')entry.updatedAt=new Date().toISOString();if(categoryFilter[view]!=='all')categoryFilter[view]=entry.category;if(id)state[kind]=state[kind].map(t=>t.id===id?entry:t);else state[kind].push(entry);const saved=save();dialog.close();if((kind==='tasks'||kind==='groceries')&&entry.date!==selected)choose(entry.date);else if(kind==='finances'&&entry.date.slice(0,7)!==selected.slice(0,7))choose(entry.date);else render();if(saved)toast('Saved successfully')};
form.addEventListener('input',e=>{if(e.target.name==='name')e.target.setCustomValidity('')});
form.addEventListener('change',e=>{if(editing?.kind==='finances'&&!editing.id&&e.target.name==='category')form.elements.status.value=['bills','subscriptions'].includes(e.target.value)?'upcoming':'recorded'});
$('deleteEntry').onclick=()=>{const {kind,id}=editing;if(!id)return;if(!confirm('Delete this entry?'))return;state[kind]=state[kind].filter(t=>t.id!==id);if(kind==='habits')Object.values(state.checks).forEach(c=>delete c[id]);const saved=save();dialog.close();render();if(saved)toast('Entry deleted')};
document.addEventListener('click',e=>{const b=e.target.closest('button');
 if(b?.hasAttribute('data-task-menu')){toggleTaskMenu(b);return}
 const actionParent=b?.closest('.task-actions');
 if(actionParent){const trigger=actionParent.querySelector('[data-task-menu]');closeTaskMenus();trigger.focus()}
 else closeTaskMenus();
 if(!b)return;if(b.dataset.deleteTask){deleteListItem('tasks',b.dataset.deleteTask);return}if(b.dataset.deleteGrocery){deleteListItem('groceries',b.dataset.deleteGrocery);return}if(b.dataset.date)choose(b.dataset.date);if(b.dataset.categoryView){categoryFilter[b.dataset.categoryView]=b.dataset.category;render()}if(b.dataset.addCategory)openCategory(b.dataset.addCategory);if(b.dataset.filter){filter=b.dataset.filter;render()}if(b.dataset.edit)openEditor(b.dataset.edit,b.dataset.id);if(b.dataset.mood){if(state.moods[selected]===b.dataset.mood)delete state.moods[selected];else state.moods[selected]=b.dataset.mood;save();render()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const open=document.querySelector('[data-task-menu][aria-expanded="true"]');if(open){e.preventDefault();closeTaskMenus();open.focus()}}});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.task){const entry=state.tasks.find(x=>x.id===t.dataset.task);if(entry){entry.done=t.checked;save();render()}}if(t.dataset.grocery){const entry=state.groceries.find(x=>x.id===t.dataset.grocery);if(entry){entry.done=t.checked;save();render()}}if(t.dataset.habit){state.checks[selected]??={};state.checks[selected][t.dataset.habit]=t.checked;save();render()}});
render();

setInterval(()=>{const fresh=dateKey(new Date());if(fresh!==today){const follow=selected===today;today=fresh;if(follow)choose(fresh);else render()}},30000);

window.addEventListener('pageshow',e=>{if(e.persisted){location.reload()}});

// Keep the overview envelope strip accessible by scrollbar, swipe and controls.
const glanceStrip=$('glanceStrip');
if(glanceStrip){
 const prev=$('glancePrev'),next=$('glanceNext');
 const updateGlanceControls=()=>{
  prev.setAttribute("aria-disabled",String(glanceStrip.scrollLeft<=1));
  next.setAttribute("aria-disabled",String(glanceStrip.scrollLeft>=glanceStrip.scrollWidth-glanceStrip.clientWidth-1));
 };
 const scrollGlance=direction=>{
  const distance=glanceStrip.clientWidth-20;
  glanceStrip.scrollBy({left:direction*distance,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 };
 prev.addEventListener('click',()=>{if(prev.getAttribute('aria-disabled')!=='true')scrollGlance(-1)});
 next.addEventListener('click',()=>{if(next.getAttribute('aria-disabled')!=='true')scrollGlance(1)});
 glanceStrip.addEventListener('scroll',updateGlanceControls,{passive:true});
 window.addEventListener('resize',updateGlanceControls);
 updateGlanceControls();
}

}
