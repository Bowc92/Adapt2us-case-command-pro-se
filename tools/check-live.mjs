import {execFileSync} from 'node:child_process';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const hash=b=>createHash('sha256').update(b).digest('hex');
const get=route=>execFileSync('curl',['--fail','--silent','--show-error','--retry','2','--max-time','45','https://ccps.adapt2us.com/'+route],{windowsHide:true,maxBuffer:8*1024*1024});
const reader=(await readdir('local/site/reader')).map(name=>'reader/'+name);
await Promise.all([...reader,'index.html','app.js','vault.js','style.css','mark.svg','court.svg','wordmark.webp'].map(async name=>{
  const local=await readFile('local/site/'+name);
  const remote=get(name==='index.html'?'':name);
  assert.equal(hash(local),hash(remote),name);
  console.log(name,hash(remote));
}));
