import {mkdir,readFile,writeFile,copyFile,rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const text=name=>readFile('web/'+name,'utf8');
const uri=async name=>'data:image/svg+xml;base64,'+(await readFile('web/'+name)).toString('base64');
const logo=await readFile('local/wordmark.webp').catch(()=>null);
if(logo&&createHash('sha256').update(logo).digest('hex')!=='442eb0146c11401a2008a85d71180a805de060023d25b8b67f6ef9b39e535faf')throw Error('Unexpected brand artwork');
await import('./reader-assets.mjs');
const site='local/site/';
await mkdir(site,{recursive:true});
let app=await text('intake.js')+'\n'+await text('reader.js')+'\n'+await text('app.js');
if(!logo){
  await rm(site+'wordmark.webp',{force:true});
  app=app.replace(/<img src="wordmark.webp"[^>]*>/,'ADAPT2US');
}
else await writeFile(site+'wordmark.webp',logo);
await writeFile(site+'app.js',app);
for(const file of ['index.html','style.css','vault.js','mark.svg','court.svg','_headers'])await copyFile('web/'+file,site+file);
const css=(await text('style.css')).replaceAll('court.svg',await uri('court.svg'));
const js=app.replaceAll('mark.svg',await uri('mark.svg')).replace('wordmark.webp','data:image/webp;base64,'+logo?.toString('base64'));
const vault=await text('vault.js');
const html=(await text('index.html')).replace('mark.svg',await uri('mark.svg'))
  .replace('<meta charset="utf-8">',`<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src data:; base-uri 'none'; form-action 'none'">`)
  .replace(/<link rel="stylesheet".*?<\/script>\s*<script[^>]*><\/script>/s,'<style>'+css+'</style>')
  .replace('</body>',()=>'<script>'+vault+'\n'+js+'</script></body>');
await writeFile('local/Case Command Pro Se.html',html);
