import * as T from 'three'
import { group, paint, decal, label, HALF_PI, caution, canvasMap, V } from './geometry.js'
import { tip, nearest } from './motion.js'

const { steel, alum, white, ink, rubber, slate, black, amber, yellow, blue, tube, red, green, shadow } = paint
const sides = [-1,1]
export function gantry(root, f) {
  const { box, cyl, pipe, screw, plate, rim } = f
  const y = group(root,'Y2 • gantry')
  const x = group(y,'X1 • carriage')
  const z = group(x,'Z3 • vertical slide')
  y.userData.axis = 'Y'
  x.userData.axis = 'X'
  z.userData.axis = 'Z'
  const warning = caution()
  for(const s of sides) {
    const a=483*s
    box(y,ink,a,81,-106,103,21,156,5)
    box(y,alum,a,102,-106,120,26,168,6)
    box(y,slate,a,129,-106,96,32,121,6)
    box(y,white,a,282,-107,94,284,102,6)
    for(const b of sides) {
      box(y,steel,a+39*b,280,-52,12,258,13,2)
      box(y,shadow,a+48*b,274,-131,4,245,15)
      box(y,shadow,a+48*b,274,-83,4,245,15)
      screw(y,a+40*b,115,-39,'y')
    }
    plate(y,steel,a,156,-51,85,37,21)
    plate(y,steel,a,373,-51,85,37,21)
    box(y,slate,a,417,-106,123,30,135,5)
    box(y,alum,a,437,-106,125,14,139,4)
    box(y,slate,a,252,-55,16,125,4)
    box(y,blue,a,275,-52,10,63,2)
    decal(y,a,339,-54,36,31,warning)
    box(y,white,a,481,-111,103,87,112,9)
    for(const b of sides) screw(y,a+35*b,524,-74,'y')
    const m=a+s*69
    box(y,slate,m,465,-105,49,93,102,8)
    for (let j=0;j<6;j++) box(y,ink,m,438+j*11,-52,40,4,4)
    box(y,steel,m,472,-51,27,32,3)
    cyl(y,ink,m,517,-103,12,18)
    pipe(y,rubber,6,[[m,523,-103],[m,544,-117],[a,548,-145],[a,495,-190],[a,394,-185],[a,152,-186]])
  }
  // The X slide includes an adjustable belt, two tracks, engraved ruler and fasteners.
  box(y,steel,0,480,-115,925,110,99,9)
  box(y,white,0,491,-76,902,66,36,4)
  for(const t of [447,526]){
    box(y,ink,0,t,-64,896,17,18,2)
    box(y,alum,0,t+1,-54,882,9,8,1.6)
    for(let i=-10;i<=10;i++) screw(y,42*i,t,-49,'z',3.3)
  }
  box(y,slate,0,476,-57,894,7,3)
  box(y,alum,0,539,-110,943,11,96,2)
  box(y,ink,0,542,-76,878,10,8,2)
  const rule=canvasMap(2048,64,(c,w,h)=>{
    c.fillStyle='#334253'
    for(let i=0;i<201;i++) c.fillRect(23+10*i,3,i%10===0?4:2,i%10===0?31:14)
    c.textAlign='center'
    c.font='bold 25px Arial'
    for(let i=0;i<=20;i++) c.fillText(String(i*5),23+100*i,60)
  })
  decal(y,0,505,-57.4,847,22,rule)
  decal(y,345,486,-57.5,126,14,label('AXISLAB    /    X1','#1a2c44',null,660))
  decal(y,-394,486,-57.5,58,12,label('LINEAR','#1a2c44',null))
  // Carriage and linear bearings.
  plate(x,slate,0,481,-46,153,146,19)
  plate(x,white,0,475,-26,127,192,31)
  box(x,ink,0,484,-8,83,203,21,4)
  for(const s of sides){
    box(x,steel,s*34,484,1,12,191,13,2)
    box(x,black,s*49,475,-1,10,135,14,2)
    box(x,slate,s*49,438,8,13,35,14,2)
    screw(x,s*49,438,16)
  }
  box(x,white,0,579,-23,119,42,88,5)
  box(x,steel,0,605,-23,89,15,75,5)
  box(x,ink,0,652,-23,78,93,72,6)
  box(x,slate,0,699,-23,80,12,72,6)
  for(let i=0;i<6;i++) box(x,rubber,-30+12*i,648,14,6,77,5)
  for(const a of [624,673]) {
    cyl(x,steel,44,a,-23,13,18,'x')
    cyl(x,black,54,a,-23,10,18,'x')
    pipe(x,black,5,[[58,a,-23],[92,a,-22],[101,a-21,-63],[80,575,-109],[7,568,-122]])
  }
  // Z is one long moving extrusion, with a short air slide and a parallel gripper.
  box(z,alum,0,208,16,72,313,29,4)
  for(const s of sides) {
    box(z,steel,s*29,209,31,10,297,7,1.6)
    box(z,shadow,s*18,214,31,3,277,2)
    for(let j=0;j<6;j++) screw(z,s*29,106+j*44,35,'z',3)
  }
  box(z,slate,0,208,31.5,14,274,3)
  plate(z,alum,0,105,28,80,51,17)
  plate(z,steel,0,58,2,122,45,101,5)
  box(z,ink,0,88,0,88,24,56,3)
  box(z,amber,0,58,54,75,33,4,2)
  decal(z,0,58,56.3,23,21,warning)
  for(const s of sides) cyl(z,slate,s*47,56,-54,9,17,'z')
  box(z,slate,0,32,0,113,12,46,2)
  const jaws=sides.map(s=>{
    const jaw=group(z,'Parallel jaw '+s)
    box(jaw,steel,0,24,0,19,18,41,2)
    box(jaw,alum,0,6,0,13,43,32,2)
    box(jaw,black,-s*7,1,0,5,30,31,2)
    screw(jaw,0,11,16.5,'z',3.5)
    return jaw
  })
  // Compact status stack mounted to the fixed base.
  const post=group(root,'Signal tower',-574,0,-360)
  cyl(post,slate,0,11,0,34,22)
  cyl(post,alum,0,256,0,11,472)
  cyl(post,ink,0,496,0,28,36)
  const lamps=[]
  for (let i=0;i<3;i++) {
    const h=534+i*49, color=[green,yellow,red][i]
    cyl(post,ink,0,h-24,0,28,8)
    const lamp = new T.Mesh(new T.CylinderGeometry(26,26,42,32),new T.MeshStandardMaterial({color,roughness:.23,emissive:color}))
    lamp.position.y=h
    post.add(lamp)
    lamps.push(lamp)
    for(let j=0;j<4;j++) rim(post,color,0,h-12+j*8,0,26,.75,'y',24)
  }
  cyl(post,rubber,0,662,0,29,16,'y',32,25)
  const chain = carrier(y)
  const hoses = [flex(x,tube),flex(x,black)]
  return (s,status)=>{
    const p=tip(s.pose)
    if (y.position.z!==p.z) y.position.z=p.z
    if (x.position.x!==p.x || !chain.ready) {
      x.position.x=p.x
      chain.move(p.x)
    }
    if (z.position.y!==p.y) {
      z.position.y=p.y
      hoses.forEach((tube,i)=>tube([
        [51,559-i*10,0],[95+i*10,575,-3],[123+i*12,510,24],
        [103+i*12,p.y+134,14],[85+i*10,p.y+66,18],[55,p.y+67-i*14,9]]))
    }
    const near=nearest(s)
    const occupied=s.held!==null || (near.ready && s.board[near.index]!==null)
    jaws.forEach((j,i)=>j.position.x=sides[i]*(55-s.grip*(occupied?16:41)))
    lamps.forEach((l,i)=>{
      const on = i === (status==='stop'?2:status==='paused'?1:0)
      l.material.emissiveIntensity=on?.93:.015
      l.material.color.set([green,yellow,red][i]).multiplyScalar(on ? 1 : .48)
    })
  }
}

// Fixed-volume cable carrier with a rolling bend, approximated by rigid links.
function carrier(parent) {
  const radius = 41, count = 49, spacing = 17
  const geom = new T.BoxGeometry(15,18,39)
  const links = new T.InstancedMesh(geom,new T.MeshStandardMaterial({color:paint.ink,roughness:.47}),count)
  const pins = new T.InstancedMesh(new T.CylinderGeometry(4,4,41,10).rotateX(HALF_PI),new T.MeshStandardMaterial({color:paint.shadow,metalness:.5}),count)
  const o = new T.Object3D()
  parent.add(links,pins)
  const length = spacing*(count-1)
  const api = {
    ready:false,
    move(x) {
      const d = (length - Math.PI*radius - x)/2
      for (let i=0;i<count;i++) {
        const u=i*spacing-d, a=Math.max(0,Math.min(Math.PI,u/radius))
        const dx = u < 0 ? -u : u > Math.PI*radius ? u-Math.PI*radius : -Math.sin(a)*radius
        o.position.set(-d+dx,555+radius*(1-Math.cos(a)),-123)
        o.rotation.z = -a
        o.updateMatrix()
        links.setMatrixAt(i,o.matrix)
        pins.setMatrixAt(i,o.matrix)
      }
      links.instanceMatrix.needsUpdate=pins.instanceMatrix.needsUpdate=true
      links.frustumCulled=pins.frustumCulled=false
      api.ready=true
    }
  }
  return api
}
// Only update vertex data when the slide actually moves.
function flex(parent,color) {
  const material = new T.MeshStandardMaterial({color,roughness:.43})
  const tube=new T.Mesh(new T.BufferGeometry(),material)
  parent.add(tube)
  return points=>{
    const path=new T.CatmullRomCurve3(points.map(p=>V(...p)))
    const geom=new T.TubeGeometry(path,26,4.3,8,false)
    if (!tube.geometry.attributes.position) {
      tube.geometry.dispose()
      tube.geometry=geom
    } else {
      for(const k of ['position','normal']){
        const a=tube.geometry.attributes[k]
        a.array.set(geom.attributes[k].array)
        a.needsUpdate=true
      }
      tube.geometry.boundingSphere=null
    }
  }
}
