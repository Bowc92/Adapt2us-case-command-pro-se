import {strict as assert} from 'node:assert';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import worker from '../access.mjs';
const {chromium}=await import(process.env.CCPS_PLAYWRIGHT||'playwright-core');
const live=process.argv.includes('--published-assets'),offline=process.argv.includes('--offline');
const base='https://ccps.adapt2us.com/',login='https://adapt2us.com/api/ccps/v1/';
const browser=await chromium.launch({channel:'chrome',headless:true});
const issues=[],requests=new Set();
try{
  const ctx=await browser.newContext({viewport:{width:1366,height:930},acceptDownloads:true});
  const p=await ctx.newPage();
  p.on('pageerror',e=>issues.push(e.message));
  p.on('console',m=>{if(['warning','error'].includes(m.type())){console.log('Console',m.text().slice(0,175));if(m.text().includes('violates'))issues.push(m.text().slice(0,100));}});
  p.on('requestfailed',r=>console.log('Failure',r.url().slice(0,90),r.failure()));
  p.setDefaultTimeout(12000);
  p.setDefaultNavigationTimeout(45000);
  const policy=(await readFile('local/site/_headers','utf8')).match(/Content-Security-Policy: (.+)/)[1];
  await ctx.route('**/*',async route=>{
    const req=route.request(),url=req.url();
    if(url.startsWith(login)){
      assert.equal(req.postData(),null);
      assert.equal(url,login+'access');
      const result=await worker.fetch(new Request(url,{method:'POST',headers:{origin:new URL(base).origin,cookie:'__Host-adapt2us-case='+'f'.repeat(64)}}),{IDENTITY:{fetch:async()=>Response.json({account:{id:'notice-test'},workspaces:[{id:'personal',kind:'personal',role:'owner'}]})}});
      return route.fulfill({status:result.status,headers:Object.fromEntries(result.headers),body:await result.text()});
    }
    if(url.startsWith('file:')&&offline)return route.continue();
    if(live&&req.method()==='GET'&&['?personal=1','?personal=login','?personal=style','adapt2us-192.png'].some(x=>url===base+x))return route.continue();
    if(!url.startsWith(base)||req.method()!=='GET'||new URL(url).search){issues.push('Unexpected request '+url.slice(0,90));return route.abort();}
    const path=new URL(url).pathname;
    requests.add(path);
    if(!/^\/(?:reader\/[\w.-]+|app.js|court.svg|vault.js|style.css|wordmark.webp|mark.svg)?$/.test(path)){issues.push(path);return route.abort();}
    if(live)return route.continue();
    return route.fulfill({path:'local/site'+(path==='/'?'/index.html':path),headers:{'Content-Security-Policy':policy}});
  });
  const l=s=>p.locator(s).first();
  const click=op=>l('[data-do="'+op+'"]').click();
  const expect=t=>p.getByText(t,{exact:false}).first().waitFor();
  const submit=()=>l('dialog [type=submit]').click();
  const fill=(k,v)=>l('dialog [name='+k+']').fill(v);
  const check=()=>l('[name=verified]').check();
  const close=()=>click('close');
  const pass='Example test passphrase';
  const notice='Maple County Civil Court\nQuinn v. Avery\nCase No. CV-88231\nHearing on May 19, 2031 at 9:30 AM\nExhibit list due by May 16, 2031 at 4:00 PM\nBring copies of the lease.';
  const fixture=await browser.newPage({viewport:{width:1320,height:630}});
  await fixture.setContent('<style>body{font:36px/1.75 Arial;padding:32px;color:black;white-space:pre-line}@media print{body{font-size:20px}}</style>'+notice);
  const png=await fixture.screenshot(), pdf=await fixture.pdf();
  await fixture.setContent('<img style="width:100%" src="data:image/png;base64,'+png.toString('base64')+'">');
  const scanPDF=await fixture.pdf();await fixture.close();
  if(offline)await ctx.setOffline(true);
  await p.goto(offline?pathToFileURL(resolve('local/Case Command Pro Se.html')).href:live?base+'?personal=1':base);
  if(!offline&&!live){
    await p.screenshot({path:'local/assistant.png'});
    await click('intake');await expect('Review notice');await expect('Fictional example. Open');
    assert.equal(await p.locator('[name=verified]').count(),0);await close();
    await click('ask');await fill('question','When is my next hearing?');await submit();
    await expect('Upcoming hearings');await expect('Pretrial conference');await close();
    await click('access');await click('unlock');
  }
  await fill('pass',pass);await fill('again',pass);await submit();await expect('Case name');
  await l('dialog [data-do=intake]').click();
  async function file(name,mimeType,buffer){
    await l('#noticefile').setInputFiles({name,mimeType,buffer});
    await p.locator('dialog #destination,dialog #error:not(:empty)').first().waitFor({timeout:50000});
    assert.equal(await l('#error').textContent(),'');
    await expect('Review notice');
    console.log(name,'read',await l('.extracted').textContent());
    assert.equal(await l('[name=number]').inputValue(),'CV-88231');
    assert.equal(await l('[name=day0]').inputValue(),'2031-05-19');
    assert.equal(await l('[name=time0]').inputValue(),'09:30');
    assert.equal(await l('[name=day1]').inputValue(),'2031-05-16');
    assert.equal(await l('[name=time1]').inputValue(),'16:00');
    assert.equal(await p.locator('[data-pick]:checked').count(),3);
  }
  if(!offline){
    await file('hearing.pdf','application/pdf',pdf);
    await p.screenshot({path:'local/notice-review.png'});await close();
    await click('intake');await file('photo.png','image/png',png);await close();
    await click('intake');await file('scan.pdf','application/pdf',scanPDF);await close();
    await click('intake');
  }
  await file('notice.txt','text/plain',Buffer.from(notice));
  await p.setViewportSize({width:360,height:810});
  assert.ok(await l('dialog').evaluate(el=>el.scrollWidth<=el.clientWidth));
  await p.screenshot({path:'local/notice-mobile.png'});
  await submit();await expect('Review notice');
  await p.locator('.suggest-fields summary').nth(2).click();await fill('title2','Print lease');await check();await submit();
  await expect('Quinn v. Avery');await expect('Print lease');
  await expect('Next deadline');await click('ask');await fill('question','What is due?');await submit();await expect('First on your calendar');await expect('Exhibit list');
  assert.equal(await p.locator('#answers button').count(),1);await close();
  await click('intake');await l('#noticefile').setInputFiles({name:'notice.txt',mimeType:'text/plain',buffer:Buffer.from(notice)});
  await expect('already in this case');assert.equal(await p.locator('[data-pick]:checked').count(),0);
  await close();
  await click('intake');await fill('noticeText','Case No. CV-22222\nResponse due within 10 days\nHearing on 04/05/2031\nHearing May 28, 2031 at 10:00 AM\nBring photos.\n<script>alert("hello")</script>');await submit();
  await expect('No date calculated');await expect('Ambiguous');assert.equal(await l('#destination').inputValue(),'');
  await l('#destination').selectOption({index:1});await check();await submit();await expect('notice number differs');await close();
  await click('intake');await fill('noticeText','Case No. CV-88231\nNotice issued on May 17, 2031.\nConference on May 23, 2031 at 10:00 AM');await submit();
  const target=await l('#destination').inputValue();
  assert.ok(target);await l('[name=pick1]').uncheck();
  await p.locator('.suggest-fields summary').first().click();await fill('day0','2031-05-15');
  await l('#destination').selectOption('');assert.equal(await l('[name=day0]').inputValue(),'2031-05-15');
  assert.equal(await l('[name=pick1]').isChecked(),false);
  await l('#destination').selectOption(target);assert.equal(await l('[name=day0]').inputValue(),'2031-05-15');
  assert.equal(await l('[name=pick1]').isChecked(),false);
  await check();await submit();
  await expect('Quinn v. Avery');
  await click('lock');await click('access');if(!offline)await click('unlock');await fill('pass',pass);await submit();
  await expect('Print lease');await click('ask');await fill('question','Timeline');await submit();
  await l('#answers button').click();await expect('Notice issued on May 17, 2031');
  await click('edit');assert.equal(await l('[name=day]').inputValue(),'2031-05-15');await close();
  await click('ask');await fill('question','Evidence');await submit();
  await l('#answers button').click();await expect('SHA-256');
  const download=p.waitForEvent('download');await click('attachment');assert.equal(String(await readFile(await (await download).path())),notice);await close();
  await click('ask');await fill('question','Drafts');await submit();await l('#answers button').click();await expect('Working draft');await expect('Preparation notes');await close();
  assert.deepEqual(issues,[]);
  console.log('Notice workflow passed. Asset requests',Array.from(requests));
} catch(e){
  for(const ctx of browser.contexts())for(const page of ctx.pages())console.log((await page.locator('body').innerText({timeout:1500}).catch(()=>'')).slice(-720));
  throw e;
}finally{await browser.close();}
