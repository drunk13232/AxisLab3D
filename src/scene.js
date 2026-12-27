import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { group, factory, V, decal, shadowStamp, HALF_PI } from './geometry.js'
import { buildBench, floorY } from './bench.js'
import { gantry } from './gantry.js'
import { table } from './table.js'
import { tip, dock, keys, clamp, createState, axes } from './motion.js'

function lightRig(scene, renderer) {
  const pm = new T.PMREMGenerator(renderer)
  const studio = new RoomEnvironment()
  const env=pm.fromScene(studio, .035)
  scene.environment=env.texture
  scene.environmentIntensity=.83
  studio.dispose()
  pm.dispose()
  const sun=new T.DirectionalLight(0xfff5e6,2.15)
  sun.position.set(-780,1690,850)
  sun.castShadow=true
  const resolution=innerWidth<760?1024:2048
  sun.shadow.mapSize.set(resolution,resolution)
  const cam=sun.shadow.camera
  Object.assign(cam,{ left:-960,right:960,top:930,bottom:-930,near:50,far:3700 })
  cam.updateProjectionMatrix()
  sun.shadow.bias=-.00028
  sun.shadow.normalBias=1.1
  sun.shadow.radius=3.4
  const rim=new T.DirectionalLight(0xd9e7ff,1.4)
  rim.position.set(840,760,-950)
  scene.add(sun,rim,new T.HemisphereLight(0xf1f7ff,0xdbdfed,.62))
  const ground = new T.Mesh(new T.PlaneGeometry(9000,9000),new T.ShadowMaterial({color:0x233957,opacity:.19}))
  ground.rotation.x=-HALF_PI
  ground.position.y=floorY
  ground.receiveShadow=true
  scene.add(ground)
  const shadow=decal(scene,0,floorY+.6,0,1900,1330,shadowStamp(),[-HALF_PI,0,0])
  shadow.material.opacity=.62
  shadow.renderOrder=-1
  const grid=new T.Mesh(new T.PlaneGeometry(9000,9000),new T.ShaderMaterial({
    transparent:true, depthWrite:false,
    vertexShader:'varying vec2 p; void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:`
      varying vec2 p;
      void main(){
        vec2 c=p/100.0;
        vec2 d=abs(fract(c-.5)-.5)/max(fwidth(c),vec2(.0001));
        float a=1.-min(min(d.x,d.y),1.);
        float fade=1.-smoothstep(500.,2170.,length(p));
        gl_FragColor=vec4(.34,.49,.65,a*fade*.19);
      }`
  }))
  grid.rotation.x=-HALF_PI
  grid.position.y=floorY-.8
  grid.renderOrder=-3
  scene.add(grid)
  return { grid,sun }
}
const viewpoints = {
  iso:  [[.56,.49,1],[0,151,0]],
  front:[[0,.13,1],[0,195,0]],
  side: [[1,.15,.02],[0,175,0]],
  top:  [[0,1,.00001],[0,80,0]],
  tool: [[-.55,.45,1],[0,205,0]],
  dial: [[-.35,1.17,1],[-55,123,0]],
}
const bounds = [
  ...[-1,1].flatMap(s=>[-1,1].flatMap(t=>[V(607*s,-206,395*t), V(563*s,415,327*t), V(583*s,535,-102)])),
  V(-574,674,-360), V(0,704,-25), V(492,-161,484),V(-583,-245,345),V(582,-245,350),
]

export function createView(host, onPick, onViewChange) {
  const canvas=host.querySelector('canvas')
  const renderer = new T.WebGLRenderer({ canvas, alpha:true, antialias:true, powerPreference:'high-performance' })
  renderer.toneMapping=T.NeutralToneMapping
  renderer.toneMappingExposure=1.08
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(29,1,6,24000)
  const controls=new OrbitControls(camera,canvas)
  controls.maxPolarAngle=Math.PI*.531
  controls.minDistance=310
  controls.maxDistance=8800
  controls.enableDamping=true
  controls.dampingFactor=.14
  controls.zoomSpeed=1
  controls.panSpeed=.78
  controls.rotateSpeed=.67
  controls.zoomToCursor=true
  controls.mouseButtons={ LEFT:T.MOUSE.ROTATE, MIDDLE:T.MOUSE.DOLLY, RIGHT:T.MOUSE.PAN }
  const {grid}=lightRig(scene,renderer)
  const rig=group(scene,'AxisLab 04')
  const f=factory()
  const desk=buildBench(rig,f)
  const updateGantry=gantry(rig,f)
  const tableParts=table(rig,f)
  const count=f.finish()
  const trailMaterial = new T.LineBasicMaterial({ color:0x1261ff,transparent:true,opacity:.92,depthTest:false })
  const path=new T.Line(new T.BufferGeometry(),trailMaterial)
  path.renderOrder=20
  path.visible=false
  scene.add(path)
  const spot=new T.Mesh(new T.RingGeometry(44,48,48),new T.MeshBasicMaterial({color:0x2563ff,side:T.DoubleSide,toneMapped:false}))
  spot.rotation.x=-HALF_PI
  spot.visible=false
  scene.add(spot)
  const ray=new T.Raycaster(), ndc=new T.Vector2()
  const pins = Object.fromEntries(keys.map(k=>[k, host.querySelector('[data-pin="'+k+'"]')]))
  const compass = host.querySelector('.compass')
  const vectors={ X:V(-1,0,0),Y:V(0,0,1),Z:V(0,1,0) }
  const arrows=Object.entries(vectors).map(([k,v])=>{
    const group=compass.querySelector('.dir-'+k)
    return { v, line:group.querySelector('line'), dot:group.querySelector('circle'), text:group.querySelector('text') }
  })
  let state=createState(), width=1,height=1, view='iso', preset=true, dirty=true
  let freeze=false, selected=-1, tween=null, lastPointer=null, initiated=false
  let active='', labels=true, tracking=false, following=null, liveTrail=[]
  const tmp=V(0,0,0), inv=new T.Quaternion()
  function placePins() {
    const p=tip(state.pose)
    const anchors={
      X:[-315,509,p.z-53,-78,-59], Y:[510,122,p.z-55,89,-28],
      Z:[p.x+30,p.y+103,p.z+50,91,-47], R:[-210,90,110,-90,42],
    }
    const occupied=[]
    for (const k of keys) {
      const pin=pins[k]
      const [x,y,z,dx,dy]=anchors[k]
      tmp.set(x,y,z).project(camera)
      const px=(1+tmp.x)*width/2, py=(1-tmp.y)*height/2
      const visible=labels && width>485 && height>340 && Math.abs(tmp.z)<1 && px>20 && px<width-20 && py>20 && py<height-15
      pin.hidden=!visible
      if (!visible) continue
      const u=clamp(px+dx,49,width-49)
      let v=clamp(py+dy,45,height-48)
      if (u<198 || u>width-225) v=Math.max(v,84)
      for(const prev of occupied) {
        if(Math.abs(u-prev.u)<80 && Math.abs(v-prev.v)<35)v=prev.v+(prev.v>height-90?-39:39)
      }
      occupied.push({u,v})
      pin.style.transform='translate3d('+u.toFixed(1)+'px,'+v.toFixed(1)+'px,0) translate(-50%,-50%)'
      const stem=pin.firstElementChild
      stem.style.width=Math.hypot(px-u,py-v).toFixed(1)+'px'
      stem.style.transform='rotate('+Math.atan2(py-v,px-u)+'rad)'
      pin.classList.toggle('live',active.includes(k))
    }
    inv.copy(camera.quaternion).invert()
    for (const arrow of arrows) {
      tmp.copy(arrow.v).applyQuaternion(inv)
      const x=44+tmp.x*27, y=44-tmp.y*27
      arrow.dot.setAttribute('cx',x)
      arrow.dot.setAttribute('cy',y)
      arrow.line.setAttribute('x2',x)
      arrow.line.setAttribute('y2',y)
      arrow.text.setAttribute('x',44+tmp.x*37)
      arrow.text.setAttribute('y',44-tmp.y*37+4)
      arrow.text.style.opacity=Math.hypot(tmp.x,tmp.y)<.35?'0':'1'
    }
  }
  function goto(next,instant=false) {
    const [direction,center]=viewpoints[next]
    view=next
    preset=true
    tracking=next==='tool'
    const p=tip(state.pose)
    const target=tracking?V(p.x,p.y+32,p.z):V(...center)
    following=tracking?target.clone():null
    const dir=V(...direction).normalize()
    const right=V(0,1,0).cross(dir).normalize()
    const up=dir.clone().cross(right)
    const tan=Math.tan(camera.fov*Math.PI/360)
    let distance = next==='tool' ? 890 : next==='dial' ? 1360 : 0
    if (!distance) {
      const padY = Math.min(54/height,.13), padX = width<600?.055:.075
      for (const corner of bounds) {
        const v=corner.clone().sub(target)
        const h=Math.abs(v.dot(right))/((1-padX*2)*camera.aspect)
        const w=Math.abs(v.dot(up))/(1-padY*2)
        distance=Math.max(distance,Math.max(h,w)/tan+v.dot(dir))
      }
    } else distance/=Math.min(1,camera.aspect)
    const eye=dir.multiplyScalar(distance).add(target)
    if (instant || !initiated || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      camera.position.copy(eye)
      controls.target.copy(target)
      tween=null
      controls.update()
    } else {
      tween={ t:performance.now(), a:camera.position.clone(), b:controls.target.clone(), target, eye }
    }
    initiated=true
    dirty=true
    onViewChange(next)
  }
  function resize() {
    const w=host.clientWidth,h=host.clientHeight
    if (!w||!h) return
    width=w; height=h
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75,Math.sqrt(2900000/(w*h))))
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    if (preset) goto(view,true)
    dirty=true
  }
  const observer=new ResizeObserver(resize)
  observer.observe(host)
  controls.addEventListener('change',()=>{dirty=true})
  controls.addEventListener('start',()=>{
    preset=tracking=false
    tween=null
    onViewChange('free')
  })
  function hit(e) {
    const rect=canvas.getBoundingClientRect()
    ndc.set(2*(e.clientX-rect.left)/width-1,1-2*(e.clientY-rect.top)/height)
    ray.setFromCamera(ndc,camera)
    let o=ray.intersectObject(rig,true)[0]?.object
    while (o) {
      const u=o.userData
      if (u.part!==undefined) return { part:u.part }
      if (u.slot!==undefined||u.axis||u.action) return u
      o=o.parent
    }
  }
  canvas.addEventListener('pointerdown',e=>{
    lastPointer=e.button===0&&e.isPrimary?{ x:e.clientX,y:e.clientY, time:performance.now() }:null
  })
  canvas.addEventListener('pointerup',e=>{
    if(lastPointer&&Math.hypot(lastPointer.x-e.clientX,lastPointer.y-e.clientY)<5 && performance.now()-lastPointer.time<500) {
      const result=hit(e)
      if (result) onPick(result)
    }
    lastPointer=null
  })
  canvas.addEventListener('pointercancel',()=>{ lastPointer=null })
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    freeze=true
    onPick({action:'lost'})
  })
  canvas.addEventListener('webglcontextrestored',()=>{freeze=false;dirty=true;renderer.shadowMap.needsUpdate=true})
  function update(s, status, list=[], index=-1) {
    state=s
    active=list.join('')
    selected=index
    const p=tip(s.pose)
    updateGantry(s,status)
    tableParts.update(s)
    desk.stop.position.z=status==='stop'?50:61
    desk.switches[3].position.z=status==='running'?39:47
    spot.visible=selected>=0
    if(spot.visible) {
      const point=dock(selected,s.pose.R)
      spot.position.set(point.x,98,point.z)
    }
    if(tracking && following && !tween) {
      const aim=V(p.x,p.y+32,p.z)
      camera.position.add(tmp.copy(aim).sub(following))
      controls.target.copy(aim)
      following=aim
    }
    const last=liveTrail.at(-1)
    if(!last || Math.hypot(last.x-p.x,last.y-p.y,last.z-p.z)>2) {
      liveTrail.push(V(p.x,p.y,p.z))
      if(liveTrail.length>1400) liveTrail.shift()
      if(path.visible) drawPath()
    }
    dirty=true
    renderer.shadowMap.needsUpdate=true
  }
  function drawPath() {
    path.geometry.dispose()
    path.geometry=new T.BufferGeometry().setFromPoints(liveTrail)
  }
  function render(now) {
    if (freeze) return
    if(tween) {
      const t=clamp((now-tween.t)/475,0,1)
      const a=t*t*(3-2*t)
      camera.position.lerpVectors(tween.a,tween.eye,a)
      controls.target.lerpVectors(tween.b,tween.target,a)
      if(t>=1) tween=null
      dirty=true
    }
    controls.update()
    if(!dirty) return
    renderer.render(scene,camera)
    placePins()
    dirty=false
  }
  resize()
  update(state,'idle')
  return {
    update, render, goto,
    toggle(k,enabled) {
      if(k==='grid')grid.visible=enabled
      if(k==='labels')labels=enabled
      if(k==='trail'){ path.visible=enabled; if(enabled) drawPath() }
      dirty=true
    },
    clear(){liveTrail=[];drawPath();dirty=true},
    stats(){return { solids:count, triangles:renderer.info.render.triangles, calls:renderer.info.render.calls }},
  }
}
