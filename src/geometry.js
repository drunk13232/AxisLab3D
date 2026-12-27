import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const V = (x,y,z) => new T.Vector3(x,y,z)
export const HALF_PI = Math.PI / 2
export const paint = {
  steel: '#a6b2c0', alum: '#d0d9df', white: '#f5f7f7', shadow: '#738192',
  ink: '#172636', rubber: '#202831', slate: '#35465a', black: '#101923',
  amber: '#ff9d09', yellow: '#ffc113', blue: '#1258ea', tube: '#0987d6',
  red: '#eb3926', green: '#00b586', dark: '#0d1725', bolt: '#667684',
}
const { bolt, ink } = paint
export function group(parent, name, x=0, y=0, z=0) {
  const o = new T.Group()
  o.name = name
  o.position.set(x,y,z)
  parent.add(o)
  return o
}

// Static solids are baked into a few draw calls per rigid link. Each link still has its own pivot.
export function factory() {
  const batches = new Map(), memo = new Map()
  const finishes = {
    metal: new T.MeshStandardMaterial({ vertexColors: true, metalness: .63, roughness: .33 }),
    coat: new T.MeshStandardMaterial({ vertexColors: true, metalness: .16, roughness: .32 }),
    rubber: new T.MeshStandardMaterial({ vertexColors: true, metalness: .23, roughness: .56 }),
    light: new T.MeshBasicMaterial({ vertexColors: true }),
  }
  const metal = new Set([paint.alum, paint.steel, paint.shadow, paint.bolt])
  const soft = new Set([paint.ink, paint.rubber, paint.black, paint.slate, paint.dark])
  let count = 0
  function bake(parent, raw, color, x, y, z, angles, finish) {
    const material = finishes[finish || (metal.has(color) ? 'metal' : soft.has(color) ? 'rubber' : 'coat')]
    if (!batches.has(parent)) batches.set(parent, new Map())
    const links = batches.get(parent)
    if (!links.has(material)) links.set(material, [])
    raw.deleteAttribute('uv')
    if (angles) raw.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...angles)))
    raw.translate(x,y,z)
    if (raw.index) raw = raw.toNonIndexed()
    const colors = new Float32Array(raw.attributes.position.count * 3)
    if (!memo.has(color)) memo.set(color, new T.Color(color))
    const swatch = memo.get(color)
    for(let i=0; i < colors.length; i+=3) swatch.toArray(colors,i)
    raw.setAttribute('color', new T.BufferAttribute(colors,3))
    links.get(material).push(raw)
    count++
  }
  function box(g, c, x,y,z, w,h,d, r=0, a=null, f) {
    bake(g, r ? new RoundedBoxGeometry(w,h,d,1,r) : new T.BoxGeometry(w,h,d), c,x,y,z,a,f)
  }
  function cyl(g,c,x,y,z,r,h,dir='y',n=24,top=r,f) {
    bake(g,new T.CylinderGeometry(top,r,h,n),c,x,y,z,
      dir==='z'?[HALF_PI,0,0]:dir==='x'?[0,0,-HALF_PI]:null,f)
  }
  function rim(g,c,x,y,z,r,t,dir='y',n=48) {
    bake(g,new T.TorusGeometry(r,t,7,n),c,x,y,z,dir==='y'?[-HALF_PI,0,0]:dir==='x'?[0,HALF_PI,0]:null)
  }
  function pipe(g,c,r,points,n=24) {
    const curve = new T.CatmullRomCurve3(points.map(p=>V(...p)))
    bake(g,new T.TubeGeometry(curve,n,r,8,false),c,0,0,0)
  }
  function screw(g,x,y,z,d='z',r=4.1) {
    cyl(g,bolt,x,y,z,r,2.8,d,12)
    cyl(g,ink,x+(d==='x'?1.45:0),y+(d==='y'?1.45:0),z+(d==='z'?1.45:0),r*.53,.45,d,6)
  }
  function plate(g,c,x,y,z,w,h,d,r=4) {
    box(g,c,x,y,z,w,h,d,r)
    for (const dx of [-1,1]) for (const dy of [-1,1])
      screw(g,x+dx*(w/2-9),y+dy*(h/2-9),z+d/2)
  }
  function finish() {
    for (const [parent, bins] of batches) for (const [mat, shapes] of bins) {
      const geo = mergeGeometries(shapes,false)
      geo.computeBoundingSphere()
      const mesh = new T.Mesh(geo,mat)
      mesh.castShadow = mesh.receiveShadow = !(mat.isMeshBasicMaterial)
      parent.add(mesh)
    }
    batches.clear()
    return count
  }
  return { box,cyl,pipe,rim,screw,plate,finish }
}

export function canvasMap(w,h,draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d'),w,h)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
export function decal(parent, x,y,z,w,h,map,rot=[0,0,0]) {
  const mesh = new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({
    map, transparent:true, toneMapped:false, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1,
  }))
  mesh.rotation.set(...rot)
  mesh.position.set(x,y,z)
  parent.add(mesh)
  return mesh
}
export const label = (txt,fg='#ffffff',bg='#172638',width=420) => canvasMap(width,100,(ctx,w,h)=>{
  if (bg) { ctx.fillStyle=bg; ctx.fillRect(0,0,w,h) }
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  ctx.fillStyle=fg
  ctx.font='bold 65px Arial, sans-serif'
  ctx.fillText(txt,w/2,h/2+2,w-24)
})
export function shadowStamp() {
  return canvasMap(128,128,ctx=>{
    const gr = ctx.createRadialGradient(64,64,3,64,64,64)
    for (const [r,a] of [[0,.66],[.5,.42],[.83,.12],[1,0]]) gr.addColorStop(r,'rgba(21,34,53,'+a+')')
    ctx.fillStyle=gr
    ctx.fillRect(0,0,128,128)
  })
}
export function caution() {
  return canvasMap(176,150,(ctx,w,h)=>{
    ctx.beginPath()
    ctx.moveTo(w/2,5)
    ctx.lineTo(w-6,h-5)
    ctx.lineTo(6,h-5)
    ctx.closePath()
    ctx.fillStyle='#ffca17'
    ctx.fill()
    ctx.lineWidth=9
    ctx.lineJoin='round'
    ctx.strokeStyle='#17202c'
    ctx.stroke()
    ctx.fillStyle='#17202c'
    ctx.font='900 108px Arial'
    ctx.textAlign='center'
    ctx.fillText('!',w/2,128)
  })
}
export function faceDial() {
  return canvasMap(240,240,(c)=>{
    c.translate(120,120)
    c.beginPath()
    c.arc(0,0,118,0,Math.PI*2)
    c.fillStyle='#f2f7fa'
    c.fill()
    c.save()
    c.rotate(-2.3)
    for(let i=0;i<=32;i++){
      c.fillStyle=i>24?'#d72c30':'#111e30'
      c.fillRect(-2,-102,4,i%4===0?24:12)
      c.rotate(4.6/32)
    }
    c.restore()
    c.strokeStyle='#ff4029'
    c.lineWidth=7
    c.beginPath()
    c.moveTo(-7,15)
    c.lineTo(35,-69)
    c.stroke()
    c.beginPath()
    c.arc(0,0,10,0,Math.PI*2)
    c.fillStyle='#12243a'
    c.fill()
    c.font='bold 25px Arial'
    c.fillText('MPa',-24,57)
  })
}
