import { build } from 'esbuild'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root=fileURLToPath(new URL('../',import.meta.url))
const read=f=>readFile(path.join(root,f),'utf8')
const [html,css,license,three] = await Promise.all(['src/index.html','src/style.css','LICENSE','node_modules/three/LICENSE'].map(read))
const result=await build({
  absWorkingDir:root,
  entryPoints:['src/main.js'],bundle:true,write:false,format:'iife',platform:'browser',target:'es2022',
  minify:true,charset:'utf8',legalComments:'inline',
})
// Normalize trailing whitespace in embedded multi-line shader sources.
const js=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
  .replace(/[ \t]+$/gm,'').replace(/^ +(?=\t)/gm,'')
const styles=css+'\n'+await read('src/layout.css')
const out=html.replace('/* STYLE */',()=>styles).replace('/* SCRIPT */',()=>js)
  .replace('<!-- LICENSE -->',()=> '<!--\n'+license+'\nThree.js\n'+three+'\n-->')
await mkdir(path.join(root,'docs'),{recursive:true})
await writeFile(path.join(root,'docs/index.html'),out)
console.log('Built offline docs/index.html ('+Math.ceil(Buffer.byteLength(out)/1024)+' KiB)')
