import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  angle, axes, keys, tip, home, profile, sortAll, sample, compile, createState, reference, transfer, dock,
  dockPose, nearest, parseProgram, jog, pickDrop, setGrip, clearance, checkPosition,
} from '../src/motion.js'
import { Lab } from '../src/controller.js'

const assertStock=s=>{
  const items=[s.held,...s.board].filter(v=>v!==null).sort()
  assert.deepEqual(items,[0,1,2,3])
  if(s.held!==null) assert.ok(s.pose.closed)
}
test('offline example transfers blue part from rotary 3 to tray 2 with R offset',()=>{
  const l=new Lab()
  l.setMode('teach')
  assert.ok(l.decode(readFileSync(new URL('../examples/transfer.json',import.meta.url),'utf8')))
  assert.ok(l.load('custom'))
  l.start()
  l.tick(1e5)
  assert.equal(l.status,'done')
  assert.equal(l.state.board[2],null)
  assert.equal(l.state.board[7],1)
  assertStock(l.state)
})
test('eight absolute targets and exactly one round',()=>{
  const p=compile(reference())
  assert.equal(p.duration,6460)
  assert.deepEqual(p.steps.map(s=>[s.key,axes[s.key].id,s.after.pose[s.key]]),[
    ['X',1,10000],['X',1,-10000],['Y',2,10000],['Y',2,-10000],
    ['Z',3,5000],['Z',3,-5000],['R',6,5000],['R',6,-5000],
  ])
  for(const [i,step] of p.steps.entries()){
    assert.equal(step.parts.length,1)
    assert.equal(step.before.pose[step.key],i%2===0?0:-step.after.pose[step.key])
    assert.deepEqual(sample(p,step.end).state,step.after)
  }
  assert.deepEqual(sample(p,1e9).state.pose,{X:-10000,Y:-10000,Z:-5000,R:-5000,closed:false})
})
test('the four positive directions follow the on-screen legend',()=>{
  const p=tip(home()),q=tip({X:1,Y:1,Z:1})
  assert.ok(q.x<p.x && q.z>p.z && q.y>p.y)
  assert.equal(angle(5000),Math.PI/2)
  assert.ok(dock(0,5000).z>dock(0,0).z)
})
test('smooth pulse profiles are monotone with no overshoot for short and long moves',()=>{
  for(const n of [0,1,2,10,63,500,1000,2899,2900,2901,5000,10000,20000,40000]) {
    const m=profile(n)
    assert.equal(m.progress(m.duration),1)
    if(!n) continue
    assert.equal(m.progress(0),0)
    let old=0
    for(let i=1;i<=2000;i++) {
      const ratio=m.progress(m.duration*i/2000)
      assert.ok(ratio>=old-1e-10&&ratio<=1&&Number.isFinite(ratio))
      assert.ok((ratio-old)*n/(m.duration/2000)<=20.00001)
      old=ratio
    }
  }
})
test('stock survives scrubbing, interpolated moves, gripper transitions and reversed seeks',()=>{
  for(const points of [reference(),transfer(),sortAll()]) {
    const p=compile(points)
    for(let t=p.duration;t>=0;t-=13) {
      const {state,active}=sample(p,t)
      assertStock(state)
      assert.ok(state.grip>=0 && state.grip<=1)
      if (active.some(k=>['X','Y','R'].includes(k))) assert.ok(state.pose.Z>=clearance(state))
      for (const k of keys)assert.ok(state.pose[k]>=axes[k].min&&state.pose[k]<=axes[k].max)
    }
    const s=sample(p,p.duration).state
    s.board[0]=70
    assertStock(sample(p,0).state)
    assertStock(sample(p,p.duration).state)
  }
})
test('transfer and sort programs have distinct, repeatable material flow',()=>{
  const carry=compile(transfer())
  assert.equal(carry.steps[1].after.held,0)
  assert.equal(carry.steps[4].after.board[6],null)
  assert.equal(carry.steps[5].after.board[6],0)
  assert.equal(carry.steps.at(-1).after.pose.R,10000)
  const sort=compile(sortAll())
  assert.equal(sort.steps.length,33)
  assert.deepEqual(sort.steps.at(-1).after.board,[null,null,null,null,null,null,0,1,2,3])
})
test('all pockets remain reachable after rotating the table',()=>{
  for(let r=-20000;r<=20000;r+=625) for(let i=0;i<10;i++) {
    const s=createState()
    s.pose={...s.pose,...dockPose(i,r)}
    const pos=nearest(s)
    assert.ok(pos.ready&&pos.index===i&&pos.distance<.02)
    assert.ok(keys.every(k=>s.pose[k]>=axes[k].min&&s.pose[k]<=axes[k].max))
  }
})
test('manual interlocks prevent an occupied drop, releasing in air and low travel',()=>{
  const s=createState()
  assert.throws(()=>pickDrop(s,1))
  s.pose.Z=-7500
  assert.equal(setGrip(s,true),'')
  assert.equal(s.held,0)
  assert.ok(jog(s,'X',4000))
  assert.ok(jog(s,'R',5000))
  assert.equal(jog(s,'Z',0),'')
  assert.ok(setGrip(s,false))
  assert.ok(checkPosition(s,dockPose(2)))
  assert.throws(()=>pickDrop(s,2))
  const p=compile(pickDrop(s,7),s)
  const final=p.steps.at(-1).after
  assert.equal(final.board[7],0)
  assertStock(final)
  assert.equal(s.held,0)
})
test('manual adjustments clamp travel, preserve failed requests and cut off on emergency stop',()=>{
  const l=new Lab()
  l.setMode('manual')
  l.set('X',999999)
  assert.equal(l.state.pose.X,axes.X.max)
  assert.equal(l.set('Z',-7500),false)
  assert.equal(l.state.pose.Z,0)
  l.beginJog('X',-1)
  l.tick(200)
  l.stop()
  const old=structuredClone(l.state)
  l.tick(1e6)
  l.set('X',0)
  l.select(5)
  l.fetchPart()
  l.start()
  l.setMode('auto')
  l.beginJog('Z',-1)
  assert.equal(l.status,'stop')
  assert.deepEqual(l.state,old)
  l.reset()
  assert.deepEqual(l.state,createState())
})
test('step, pause, emergency lock and replay do not leak leftover motion',()=>{
  const l=new Lab()
  l.start(true)
  l.tick(1e5)
  assert.equal(l.index,1)
  assert.equal(l.status,'paused')
  l.start()
  l.tick(20)
  l.pause()
  const at=l.elapsed
  l.tick(300)
  assert.equal(l.elapsed,at)
  l.stop()
  l.seek(500)
  assert.equal(l.elapsed,at)
  assert.equal(l.start(),false)
  l.reset()
  l.start()
  l.tick(7000)
  assert.equal(l.status,'done')
  l.start()
  assert.deepEqual(l.state,createState())
})
test('manual one-click pickup followed by a safe move, deposit and material reset',()=>{
  const l=new Lab()
  l.setMode('manual')
  l.set('R',3750)
  l.select(2)
  assert.equal(l.fetchPart(),true)
  l.tick(3000)
  assert.equal(l.state.held,1)
  l.select(9)
  l.fetchPart()
  l.tick(5000)
  assert.equal(l.state.board[9],1)
  l.reset()
  assert.equal(l.state.board[9],null)
})
test('teaching mode can edit, serialize, validate and replay the same path',()=>{
  const l=new Lab()
  l.setMode('teach')
  for(const p of transfer()){
    assert.equal(l.go(p),true)
    l.tick(1e5)
    l.record()
  }
  assert.deepEqual(l.points,transfer())
  l.edit('later',1)
  l.edit('earlier',2)
  assert.deepEqual(l.points,transfer())
  const fresh=new Lab()
  fresh.setMode('teach')
  assert.equal(fresh.decode(l.encode()),true)
  assert.ok(fresh.load('custom'))
  fresh.start()
  fresh.tick(1e5)
  assert.deepEqual(fresh.state,l.state)
  l.reset()
  assert.equal(l.points.length,9)
  l.edit('discard',0)
  assert.equal(l.points.length,0)
})
test('invalid files never replace the current program; 48-point cap is enforced',()=>{
  const lab=new Lab()
  lab.setMode('teach')
  lab.record()
  for (const p of [null,[],[{}],[{...home(),X:1.5}],[{...home(),R:30000}],[{...home(),closed:1}],Array(49).fill(home())]){
    const obj={format:'AxisLab3D/1',points:p}
    assert.throws(()=>parseProgram(obj))
    assert.ok(!lab.decode(JSON.stringify(obj)))
    assert.deepEqual(lab.points,[home()])
  }
  assert.equal(lab.decode('test'),false)
  for(let i=0;i<48;i++)lab.record()
  assert.equal(lab.points.length,48)
})
