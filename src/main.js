import { setup, id, $, $$, number, pressed, showMeters, stepMarkup, stockMarkup } from './ui.js'
import { icon } from './icons.js'
import { createView } from './scene.js'
import { Lab } from './controller.js'
import { axes, keys, fmt, parseProgram, dockName } from './motion.js'

setup()
const storageKey='axislab3d.teach.v1'
const lab=new Lab(restore())
const app=document.body
const select=id('slot')
const modes={ready:'就绪',running:'运行中',paused:'已暂停',done:'已完成',stop:'已急停'}
const messages={
  cycle:'依次试动 X、Y、Z、R 轴，到达负目标后停止。',
  carry:'夹取 1 号位工件，移至料盘，转盘换位。',
  sort:'按工件编号依次取放，将四个工件送入料盘。',
  custom:'从初始工位开始，依次回放已记录的姿态。',
}
let view, timer, lastSequence, lastCursor=-1, editIndex, confirmAction
let lastTime=performance.now()
function restore(){
  try{return parseProgram(JSON.parse(localStorage.getItem(storageKey)))} catch{return []}
}
function persist(){
  try {localStorage.setItem(storageKey,lab.encode())}
  catch {lab.say('浏览器未允许本地保存，请导出示教文件')}
}
function toast(t){
  clearTimeout(timer)
  id('toast').hidden=false
  id('toast').textContent=t
  timer=setTimeout(()=>{id('toast').hidden=true},2900)
}
function savePoints(){
  persist()
  lastSequence=null
}
function text(el,s){if(el.textContent!==s) el.textContent=s}
function face(el,shape,name){
  if(el.dataset.face===name)return
  el.innerHTML=icon(shape,19)+name
  el.dataset.face=name
}
function updateSequence(){
  const auto=lab.auto
  const hand=lab.mode==='manual'
  id('pickDrop').hidden=id('stock').hidden=!hand
  id('steps').hidden=hand
  if(hand) {
    const s=lab.state, stock=id('stock')
    lastSequence=null
    $('.seqauto').hidden=$('.seqteach').hidden=id('scrub').hidden=true
    text(id('seqTitle'),'工位选择')
    text(id('counter'),dockName(lab.slot))
    face(id('pickDrop'),'grip',s.held===null?'一键取件':'一键放件')
    id('pickDrop').disabled=!lab.manualReady
    if(stock.dataset.board!==s.board.join(',')){
      stock.innerHTML=stockMarkup(s)
      stock.dataset.board=s.board.join(',')
    }
    $$('.dock').forEach(el=>{
      pressed(el,+el.dataset.dock===lab.slot)
      el.disabled=!lab.manualReady
    })
    return
  }
  const seq=auto?lab.program:lab.points
  let cursor=auto?lab.index:lab.points.length
  if(lastSequence!==seq) {
    id('steps').innerHTML=lab.steps.length?stepMarkup(lab.steps,!auto):
      '<div class="empty">调整轴位置，点击“记录示教点”保存一个姿态</div>'
    text(id('seqTitle'),auto?'动作序列':'示教点')
    $('.seqauto').hidden=!auto
    $('.seqteach').hidden=auto
    id('scrub').hidden=!auto
    lastSequence=seq
    lastCursor=-1
  }
  const total=auto?lab.program.steps.length:48
  text(id('counter'),number(cursor)+' / '+number(total))
  if(auto){
    const ratio=lab.elapsed/lab.program.duration
    text(id('time'),(lab.elapsed/1000).toFixed(2)+' / '+(lab.program.duration/1000).toFixed(2)+' s')
    id('scrub').value=Math.round(ratio*1000)
    id('scrub').style.setProperty('--progress',ratio*100+'%')
    if(lab.status==='done'||(lab.status==='paused'&&lab.program.steps[cursor]?.start===lab.elapsed)) cursor--
    if(lab.status==='ready') cursor=-1
  }
  if(cursor!==lastCursor || cursor===-1) {
    const list=$$('.segment')
    list.forEach((el,i)=>{
      el.classList.toggle('selected',auto&&i===cursor)
      el.classList.toggle('done',auto&&i<lab.index&&i!==cursor)
    })
    const focused=auto?list[cursor]:list.at(-1)
    const strip=id('steps')
    if(focused && strip.scrollWidth>strip.offsetWidth) {
      const x=focused.getBoundingClientRect(), b=strip.getBoundingClientRect()
      if(x.right>b.right || x.left<b.left) strip.scrollLeft+=x.left-b.left-16
    } else if(auto && cursor<0)strip.scrollLeft=0
    lastCursor=cursor
  }
}
function sync(){
  const s=lab.state, auto=lab.auto
  app.dataset.mode=lab.mode
  app.dataset.status=lab.status
  text($('#status b'),modes[lab.status])
  id('status').dataset.state=lab.status
  pressed(id('stop'),lab.stopped)
  $$('#tabs button').forEach(el=>{
    el.disabled=lab.stopped
    pressed(el,el.dataset.mode===lab.mode)
  })
  id('autoPanel').hidden=!auto
  id('manualPanel').hidden=auto
  id('autoActions').hidden=!auto||lab.stopped
  id('manualActions').hidden=auto||lab.stopped
  id('release').hidden=!lab.stopped
  id('program').value=lab.kind
  $('#program option[value="custom"]').disabled=!lab.points.length
  text(id('info'),messages[lab.kind])
  face(id('run'), lab.busy?'pause':lab.status==='done'?'reset':'play',
    lab.busy?'暂停运行':lab.status==='paused'?'继续运行':lab.status==='done'?'重新运行':'运行一轮')
  $$('#speeds button').forEach(el=>pressed(el,Number(el.dataset.speed)===lab.speed))
  if(!auto){
    text(id('held'),s.held!==null?'已夹取工件 '+(s.held+1):s.pose.closed?'夹爪闭合':'夹爪张开')
    const board=s.board.join(',')
    if(select.dataset.board!==board) {
      select.innerHTML=s.board.map((part,i)=>'<option value="'+i+'">'+dockName(i)+(part===null?'　空位':'　工件 '+(part+1))+'</option>').join('')
      select.dataset.board=board
    }
    select.value=lab.slot
    text(id('height'),s.pose.Z < -5000?'抬起夹爪':'下降到位')
    text($('#grab span'),s.pose.closed?'松开夹爪':'闭合夹爪')
    for(const el of $$('#manualPanel button,#manualPanel select,.jog button,.jog input,.numeric,#record,#import')) el.disabled=!lab.manualReady
    id('export').disabled=lab.stopped||!lab.points.length
    id('preview').disabled=!lab.manualReady||!lab.points.length
  }
  for (const el of $$('#program,#speeds button,#scrub,#step,.pin')) el.disabled=lab.stopped
  showMeters(s,lab.active)
  updateSequence()
  view?.update(s,lab.status,lab.active,!auto&&!lab.stopped?lab.slot:-1)
  if(lab.message){toast(lab.message);lab.message=''}
}
function repaint(){
  sync()
  lastTime=performance.now()
}
function reset(){
  lab.reset()
  view?.clear()
  id('toast').hidden=true
  repaint()
}
function emergency(){
  lab.stop()
  $$('dialog[open]').forEach(d=>d.close())
  repaint()
}
function play(single=false){
  if(lab.stopped)return
  if(!lab.auto) {
    if(!lab.load(lab.points.length?'custom':'cycle')){repaint();return}
    view.clear()
  }
  if(lab.status==='done')view.clear()
  lab.start(single)
  repaint()
}
function manual(k){
  if(lab.stopped)return
  if(lab.auto)lab.setMode('manual')
  if(k){
    lab.active=[k]
    const field=id('range'+k)
    field.focus({preventScroll:true})
    toast(k+' 轴 · '+axes[k].neg+' / '+axes[k].pos+'　可拖动滑块')
  }
  repaint()
}
function pick(u) {
  if(u.action==='lost'){emergency();toast('图形上下文中断，已停止仿真。请刷新页面。');return}
  if(u.action==='stop'){emergency();return}
  if(lab.stopped)return
  if(u.action==='reset'){reset();return}
  if(u.action==='play'){if(!lab.busy)play();return}
  if(u.action==='pause'){lab.pause();repaint();return}
  if(u.action==='step'){play(true);return}
  if(u.part!==undefined||u.slot!==undefined){
    lab.select(u.slot??lab.state.board.indexOf(u.part))
    repaint()
  }else if(u.axis)manual(u.axis)
}
function ask(question,details,action) {
  id('question').textContent=question
  id('details').textContent=details
  confirmAction=action
  id('confirm').showModal()
}
function importPoints(content){
  if (!lab.manualReady)return
  const apply=()=>{if(lab.decode(content))savePoints();repaint()}
  if(lab.points.length)ask('替换现有示教点？','导入成功后将覆盖当前列表。需要保留时请先导出。',apply)
  else apply()
}
function openEditor(i) {
  if(!lab.manualReady)return
  editIndex=i
  const p=lab.points[i]
  id('editTitle').textContent='示教点 '+number(i+1)
  id('editText').textContent=keys.map(k=>k+' '+fmt(p[k])).join('　')+'　'+(p.closed?'闭合':'张开')
  id('earlier').disabled=i===0
  id('later').disabled=i===lab.points.length-1
  id('edit').showModal()
}
function jump(t){
  if(lab.stopped)return
  lab.seek(t)
  view.clear()
  repaint()
}
function click(action,fn){ id(action).addEventListener('click',fn) }
function bind(){
  click('run',()=>play())
  click('step',()=>play(true))
  click('stop',emergency)
  for (const name of ['release','clear','reset'])click(name,reset)
  click('align',()=>{lab.align();repaint()})
  click('height',()=>{lab.height();repaint()})
  click('grab',()=>{lab.grip();repaint()})
  click('pickDrop',()=>{lab.fetchPart();repaint()})
  id('stock').onclick=e=>{
    const el=e.target.closest('.dock')
    if (!el||!lab.manualReady)return
    lab.slot=Number(el.dataset.dock)
    repaint()
  }
  click('record',()=>{if(lab.record()) savePoints();repaint()})
  click('preview',()=>{if(lab.load('custom')){view.clear();lab.start()}repaint()})
  click('help',()=>{
    lab.pause()
    lab.haltJog()
    repaint()
    id('guide').showModal()
  })
  click('full',async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()}
    catch{toast('当前浏览器不支持全屏')}
  })
  click('homeView',()=>{id('toast').hidden=true;view.goto('iso')})
  id('view').onchange=e=>view.goto(e.target.value)
  id('scrub').oninput=e=>jump((e.target.valueAsNumber/1000)*lab.program.duration)
  id('program').onchange=e=>{if(lab.load(e.target.value)){id('toast').hidden=true;view.clear()}repaint()}
  select.onchange=e=>{lab.slot=Number(e.target.value);repaint()}
  $$('.pin').forEach(el=>el.onclick=()=>manual(el.dataset.pin))
  $$('[data-toggle]').forEach(el=>el.onclick=()=>{
    const on=el.getAttribute('aria-pressed')!=='true'
    pressed(el,on)
    view.toggle(el.dataset.toggle,on)
  })
  $$('[data-mode]').forEach(el=>el.onclick=()=>{
    if(lab.setMode(el.dataset.mode)) view.clear()
    repaint()
  })
  $$('[data-speed]').forEach(el=>el.onclick=()=>{lab.speed=Number(el.dataset.speed);repaint()})
  keys.forEach(k=>{
    const numeric=id('position'+k)
    numeric.onfocus=()=>numeric.select()
    numeric.onchange=()=>{
      const n=numeric.valueAsNumber
      if(Number.isInteger(n)&&n>=axes[k].min&&n<=axes[k].max)lab.set(k,n)
      else lab.say(k+' 轴范围为 '+axes[k].min+' 至 '+axes[k].max+' 脉冲')
      numeric.value=Math.round(lab.state.pose[k])
      lab.haltJog()
      repaint()
    }
    numeric.onkeydown=e=>{if(e.key==='Enter')numeric.blur()}
    const slider=id('range'+k)
    slider.oninput=()=>{lab.set(k,slider.valueAsNumber);repaint()}
    slider.onchange=()=>{lab.haltJog();repaint()}
  })
  $$('[data-jog]').forEach(el=>{
    const [k,sign]=el.dataset.jog
    const dir=sign==='+'?1:-1
    el.onpointerdown=e=>{
      if (!e.isPrimary || e.button!==0) return
      el.setPointerCapture(e.pointerId)
      lab.beginJog(k,dir)
      repaint()
    }
    el.onpointerup=el.onpointercancel=el.onlostpointercapture=()=>{
      if(lab.drive){lab.haltJog();repaint()}
    }
    el.onclick=e=>{ if(e.detail===0){lab.beginJog(k,dir);lab.haltJog();repaint()} }
    el.oncontextmenu=e=>e.preventDefault()
  })
  id('steps').onclick=e=>{
    const step=e.target.closest('.segment')
    if(!step||lab.stopped)return
    const i=Number(step.dataset.index)
    if(lab.auto)jump(lab.program.steps[i].end)
    else openEditor(i)
  }
  $$('button[data-close]').forEach(el=>el.onclick=()=>el.closest('dialog').close())
  for (const action of ['earlier','later','replace','remove','discard']) click(action,()=>{
    const apply=()=>{if(lab.edit(action,editIndex))savePoints();repaint()}
    id('edit').close()
    if(action==='discard')ask('清空示教点？','将移除当前保存的全部示教点，无法撤消。',apply)
    else apply()
  })
  click('yes',()=>{id('confirm').close();confirmAction?.();confirmAction=null})
  click('import',()=>id('file').click())
  id('file').onchange=async e=>{
    const file=e.target.files[0]
    e.target.value=''
    if(!file)return
    if(file.size>65536){toast('文件过大，请使用示教 JSON 文件');return}
    try {importPoints(await file.text())}catch{toast('未能读取示教文件')}
  }
  click('export',()=>{
    const a=document.createElement('a')
    a.download='AxisLab3D-points.json'
    a.href=URL.createObjectURL(new Blob([lab.encode()],{type:'application/json'}))
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),3000)
  })
  const jogKeys={a:'X+',d:'X-',w:'Y+',s:'Y-',q:'Z+',e:'Z-',j:'R-',l:'R+'}
  let heldKey=''
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||$('dialog[open]')||e.isComposing)return
    if(e.key==='Escape'){e.preventDefault();emergency();return}
    const k=e.key.toLowerCase()
    if(e.target.tagName==='SELECT' || (e.target.tagName==='INPUT' && (e.target.type==='number'||k.startsWith('arrow'))))return
    if(e.repeat||lab.stopped)return
    if(k==='f')view.goto('iso')
    if(k==='?')id('help').click()
    if(k==='0')reset()
    if(k===' '&&lab.auto) {
      if(e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible')&&e.target!==id('run'))return
      e.preventDefault()
      play()
    }
    if(k==='arrowright'&&lab.auto){e.preventDefault();play(true)}
    if(!lab.manualReady)return
    if(k==='g'){lab.grip();repaint()}
    if(Object.hasOwn(jogKeys,k)&&!heldKey){
      heldKey=k
      const [axis,sign]=jogKeys[k]
      lab.beginJog(axis,sign==='+'?1:-1)
      repaint()
    }
  })
  function haltKey(){
    heldKey=''
    if(lab.drive){lab.haltJog();repaint()}
  }
  window.addEventListener('keyup',e=>{if(e.key.toLowerCase()===heldKey)haltKey()})
  window.addEventListener('blur',haltKey)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){haltKey();lab.pause()}
    repaint()
  })
}
function frame(t){
  const delta=Math.max(0,Math.min(250,t-lastTime))
  lastTime=t
  if(lab.tick(delta))sync()
  view.render(t)
  requestAnimationFrame(frame)
}
try {
  view=createView(id('scene'),pick,name=>id('view').value=name)
  bind()
  repaint()
  view.render(performance.now())
  id('cover').hidden=true
  console.info('AxisLab 3D',view.stats())
  requestAnimationFrame(frame)
} catch (error) {
  console.error(error)
  id('cover').innerHTML='<b>无法启动 3D 场景</b><p>请使用支持 WebGL 2 的新版 Edge 或 Chrome 浏览器，并开启图形加速后重试。</p>'
  $$('button,select,input').forEach(el=>el.disabled=true)
  id('help').disabled=false
  id('help').onclick=()=>id('guide').showModal()
  $$('[data-close]').forEach(el=>{el.disabled=false;el.onclick=()=>el.closest('dialog').close()})
}
