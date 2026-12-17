// Download only checksum-pinned browser distributions. Never run package install scripts.
import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const sources={
  pdf:['pdfjs-dist/-/pdfjs-dist-5.6.205','tlUj+2IDa7G1SbvBNN74UHRLJybZDWYom+k6p5KIZl7huBvsA4APi6mKL+zCxd3tLjN5hOOEE9Tv7VdzO88pfg=='],
  ocr:['tesseract.js/-/tesseract.js-6.0.1','/sPvMvrCtgxnNRCjbTYbr7BRu0yfWDsMZQ2a/T5aN/L1t8wUQN6tTWv6p6FwzpoEBA0jrN2UD2SX4QQFRdoDbA=='],
  core:['tesseract.js-core/-/tesseract.js-core-6.1.2','pv4GjmramjdObhDyR1q85Td8X60Puu/lGQn7Kw2id05LLgHhAcWgnz6xSdMCSxBMWjQDmMyDXPTC2aqADdpiow=='],
  eng:['@tesseract.js-data/eng/-/eng-1.0.0','mbTumm6KQPUHyzTPQaF3ObXYnx0SqqfV2nabqFVQBwD6Kl7PhGSLSzOlfFTWy0P3BjghaSKA2W9GB19Jk+ZcTg==']
};
const dir='local/reader-cache/';
await mkdir(dir,{recursive:true});
const dest='local/site/reader/';
await mkdir(dest,{recursive:true});
const parts={
  pdf:{'legacy/build/pdf.min.mjs':'pdf.mjs','legacy/build/pdf.worker.min.mjs':'pdf.worker.mjs',LICENSE:'pdf-license.txt'},
  core:{'tesseract-core-lstm.wasm.js':'tesseract-core-lstm.wasm.js','tesseract-core-simd-lstm.wasm.js':'tesseract-core-simd-lstm.wasm.js',LICENSE:'core-license.txt'},
  ocr:{'dist/tesseract.min.js':'tesseract.min.js','dist/worker.min.js':'worker.min.js','LICENSE.md':'ocr-license.txt','dist/tesseract.min.js.LICENSE.txt':'tesseract.min.js.LICENSE.txt','dist/worker.min.js.LICENSE.txt':'worker.min.js.LICENSE.txt'},
  eng:{'4.0.0_best_int/eng.traineddata.gz':'eng.traineddata.gz'}
};
await Promise.all(Object.entries(sources).map(async ([key,[name,expected]])=>{
  const path=dir+key+'.tgz';
  const archive=await readFile(path).catch(async()=>{
    const res=await fetch('https://registry.npmjs.org/'+name+'.tgz',{signal:AbortSignal.timeout(90000)});
    if(!res.ok)throw Error('Cannot retrieve '+name);
    return Buffer.from(await res.arrayBuffer());
  });
  if(createHash('sha512').update(archive).digest('base64')!==expected)throw Error('Integrity mismatch for '+name);
  await writeFile(path,archive);
  for(const [pathIn,out] of Object.entries(parts[key])){
    const bytes=execFileSync('tar',['-xOf',path,'package/'+pathIn],{windowsHide:true,maxBuffer:10000000});
    if(!bytes.length)throw Error(out);
    await writeFile(dest+out,bytes);
  }
}));
await copyFile('web/reader-notices.txt',dest+'notices.txt');
