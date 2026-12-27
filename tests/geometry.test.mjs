import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3, Matrix4 } from 'three'
import { buildBench } from '../src/bench.js'
import { gantry } from '../src/gantry.js'
import { table } from '../src/table.js'
import { factory } from '../src/geometry.js'
import { createState, tip, dock, compile, reference, transfer, axes, keys } from '../src/motion.js'

// Geometry only. The browser test separately draws the canvas textures and WebGL frame.
test('validate every rigid body, vertex buffer, pivot, instance transform and workpiece attachment', () => {
  const brush=new Proxy({},{get:()=>()=>brush})
  globalThis.document={createElement:()=>({getContext:()=>brush})}
  const root=new Scene()
  const f=factory()
  buildBench(root,f)
  const robot=gantry(root,f)
  const dial=table(root,f)
  const solids=f.finish()
  const controller=root.getObjectByName('Z3 • vertical slide')
  const xyz=new Vector3(),m=new Matrix4()
  let vertices=0, meshes=0
  const valid=(array,name)=>assert.ok(array.every(Number.isFinite),name+' has invalid data')
  function check(s,all=false) {
    robot(s,'ready')
    dial.update(s)
    root.updateMatrixWorld(true)
    root.traverse(o=>{
      valid(o.matrixWorld.elements,o.name)
      if (!o.isMesh) return
      if (o.isInstancedMesh) for (let i=0;i<o.count;i++) {
        o.getMatrixAt(i,m)
        valid(m.elements,o.name)
        assert.ok(Math.abs(m.determinant()-1)<1e-5)
      }
      if (!all && o.geometry.type!=='TubeGeometry') return
      const a=o.geometry.attributes
      if(all) {meshes++;vertices+=a.position.count}
      for (const [k,b] of Object.entries(a)) valid(b.array,o.parent.name+' / '+k)
      assert.ok(a.position.count>0)
      o.geometry.computeBoundingSphere()
      assert.ok(Number.isFinite(o.geometry.boundingSphere.radius))
    })
    const t=tip(s.pose)
    controller.getWorldPosition(xyz)
    assert.ok(xyz.distanceTo(t)<1e-5)
    for(let i=0;i<10;i++) {
      const target=dock(i,s.pose.R)
      dial.marks[i].getWorldPosition(xyz)
      assert.ok(Math.hypot(xyz.x-target.x,xyz.z-target.z)<1e-4)
    }
    for(let i=0;i<4;i++) {
      const p=s.held===i?t:dock(s.board.indexOf(i),s.pose.R)
      root.getObjectByName('Stock '+(i+1)).getWorldPosition(xyz)
      assert.ok(xyz.distanceTo(p)<1e-4)
    }
  }
  check(createState(),true)
  for(let mask=0;mask<16;mask++) {
    const s=createState()
    keys.forEach((k,i)=>s.pose[k]=axes[k][mask&(1<<i)?'max':'min'])
    check(s)
  }
  for(const program of [reference(),transfer()]) for(const step of compile(program).steps) check(step.after)
  console.log({solids,meshes,vertices,extremePoses:16,keyframes:17})
})
