import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import worker from '../access.mjs';
const {chromium}=await import(process.env.CCPS_PLAYWRIGHT||'playwright-core');
const base='https://ccps.adapt2us.com/';
const desktop=pathToFileURL(resolve('local/Case Command Pro Se.html')).href;
const browser=await chromium.launch({channel:'chrome',headless:true});
const raw='Synthetic evidence only';
const file={name:'sample.txt',mimeType:'text/plain',buffer:Buffer.from(raw)};
const pass='Synthetic test vault key';
const login='https://adapt2us.com/api/ccps/v1/';
let errors=[];
try{
const levels=['Free','Plus','Premium','Complete'];
const published=process.argv.includes('--published-assets');
const rounds=process.argv.includes('--live')?['public']:published?levels:['standalone',...levels];
const policy=rounds.includes('standalone')?(await readFile('local/site/_headers','utf8')).match(/Content-Security-Policy: (.+)/i)[1]:null;
for(const round of rounds.filter(name=>!process.env.CCPS_CHECK||process.env.CCPS_CHECK===name)) {
  const mode=levels.includes(round)?'hosted':round;
  const p=await browser.newPage({viewport:{width:1366,height:930},acceptDownloads:true});
  p.setDefaultTimeout(12000);
  p.setDefaultNavigationTimeout(45000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',msg=>{if(msg.text().includes('violates'))errors.push(msg.text().slice(-240));});
  const url=mode==='standalone'?desktop:published?base+'?personal=1':base;
  let tier=round,who='user-one',signedIn=false;
  if(mode==='hosted') {
    if(!published)await p.route(base+'**',async r=>{
      const path=new URL(r.request().url()).pathname;
      await r.fulfill({path:'local/site'+(path==='/'?'/index.html':path),headers:{'Content-Security-Policy':policy}});
    });
    await p.route(login+'**',async r=>{
      const req=r.request();
      assert.equal(req.postData(),null);
      const a=new Request(req.url(),{method:req.method(),headers:{origin:new URL(base).origin,cookie:signedIn?'__Host-adapt2us-case='+'f'.repeat(64):''}});
      const env={IDENTITY:{fetch:async()=>Response.json({account:{id:who},workspaces:[{id:'personal',kind:'personal',role:'owner'}]})}};
      const {workspace}=await (await worker.fetch(new Request(login+'access',a),env)).json();
      env.PLAN_GRANTS=JSON.stringify([{workspace,product:'case-command-pro-se',basis:'internal',active:true,starts:1,expires:Date.now()+1e6,plan:tier}]);
      const result=await worker.fetch(a,env);
      await r.fulfill({status:result.status,headers:Object.fromEntries(result.headers),body:await result.text()});
    });
  }
  const l=sel=>p.locator(sel).first();
  const click=(op,v)=>l('[data-do="'+op+'"]'+(v!==undefined?'[data-value="'+v+'"]':'')).click();
  const fill=(name,v)=>l('dialog [name="'+name+'"]').fill(v);
  const submit=()=>l('dialog button[type=submit]').click();
  const expect=async text=>p.getByText(text,{exact:false}).first().waitFor({state:'visible'});
  const close=()=>click('close');
  const download=async op=>{const pending=p.waitForEvent('download');await op();return readFile(await (await pending).path());};
  if(mode==='public'){
    await p.goto(base);await expect('Plans for individuals');
    for(const item of ['19.99','49.99','99.99'])await expect(item);
    const personal=base+'?personal=1';
    assert.ok(await p.locator('a[href="'+personal+'"]').count());
    const denial=p.waitForResponse(r=>r.url()===login+'access'&&r.request().method()==='POST');
    await p.goto(personal);
    assert.equal((await denial).status(),401);
    await expect('Sign in or create your personal account');
    assert.equal(await p.locator('[data-do=access],script[src="/app.js"]').count(),0);
    for(const width of [320,390,768,1366]){
      await p.setViewportSize({width,height:860});
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
    }
    await p.screenshot({path:'local/live-signin.png'});
    console.log('Live personal plans, layout and anonymous access denial passed');
    await p.close();continue;
  }
  if(published)signedIn=true;
  await p.goto(url);
  if(published){
    await expect('Create a private workspace');await close();signedIn=false;
  }
  if(round==='Free'&&!published){
    await p.goto(base+'#plans');await expect('Plans for individuals');
    await l('dialog').screenshot({path:'local/plans-desktop.png'});
    for(const width of [320,390,560,680,768]){
      await p.setViewportSize({width,height:860});
      assert.equal(await l('dialog').evaluate(el=>el.scrollWidth<=el.clientWidth),true);
      if(width===390)await p.screenshot({path:'local/plans-mobile.png'});
    }
    await p.setViewportSize({width:1366,height:930});await close();await p.goto(base);
  }
  await expect('Rivera v.');
  if(mode==='standalone'){await expect('Create a private workspace');await close();}
  await click('toggle');await expect('2 of 4 done');
  await click('plans');for(const item of ['19.99','49.99','99.99'])await expect(item);await close();
  for(const key of ['cases','deadline','task','event','evidence','research','draft','overview'])await click('go',key);
  for(const width of [320,390,768,1024,1440]){
    await p.setViewportSize({width,height:900});
    assert.equal(await p.evaluate(()=>document.body.scrollWidth),width);
    if(width<1000){await l('.topbar [data-do=menu]').click();await click('go','overview');}
  }
  await click('access');
  if(mode!=='standalone'){
    await click('unlock');await expect('Sign in to your Case Command account');
    signedIn=true;await click('unlock');
  }
  await expect('Create a private workspace');await fill('pass',pass);await fill('again',pass);await submit();
  await fill('title','Synthetic matter <b>one</b>');await fill('court','Example court');await fill('number','SAMPLE-01');await submit();
  await expect('Synthetic matter <b>one</b>');
  const add=async kind=>{
    await click('new','');await l('dialog [data-do=new][data-value='+kind+']').click();
    await fill('title','Test '+kind);await fill('source','Source <script>test</script>');
    await fill('notes','Sample notes for '+kind);
    if(kind==='evidence'){await l('[name=attachment]').setInputFiles(file);await l('[name=copy]').check();}
    if(kind==='research')await l('[name=checked]').check();
    if(kind==='hearing')await fill('time','09:30');
    await submit();await p.locator('dialog').waitFor({state:'hidden'});
  };
  for(const k of ['event','deadline','hearing','task','evidence','research','draft'])await add(k);
  await click('toggle');await expect('1 of 1 done');
  await click('go','evidence');await click('view');await expect('SHA-256');
  await l('#compare').setInputFiles(file);await expect('same SHA-256');
  await l('#compare').setInputFiles({...file,buffer:Buffer.from('changed')});await expect('Different fingerprint');
  assert.equal(String(await download(()=>click('attachment'))),raw);await close();
  await click('go','research');await click('view');await expect('Checked by you');await click('edit');await submit();
  await expect('Needs review');
  await click('go','draft');await click('view');assert.match(String(await download(()=>click('text'))),/Sample notes for draft/);await close();
  await click('search');await fill('query','Test event');await l('#results button').click();await expect('Sample notes for event');await close();
  await click('export');const ics=await download(()=>click('ics'));assert.match(String(ics),/T093000/);assert.doesNotMatch(String(ics),/Test task/);
  {
    assert.match(String(ics),/CLASS:PRIVATE/);
    assert.doesNotMatch(String(ics),/Test hearing|Test deadline|Synthetic matter|Sample notes|Source </);
    await click('go','deadline');await click('calendarOptions');
    await l('#calendarTitles').check();
    const titled=String(await download(()=>click('ics')));
    assert.match(titled,/Hearing - Test hearing/);assert.doesNotMatch(titled,/Test task|Sample notes|Source </);
    await click('calendarOptions');assert.equal(await l('#calendarTitles').isChecked(),false);await close();
  }
  await click('export');const backup=await download(()=>click('backup'));assert.ok(!String(backup).includes('Synthetic matter'));
  await writeFile('local/test-'+mode+'.ccps',backup);
  await close();
  await click('go','cases');await click('newcase');await fill('title','Second matter');await fill('number','SAMPLE-02');await submit();await expect('Second matter');
  assert.ok(!(await p.locator('main').innerText()).includes('Test hearing'));
  if(mode==='hosted') {
    await click('export');await click('ics');await expect('No open dates or tasks to export.');await close();
    await click('new','');await l('dialog [data-do=new][data-value=task]').click();
    await fill('title','Second case preparation');await submit();await expect('Second case preparation');
    await click('go','cases');await click('select');await expect('Synthetic matter <b>one</b>');
    await click('new','');await l('dialog [data-do=new][data-value=task]').click();
    await fill('title','Organize exhibits');await submit();await expect('Organize exhibits');
    await click('new','');await l('dialog [data-do=new][data-value=evidence]').click();
    await fill('title','Receipt with fingerprint only');await fill('source','Personal records');
    await l('[name=attachment]').setInputFiles({...file,name:'receipt.txt',buffer:Buffer.from('Private receipt')});
    await submit();await p.locator('dialog').waitFor({state:'hidden'});
    await click('plans');await expect('Current plan '+tier);await close();
    await p.evaluate(()=>{window.print=()=>{};});
    const report=async op=>{
      await p.locator('dialog').waitFor({state:'hidden'});
      const content=await l('#paper').textContent();
      assert.match(content,/Test hearing/);assert.match(content,/SAMPLE-01/);
      assert.match(content,/Example court/);
      if(op==='planner'){
        assert.match(content,/Second case preparation/);assert.match(content,/SAMPLE-02/);
        assert.doesNotMatch(content,/Test draft|Receipt with fingerprint only/);
      }else{
        assert.doesNotMatch(content,/Second case preparation|SAMPLE-02/);
        assert.match(content,/Test draft/);assert.match(content,/Test research/);
        assert.match(content,/Receipt with fingerprint only/);
      }
      if(op!=='summary'){
        assert.match(content,/Organize exhibits/);
        assert.doesNotMatch(content,/Test task/);
      }else assert.match(content,/Test task/);
      const pdf=await p.pdf({format:'Letter',path:'local/'+tier+'-'+op+'.pdf'});
      assert.ok(pdf.byteLength>10000);
      await p.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
      assert.equal(await l('#paper').textContent(),'');
    };
    await click('export');await l('dialog [data-do=print]').click();await report('summary');
    const tools=['hearing','bundle','planner'];
    for(const [i,op] of tools.entries()) {
      const allowed=i<levels.indexOf(tier);
      await click('export');
      const btn=l('dialog [data-do=premium][data-value='+op+']');
      assert.equal((await btn.textContent()).includes('Included'),allowed);
      const decision=p.waitForResponse(r=>r.url()===login+op);
      if(!allowed){
        await btn.click();await expect('Plans for individuals');await expect('unavailable with your current access');
        assert.equal(await l('#paper').textContent(),'');await close();
      } else if(op==='bundle'){
        const html=await download(()=>btn.click());
        assert.ok(!String(html).includes('<script>test'));
        assert.ok(String(html).includes('SAMPLE-01')&&!String(html).includes('SAMPLE-02'));
        assert.ok(String(html).includes(createHash('sha256').update(raw).digest('hex')));
        const filename='local/'+tier+'-inventory.html';
        await writeFile(filename,html);
        const bundle=await browser.newPage({acceptDownloads:true});
        await bundle.goto(pathToFileURL(resolve(filename)).href);
        assert.equal(await bundle.locator('tbody tr').count(),2);
        assert.equal(await bundle.locator('a[download]').count(),1);
        assert.equal(await bundle.locator('a[download]').getAttribute('download'),'sample.txt');
        const copy=bundle.waitForEvent('download',{timeout:5000});
        await bundle.locator('a[download]').click();
        assert.equal(String(await readFile(await (await copy).path())),raw);
        await bundle.close();
      }else{
        await btn.click();await report(op);
      }
      assert.equal((await decision).status(),allowed?200:403);
      console.log(tier,op,allowed?'allowed, output verified':'denied');
    }
    if(tier!=='Free') {
      await click('export');const priorBackup=await download(()=>click('backup'));await close();
      await click('export');tier='Free';await click('premium','hearing');
      await expect('Current plan Free');await close();
      await click('export');
      assert.deepEqual(await download(()=>click('backup')),priorBackup);
      await close();
      await click('go','evidence');await expect('Receipt with fingerprint only');await expect('Test evidence');
    }
  }

  if(mode==='hosted'){
    const reopen=async()=>{
      who='user-one';signedIn=true;await click('access');await click('unlock');
      await fill('pass',pass);await submit();await expect('Synthetic matter <b>one</b>');
    };
    await click('export');who='user-two';await l('dialog [data-do=print]').click();await expect('Rivera v.');
    assert.equal(await l('#paper').textContent(),'');assert.equal(await p.locator('[data-do=lock]').count(),0);
    await reopen();
    signedIn=false;await click('export');await expect('Rivera v.');
    assert.equal(await p.locator('dialog[open]').count(),0);
    await reopen();
    signedIn=false;await p.evaluate(()=>window.dispatchEvent(new Event('focus')));await expect('Rivera v.');
    await reopen();
    console.log(round,'account switch, signed-out export denial, focus lock and recovery passed');
  }
  await click('lock');await expect('Rivera v.');
  await click('access');if(mode==='hosted')await click('unlock');
  await fill('pass',pass);await submit();await expect('Synthetic matter <b>one</b>');
  await click('search');await fill('query','Test event');
  await p.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
  for(const sel of ['#app','#modal','#paper','#notice'])assert.equal(await l(sel).textContent(),'');
  if(published){
    who='user-two';await p.reload();await expect('Create a private workspace');await close();
    who='user-one';await click('access');await click('unlock');
  }else{
    await p.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
    await expect('Rivera v.');assert.equal(await l('[data-do=lock]').count(),0);
    await p.reload();
  }
  if(mode==='hosted'&&!published){
    who='user-two';await click('access');await click('unlock');await expect('Create a private workspace');await close();
    who='user-one';await click('access');await click('unlock');
  }
  await expect('Unlock my cases');await fill('pass','incorrect');await submit();await expect('Incorrect passphrase');
  await fill('pass',pass);await submit();await expect('Synthetic matter <b>one</b>');
  await click('export');await click('restore');
  await l('[name=file]').setInputFiles('local/test-'+mode+'.ccps');await fill('pass',pass);await l('dialog [type=checkbox]').check();await submit();
  await p.locator('dialog').waitFor({state:'hidden'});await click('go','cases');
  assert.ok(!(await p.locator('main').innerText()).includes('Second matter'));
  await click('select');await click('go','evidence');await click('view');await click('remove');await submit();
  await expect('No entries yet.');
  await click('go','overview');await click('case');await click('removeCase');await fill('confirm','DELETE');await submit();await expect('Start by adding');
  console.log(round,'passed all synthetic case, evidence, export, restore, lock, isolation and deletion workflows');
  await p.close();
}
assert.deepEqual(errors,[]);
} catch(error) {
  for(const ctx of browser.contexts())for(const page of ctx.pages())console.log(page.url(),(await page.locator('body').innerText({timeout:1000}).catch(()=>'' )).slice(-650));
  console.log(errors);throw error;
}finally{await browser.close();}
