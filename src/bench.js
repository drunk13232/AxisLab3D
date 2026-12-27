import { group, paint, decal, label, HALF_PI, faceDial, caution, shadowStamp, canvasMap } from './geometry.js'

const { steel, alum, white, ink, rubber, slate, black, amber, yellow, blue, tube, red, green, shadow } = paint
const top = [-HALF_PI,0,0]
const sides = [-1,1]
export const floorY = -245
export function buildBench(root, f) {
  const { box, cyl, screw, pipe, plate, rim } = f
  const bed = group(root, 'Bed • aluminum extrusion')
  const shade = shadowStamp(), warning = caution()
  const pad = (x,z,w,d,y=0.6) => decal(bed,x,y,z,w,d,shade,top)
  // Supporting pads, dark steel cabinet and replaceable front panels.
  for (const s of sides) for (const e of sides) {
    const x=s*541,z=e*337
    cyl(bed,rubber,x,-233,z,38,24,'y',32,35)
    cyl(bed,shadow,x,-220,z,30,7)
    cyl(bed,ink,x,-206,z,13,24,'y',6)
    box(bed,slate,s*573,-121,e*366,59,178,48,5)
    box(bed,steel,s*573,-119,e*389,37,164,5,2)
    pad(x,z,156,120,floorY+1)
  }
  box(bed,ink,0,-121,0,1182,174,749,8)
  box(bed,shadow,0,-198,0,1207,25,781,5)
  box(bed,slate,0,-185,0,1202,12,775,2)
  for(const s of sides) {
    box(bed,white,s*597,-121,0,10,125,671,5)
    for(let k=0;k<15;k++) box(bed,slate,s*603,-116,k*16-250,3,71,7,1)
    for(const dx of [-1,1]) {
      box(bed,alum,dx*272,-120,s*383,529,126,18,5)
      box(bed,white,dx*272,-119,s*392,505,110,4,2)
      for (const t of sides) for(const b of sides) screw(bed,dx*272+t*241,-119+b*45,s*395)
    }
    for(let h=0;h<8;h++) box(bed,ink,s*538,-121,135+h*22,136,3,7)
  }
  for(let i=0;i<14;i++) box(bed,slate,-476+i*14,-118,395,6,59,4,2)
  for (const x of [-37,37]) {
    box(bed,black,x,-120,400,13,78,12,3)
    box(bed,slate,x,-120,406,11,62,6,2)
  }
  const logo = canvasMap(876,160,(c,w,h)=>{
    c.fillStyle='#164ee4'
    for (let i=0;i<3;i++) {
      c.beginPath()
      const x=6+45*i
      c.moveTo(x,122); c.lineTo(x+37,122); c.lineTo(x+80,37); c.lineTo(x+43,37)
      c.fill()
    }
    c.fillStyle='#182a40'
    c.font='bold 100px Arial'
    c.fillText('AxisLab',205,115)
    c.fillStyle='#2c63e6'
    c.fillText('04',622,115)
    c.fillRect(785,32,4,96)
    for(let i=0;i<5;i++) c.fillRect(810+i*12,42,5,76)
  })
  decal(bed,-164,-120,395.5,201,39,logo)
  // Working surface with longitudinal T-slots and end stops.
  box(bed,steel,0,-25,0,1216,49,800,5)
  for(let i=0;i<30;i++) {
    const x=-580+40*i
    box(bed,alum,x,-3.2,0,36,6,795,1.3)
    box(bed,shadow,x+19.4,-1.3,0,3,1.4,795)
    for(const s of sides) box(bed,shadow,x+19.6,-20,s*400,3.5,29,1.3)
  }
  for (const s of sides) {
    box(bed,alum,0,-44,s*399,1216,18,8,2)
    box(bed,ink,0,-49,s*403,1208,4,3)
    box(bed,slate,s*606,-24,0,7,15,792)
    box(bed,alum,s*608,-24,0,4,4,790)
    for (let k=0;k<6;k++) screw(bed, -539+k*216,-42,s*404)
    box(bed,steel,s*483,28,-30,89,57,668,5)
    box(bed,slate,s*483,57,-30,65,7,641)
    box(bed,alum,s*483,66,-30,35,12,637)
    for(const e of sides){
      box(bed,shadow,s*483+e*37,51,-30,6,13,621,2)
      box(bed,slate,s*483,36,-30+e*326,91,74,24,3)
      for (const b of sides) screw(bed,s*483+32*b,50,-30+e*339)
    }
    for(let k=0;k<13;k++) screw(bed,s*483,72,-328+49*k,'y',4)
    pad(s*483,-38,190,915)
  }
  // Front operator box, operator push buttons and latching stop.
  const panel = group(root,'Operator station',295,-109,419)
  box(panel,slate,0,0,-12,368,104,64,12)
  box(panel,amber,0,0,14,364,98,35,10)
  for(const u of sides) for (const v of sides) screw(panel,u*168,v*36,33)
  const colors = [red,yellow,blue,green]
  const switches = []
  for(let i=0;i<4;i++){
    const x=-43+56*i
    cyl(panel,black,x,0,34,20,9,'z')
    cyl(panel,steel,x,0,40,18,7,'z')
    cyl(panel,ink,x,0,44,16,3,'z')
    const button=group(panel,'Button '+i,x,0,47)
    cyl(button,colors[i],0,0,0,14,9,'z',24,13)
    switches.push(button)
  }
  cyl(panel,ink,-122,0,33,38,6,'z')
  cyl(panel,yellow,-122,0,37,34,6,'z')
  cyl(panel,black,-122,0,46,19,16,'z')
  const stop = group(panel,'Emergency stop',-122,0,61)
  cyl(stop,red,0,0,0,29,21,'z',36,30)
  cyl(stop,'#fe482f',0,0,13,29,6,'z',36,26)
  rim(stop,'#be2716',0,0,16,18,1.3,'z')
  stop.userData.action = 'stop'
  switches[3].userData.action = 'play'
  switches[2].userData.action = 'reset'
  switches[1].userData.action = 'step'
  switches[0].userData.action = 'pause'
  buildFixtures(bed,f,pad,warning)
  return { stop,switches }
}

function buildFixtures(bed, f, pad, warning) {
  const {box,cyl,plate,screw,rim,pipe} = f
  // Pressure regulator, gauge and pneumatic press on the left.
  const press=group(bed,'Pneumatic station',-384,0,245)
  pad(-384,245,235,271)
  box(press,slate,0,10,0,142,20,171,7)
  box(press,alum,0,27,0,129,17,158,4)
  box(press,steel,0,112,-56,98,155,30,5)
  box(press,white,0,181,-14,109,33,120,5)
  box(press,ink,0,201,10,83,12,76,3)
  box(press,alum,0,262,10,72,117,72,6)
  box(press,slate,0,324,10,84,17,77,4)
  box(press,slate,0,262,46,17,107,3)
  for(const s of sides) {
    cyl(press,steel,s*30,258,43,4,120)
    cyl(press,steel,s*31,336,38,6,8,'y',6)
    box(press,shadow,s*37,93,-35,8,102,12)
    for(const z of [-60,60]) screw(press,s*51,36,z,'y')
  }
  cyl(press,steel,0,139,10,17,60)
  cyl(press,slate,0,107,10,27,15)
  cyl(press,ink,0,45,10,35,19)
  cyl(press,steel,0,57,10,29,10)
  decal(press,0,182,46.6,29,25,warning)
  cyl(press,ink,-51,119,55,29,33,'z')
  cyl(press,steel,-51,119,75,31,10,'z')
  decal(press,-51,119,80.5,56,56,faceDial())
  for(const s of sides) {
    const h = s>0?308:219
    cyl(press,ink,43,h,10,9,16,'x')
    cyl(press,tube,54,h,10,7,10,'x')
    pipe(press,tube,4.5,[[57,h,10],[81,h-1,12],[95+s*6,h-50,16],[104+s*5,107,70],[57+s*7,54,90],[41+s*8,8,93]])
    cyl(press,ink,41+s*8,6,93,8,12,'y',8)
  }
  // Front light curtain towers.
  for(const s of sides) {
    const x=s*553,z=327
    pad(x,z,143,118)
    box(bed,slate,x,9,z,71,18,74,5)
    box(bed,steel,x,51,z,26,82,26,2)
    box(bed,ink,x,241,z,33,330,41,6)
    box(bed,yellow,x,241,z,34,307,43,3)
    box(bed,black,x-s*17,241,z,5,298,21,2)
    box(bed,ink,x,103,z+22,18,32,2)
    cyl(bed,'#05e8a8',x,108,z+24,4,3,'z',12,4,'light')
    box(bed,ink,x,408,z,38,13,47,4)
    for(let i=0;i<10;i++) cyl(bed,shadow,x-s*20,120+i*27,z,4,1.8,'x',8)
    screw(bed,x+20,19,z+19,'y')
    screw(bed,x-20,19,z+19,'y')
  }
  // Feed cylinders, hoses, cable channel.
  box(bed,slate,0,32,-349,825,65,65,3)
  for(let i=0;i<49;i++) box(bed,shadow,-403+16.8*i,53,-316,9,26,3)
  for (let i=0; i<3; i++) {
    const x=215+40*i
    box(bed,ink,x,31,235,31,59,59,3)
    box(bed,steel,x,31,263,31,47,12,3)
    for(const y of [20,43]) cyl(bed,black,x,y,274,7,12,'z',8)
    pipe(bed,i===1?ink:tube,4,[[x,43,277],[x+8,47,309],[x+62,17,327+i*12],[407+i*10,11,290],[417+i*9,18,164],[386,38,76+i*25]])
  }
  box(bed,steel,365,33,52,62,66,185,5)
  for(let i=0;i<2;i++) {
    cyl(bed,slate,365,36,9+i*90,28,106,'x')
    cyl(bed,alum,374,36,9+i*90,26,68,'x')
    cyl(bed,black,422,36,9+i*90,19,16,'x')
    cyl(bed,steel,421,36,9+i*90,8,22,'x')
    rim(bed,ink,385,36,9+i*90,25,2,'x',24)
  }
  plate(bed,steel,-217,35,298,152,61,64)
  box(bed,shadow,33,15,176,143,30,44,4)
  box(bed,alum,33,30,176,142,7,45,3)
  for(const x of [-29,95]) screw(bed,x,34,173,'y',4)
  for(let i=0;i<4;i++) {
    const x=-265+32*i, outlet=x+250
    box(bed,ink,x,73,292,26,37,52,4)
    cyl(bed,tube,x,74,323,6,13,'z')
    cyl(bed,ink,outlet,17,199,9,11,'z',8)
    cyl(bed,steel,outlet,17,205,7,6,'z')
    pipe(bed,i%2?tube:ink,4,[[x,74,328],[x,70,350+i*5],[x+110,18,358+i*5],[x+245,11,307+i*8],[outlet,17,205]])
  }
}
