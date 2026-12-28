import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

// From the repo root, build first, then run: node tools/check-live.mjs
// Set CCPS_HOSTED_APP_SHA256 to the full SHA-256 of the approved branded app.js.
// Optionally pin the entire branded stylesheet with CCPS_HOSTED_STYLE_SHA256.
// Use digests from the staged release, never from the site under test.
// Exit 0 = all requested checks matched, 1 = failure, 2 = unpinned app.js.
// Only anonymous GETs. This does not test a session, transactions or private records.
const origin='https://ccps.adapt2us.com/';
const hash=b=>createHash('sha256').update(b).digest('hex');
function pin(name){
  const value=process.env[name];
  if(value===undefined)return;
  assert.match(value,/^[a-f0-9]{64}$/i,name+' must be a full hexadecimal SHA-256');
  return value.toLowerCase();
}
const appPin=pin('CCPS_HOSTED_APP_SHA256'),stylePin=pin('CCPS_HOSTED_STYLE_SHA256');
async function get(route,expectedType){
  const response=await fetch(origin+route,{redirect:'manual',credentials:'omit',signal:AbortSignal.timeout(45000)});
  if(route)assert.equal(response.status,200,route+' did not return HTTP 200');
  if(expectedType)assert.match(response.headers.get('content-type')||'',expectedType,route+' content type');
  return response;
}
async function asset(name){
  return Buffer.from(await (await get(name)).arrayBuffer());
}
async function signInPage(response){
  assert.match(response.headers.get('content-type')||'',/^text\/html\b/i);
  assert.match(response.headers.get('cache-control')||'',/\bno-store\b/i);
  const html=await response.text();
  assert.ok(html.includes('Case Command Pro Se')&&html.includes('id="login"'),'Personal sign-in page missing');
  assert.ok(html.includes('href="https://adapt2us.com/software/case/account/"'),'Personal account link missing');
  assert.ok(html.includes('src="/?personal=login"')&&html.includes('href="/?personal=style"'),'Sign-in assets missing');
  assert.ok(!/<script\b[^>]*\bsrc=["'](?:[^"']*\/)?(?:app|vault)\.js\b/i.test(html),'Workspace scripts on the signed-out page');
}

// Do not follow the root redirect or compare a signed-out response to index.html.
const root=await get('');
if([301,302,303,307,308].includes(root.status)){
  const target=new URL(root.headers.get('location')||'',origin);
  const query=target.searchParams;
  const gate=target.origin==='https://adapt2us.com'&&target.pathname==='/ccps/'&&
    query.get('gate')==='ccps'&&query.get('status')==='401'&&query.get('next')===origin;
  assert.ok(gate||target.href===origin+'?personal=1','Unexpected signed-out redirect');
  await root.body?.cancel();
}else{
  assert.ok([200,401,403].includes(root.status),'Unexpected root status '+root.status);
  await signInPage(root);
}
await signInPage(await get('?personal=1'));
const login=await (await get('?personal=login',/^(application|text)\/javascript\b/i)).text();
assert.ok(login.includes('https://adapt2us.com/api/ccps/v1/access'),'Personal access check missing');
const loginStyle=await (await get('?personal=style',/^text\/css\b/i)).text();
assert.ok(loginStyle.includes('#login'),'Sign-in styles missing');
console.log('Signed-out root and personal sign-in page verified');

const reader=(await readdir('local/site/reader')).map(name=>'reader/'+name);
assert.ok(reader.length,'No local reader files. Run node tools/build.mjs first.');
for(const name of [...reader,'vault.js','mark.svg','court.svg','wordmark.webp']){
  const digest=hash(await asset(name));
  assert.equal(digest,hash(await readFile('local/site/'+name)),name);
  console.log(name,digest);
}
const localStyle=await readFile('local/site/style.css'),style=await asset('style.css');
assert.equal(hash(style.subarray(0,localStyle.length)),hash(localStyle),'style.css base');
assert.ok(style.subarray(localStyle.length).includes('.case-shortcuts'),'Branded styles missing');
if(stylePin)assert.equal(hash(style),stylePin,'Hosted style.css');
console.log('style.css',hash(style),stylePin?'full digest verified':'local base and branding marker only');

const app=await asset('app.js');
assert.ok(app.length,'Empty hosted app.js');
if(appPin){
  assert.equal(hash(app),appPin,'Hosted app.js');
  console.log('app.js',hash(app),'full digest verified');
}else{
  console.error('UNVERIFIED app.js. Set CCPS_HOSTED_APP_SHA256 from the approved branded release.');
  process.exitCode=2;
}
