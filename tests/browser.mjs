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
for(const mode of process.argv.includes('--live')?['public']:['standalone','hosted']) {
  const p=await browser.newPage({viewport:{width:1366,height:930},acceptDownloads:true});
  p.setDefaultTimeout(4200);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',msg=>{if(msg.text().includes('violates'))errors.push(msg.text().slice(-240));});
  const url=mode==='standalone'?desktop:base;
  let tier='',who='user-one',signedIn=false;
  if(mode==='hosted') {
    await p.route(base+'**',async r=>{
      const path=new URL(r.request().url()).pathname;
      await r.fulfill({path:'local/site'+(path==='/'?'/index.html':path)});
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
  await p.goto(url);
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
    if(mode==='public'){
      await close();await p.screenshot({path:'local/live-1440.png'});
      console.log('Live sample, plans, navigation, layouts and signed-out access passed');continue;
    }
    signedIn=true;await click('unlock');
  }
  await expect('Create a private workspace');await fill('pass',pass);await fill('again',pass);await submit();
  await fill('title','Synthetic matter <b>one</b>');await fill('court','Example court');await submit();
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
  await click('export');const ics=await download(()=>click('ics'));assert.match(String(ics),/T093000/);
  await click('export');const backup=await download(()=>click('backup'));assert.ok(!String(backup).includes('Synthetic matter'));
  await writeFile('local/test-'+mode+'.ccps',backup);
  if(mode==='hosted'){
    await click('premium','bundle');await expect('Plans for individuals');await close();
    tier='Complete';await click('export');
    const bundle=await download(()=>click('premium','bundle'));assert.match(String(bundle),/sample.txt/);assert.ok(!String(bundle).includes('<script>test'));
    await p.evaluate(()=>{window.print=()=>{};});
    for(const op of ['hearing','planner']){
      await click('export');await click('premium',op);await p.locator('dialog').waitFor({state:'hidden'});
      assert.match(await l('#paper').textContent(),/Test hearing/);
    }
    tier='';
  }else await close();
  await click('go','cases');await click('newcase');await fill('title','Second matter');await submit();await expect('Second matter');
  assert.ok(!(await p.locator('main').innerText()).includes('Test hearing'));
  await click('lock');await expect('Rivera v.');
  await p.reload();
  if(mode==='hosted'){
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
  console.log(mode,'passed all synthetic case, evidence, export, restore, lock, isolation and deletion workflows');
  await p.close();
}
assert.deepEqual(errors,[]);
} catch(error) {
  for(const ctx of browser.contexts())for(const page of ctx.pages())console.log(page.url(),(await page.locator('body').innerText({timeout:1000}).catch(()=>'' )).slice(-650));
  console.log(errors);throw error;
}finally{await browser.close();}
