import {createRequire} from 'node:module'
import {dirname,join} from 'node:path'
import {cpSync,copyFileSync,mkdirSync} from 'node:fs'
const require=createRequire(import.meta.url)
mkdirSync('dist/local-review',{recursive:true})
for(const file of ['tesseract.js/dist/worker.min.js','tesseract.js-core/tesseract-core-lstm.wasm.js','@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz']){
 copyFileSync(require.resolve(file),'dist/local-review/'+file.split('/').at(-1))
}

cpSync(join(dirname(require.resolve('pdfjs-dist/package.json')),'standard_fonts'),'dist/local-review/fonts',{recursive:true})
