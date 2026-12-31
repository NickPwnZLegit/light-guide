import {reviewDocuments} from './documentReview'
export async function analyze(app){
 let worker
 async function ocr(image){
   if(!worker){
     const {createWorker}=await import('tesseract.js')
     const path=location.origin+'/local-review'
     worker=await createWorker('eng',1,{workerPath:path+'/worker.min.js',corePath:path+'/tesseract-core-lstm.wasm.js',langPath:path,cacheMethod:'none',workerBlobURL:false})
   }
   return (await worker.recognize(image)).data.text
 }
 async function extract(file){
   const bytes=Uint8Array.from(atob(file.data),c=>c.charCodeAt(0))
   if(file.type==='text/plain')return {text:new TextDecoder('utf-8',{fatal:true}).decode(bytes),method:'UTF-8 text'}
   if(file.type==='application/pdf'){
     const pdf=await import('pdfjs-dist/legacy/build/pdf.mjs')
     pdf.GlobalWorkerOptions.workerSrc=(await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')).default
     const task=pdf.getDocument({data:bytes,standardFontDataUrl:location.origin+'/local-review/fonts/',isEvalSupported:false,disableFontFace:true,maxImageSize:12000000,enableXfa:false})
     try{
       const doc=await task.promise
       if(doc.numPages>25)throw Error()
       const pages=[]
       let scanned=0
       for(let i=1;i<=doc.numPages;i++){
         const page=await doc.getPage(i)
         let s=(await page.getTextContent()).items.map(t=>t.str).join(' ')
         if(!s.trim()){
           const el=document.createElement('canvas')
           const view=page.getViewport({scale:1})
           const viewport=page.getViewport({scale:Math.min(2,1600/Math.max(view.width,view.height))})
           el.width=viewport.width;el.height=viewport.height
           await page.render({canvas:el,canvasContext:el.getContext('2d'),viewport}).promise
           s=await ocr(el);scanned++
         }
         if(!s.trim())throw Error()
         pages.push('Page '+i+' · '+s)
         page.cleanup()
       }
       return {text:pages.join('\n'),method:pages.length+' PDF pages, '+scanned+' via English OCR'}
     }finally{await task.destroy()}
   }
   const bitmap=await createImageBitmap(new Blob([bytes],{type:file.type}))
   try{
     if(bitmap.width*bitmap.height>12000000)throw Error()
     const canvas=document.createElement('canvas')
     canvas.width=bitmap.width;canvas.height=bitmap.height
     canvas.getContext('2d').drawImage(bitmap,0,0)
     return {text:await ocr(canvas),method:'English OCR · verify transcription'}
   }finally{bitmap.close()}
 }
 try{return await reviewDocuments(app,extract)}finally{await worker?.terminate()}
}
