(() => {
'use strict';
const $ = selector => document.querySelector(selector);
const app = $('#app'), modal = $('#modal');
const paths = {
  spark:'M10 4l2.3 6.7L19 13l-6.7 2.3L10 22l-2.3-6.7L1 13l6.7-2.3zM19 1v6m-3-3h6',
  overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  cases:'M3 7V5h7l2 2h9v13H3z M3 10h18',
  deadline:'M3 5h18v16H3z M7 3v4m10-4v4M3 10h18M8 14h2m4 0h2m-8 3h2',
  task:'M21 12v8H4V4h12 M8 11l4 4L22 4',
  event:'M6 7v10 M4 3h4v4H4z M4 17h4v4H4z M12 5h9M12 9h6m-6 9h9',
  evidence:'M9 12l7-7a3 3 0 0 1 4 4l-9 9a5 5 0 0 1-7-7l9-9 M8 13l-1 1a2 2 0 0 0 3 3l8-8',
  research:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  draft:'M13 4H4v16h16v-9M19 2l3 3-11 11-4 1 1-4zM16 5l3 3',
  hearing:'m2 9 10-6 10 6H2zM3 20h18M5 17h14M6 11v6m6-6v6m6-6v6',
  plus:'M5 12h14M12 5v14', right:'m9 6 6 6-6 6',left:'m15 6-6 6 6 6',down:'m6 9 6 6 6-6',
  arrow:'M4 12h15m-6-6 6 6-6 6', search:'M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
  menu:'M3 6h18M3 12h18M3 18h18',close:'m6 6 12 12M18 6 6 18',check:'m5 12 4 4L19 6',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1M12 17v.1',
  lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3M12 14v3',
  person:'M4 21a8 7 0 0 1 16 0M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  export:'M4 16v5h16v-5M12 3v13m-5-5 5 5 5-5', print:'M6 8V3h12v5M6 17H3V9h18v8h-3M6 14h12v7H6z',
  trash:'M3 6h18m-13 0V3h8v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  file:'M5 3h9l5 5v13H5z M14 3v6h5M9 13h6m-6 4h4',
  shield:'m12 2 9 4v6q-1 6-9 10-8-4-9-10V6zM8 12l3 3 5-6',
  switch:'m7 7 5-4 5 4M7 17l5 4 5-4'
};
const icon = (name,size=19) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const id = () => crypto.randomUUID();
const pad = n => String(n).padStart(2,'0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
function fromToday(offset=0) {const d=new Date(); d.setDate(d.getDate()+offset); return iso(d);}
const format = (day,options={month:'short',day:'numeric',year:'numeric'}) => new Date(day+'T12:00:00').toLocaleDateString('en-US',options);
const longDay = day => format(day,{weekday:'long',month:'long',day:'numeric',year:'numeric'});
const hour = t => t ? `${(+t.slice(0,2)%12)||12}:${t.slice(3)} ${+t.slice(0,2)<12?'AM':'PM'}` : '';
const types = {deadline:'Deadline',hearing:'Hearing',task:'Task',event:'Event',evidence:'Evidence',research:'Research source',draft:'Draft'};
const pages = {overview:'Overview',cases:'My cases',deadline:'Calendar',task:'Tasks',event:'Timeline',evidence:'Evidence',research:'Research',draft:'Drafts'};
const dateKinds = ['deadline','hearing'];
const actionable = e => [...dateKinds,'task'].includes(e.kind);
const byDate = (a,b) => (a.day+a.time).localeCompare(b.day+b.time);
const initialEntry = () => ({id:id(),day:fromToday(),time:'',title:'',source:'',notes:'',kind:'event',done:false,review:'',file:'',hash:'',bytes:'',updated:Date.now()});
const initialCase = () => ({id:id(),title:'',number:'',court:'',role:'',notes:'',status:'Active',entries:[]});
function sampleCase() {
  const item = (kind,title,offset,source,notes='',time='',done=false) => ({
    ...initialEntry(),kind,title,day:fromToday(offset),source,notes,time,done
  });
  return {...initialCase(),title:'Rivera v. Northstar Rentals',number:'CV-2026-01482',court:'Maple County Civil Court',role:'Plaintiff',
    notes:'Fictional security deposit dispute for exploring the workspace. All dates and names are examples.',
    entries:[
      item('hearing','Pretrial conference',3,'Sample court notice','Courtroom 2B · Bring a copy of the notice.','09:30'),
      item('deadline','Exhibit list due',7,'Sample scheduling order, page 2','Check the date and time against the original order.','16:00'),
      item('hearing','Small claims hearing',16,'Sample hearing notice','Courtroom 4A','10:00'),
      item('task','Organize move-out photos',1,'Personal checklist'),
      item('task','Prepare questions for the hearing',2,'Personal checklist'),
      item('task','Print copies of the lease',3,'Personal checklist'),
      item('task','Review the court notice',-1,'Personal checklist','','',true),
      item('event','Returned keys to property manager',-42,'Personal notes'),
      item('event','Requested return of deposit',-28,'Copy of letter'),
      item('evidence','Signed lease agreement',-63,'Personal records','Original kept in the lease folder.'),
      item('evidence','Move-out inspection photos',-42,'Phone camera'),
      item('evidence','Deposit request letter',-28,'Personal records'),
      item('evidence','Certified mail receipt',-27,'Post office receipt'),
      item('research','Exhibit instructions',-6,'Sample notice, page 2','Compare the instructions with the most recent notice.'),
      item('draft','Hearing outline',-2,'My notes','What happened\n\nDocuments I want to refer to\n\nQuestions I want to ask'),
      item('draft','Exhibit index',-1,'My evidence list','A. Lease agreement\nB. Move-out photos')
    ]};
}
let data = {schema:1,cases:[sampleCase()]}, current = data.cases[0].id, page = 'overview';
let session = null, saved = null, scope = '', month = new Date(), selectedDay = '', busy = false, idleTimer, warnTimer;
const standalone = location.protocol === 'file:';
const active = () => data.cases.find(c=>c.id===current);
const records = () => active()?.entries || [];
const find = key => records().find(e=>e.id===key);
const openTasks = () => records().filter(e=>e.kind==='task' && !e.done).sort(byDate);
const dates = () => records().filter(e=>dateKinds.includes(e.kind) && !e.done).sort(byDate);
const action = (key,body,css='',label='',value='') => `<button type="button" class="${css}" data-do="${key}" data-value="${esc(value)}"${label?` aria-label="${esc(label)}" title="${esc(label)}"`:''}>${body}</button>`;
const go = (key,caption) => action('go',caption+' '+icon('arrow',16),'link','',key);
const add = kind => action('new',icon('plus')+'Add '+(types[kind]?.toLowerCase()||'entry'),'primary','',kind);
const label = e => `<span class="tag ${e.kind}">${types[e.kind]}</span>`;
function notify(text) {
  const note = $('#notice');
  note.textContent=text;
  clearTimeout(notify.timer);
  notify.timer=setTimeout(()=>note.textContent='',4800);
}
function dialog(title,body,wide=false) {
  if(title!=='Review notice'&&title!=='Reading notice')forgetNotice();
  modal.className = wide?'wide':'';
  modal.innerHTML = `<header><h2 id="dialog-title">${esc(title)}</h2>${action('close',icon('close'),'square','Close dialog')}</header><div class="inside">${body}<p id="error" role="alert"></p></div>`;
  if(!modal.open) modal.showModal();
  modal.scrollTop=0;
  (modal.querySelector('[autofocus]')||modal.querySelector('button')).focus();
}
modal.addEventListener('close',()=>{if (!modal.open) {forgetNotice();modal.replaceChildren();}});
modal.addEventListener('cancel',event=>{if(busy)event.preventDefault();});
function error(err) {
  const msg=err.name==='TimeoutError'||err.message==='Failed to fetch'?'Cannot reach the account service. Check your connection and try again.':(err.message||'Unable to complete this action.');
  if(modal.open && $('#error')) $('#error').textContent=msg;
  else notify(msg);
}
// Notice intake never persists a proposal until a personal workspace confirms the review.
let notice=null,scan=null;
function forgetNotice(){
  scan?.abort();scan=null;notice=null;
}
function dailyBrief(){
  const today=fromToday(),pending=dates();
  const past=pending.filter(e=>e.day<today).length;
  const next=pending.find(e=>e.day>=today);
  const tasks=openTasks().filter(e=>e.day<=today).length;
  const parts=[];
  if(past)parts.push(past+(past===1?' past date needs review':' past dates need review'));
  if(next)parts.push('Next '+types[next.kind].toLowerCase()+' · '+format(next.day)+(next.time?' at '+hour(next.time):''));
  if(tasks)parts.push(tasks+(tasks===1?' task':' tasks')+' dated today or earlier');
  return parts.length?parts.join(' · '):'Turn a notice into dates, tasks and a draft.';
}
function assistantBar(hasCase) {
  return `<section class="assistant" aria-label="Case assistant">
    <div class="assisticon">${icon('spark',23)}</div>
    <div class="assistcopy"><strong>Case assistant</strong><p>${session?(hasCase&&page==='overview'?dailyBrief():'Turn a notice into dates, tasks and a draft.'):'Try a fictional notice or ask about this sample case.'}</p></div>
    <div class="assistbuttons">${hasCase?action('ask','Ask my case','outline'):''}${action('intake',icon('file',17)+(session?'Read a notice':'Try a notice'),'primary')}</div>
  </section>`;
}
function askCase() {
  dialog('Ask my case',`<p>Search the records in <strong>${esc(active().title)}</strong>. Open an answer to check its source.</p>
    <form data-form="ask"><div class="askline"><input maxlength="200" aria-label="Question about my records" autofocus required autocomplete="off" name="question" placeholder="When is my next hearing?"><button type="submit" class="primary">Ask</button></div></form>
    <div class="prompts">${['Next hearing','What is due?','Open tasks','Overdue','Evidence','Unchecked citations'].map(s=>action('prompt',s,'link','',s)).join('')}</div>
    <div id="answers" aria-live="polite"></div><p>Answers use this case only. For legal questions, contact a qualified professional.</p>`,true);
  answer('Upcoming dates');
}
function answer(q) {
  const {list,heading}=Intake.ask(q,records(),fromToday());
  const first=list[0];
  const lead=first&&['Upcoming hearings','Upcoming dates','Open deadlines'].includes(heading)
    ?'<p class="case-target">'+(first.day<fromToday()?'Check this past date':'First on your calendar')+' · '+esc(first.title)+' · '+longDay(first.day)+(first.time?' at '+hour(first.time):'')+'</p>':'';
  $('#answers').innerHTML=lead+`<h3>${heading} · ${list.length}</h3>`+
    (list.slice(0,15).map(e=>action('view',`<span class="tile ${e.kind}">${icon(e.kind)}</span><span class="rowtitle">${esc(e.title)}<small>${format(e.day)} ${hour(e.time)} · ${esc(e.source)}</small></span>${icon('right',16)}`,'row','',e.id)).join('')||'<p>No matching entries found in this case. Check the original documents.</p>')+
    (list.length>15?'<p>Showing the first 15. Open the relevant section for all entries.</p>':'');
}
function startNotice() {
  forgetNotice();
  if(!session){
    const text=['Maple County Civil Court','Rivera v. Northstar Rentals','Case No. CV-2026-01482',
      'Notice issued on '+format(fromToday(-1)), 'Hearing scheduled for '+format(fromToday(21))+' at 10:30 AM',
      'Exhibit list due by '+format(fromToday(14))+' at 4:00 PM','Bring copies of the lease.','Organize the photographs.'].join('\n');
    return propose(text,null);
  }
  dialog('Read a notice',`<p>Choose a notice or paste its text. The assistant reads it on this device. You’ll review the suggestions before saving.</p>
    <label class="drop">${icon('file',23)} <strong>Choose ${standalone?'a text file':'a document or photo'}</strong>
      <small>${standalone?'Plain text in this offline edition':'PDF, JPG, PNG, WebP or TXT · English · up to 8 MB'}</small>
      <input type="file" id="noticefile" accept="${standalone?'.txt':'.pdf,.jpg,.jpeg,.png,.webp,.txt'}"></label>
    ${form('intake',`<label>Or paste the notice<textarea name="noticeText" rows="6" maxlength="55000" required spellcheck="false" placeholder="Paste the court name, case number and notice text here…"></textarea></label>`,'Read text')}
    <p>${standalone?'The hosted reader can also scan images and PDFs.':'Up to 25 pages including six scanned pages. The reader loads from CCPS when needed. <a class="link" target="_blank" rel="noopener" href="reader/notices.txt">Reader credits</a>'}</p>`,true);
  const zone=$('.drop');
  zone.ondragover=event=>{event.preventDefault();zone.classList.add('over');};
  zone.ondragleave=()=>zone.classList.remove('over');
  zone.ondrop=event=>{event.preventDefault();zone.classList.remove('over');if(event.dataTransfer.files[0])loadNotice(event.dataTransfer.files[0]);};
}
async function loadNotice(file){
  if(!session||scan||!file)return;
  if(!file.size||file.size>8*1024*1024){error(Error('Select a nonempty file up to 8 MB.'));return;}
  const job=scan=new AbortController(),generation=lockGeneration;
  const show=s=>{if(scan===job&&$('#scanstatus'))$('#scanstatus').textContent=s;};
  dialog('Reading notice',`<p>${esc(file.name)}</p><progress aria-label="Reading the document"></progress><p role="status" id="scanstatus">Opening on this device…</p>${action('close','Cancel','outline')}`);
  const timer=setTimeout(()=>job.abort(),100000);
  try{
    const bytes=await fileBytes(file),hash=await Locker.digest(bytes);
    job.signal.throwIfAborted();
    const result=await Promise.race([NoticeReader.read(bytes,file.name,job.signal,show),
      new Promise((_,reject)=>job.signal.addEventListener('abort',()=>reject(Error('Timed out.')),{once:true}))]);
    if(scan!==job||generation!==lockGeneration||!modal.open)return;
    await propose(result.text,{file:file.name.slice(0,300),bytes,hash,scans:result.scans});
  }catch(err){
    if(generation!==lockGeneration||!modal.open||scan!==job)return;
    startNotice();
    error(Error(err.name==='PasswordException'?'This PDF requires a password. Paste the notice text instead.':
      'Could not read the whole notice. Try a clear image, a shorter unlocked PDF or paste the text.'));
  }finally{clearTimeout(timer);if(scan===job)scan=null;}
}
const caseKey=s=>s.trim().toLowerCase().replace(/\s+/g,'');
async function propose(raw,upload){
  const text=raw.trim();
  if(text.length<8||text.length>55000||text.includes('\u0000'))throw Error('Choose 8 to 55,000 characters of readable notice text.');
  const generation=lockGeneration;
  const hash=upload?.hash||await Locker.digest(new TextEncoder().encode(text));
  checkLock(generation);
  const info=Intake.analyze(text);
  const matched=info.number?data.cases.filter(c=>caseKey(c.number)===caseKey(info.number)):[];
  const target=info.uncertainNumber?null:info.number?(matched.length===1?matched[0]:null):active();
  notice={info,text,hash,upload,generation,target:target?.id||'',source:upload?.file||(session?'Pasted notice':'Fictional example')};
  reviewNotice();
}
function changeDestination(target){
  const form=target.form,fd=new FormData(form);
  const names=['title','number','court'];
  if(!notice.target)notice.newCase=Object.fromEntries(names.map(k=>[k,fd.get(k)]));
  // Keep corrections separate from quoted source text. Re-run duplicate checks for the new case.
  notice.info.rows.forEach((r,i)=>{
    for(const field of ['title','day','time'])r[field]=fd.get(field+i);
    if(form.elements['pick'+i].dataset.edited)r.selected=fd.has('pick'+i);
  });
  const keep=fd.has('keep'),brief=fd.has('brief');
  notice.target=target.value;
  reviewNotice();
  const next=$('#destination').form;
  if(!notice.target&&notice.newCase)for(const k of names)next.elements[k].value=notice.newCase[k];
  if(!keep)next.elements.keep.checked=false;
  if(!brief)next.elements.brief.checked=false;
}
function reviewNotice(){
  const {info,text,upload,target,source,hash}=notice;
  const c=data.cases.find(x=>x.id===target);
  const old=c?.entries||[];
  const duplicate=old.some(e=>e.hash===hash||e.source.endsWith(' · '+hash.slice(0,16)));
  const rows=info.rows.map((r,i)=>{
    const exists=old.some(e=>e.kind===r.kind&&e.day===(r.day||fromToday())&&e.time===r.time&&caseKey(e.title)===caseKey(r.title));
    const selected=r.selected&&!exists&&!duplicate;
    return `<div class="suggestion">
      <label class="inline"><input type="checkbox" data-pick name="pick${i}" ${selected?'checked':''}>${types[r.kind]}${exists?' · already recorded':''}</label>
      <blockquote>${esc(r.quote)}</blockquote>
      <details class="suggest-fields" ${selected?'':'hidden'}><summary><span>${r.day?format(r.day):'Today · task'} ${hour(r.time)}</span> · Edit</summary>${field('title'+i,'Entry title',r.title,{max:160})}
      <div class="pair">${field('day'+i,r.kind==='task'?'Personal checklist date':'Date',r.day||fromToday(),{type:'date'})}${field('time'+i,'Local time',r.time,{type:'time'})}</div></details></div>`;
  }).join('');
  const warnings=info.warnings.map(w=>`<li><strong>${esc(w.reason)}</strong> ${esc(w.line)}</li>`).join('');
  const destination=c?`<p class="case-target">${icon('cases',17)} ${esc(caseLine(c))}</p>`:
    field('title','Case name',info.title||('Case '+info.number).trim(),{required:true,max:160})+
    `<div class="pair">${field('number','Case number',info.number)}${field('court','Court',info.court)}</div>`;
  const body=`<p>${session?'Only checked items will be added.':'Fictional example. Open your own workspace to read and save a notice.'} Check names, dates and times against the original.</p>
    ${upload?.scans?'<p class="caution">Scanned text can contain mistakes. Compare every line with your copy.</p>':''}
    <details><summary>${esc(source)} · Read extracted text</summary><p class="extracted">${esc(text)}</p></details>
    ${session?`<label>Save to<select id="destination"><option value="">New case</option>${data.cases.map(x=>`<option value="${x.id}" ${x.id===target?'selected':''}>${esc(caseLine(x))}</option>`).join('')}</select></label>`:''}
    ${destination}
    ${duplicate?'<p class="caution">This notice is already in this case. No new entries selected.</p>':''}
    ${warnings?`<div class="caution"><strong>Check manually</strong><ul>${warnings}</ul></div>`:''}
    <h3>${info.rows.length} proposed entries</h3>
    ${rows||'<p>No clear dates or tasks found. You can still keep the source and a working draft. Enter dates manually.</p>'}
    ${info.rows.some(r=>r.kind==='task')?'<p>Today is a personal checklist date for undated tasks. Check the original for court deadlines.</p>':''}
    <label class="inline"><input type="checkbox" name="keep" ${duplicate?'':'checked'}> Save the extracted text${upload?' and an encrypted copy of the original file':''} in Evidence</label>
    <label class="inline"><input type="checkbox" name="brief" ${duplicate?'':'checked'}> Create an editable preparation draft from the selected entries</label>`;
  dialog('Review notice',session?form('review',body+'<label class="inline"><input type="checkbox" name="verified" required> I checked the case and selected entries against the original.</label>','Save selected items'):
    body+action('access','Open my cases','primary'),true);
}
async function saveNotice(fd){
  if(!session||!notice||!fd.has('verified'))throw Error('Check the original before saving.');
  const {info,text,hash,source,upload,target,generation}=notice;
  checkLock(generation);
  const next=structuredClone(data),c=target?next.cases.find(x=>x.id===target):initialCase();
  if(!c)throw Error('Choose a case again.');
  if(!target){
    for(const k of ['title','court','number'])c[k]=String(fd.get(k)||'').trim();
    if(!c.title)throw Error('Enter a case name.');
    if(c.number&&next.cases.some(x=>caseKey(x.number)===caseKey(c.number)))throw Error('That case number already exists. Select the existing case.');
    next.cases.push(c);
  }else if(info.number&&c.number&&caseKey(info.number)!==caseKey(c.number))throw Error('The notice number differs from this case. Choose the matching case or create a new one.');
  const ref=source+' · '+hash.slice(0,16);
  const additions=[];
  for(const [i,r] of info.rows.entries()){
    if(!fd.has('pick'+i))continue;
    const title=String(fd.get('title'+i)||'').trim(),day=fd.get('day'+i),time=fd.get('time'+i)||'';
    if(!title||!Locker.dayOK(day))throw Error('Enter a title and valid date for each selected item.');
    if([...c.entries,...additions].some(e=>e.kind===r.kind&&e.day===day&&e.time===time&&caseKey(e.title)===caseKey(title)))continue;
    additions.push({...initialEntry(),kind:r.kind,title,day,time,source:ref,notes:'From the notice\n'+r.quote});
  }
  if(fd.has('brief')&&!c.entries.some(e=>e.source===ref&&e.kind==='draft')){
    const outline=[caseLine(c),'Preparation notes · '+source,'Selected entries',
      ...additions.slice().sort(byDate).map(e=>[format(e.day),hour(e.time),types[e.kind],e.title].filter(Boolean).join(' · ')),
      ...(!additions.length?['Review the original notice before adding dates.']:[]),
      ...info.warnings.map(w=>'Check manually · '+w.reason+' '+w.line),
      'Questions to check','Have any dates or instructions changed?','Which original documents do I need?','My notes'].join('\n');
    additions.push({...initialEntry(),kind:'draft',title:'Notice preparation · '+fromToday(),source:ref,notes:outline});
  }
  if(fd.has('keep')&&!c.entries.some(e=>e.kind==='evidence'&&(e.hash===hash||e.source===ref))){
    additions.push({...initialEntry(),kind:'evidence',title:(upload?.file||'Notice received · '+fromToday()).slice(0,160),notes:text,source:ref,
      ...(upload?{hash,bytes:Locker.encode(upload.bytes),file:upload.file}:{})});
  }
  if(!additions.length)throw Error('No new entries selected. Existing items were skipped.');
  c.entries.push(...additions);
  await persist(next);
  current=c.id;forgetNotice();visit('overview');notify('Saved '+additions.length+' items to '+c.title+'.');
}


function nav() {
  const links = keys => keys.map(k=>action('go',icon(k,20)+pages[k]+(k==='task'&&openTasks().length?`<small>${openTasks().length}</small>`:''),page===k?'chosen':'','',k)).join('');
  return `<aside id="rail">
    <div class="logo"><img src="mark.svg" alt="" width="40" height="40"><div>Case Command<span>PRO SE</span></div>${action('menu',icon('close'),'mobile square','Close navigation')}</div>
    <nav aria-label="Case navigation"><h3>Workspace</h3>${links(['overview','cases','deadline','task'])}
    <h3>Case tools</h3>${links(['event','evidence','research','draft'])}</nav>
    <div class="bottom">${action("plans",icon("shield")+"Plans & pricing")}${action('export',icon('export')+'Export & backup')}${action('help',icon('help')+'Help & privacy')}
    <div class="wordmark"><img src="wordmark.webp" alt="ADAPT2US" width="126" height="42"></div></div>
    </aside>${action('menu','','shade','Close navigation')}`;
}
function topbar() {
  return `<div class="topbar">${action('menu',icon('menu',23),'square mobile','Open navigation')}
   <span class="mobile mobile-title">Case Command <b>Pro Se</b></span>${action('search',icon('search')+'<span>Search this case</span><kbd>Ctrl K</kbd>','search','Search this case')}
   <div class="grow"></div>
   ${session ? `<span class="privacy">${icon('shield',17)} Saved on this device</span>${action('lock',icon('lock',17)+'Lock','outline')}` :
     `<span class="demo"><i></i>Sample case</span>${action('access',icon('person',17)+'Open my cases','primary')}`}
   </div>`;
}
function banner(c) {
  return `<section class="banner"><div class="hero">
    <div class="meta">${!session?'<span class="mobile example">Sample</span>':''}<span class="status ${c.status==='Active'?'active':''}"><i></i>${esc(c.status)}</span><span>${c.number?'Case #'+esc(c.number):'Personal case'}</span></div>
    <h2>${esc(c.title)}</h2>
    <div class="court">${icon('hearing',17)}${esc(c.court || 'Court not entered')}${c.role?`<b></b>${icon('person',17)}${esc(c.role)}`:''}</div>
    ${action('case', 'Case details '+icon('right',15),'glass','',c.id)}
    </div>
    <div class="metrics">${[['deadline',dates().length,'Open dates'],['task',openTasks().length,'Open tasks'],['evidence',c.entries.filter(e=>e.kind==='evidence').length,'Evidence items'],['draft',c.entries.filter(e=>e.kind==='draft').length,'Drafts']].map(([k,n,name])=>
      action('go',`<span class="tile ${k}">${icon(k,21)}</span><span><strong>${n}</strong>${name}</span>`,'metric','',k)).join('')}</div></section>`;
}
function due(e) {
  const diff = (Date.parse(e.day)-Date.parse(fromToday()))/86400000;
  return e.done?'Completed':diff<0?'Past date':diff===0?'Today':diff===1?'Tomorrow':format(e.day,{month:'short',day:'numeric'});
}
function dateRow(e) {
  return action('view',`<span class="datebox"><small>${format(e.day,{month:'short'})}</small>${e.day.slice(-2)}</span>
    <span class="rowtitle">${esc(e.title)}<small>${format(e.day,{weekday:'long'})}${e.time?' · '+hour(e.time):''}${e.day.slice(0,4)!==fromToday().slice(0,4)?' · '+e.day.slice(0,4):''}</small></span>
    ${e.done?'<span class="tag">Done</span>':e.day<fromToday()?'<span class="tag late">Past date</span>':label(e)}${icon('right',16)}`,'row date-row','',e.id);
}
function taskRow(e) {
  return `<div class="row taskrow ${e.done?'completed':''}">
   ${action('toggle',e.done?icon('check',15):'','checkbox',(e.done?'Reopen ':'Complete ')+e.title,e.id)}
   ${action('view',`<span>${esc(e.title)}</span><small class="${e.day<fromToday()&&!e.done?'late':''}">${due(e)}</small>`,'taskbutton','',e.id)}</div>`;
}
function entryRow(e) {
  const sub = e.kind==='research'?(e.review?'Checked by you · '+format(e.review):'Needs review'):format(e.day)+(e.time?' · '+hour(e.time):'')+(e.done?' · Done':'');
  return action('view',`<span class="tile ${e.kind}">${icon(e.kind)}</span><span class="rowtitle">${esc(e.title)}<small>${sub}</small></span>${label(e)}${icon('right',16)}`,'row','',e.id);
}
const empty = (text,kind) => `<div class="empty"><p>${text}</p>${kind?add(kind):''}</div>`;
const panel = (title,link,body,cls='') => `<section class="card ${cls}"><header><h2>${title}</h2>${link}</header>${body}</section>`;
function overview(c) {
  const tasks = c.entries.filter(e=>e.kind==='task').sort((a,b)=>a.done-b.done||byDate(a,b));
  const total = tasks.length, done = total-openTasks().length;
  return assistantBar(true)+banner(c)+`<div class="grid">
    ${panel(dates().some(e=>e.day<fromToday())?'Dates to review':'Upcoming dates',go('deadline','Calendar'),dates().slice(0,3).map(dateRow).join('')||empty('No open court dates or deadlines.','deadline'))}
    ${panel('My tasks',go('task','View all'),(total?`<div class="progress"><progress aria-label="Completed tasks" value="${done}" max="${total}"></progress>${done} of ${total} done</div>`:'')+(tasks.slice(0,4).map(taskRow).join('')||empty('You have no tasks yet.','task')))}
    ${panel('Recent evidence',go('evidence','View all'),c.entries.filter(e=>e.kind==='evidence').sort((a,b)=>byDate(b,a)).slice(0,3).map(entryRow).join('')||empty('Record the source of a document or photo.','evidence'))}
    ${panel('Quick actions','',`<div class="quick">${[['evidence','Add evidence'],['event','Log an event'],['draft','Start a draft'],['print','Print case summary']].map(([k,name])=>action(k==='print'?'print':'new',icon(k)+name+icon('right',16),'','',k)).join('')}</div>`)}
  </div>`;
}

function calendar() {
  const first = new Date(month.getFullYear(),month.getMonth(),1);
  const n = new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
  const all = records().filter(e=>actionable(e)).sort(byDate);
  const chosen = selectedDay ? all.filter(e=>e.day===selectedDay) : all.filter(e=>e.day.slice(0,7)===iso(first).slice(0,7));
  const cal = `<div class="calendar"><header>${action('month',icon('left'),'square','Previous month','-1')}<strong>${format(iso(first),{month:'long',year:'numeric'})}</strong>${action('month',icon('right'),'square','Next month','1')}</header>
    <div class="days">${'SMTWTFS'.split('').map(k=>'<b>'+k+'</b>').join('')}${'<b></b>'.repeat(first.getDay())}
    ${Array.from({length:n},(_,i)=>{
      const day=iso(new Date(first.getFullYear(),first.getMonth(),i+1));
      const count=all.filter(e=>e.day===day).length;
      return action('day',String(i+1)+(count?'<i></i>':''),(day===selectedDay?'picked ':'')+(day===fromToday()?'today':''),longDay(day)+', '+count+' entries',day);
    }).join('')}</div>${action('today','Today','link')}${action('calendarOptions',icon('export',16)+'Export calendar','link')}</div>`;
  return `<div class="grid"><section class="card">${cal}</section>${panel(selectedDay?format(selectedDay):'This month',selectedDay?action('day','Full month','link'):'',chosen.map(dateRow).join('')||empty('No dates here.','hearing'))}</div>`+
    panel('All open dates',action('new','+ Hearing','link','','hearing'),dates().map(dateRow).join('')||empty('No deadlines or hearings.','deadline'));
}
const guidance = {
  cases:'Keep each matter separate. Choose a case to see its dates, evidence and notes.',
  deadline:'Enter dates from your notices and orders. Check the time zone and any changes with the court. No automatic calculations or reminders.',
  task:'Use your checklist to keep track of what you still need to do.',
  event:'Review your case in date order. Open an entry to see its source and notes.',
  evidence:'Keep your originals. Save an encrypted copy or just its fingerprint to compare the file later.',
  research:'Record the exact citation, jurisdiction, source and relevant passage. Mark a source checked only after reading the original.',
  draft:'Prepare your own working documents. Review the text, sources and court requirements before you file anything.'
};
function content(c) {
  if(page==='cases')return data.cases.map(x=>panel(esc(x.title),action('case','Details','link','',x.id),
    `<div class="caselist"><p>${esc([x.number,x.court,x.status].filter(Boolean).join(' · '))}</p>${action('select','Open case '+icon('arrow'),'outline','',x.id)}</div>`)).join('')||empty('Start by adding your first case.');
  if(!c)return empty('Create a case to get started.');
  if(page==='overview')return overview(c);
  if(page==='deadline')return calendar();
  if(page==='task')return panel('To do',String(openTasks().length),openTasks().map(taskRow).join('')||empty('Nothing left to do.','task'))+
    panel('Completed','',c.entries.filter(e=>e.kind==='task'&&e.done).map(taskRow).join('')||empty('Completed tasks will appear here.'));
  const entries=c.entries.filter(e=>page==='event'||e.kind===page).sort((a,b)=>page==='event'?byDate(a,b):byDate(b,a));
  return panel(page==='event'?'Case chronology':pages[page],String(entries.length),entries.map(entryRow).join('')||empty('No entries yet.',page));
}
function render() {
  const c=active(), isList=page==='cases'||!c;
  const title=page==='overview'?'Case overview':pages[page];
  app.innerHTML=nav()+`<div class="shell">${topbar()}<main id="main" tabindex="-1">
    <div class="heading"><div><h1>${title}</h1>${page==='overview'?`<p>${longDay(fromToday())}</p>`:
      !isList?action('go',icon('cases',16)+esc(c.title)+icon('down',14),'link','','cases'):''}</div>
    ${isList?action('newcase',icon('plus')+'New case','primary'):add(page==='overview'?'':page)}</div>
    ${guidance[page]?`<p class="description">${guidance[page]}</p>`:''}
    ${page==='cases'?assistantBar(!!c):''}${content(c)}
    <footer>${session?'Encrypted on this device. Back up before clearing browser data.':'Fictional example. Open your own workspace to save cases.'} This organizer provides no legal advice and does not file documents.</footer>
  </main></div>`;
  document.querySelector('.chosen')?.setAttribute('aria-current','page');
}
function visit(key) {
  app.classList.remove('expanded');
  modal.close();
  page=key; selectedDay=''; month=new Date();
  render();
  window.scrollTo(0,0);
  $('#main').focus({preventScroll:true});
}
function chooser() {
  dialog('Add an entry',`<div class="options">${Object.keys(types).map(k=>action('new',icon(k)+types[k],'outline','',k)).join('')}</div>`);
}
function field(name,caption,value='',options={}) {
  const attr=`name="${name}" ${options.required?'required':''} ${options.focus?'autofocus':''}`;
  const v=esc(value);
  const el = options.rows ? `<textarea ${attr} rows="${options.rows}" maxlength="60000">${v}</textarea>`:
    options.list?`<select ${attr}>${options.list.map(k=>`<option ${value===k?'selected':''}>${esc(k)}</option>`).join('')}</select>`:
    `<input ${attr} type="${options.type||'text'}" maxlength="${options.max||800}" value="${v}" ${options.type==='date'?'min="1000-01-01" max="9999-12-31"':''} autocomplete="${options.auto||'off'}">`;
  return `<label>${caption}${options.required?' *':''}${el}</label>`;
}
const form = (name,body,submit='Save',key='')=>`<form data-form="${name}" data-id="${key}">${body}
   <div class="actions">${action('close','Cancel','outline')}<button type="submit" class="primary">${submit}</button></div></form>`;
const detail = (name,value)=>value?`<div class="detail"><h3>${name}</h3><p>${esc(value)}</p></div>`:'';
function caseInfo(key) {
  const c=data.cases.find(x=>x.id===key);
  dialog(c.title,detail('Case number',c.number)+detail('Court',c.court)+detail('My role',c.role)+detail('Status',c.status)+detail('Notes',c.notes)+
    `<div class="actions">${session?action('removeCase',icon('trash'),'danger','Delete case',key):''}${action('editcase','Edit case','outline','',key)}${action('select','Open case','primary','',key)}</div>`);
}
function caseForm(key='') {
  const c=data.cases.find(x=>x.id===key)||initialCase();
  dialog(key?'Edit case':'New case',(key?'':action('intake',icon('spark')+'Fill from a notice','outline autofill'))+form('case',
    field('title','Case name',c.title,{required:true,focus:true,max:160})+field('number','Case number',c.number)+field('court','Court and jurisdiction',c.court)+
    `<div class="pair">${field('role','My role',c.role)}${field('status','Status',c.status,{list:['Active','On hold','Closed']})}</div>`+
    field('notes','Case notes',c.notes,{rows:4}),'Save case',key));
}
function recordForm(kind,key='') {
  const e=find(key)||{...initialEntry(),kind,day:selectedDay||fromToday()};
  const source = {research:'Original source, URL or publication and page',evidence:'Where it came from or who provided it',draft:'Materials used',event:'How you know this',task:'Source',hearing:'Notice or order',deadline:'Notice, order or rule'};
  const captions={task:'Due date',deadline:'Due date',hearing:'Court date',evidence:'Date of evidence',research:'Date consulted',event:'Event date',draft:'Draft date'};
  let body=field('title',kind==='research'?'Citation or source title':'Title',e.title,{required:true,focus:true,max:160})+
    `<div class="pair">${field('day',captions[kind],e.day,{type:'date',required:true})}${actionable(e)||kind==='event'?field('time','Time (local)',e.time,{type:'time'}):''}</div>`+
    field('source',source[kind],e.source||({task:'Personal checklist',draft:'My notes'}[kind]||''),{required:true});
  if(kind==='evidence')body+=e.hash?detail('Original fingerprint retained',e.file||e.hash)+'<p>Add a new entry for a different file.</p>':
    `<label>File (optional, up to 64 MB)<input type="file" name="attachment"></label>
     <label class="inline"><input name="copy" type="checkbox"> Keep an encrypted copy (up to 8 MB)</label>
     <p>Otherwise only the file name and SHA-256 fingerprint are saved. Keep the original separately.</p>`;
  if(dateKinds.includes(kind))body+='<p>Check this date and local time against the original. This app does not send reminders.</p>';
  body+=field('notes',kind==='draft'?'Draft text':kind==='research'?'Jurisdiction, relevant passage and notes':'Notes',e.notes,{rows:kind==='draft'?11:4,required:kind==='draft'});
  if(kind==='research')body+=`<label class="inline"><input name="checked" type="checkbox"> I checked this citation and passage against the original today.</label><p>Editing clears the previous check unless you confirm it again. The app does not validate legal authority.</p>`;
  dialog((key?'Edit ':'Add ')+types[kind].toLowerCase(),form('entry',body+`<input type="hidden" name="kind" value="${kind}">`,'Save entry',key),kind==='draft');
}
function view(key) {
  const e=find(key);
  let body=`<div class="meta">${label(e)} ${format(e.day)} ${hour(e.time)} ${e.done?' · Completed':''}</div>`+
    detail('Source',e.source)+detail(e.kind==='draft'?'Working draft':'Notes',e.notes);
  if(e.kind==='research')body+=detail('Citation review',e.review?'Checked by you on '+format(e.review):'Needs your review');
  if(e.hash)body+=detail('File',e.file)+detail('SHA-256 fingerprint',e.hash)+
    `<label>Compare a file with this fingerprint<input type="file" id="compare" data-id="${key}"></label><p id="match" role="status"></p>`+
    (e.bytes?action('attachment',icon('export')+'Download saved copy','outline','',key):'<p>No file copy stored.</p>');
  body+=`<div class="actions">${session?action('remove',icon('trash'),'danger','Delete entry',key):''}
    ${actionable(e)?action('toggle',e.done?'Reopen':'Mark done','outline','',key):''}
    ${e.kind==='draft'?action('text','Export text','outline','',key):''}${action('edit',icon('draft',16)+'Edit','primary','',key)}</div>`;
  dialog(e.title,body,e.kind==='draft');
}
function search() {
  if(!active())return notify('Create or select a case first.');
  dialog('Search this case',field('query','Search names, notes, dates and sources','',{focus:true})+'<div id="results"></div>');
  searchResults('');
}
function searchResults(term) {
  const results = records().filter(e=>[e.title,e.kind,e.source,e.notes,e.day,e.file].join(' ').toLowerCase().includes(term.trim().toLowerCase()));
  $('#results').innerHTML=results.map(entryRow).join('')||empty('No matching entries.');
}
function confirmDelete(key,isCase) {
  const title=isCase?data.cases.find(c=>c.id===key).title:find(key).title;
  dialog('Delete '+(isCase?'case':'entry')+'?',form(isCase?'delete-case':'delete',
    `<p>Delete “${esc(title)}”${isCase?' and all its entries and saved file copies':''} from this workspace? Existing downloaded backups are unaffected. This cannot be undone here.</p>`+
    (isCase?field('confirm','Type DELETE to confirm','',{required:true}):''),'Delete',key));
}

function download(name,bytes,type='application/octet-stream') {
  const url=URL.createObjectURL(new Blob([bytes],{type}));
  const a=document.createElement('a');
  a.href=url;a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
let plan='Free';
const plans=[
  {name:'Free',price:'0'},
  {name:'Plus',price:'19.99',op:'hearing',tool:'Hearing packet',info:'Print one case by topic, with dates, open tasks, events, evidence, sources and drafts.'},
  {name:'Premium',price:'49.99',op:'bundle',tool:'Evidence bundle',info:'Download a case index with sources, fingerprints and the file copies you saved.'},
  {name:'Complete',price:'99.99',op:'planner',tool:'All-case planner',info:'Print open hearings, deadlines and tasks across all your cases.'}
];
const extras=plans.slice(1);
const coreTools=[
  'Notice reader, preparation drafts and case questions',
  'Multiple cases, timelines and search',
  'Calendar, manual dates and tasks',
  'Evidence files and fingerprint checks',
  'Research notes, citation review and drafts',
  'Case printouts, calendar and text exports',
  'Encrypted backup and restore'
];
const planIndex=()=>plans.findIndex(p=>p.name===plan);
async function checkPlan() {
  if(!session||standalone)return;
  try {await recheck();}
  catch (err){if(!session)throw err;plan=null;}
}
async function planPanel(denied='') {
  await checkPlan();
  const current=session&&plan?`<p class="plan-current">Current plan <strong>${esc(plan)}</strong>${standalone?' · Offline edition':''}</p>`:'';
  const notice=session&&!plan?'Could not verify your current plan. Check your account and connection.':
    denied?`${denied} is unavailable with your current access. All Free tools remain included.`:'';
  const features=[...coreTools.map(name=>[name,0]),...extras.map(({tool},i)=>[tool,i+1])];
  const matrix=`<table class="matrix"><caption>Monthly plans in US dollars</caption><thead><tr><th scope="col">Included features</th>${plans.map(({name,price})=>
    `<th scope="col" ${session&&plan===name?'class="current"':''}>${name}<strong>$${price}</strong></th>`).join('')}</tr></thead>
    <tbody>${features.map(([name,minimum])=>`<tr><th scope="row">${name}</th>${plans.map((_,i)=>i>=minimum?
    `<td><span class="sr">Included</span>${icon('check',18)}</td>`:'<td><span class="sr">Not included</span><span aria-hidden="true">—</span></td>').join('')}</tr>`).join('')}</tbody></table>`;
  const mobile=`<div class="price-cards"><h3>Free · $0</h3><ul>${coreTools.map(tool=>`<li>${tool}</li>`).join('')}</ul></div>`;
  dialog('Plans for individuals',`${current}${notice?`<p role="status">${esc(notice)}</p>`:''}
    <p>Free is available now. Each higher plan includes the one before it. Paid checkout is off.</p>
    ${matrix}${mobile}
    <div class="plan-details">${extras.map(({name,price,tool,info})=>`<div><h3>${name} · $${price}/month</h3><strong>${tool}</strong><p>${info}</p></div>`).join('')}</div>
    <p>Prices in USD. Cases stay on this device. Paid exports require an online account with access to that plan.</p>
    ${!session?action('access','Open my cases','primary'):action('export','Export & backup','outline')}`,true);
}
const caseLine=c=>[c.title,c.number&&'#'+c.number,c.court].filter(Boolean).join(' · ');
const safeFile=name=>name.replace(/[\\/:*?"<>|\u202a-\u202e]/g,'_');
async function premium(type) {
  if(!session||standalone)return planPanel();
  const generation=lockGeneration;
  const tool=extras.find(p=>p.op===type);
  if(!tool||!active())throw Error('Select a case before exporting.');
  const response=await fetch(accessURL.replace(/access$/,type),{method:'POST',credentials:'include',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});
  checkLock(generation);
  if(response.status===401)endPersonalSession();
  if(response.status===403)return planPanel(tool.tool);
  if(!response.ok)throw Error('Sign in and check access again before using this export.');
  const result=await response.json();
  checkLock(generation);
  if(!session||scope!==result.workspace)endPersonalSession();
  const {title,groups,columns}=result.format;
  if(type==='bundle') {
    const items=records().filter(e=>e.kind==='evidence').sort(byDate);
    if(!items.length)throw Error('Add evidence before exporting a bundle.');
    for(const item of items) {
      if(item.bytes&&await Locker.digest(Locker.decode(item.bytes))!==item.hash)
        throw Error('A saved copy does not match its fingerprint. Review the evidence before exporting.');
    }
    const copies=items.filter(e=>e.bytes).length;
    const rows=items.map((e,i)=>[i+1,format(e.day),e.title,e.source,e.file||'—',e.hash||'Not recorded',e.bytes?'Yes':'No',e.notes]);
    const cell=(x,tag='td')=>'<'+tag+'>'+esc(x)+'</'+tag+'>';
    const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>Evidence inventory</title>
    <style>body{font:15px/1.5 system-ui;margin:4%;color:#10284a}h1{margin:8px 0}section{overflow:auto}table{border-collapse:collapse;text-align:left;width:100%;min-width:870px}td,th{padding:10px;border:1px solid #ccd7e6;overflow-wrap:anywhere;white-space:pre-wrap;vertical-align:top}th{background:#eff5fd}td:nth-child(6){font:12px/1.5 monospace;width:17%}a{color:#1057bd}aside{background:#eff5fd;padding:14px}small{font-weight:700;letter-spacing:.1em;color:#135cc3}@media print{@page{size:landscape;margin:12mm}body{margin:0;font-size:10pt}table{min-width:0}tr{break-inside:avoid}section{overflow:visible}}</style></head><body>
    <small>CASE COMMAND PRO SE</small><h1>${esc(title)}</h1><h2>${esc(caseLine(active()))}</h2>
    <aside>${items.length} evidence item(s) · ${copies} saved file(s) · ${format(fromToday())}. This file is unencrypted. Keep it private and retain your originals.</aside>
    <h2>Source index</h2><section><table><thead><tr>${columns.map(x=>cell(x,'th')).join('')}</tr></thead>
    <tbody>${rows.map(row=>'<tr>'+row.map(x=>cell(x)).join('')+'</tr>').join('')}</tbody></table></section>
    <h2>Saved copies</h2><p>${copies?'Only files saved with an encrypted copy are included. Open only files you trust.':'No file copies were saved. This bundle contains the index only.'}</p>
    ${items.map((e,i)=>e.bytes?`<p><a href="data:application/octet-stream;base64,${esc(e.bytes)}" download="${esc(safeFile(e.file))}">${i+1}. ${esc(e.file)}</a></p>`:'').join('')}</body></html>`;
    checkLock(generation);
    download('evidence-inventory.html',html,'text/html;charset=utf-8');modal.close();return;
  }
  const planner=type==='planner';
  const selected=planner?data.cases:[active()];
  const all=selected.flatMap(c=>c.entries.filter(e=>!e.done).map(e=>({...e,matter:caseLine(c)}))).sort(byDate);
  $('#paper').innerHTML=`<div class="print-brand">Case Command Pro Se · ${format(fromToday())}</div><h1>${esc(title)}</h1>
    ${planner?'':`<p class="print-case">${esc(caseLine(active()))}</p>`}<p>Personal working copy. Review dates and original sources before acting.</p>`+
    groups.map(([name,...kinds])=>`<h2>${esc(name)}</h2>`+(all.filter(e=>kinds.includes(e.kind)).map(e=>
      `<article><h3>${format(e.day)} ${hour(e.time)} · ${planner?'':types[e.kind]+' · '}${esc(e.title)}</h3>${planner?detail('Case',e.matter):''}${detail('Source',e.source)}${detail('Notes',e.notes)}${detail('File',e.file)}${detail('SHA-256',e.hash)}${e.kind==='research'?detail('Review',e.review?'Checked by user on '+format(e.review):'Needs review'):''}</article>`).join('')||'<p>No open entries.</p>')).join('');
  modal.close();window.print();
}

function calendarOptions() {
  const count=records().filter(e=>actionable(e)&&!e.done).length;
  return `<h3>Calendar file</h3><p>${count} open dates and tasks for this case. Each entry says “Private appointment” unless you include titles. The file is unencrypted. Your calendar may sync it to other devices.</p>
    <p>Times follow the importing calendar’s local time. Check the original dates after import. Later changes won’t sync.</p>
    <label class="inline"><input type="checkbox" id="calendarTitles"> Include item types and titles</label>
    <div class="actions">${action('ics',icon('deadline')+'Calendar file','outline')}</div>`;
}
function exportsPanel() {
  if(!active()&&!session)return access();
  dialog('Export & backup',`<p>Encrypted backups include every case and any file copies you saved. Keep the passphrase separately. Printouts, calendar files and text exports are readable by anyone with access to them.</p>
    ${session?`<div class="actions">${action('backup',icon('shield')+'Encrypted backup','primary')}${action('restore','Restore backup','outline')}</div>`:'<p>This is a sample case. Your own cases will have encrypted backup and restore controls here.</p>'}
    ${active()?`<div class="actions">${action('print',icon('print')+'Print / Save PDF','outline')}</div>${calendarOptions()}${session&&!standalone?`<p>Extra exports are unencrypted. Keep them private.</p>
    <div class="quick tier-tools">${extras.map(({op,tool,name},i)=>{
      const included=planIndex()>i;
      return action('premium',icon(included?'export':'lock')+tool+'<span>'+(plan===null?'Check access':included?'Included':name+' or higher').replace('Complete or higher','Complete')+'</span>','','',op);
    }).join('')}${action('plans',icon('shield')+'Compare plans')}</div>`:''}`:''}`);
}
function calendarExport() {
  const titles=modal.querySelector('#calendarTitles')?.checked===true;
  const rows = records().filter(e=>actionable(e)&&!e.done);
  if(!rows.length)throw Error('No open dates or tasks to export.');
  const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//ADAPT2US//CCPS//EN'];
  for(const e of rows) {
    const desc=e.title.replace(/\\/g,'\\\\').replace(/\r\n?|\n/g,'\\n').replace(/[,;]/g,'\\$&');
    const start=e.day.replaceAll('-','');
    lines.push('BEGIN:VEVENT','UID:'+e.id+'@ccps.adapt2us.com','DTSTAMP:'+stamp,
      e.time?'DTSTART:'+start+'T'+e.time.replace(':','')+'00':'DTSTART;VALUE=DATE:'+start,
      'CLASS:PRIVATE','SUMMARY:'+(session?'':'[Sample] ')+(titles?types[e.kind]+' - '+desc:'Private appointment'),'END:VEVENT');
  }
  lines.push('END:VCALENDAR','');
  function fold(line) {
    let bytes=0,out='';
    for(const ch of line) {
      const size=new TextEncoder().encode(ch).length;
      if(bytes+size>74){out+='\r\n ';bytes=1;}
      bytes+=size;out+=ch;
    }
    return out;
  }
  download('case-dates.ics',lines.map(fold).join('\r\n'),'text/calendar;charset=utf-8');
  modal.close(); notify('Calendar exported. Times follow the local time of the importing calendar.');
}
function printCase() {
  const c=active();
  $('#paper').innerHTML=`<p>Case Command Pro Se · ${session?'Personal working copy':'Fictional sample'} · ${format(fromToday())}</p><h1>${esc(c.title)}</h1>
  ${detail('Case details',[c.court,c.number,c.role,c.status].filter(Boolean).join(' · '))}${detail('Notes',c.notes)}
  <h2>Case chronology</h2>${[...c.entries].sort(byDate).map(e=>`<article>
    <h3>${format(e.day)} ${hour(e.time)} · ${types[e.kind]} · ${esc(e.title)}${e.done?' (done)':''}</h3>
    ${detail('Source',e.source)}${detail('Notes',e.notes)}${detail('File',e.file)}${detail('SHA-256',e.hash)}
    ${e.kind==='research'?detail('Review',e.review?'Checked by user on '+e.review:'Needs review'):''}
  </article>`).join('')}<p>For personal review. Verify dates and sources. Nothing was filed.</p>`;
  modal.close();window.print();
}
window.addEventListener('afterprint',()=>$('#paper').replaceChildren());
function help() {
  dialog('Help & privacy',`<h3>Representing yourself</h3>
    <p>Choose <b>Open my cases</b> to begin. Create a case, enter the dates on your court notices, then add events, evidence, sources and drafts. Use My cases to switch matters.</p>
    <h3>Read a notice</h3><p>Choose a file or paste text. Review each proposed date against the original. An English text scanner and a small local classifier can miss or misread dates, instructions and court names. Relative deadlines need manual review. Ask my case searches your saved entries. Neither feature checks a court docket.</p>
    <h3>Keep control of your information</h3><p>Case data and files stay in this browser. Your passphrase protects the saved workspace. Clearing browser data, losing the passphrase or using private browsing can cause permanent loss. Make an encrypted backup after changes and keep your originals.</p>
    <p>Use Lock on shared devices. Also sign out in the Case Command account tab. Inactive workspaces lock after 15 minutes. Printing and downloading creates separate copies. This device does not synchronize automatically.</p>
    <h3>Check before acting</h3><p>Review the actual notices, court rules, dates and citations. A matching fingerprint compares file contents only. Case Command does not give legal advice, calculate deadlines, contact a court or file anything.</p>`);
}
const accessURL='https://adapt2us.com/api/ccps/v1/access';
function endPersonalSession(){
  clearWorkspace();visit('overview');
  throw Error('Workspace locked. Sign in again with your personal Case Command account.');
}
async function entitlement() {
  const generation=lockGeneration;
  if(standalone){plan='Free';return 'local';}
  const response=await fetch(accessURL,{method:'POST',credentials:'include',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});
  checkLock(generation);
  if(session&&[401,403].includes(response.status))endPersonalSession();
  if(!response.ok)throw Error(({401:'Sign in to your Case Command account, then return here and check access.',403:'Sign in with a personal Case Command account.'})[response.status]||'The account service is unavailable. Please try again later.');
  const {workspace,plan:level}=await response.json();
  checkLock(generation);
  if(session&&workspace!==scope)endPersonalSession();
  if(!/^[a-f0-9]{64}$/.test(workspace))throw Error('No Pro Se workspace was authorized.');
  plan=plans.some(p=>p.name===level)?level:null;
  return workspace;
}
function access() {
  if(standalone)return unlockPanel();
  dialog('Open my cases',`<p>Representing yourself? Start free with a Case Command account. No credit card is needed.</p>
  <p>Sign in in a separate tab, then return here and choose <b>Check access</b>. Choose the personal account you want to use for your cases.</p>
  <div class="actions"><a class="outline" target="_blank" rel="noopener noreferrer" href="https://adapt2us.com/software/case/account/">Sign in or register ${icon('arrow',17)}</a>${action('unlock','Check access','primary')}</div>
  <p>Your case data stays on this device. No automatic filing or cloud backup.</p>${action('plans','Compare plans','link')}`);
}
const phrase = (fresh=false)=>field('pass','Workspace passphrase','',{type:'password',auto:fresh?'new-password':'current-password',required:true,focus:true,max:256});
async function unlockPanel() {
  scope=await entitlement();
  saved=await Locker.storage(scope);
  dialog(saved?'Unlock my cases':'Create a private workspace',
    `<p>Cases are encrypted in this browser. Use a separate passphrase and keep it safe. It cannot be reset. Export a backup before clearing browser data or moving devices.</p>`+
    form(saved?'unlock':'create',phrase(!saved)+(saved?'':field('again','Repeat passphrase (12+ characters)','',{type:'password',required:true,auto:'new-password',max:256})),saved?'Unlock':'Create workspace')+
    (saved?'':action('restore','Restore an encrypted backup','link')));
}
function restorePanel() {
  dialog('Restore encrypted backup',`<p>Use the passphrase that protected the backup. Restoring replaces the entire workspace on this device, including any newer changes.</p>`+
    (saved?action('backup','Download current backup first','link'):'')+
    form('restore',`<label>Backup file<input required type="file" name="file" accept=".ccps"></label>`+phrase()+
      (saved?'<label class="inline"><input required type="checkbox"> Replace the current workspace with this backup</label>':''),'Restore'));
}
function resetIdle() {
  if(!session)return;
  clearTimeout(idleTimer);clearTimeout(warnTimer);
  warnTimer=setTimeout(()=>{
    const message='Inactivity lock in one minute. Save your changes now.';
    if(modal.open && $('#error'))$('#error').textContent=message;
    else notify(message);
  },840000);
  idleTimer=setTimeout(()=>lock('Locked after 15 minutes of inactivity.'),900000);
}
let lockGeneration=0;
function clearWorkspace() {
  lockGeneration++;
  forgetNotice();
  clearTimeout(idleTimer);clearTimeout(warnTimer); session=null; saved=null;scope='';
  plan='Free';
  data={schema:1,cases:[sampleCase()]};current=data.cases[0].id;
  $('#paper').replaceChildren();modal.close();modal.replaceChildren();
  app.replaceChildren();$('#notice').replaceChildren();
}
function lock(message) {
  if(busy && message) {idleTimer=setTimeout(()=>lock(message),1000);return;}
  clearWorkspace();visit('overview');notify(message||'Workspace locked.');
}
function checkLock(generation) {
  if(generation!==lockGeneration)throw Error('Workspace locked. Reopen it to check your last change.');
}
async function recheck() {
  const generation=lockGeneration,expected=scope;
  const authorized=await entitlement();
  checkLock(generation);
  if(authorized!==expected||scope!==expected)endPersonalSession();
}
let verifying=false;
async function checkReturningAccount(){
  if(standalone||!session||document.hidden||verifying)return;
  verifying=true;
  try{await recheck();}
  catch(err){if(!session)notify(err.message);else notify('Cannot check access. Keep an encrypted backup and reconnect.');}
  finally{verifying=false;}
}
window.addEventListener('focus',checkReturningAccount);
document.addEventListener('visibilitychange',checkReturningAccount);
async function persist(next,keys=session) {
  if(!keys)throw Error('Open your own workspace to save changes.');
  const generation=lockGeneration;
  await recheck();
  checkLock(generation);
  const box=await Locker.seal(next,keys.key,keys.salt);
  checkLock(generation);
  const written=await Locker.storage(scope,box,saved);
  checkLock(generation);
  saved=written;
  session={key:keys.key,salt:keys.salt};data=next;resetIdle();
}
async function start(name,fd) {
  const generation=lockGeneration;
  let keys;
  if(name==='restore') {
    if(saved&&!session)throw Error('Unlock this workspace first.');
    const file=fd.get('file');
    if(file.size>51*1024*1024)throw Error('That file exceeds the backup size limit.');
    let box;
    try {box=JSON.parse(await file.text());} catch {throw Error('Select an encrypted .ccps backup.');}
    keys=await Locker.open(box,fd.get('pass'));
    checkLock(generation);
    await persist(keys.data,keys);
  } else if(name==='create') {
    if(fd.get('pass')!==fd.get('again'))throw Error('Passphrases did not match.');
    keys=await Locker.create(fd.get('pass'));
    checkLock(generation);
    await persist(keys.data,keys);
  } else {
    await recheck();
    checkLock(generation);
    keys=await Locker.open(saved,fd.get('pass'));
    checkLock(generation);
    session={key:keys.key,salt:keys.salt};data=keys.data;resetIdle();
  }
  current=data.cases[0]?.id;
  visit(current?'overview':'cases');
  if(!current)caseForm();
}
async function fileBytes(file) {
  if(!file?.size || file.size>64*1024*1024)throw Error('Choose a nonempty file up to 64 MB.');
  return new Uint8Array(await file.arrayBuffer());
}
async function saveForm(el) {
  const {form:name,id:key}=el.dataset, fd=new FormData(el);
  if(name==='ask')return answer(String(fd.get('question')));
  if(name==='intake'&&session)return propose(String(fd.get('noticeText')),null);
  if(name==='review')return saveNotice(fd);
  if(['restore','create','unlock'].includes(name))return start(name,fd);
  if(!session)return access();
  const next=structuredClone(data);
  const c=next.cases.find(x=>x.id===current);
  const read=field=>String(fd.get(field)??'').trim();
  let select=current;
  if(name==='case') {
    const item=key?next.cases.find(x=>x.id===key):initialCase();
    for(const f of ['title','court','number','role','status','notes'])item[f]=read(f);
    if(!item.title)throw Error('Give the case a name.');
    if(!key)next.cases.push(item);
    select=item.id;
  } else if(name==='entry') {
    const item=key?c.entries.find(x=>x.id===key):initialEntry();
    for(const f of ['kind','day','time','title','notes','source'])item[f]=read(f);
    if(!item.title||!item.source)throw Error('Enter both a title and a source.');
    if(item.kind==='draft'&&!item.notes)throw Error('Enter draft text.');
    if(item.kind==='research')item.review=fd.has('checked')?fromToday():'';
    if(item.kind==='evidence'&&!item.hash) {
      const file=fd.get('attachment');
      if(file?.name) {
        const bytes=await fileBytes(file);
        item.hash=await Locker.digest(bytes);item.file=file.name;
        if(fd.has('copy')) {
          if(file.size>8*1024*1024)throw Error('Keep files over 8 MB separately. Uncheck the copy option to save only a fingerprint.');
          item.bytes=Locker.encode(bytes);
        }
      } else if(fd.has('copy'))throw Error('Choose a file to copy.');
    }
    item.updated=Date.now();
    if(!key)c.entries.push(item);
  } else if(name==='delete-case') {
    if(read('confirm')!=='DELETE')throw Error('Type DELETE exactly to confirm.');
    next.cases=next.cases.filter(x=>x.id!==key);
    if(current===key)select=next.cases[0]?.id;
  } else if(name==='delete')c.entries=c.entries.filter(e=>e.id!==key);
  else throw Error('Unknown action.');
  await persist(next);
  current=select;
  modal.close();
  if(name==='case'||name==='delete-case')visit(current?'overview':'cases');
  else {
    if(page==='deadline'&&name==='entry'){month=new Date(read('day')+'T12:00:00');selectedDay=read('day');}
    render();
  }
  notify(name.startsWith('delete')?'Removed from this workspace.':'Saved on this device.');
}

async function handle(key,val) {
  if(session&&!standalone){
    if(['print','ics','attachment','text','restore','calendarOptions','send-request'].includes(key))await recheck();
    if(key==='backup')await checkPlan();
  }
  if(['export','plans','help','search','access'].includes(key))app.classList.remove('expanded');
  if(!session && ['newcase','editcase','remove','removeCase','edit'].includes(key))return access();
  switch(key) {
    case 'intake':return startNotice();
    case 'ask':return askCase();
    case 'prompt':modal.querySelector('[name=question]').value=val;return answer(val);
    case 'menu':app.classList.toggle('expanded');$('#rail .mobile')?.focus();break;
    case 'close':forgetNotice();modal.close();break;
    case 'go':visit(val);break;
    case 'help':help();break;
    case 'plans':await planPanel();break;
    case 'premium':await premium(val);break;
    case 'access':await access();break;
    case 'unlock':await unlockPanel();break;
    case 'restore':restorePanel();break;
    case 'backup':if(saved&&session)download('Case-Command-'+fromToday()+'.ccps',JSON.stringify(saved));break;
    case 'lock':lock();break;
    case 'export':await checkPlan();exportsPanel();break;
    case 'print':printCase();break;
    case 'calendarOptions':dialog('Export calendar',calendarOptions());break;
    case 'ics':calendarExport();break;
    case 'select':current=val;visit('overview');break;
    case 'case':caseInfo(val);break;
    case 'newcase':caseForm();break;
    case 'editcase':caseForm(val);break;
    case 'new':if(!val)chooser();else if(!session)await access();else recordForm(val);break;
    case 'view':view(val);break;
    case 'edit':recordForm(find(val).kind,val);break;
    case 'remove':confirmDelete(val,false);break;
    case 'removeCase':confirmDelete(val,true);break;
    case 'text':download('working-draft.txt',find(val).title+'\n\n'+find(val).notes,'text/plain;charset=utf-8');break;
    case 'attachment':{
      const generation=lockGeneration;
      const e=find(val), bytes=Locker.decode(e.bytes);
      if(await Locker.digest(bytes)!==e.hash)throw Error('File does not match its fingerprint.');
      checkLock(generation);
      download(safeFile(e.file),bytes);break;
    }
    case 'toggle':{
      const next=structuredClone(data),e=next.cases.find(x=>x.id===current).entries.find(x=>x.id===val);
      e.done=!e.done;e.updated=Date.now();
      if(session)await persist(next);
      else {data=next;notify('Sample change only. Reload to reset.');}
      modal.close();render();break;
    }
    case 'search':search();break;
    case 'month':month=new Date(month.getFullYear(),month.getMonth()+Number(val),1);selectedDay='';render();break;
    case 'day':selectedDay=val;render();break;
    case 'today':month=new Date();selectedDay=fromToday();render();break;
  }
}
async function run(fn) {
  if(busy)return;
  busy=true;modal.setAttribute('aria-busy','true');
  if($('#error'))$('#error').textContent='';
  try {await fn();} catch(err) {error(err);}
  finally {busy=false;modal.removeAttribute('aria-busy');}
}
document.addEventListener('click',event=>{
  const el=event.target.closest('[data-do]');
  if(el)run(()=>handle(el.dataset.do,el.dataset.value));
});
modal.addEventListener('submit',event=>{event.preventDefault();run(()=>saveForm(event.target));});
modal.addEventListener('input',event=>{
  if(event.target.name==='query')searchResults(event.target.value);
  const fields=event.target.closest('.suggest-fields');
  if(fields){
    const d=fields.querySelector('input[type=date]').value,t=fields.querySelector('input[type=time]').value;
    fields.querySelector('summary span').textContent=(d?format(d):'Set date')+' '+hour(t);
  }
});
modal.addEventListener('change',event=>{
  const target=event.target;
  if(target.id==='noticefile')return loadNotice(target.files[0]);
  if(target.id==='destination'&&notice)return changeDestination(target);
  if(target.hasAttribute('data-pick')){
    target.dataset.edited='1';
    target.closest('.suggestion').querySelector('.suggest-fields').hidden=!target.checked;
  }
  if(target.id==='compare'&&target.files.length)run(async()=>{
    $('#match').textContent='Comparing…';
    $('#match').textContent=(await Locker.digest(await fileBytes(target.files[0])))===find(target.dataset.id).hash ?
      'Match. The file has the same SHA-256 fingerprint.':'Different fingerprint. Check that you chose the right file.';
  });
});
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!modal.open){e.preventDefault();search();}
  if(e.key==='Escape')app.classList.remove('expanded');
});
for(const event of ['pointerdown','keydown','input','scroll'])document.addEventListener(event,resetIdle,{passive:true});
// Remove private content without requesting new images during navigation.
window.addEventListener('pagehide',clearWorkspace);
window.addEventListener('pageshow',event=>{if(event.persisted)visit('overview');});
render();
if(standalone)run(unlockPanel);
else {
  function openPlanLink(){
    if(location.hash==='#plans'&&!modal.open)run(planPanel);
  }
  window.addEventListener('hashchange',openPlanLink);
  openPlanLink();
}
})();
