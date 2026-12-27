// Record the real offline entry point with a deterministic clock. No external page or desktop session.
import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
const root=new URL('../artifacts/frames/',import.meta.url)
const file=new URL('../docs/index.html',import.meta.url).href
await mkdir(root,{recursive:true})
const browser=await chromium.launch({
  ...(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {channel:'msedge'}),
  headless:true,
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-networking'],
})
const fps=24
try {
  const p=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1})
  await p.route('**/*',r=>r.request().url()===file?r.continue():r.abort())
  const time=new Date('2026-01-01T00:00:00Z')
  await p.clock.install({time})
  await p.clock.pauseAt(new Date(time.getTime()+60000))
  await p.goto(file)
  assert.equal(await p.evaluate(()=>document.querySelector('#cover').hidden),true)
  const control=async(selector,v)=>p.evaluate(([selector,v])=>{
    const el=document.querySelector(selector)
    if(v===null)el.click()
    else{el.value=v;el.dispatchEvent(new Event('change'))}
  },[selector,v??null])
  for(let i=0;i<fps*15;i++){
    if(i===14)await control('#run')
    if(i===181) {
      assert.equal(await p.evaluate(()=>document.body.dataset.status),'done')
      await control('#program','carry')
      await control('#view','dial')
      await control('[data-toggle="labels"]')
    }
    if(i===198)await control('#run')
    if(i===338) {
      assert.equal(await p.evaluate(()=>document.body.dataset.status),'done')
      await control('#homeView')
      await control('[data-toggle="labels"]')
    }
    await p.clock.fastForward(Math.floor((i+1)*1000/fps)-Math.floor(i*1000/fps))
    await p.screenshot({path:fileURLToPath(new URL(String(i).padStart(4,'0')+'.jpg',root)),type:'jpeg',quality:96,timeout:20000})
    if(i%24===0)console.log(i,await p.evaluate(()=>[document.body.dataset.status,document.getElementById('time').textContent]))
    if(i===24)assert.equal(await p.evaluate(()=>document.body.dataset.status),'running')
  }
  console.log('360 frames at 24 FPS')
}finally{await browser.close()}
