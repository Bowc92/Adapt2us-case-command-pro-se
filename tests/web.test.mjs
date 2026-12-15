import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import worker,{tierFor} from '../access.mjs';
const locker=Function((await readFile('web/vault.js','utf8'))+'\nreturn Locker;')();
const pass='this is only a test';
const personal={account:{id:'test-user'},workspaces:[{id:'personal-test',kind:'personal',role:'owner'}]};
const token='a'.repeat(64);
const origin='https://ccps.adapt2us.com';
const base='https://adapt2us.com/api/ccps/v1/';
function request(op='access',headers={},method='POST') {
  return new Request(base+op,{method,headers:{Origin:origin,Cookie:'__Host-adapt2us-case='+token+'; unrelated=private',...headers}});
}
function env(response=personal,plan) {
  return {IDENTITY:{async fetch(url,init){
    assert.equal(url,'https://adapt2us.com/api/accounts/case/session');
    assert.equal(init.headers.Cookie,'__Host-adapt2us-case='+token);
    assert.equal(init.body,'{}');return Response.json(response);
  }},PLAN_GRANTS:plan};
}
test('no ambient identity, unauthorized origins or caller selected workspace',async()=>{
  for(const [r,s] of [[request('access',{Cookie:''}),401],[request('access',{Cookie:'__Host-adapt2us-crm='+token}),401],
    [request('access',{Origin:'https://example.org'}),403],[request('access',{},'GET'),405],[request('access?workspace=1'),404]]) {
    assert.equal((await worker.fetch(r,env())).status,s);
  }
  assert.equal((await worker.fetch(request(),env({...personal,workspaces:[{id:'firm',kind:'law-firm',role:'owner'}]}))).status,403);
  assert.equal((await worker.fetch(request(),{})).status,503);
  assert.equal((await worker.fetch(request(),{IDENTITY:{fetch:async()=>new Response(null,{status:401})}})).status,401);
});
test('personal account maps to a consistent product scope without exposing profile fields',async()=>{
  const result=await worker.fetch(request(),env());
  const {workspace,plan}=await result.json();
  assert.match(workspace,/^[a-f0-9]{64}$/);assert.equal(plan,'Free');
  assert.equal(result.headers.get('access-control-allow-origin'),origin);
  assert.match(result.headers.get('cache-control'),/no-store/);
  assert.notEqual(workspace,(await (await worker.fetch(request(),env({...personal,account:{id:'other'}}))).json()).workspace);
  assert.equal((await worker.fetch(request('hearing',{'X-Plan':'Complete'}),env())).status,403);
});
test('separate Pro Se plans, expirations, product mismatch, downgrade, revocation and internal grants',async()=>{
  const {workspace}=await (await worker.fetch(request(),env())).json();
  const record={workspace,product:'case-command-pro-se',basis:'paid',active:true,starts:1,expires:Date.now()+60000,plan:'Complete'};
  const grants=(fields={})=>JSON.stringify([{...record,...fields}]);
  for(const fields of [{product:'case-command-professional'},{workspace:'other'},{active:false},{basis:'checkout'},{starts:21},{expires:20},{plan:'fake'}])
    assert.equal(tierFor(grants(fields),workspace,20),0);
  for(const basis of ['internal','bundle','paid'])assert.equal(tierFor(grants({basis}),workspace,20),3);
  assert.equal(tierFor('?',workspace,1),0);
  for(const [i,plan] of ['Free','Plus','Premium','Complete'].entries()) {
    for(const [j,op] of ['hearing','bundle','planner'].entries())
      assert.equal((await worker.fetch(request(op),env(personal,grants({plan})))).status,i>j?200:403);
  }
});
test('encrypted snapshot authenticates data, rotates nonce and rejects wrong passphrase',async()=>{
  const {data,key,salt}=await locker.create(pass);
  data.cases.push({id:crypto.randomUUID(),title:'Synthetic matter',role:'',number:'',court:'',status:'Active',notes:'',entries:[]});
  const box=await locker.seal(data,key,salt);
  assert.ok(!JSON.stringify(box).includes('Synthetic matter'));
  assert.notEqual((await locker.seal(data,key,salt)).iv,box.iv);
  assert.deepEqual((await locker.open(box,pass)).data,data);
  await assert.rejects(locker.open(box,'wrong'));
  await assert.rejects(locker.open({...box,box:'AAAA'+box.box.slice(4)},pass));
  await assert.rejects(locker.open({...box,version:'other'},pass));
  await assert.rejects(locker.create('short'));
  data.cases.push(data.cases[0]);
  assert.throws(()=>locker.validate(data));
});
test('calendar validation and evidence fingerprints',async()=>{
  assert.equal(locker.dayOK('2027-02-29'),false);assert.equal(locker.dayOK('2028-02-29'),true);
  assert.equal(await locker.digest(new TextEncoder().encode('abc')),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});
