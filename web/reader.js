// The original bytes stay in this tab. Only fixed, same-origin reader assets are requested.
const NoticeReader=(()=>{
  'use strict';
  let script;
  async function loadOCR(){
    if(!script)script=new Promise((resolve,reject)=>{
      const tag=document.createElement('script');
      tag.onload=resolve;
      tag.onerror=()=>{script=null;reject(Error('The scanner could not load. Try again or paste the notice text.'));};
      tag.src='reader/tesseract.min.js';
      document.head.append(tag);
    });
    await script;
  }
  async function read(bytes,name,signal,show) {
    const text=/\.txt$/i.test(name), pdf=/\.pdf$/i.test(name);
    if(text)return {text:new TextDecoder('utf-8',{fatal:true}).decode(bytes),scans:0};
    if(location.protocol==='file:')throw Error('Paste the notice text or choose a .txt file in this edition.');
    if(!pdf&&!/\.(jpe?g|png|webp)$/i.test(name))throw Error('Choose a PDF, JPG, PNG, WebP or plain text file.');
    let worker,doc,scans=0;
    const stop=()=>{worker?.terminate();doc?.destroy().catch(()=>{});};
    signal.addEventListener('abort',stop,{once:true});
    async function recognize(input){
      signal.throwIfAborted();
      if(++scans>6)throw Error('This notice has more than six scanned pages. Choose a shorter document or paste the text.');
      if(!worker){
        show('Loading the English scanner…');
        await loadOCR();
        signal.throwIfAborted();
        const base=new URL('/reader/',location.origin).href;
        worker=await Tesseract.createWorker('eng',1,{workerPath:base+'worker.min.js',workerBlobURL:false,
          langPath:base.slice(0,-1),corePath:base.slice(0,-1),cacheMethod:'none',gzip:true,
          logger:m=>{if(m.status==='recognizing text')show('Scanning page '+scans+' · '+Math.round(100*m.progress)+'%');},
          errorHandler:()=>{}});
      }
      signal.throwIfAborted();
      const result=await worker.recognize(input);
      signal.throwIfAborted();
      return result.data.text;
    }
    try{
      const pages=[];
      if(pdf){
        show('Reading PDF text…');
        const engine=await import('./reader/pdf.mjs');
        signal.throwIfAborted();
        engine.GlobalWorkerOptions.workerSrc=new URL('reader/pdf.worker.mjs',location.href).href;
        doc=engine.getDocument({data:bytes.slice(),isEvalSupported:false,useWasm:false,disableFontFace:true,
          useSystemFonts:true,maxImageSize:24000000,enableXfa:false,stopAtErrors:true});
        const pdfDoc=await doc.promise;
        if(pdfDoc.numPages>25)throw Error('Choose a notice with 25 pages or fewer.');
        for(let n=1;n<=pdfDoc.numPages;n++){
          signal.throwIfAborted();
          show('Reading page '+n+' of '+pdfDoc.numPages+'…');
          const page=await pdfDoc.getPage(n);
          const content=await page.getTextContent();
          let str='',y;
          for(const item of content.items){
            if(item.str==null)continue;
            if(y!==undefined&&Math.abs(y-item.transform[5])>4&&!str.endsWith('\n'))str+='\n';
            y=item.transform[5];
            str+=item.str+(item.hasEOL?'\n':' ');
          }
          if(str.replace(/\s/g,'').length<24){
            const box=page.getViewport({scale:1});
            const viewport=page.getViewport({scale:Math.min(2.5,2400/Math.max(box.width,box.height))});
            const canvas=document.createElement('canvas');
            canvas.width=viewport.width;canvas.height=viewport.height;
            await page.render({canvas,viewport,annotationMode:engine.AnnotationMode.DISABLE}).promise;
            const image=await new Promise(resolve=>canvas.toBlob(resolve));
            canvas.width=canvas.height=1;
            str=await recognize(new Uint8Array(await image.arrayBuffer()));
          }
          pages.push(str.trim());page.cleanup();
          if(pages.join('').length>55000)throw Error('Please use a shorter notice or paste the relevant pages.');
        }
      }else{
        const img=await createImageBitmap(new Blob([bytes]));
        const large=img.width*img.height>24000000;img.close();
        if(large)throw Error('Choose an image under 24 megapixels.');
        pages.push(await recognize(bytes.slice()));
      }
      return {text:pages.join('\n\n'),scans};
    }finally{signal.removeEventListener('abort',stop);stop();}
  }
  return {read};
})();
