import { group, paint, decal, label, HALF_PI, shadowStamp, canvasMap } from './geometry.js'
import { angle, plate, dock, tip, parts } from './motion.js'
const { steel, alum, white, ink, rubber, slate, black, amber, yellow, blue, tube, red, green, shadow } = paint
const top = [-HALF_PI,0,0]

export function table(root, f) {
  const { box, cyl, pipe, screw, plate: panel, rim } = f
  const base = group(root,'R6 • indexer',plate.x,0,plate.z)
  const turn = group(base,'Rotary dial')
  base.userData.axis='R'
  const shadowMap=shadowStamp()
  decal(base,0,.45,0,482,442,shadowMap,top)
  box(base,ink,0,14,0,235,28,230,11)
  cyl(base,slate,0,34,0,132,59,'y',72)
  cyl(base,black,0,57,0,145,18,'y',72)
  cyl(base,blue,0,66,0,145,5,'y',72)
  cyl(turn,steel,0,79,0,169,22,'y',96)
  cyl(turn,alum,0,90,0,166,4,'y',96)
  rim(turn,steel,0,92,0,163,1.5,'y',96)
  rim(turn,steel,0,92,0,64,1.3,'y',64)
  cyl(turn,shadow,0,96,0,49,10,'y',36)
  cyl(turn,steel,0,101,0,43,6,'y',36)
  cyl(turn,ink,0,106,0,31,7,'y',36)
  cyl(turn,blue,0,110,0,23,3,'y',36)
  decal(turn,0,112,0,33,17,label('R6',white,null,180),top)
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    screw(turn,55*Math.cos(a),93,55*Math.sin(a),'y',4.1)
    if(i%2===1) screw(turn,140*Math.cos(a),93,140*Math.sin(a),'y',4.1)
  }
  for(let i=0;i<48;i++) {
    const a=i*Math.PI/24
    box(turn,i===0?amber:slate,165*Math.cos(a),82,165*Math.sin(a),10,14,i%4===0?6:2,0,[0,-a,0])
  }
  box(turn,amber,157,94,0,25,8,11,2)
  const rack = group(root,'Storage nest',218,0,56)
  decal(rack,0,.4,0,361,340,shadowMap,top)
  box(rack,slate,0,9,0,249,18,245,6)
  for (let i=0;i<4;i++) {
    const x=104*(i%2===0?1:-1),z=104*(i<2?1:-1)
    cyl(rack,steel,x,43,z,13,58)
    cyl(rack,ink,x,25,z,19,13)
    cyl(rack,ink,x,60,z,19,13)
    screw(rack,x,93,z,'y',6)
  }
  box(rack,shadow,0,72,0,242,20,240,5)
  box(rack,white,0,84,0,246,16,244,5)
  box(rack,blue,0,78,120,214,6,3)
  decal(rack,0,93,0,220,12,label('A X I S L A B     /     T R A Y    0 1','#405878',null,1000),top)
  const marks=[]
  for(let i=0;i<10;i++) {
    const p=dock(i)
    const slot = i<6 ? group(turn,'Socket '+i,p.x-plate.x,92,p.z-plate.z) :
      group(rack,'Socket '+i,p.x-218,92,p.z-56)
    slot.userData.slot=i
    cyl(slot,steel,0,1,0,43,3,'y',44)
    cyl(slot,slate,0,3,0,39,4,'y',44)
    cyl(slot,ink,0,5,0,35,1,'y',44)
    rim(slot,shadow,0,5,0,38,2,'y',44)
    rim(slot,black,0,5.5,0,29,1.2,'y',32)
    decal(slot,0,6.5,0,27,23,label(String(i<6?i+1:i-5),'#94a6c0',null,120),top)
    marks.push(slot)
  }
  const pieces = parts.map((color,i)=>{
    const part = group(root,'Stock '+(i+1))
    part.userData.part=i
    cyl(part,ink,0,-16,0,29,4,'y',32)
    cyl(part,color,0,1,0,30,32,'y',48)
    cyl(part,color,0,19,0,30,5,'y',48,27)
    rim(part,white,0,6,0,29.7,1.1,'y',40)
    cyl(part,white,0,21.5,0,13,1,'y',32)
    cyl(part,slate,0,22,0,9,2,'y',32)
    cyl(part,ink,0,23,0,6,1,'y',6)
    return part
  })
  return { marks, update(s){
    turn.rotation.y = -angle(s.pose.R)
    pieces.forEach((part,i)=>{
      const j=s.board.indexOf(i)
      const pos=j<0?tip(s.pose):dock(j,s.pose.R)
      part.position.set(pos.x,pos.y,pos.z)
      part.rotation.y=j>=0&&j<6?turn.rotation.y:0
    })
  }}
}
