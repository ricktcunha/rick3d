import * as T from 'three'
import { box, canvasMap, cylinder, group, mesh, plane, surface } from '../materials.js'
import { counter, sink } from '../plan.js'
import { cushion, disk, feet, oval, reflection, ring, shade, sheet, tube } from './parts.js'

function rim(p,mat,x,y,z,r,t=.002) {
  ring(p,mat,x,y,z,r,t).rotation.x=Math.PI/2
}
function label(p,text,x,y,z,w,h,color='#444',segments=1) {
  const map=canvasMap(c=>{
    c.fillStyle=color
    c.font='bold 168px Arial'
    c.textAlign='center'
    c.fillText(text,128,188,248)
  })
  map.anisotropy=8
  return mesh(p,new T.PlaneGeometry(w,h,segments),surface(0xffffff,{map,alphaTest:.44}),x,y,z)
}
function jar(p,m,x,y,z,body,h=.128,r=.036,lid=m.black) {
  cylinder(p,body,x,y+h*.49,z,r,h*.98)
  cylinder(p,lid,x,y+h,z,r+.001,.016)
  cylinder(p,m.enamel,x,y+h*.5,z,r+.0007,h*.27)
}
export function fridge(p,m,{w,d},brand='Panasonic') {
  feet(p,m.black,w-.16,d-.273,.065)
  box(p,m.graphite,0,.043,-.035,w-.099,.045,d-.16,.014)
  shade(p,m,0,0,1.06,.99)
  box(p,m.enamel,0,.908,-.31,w,1.706,.08,.018)
  for(const s of [-1,1]) box(p,m.enamel,s*(w/2-.023),.908,-.037,.046,1.706,.55,.01)
  for(const y of [.086,1.21,1.73]) box(p,m.enamel,0,y,-.037,w-.068,.062,.55,.008)
  const liner=surface(0xd6e4eb,{emissive:0xcde9ff,emissiveIntensity:.65})
  box(p,liner,0,.91,-.262,w-.09,1.61,.021)
  const led=new T.MeshBasicMaterial({color:0xe0f7ff})
  led.color.multiplyScalar(3)
  for(const y of [1.166,1.69]) box(p,led,0,y,.094,.32,.022,.038,.006)
  for(const y of [.36,.63,.89,1.45]) {
    box(p,liner,0,y,-.063,w-.095,.012,.37)
    box(p,m.alu,0,y,.127,w-.095,.023,.014,.004)
  }
  box(p,liner,0,.207,-.049,w-.112,.164,.392,.014)
  box(p,m.alu,0,.282,.151,.25,.014,.012,.005)
  for(let i=0;i<5;i++) {
    const x=(i-2)*.102
    oval(p,i%2?m.red:m.green,x,.322,.071,.091,.087,.091)
    jar(p,m,x,.368,.028,[m.gold,m.leather,m.red,m.honey,m.green][i],.128+.03*(i%3),.043)
  }
  for(let i=0;i<3;i++) {
    const x=-.21+i*.095
    const bottle=group(p,x,0,.033)
    bottle.name=`suco-${i}`
    cylinder(bottle,i===1?m.green:m.gold,0,.991,0,.039,.188)
    cylinder(bottle,m.enamel,0,1.101,0,.019,.032,.039)
    cylinder(bottle,m.blue,0,1.125,0,.022,.017)
    cylinder(bottle,m.enamel,0,.99,0,.04,.061)
    box(p,liner,.127,.678+i*.072,.002,.224,.062,.191,.013)
    box(p,m.blue,.127,.71+i*.072,.002,.232,.013,.201,.005)
    box(p,i===1?m.blue:m.enamel,(i-1)*.182,1.327,.015,.161,.157,.19,.014)
    box(p,i===1?m.enamel:m.red,(i-1)*.182,1.327,.111,.13,.042,.005)
  }
  const hinge=group(p,w/2-.013,0,.269)
  hinge.name='dobradiça-geladeira'
  const door=group(hinge,-hinge.position.x,0,-hinge.position.z)
  for(const [y,h] of [[.628,1.143],[1.499,.56]]) {
    box(door,m.rubber,0,y,.239,w-.034,h-.016,.009,.004)
    box(door,m.enamel,0,y,.267,w-.006,h,.051,.017)
    sheet(door,m.enamel,36,18,(u,v)=>{
      const a=2*u-1,b=2*v-1
      return [a*(w/2-.012),y+b*(h/2-.009),.292+.015*(1-a*a)*(1-b**16)]
    })
    const a=y<1?.41:1.237, b=y<1?1.177:1.747
    tube(door,m.rubber,.019,[-.304,a,.299],[-.294,a+.049,.329],[-.294,b-.049,.329],[-.304,b,.299])
    tube(door,m.steel,.009,[-.296,a,.301],[-.289,a+.047,.346],[-.289,b-.047,.346],[-.296,b,.301])
  }
  box(door,m.steel,0,1.209,.271,w-.027,.012,.054,.005)
  for(const y of [.22,.68,1.27]) {
    box(door,m.enamel,0,y,.194,.51,.018,.087,.005)
    box(door,liner,0,y+.044,.154,.51,.082,.012,.005)
    for(let i=-2;i<=2;i++) jar(door,m,.089*i,y+.01,.196,i%2?m.green:m.gold,.143)
  }
  box(door,m.alu,0,1.348,.31,.113,.245,.013,.006)
  box(door,m.enamel,0,1.349,.317,.106,.234,.003,.001)
  for(let i=0;i<4;i++)box(door,m.steel,0,1.382-.014*i,.319,.033,.003,.002)
  ring(door,m.steel,0,1.309,.32,.008,.001)
  label(door,brand,0,1.615,.308,.117,.028)
  if(brand!=='Panasonic')return
  for(const [x,y,h,mat] of [[-.138,1.379,.047,m.green],[.149,1.539,.099,m.leather],[.206,1.453,.077,m.honey]]) {
    const magnet=group(door,x,y,.31-.015*(x/.328)**2)
    magnet.rotation.set(0,.28*x,-.38*x)
    box(magnet,m.enamel,0,0,0,.049,h,.007,.003)
    box(magnet,mat,0,h*.155,.004,.044,h*.56,.003)
    disk(magnet,m.hat,0,h*.155,.006,.009,.003)
    for(const s of [-1,1])oval(magnet,m.green,.011*s,h*.1,.008,.014,.008,.005).rotation.z=.42*s
    if(h>.05)for(let j=0;j<3;j++)box(magnet,m.steel,0,-h*.23-j*.005,.004,.033,.001,.001)
  }
}
export function airFryer(p,m) {
  const g=group(p,-.363,0,-.061)
  shade(g,m,0,0,.46,.436)
  const black=surface(0x101014,{roughness:.17,metalness:.22,envMapIntensity:1.3})
  const profile=[[0,.009],[.108,.009],[.121,.012],[.131,.024],[.149,.133],[.15,.146],
    [.146,.15],[.152,.154],[.151,.211],[.144,.257],[.129,.306],[.105,.341],[.084,.354],[0,.361]]
  mesh(g,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),64),black,0,0,-.012).scale.z=1.12
  rim(g,m.black,0,.348,-.012,.095,.002)
  box(g,m.ink,0,.137,.169,.041,.045,.089,.012)
  box(g,m.ink,0,.092,.207,.046,.134,.042,.019)
  box(g,m.alu,0,.148,.208,.043,.018,.04,.008)
  box(g,m.iron,0,.092,.228,.016,.097,.004,.002)
  for(const [y,z] of [[.237,.155],[.315,.126]]) {
    const dial=group(g,0,y,z)
    dial.rotation.x=y>.30?-.66:-.18
    disk(dial,m.chrome,0,0,0,.034,.026)
    disk(dial,m.black,0,0,.014,.029,.01)
    box(dial,m.enamel,0,.019,.02,.003,.015,.002)
    for(let i=-10;i<=10;i++)box(dial,m.alu,.04*Math.sin(i*.23),.04*Math.cos(i*.23),.001,.001,i%5?.003:.006,.002).rotation.z=-i*.23
  }
}
function juicer(p,m) {
  const g=group(p,-.047,0,-.029)
  shade(g,m,0,0,.34,.33)
  cylinder(g,m.black,0,.024,0,.105,.048)
  cylinder(g,m.steel,0,.111,0,.096,.135,.104)
  cylinder(g,m.ink,0,.186,0,.11,.029)
  rim(g,m.black,0,.205,0,.106,.007)
  cylinder(g,m.black,0,.199,0,.098,.012)
  for(let i=0;i<25;i++) {
    const bar=group(g)
    bar.rotation.y=i*Math.PI*2/25
    box(bar,m.iron,0,.206,.074,.006,.004,.038)
  }
  cylinder(g,m.ink,0,.239,0,.017,.066,.048)
  oval(g,m.ink,0,.271,0,.035,.027,.035)
  for(let i=0;i<9;i++) {
    const fin=group(g)
    fin.rotation.y=i*Math.PI*2/9
    box(fin,m.black,0,.237,.032,.008,.074,.012,.004).rotation.x=-.418
  }
  box(g,m.black,0,.152,.111,.042,.02,.058,.004)
  for(let i=0;i<3;i++)box(g,m.rubber,0,.091+i*.012,.102,.07,.004,.004)
  cylinder(g,m.ink,0,.011,.218,.069,.022)
  box(g,m.black,0,.012,.135,.076,.022,.129,.009)
  rim(g,m.black,0,.027,.218,.033,.01)
  box(g,m.enamel,.048,.113,.091,.032,.048,.003).rotation.y=.5
  box(g,m.red,.05,.127,.093,.029,.006,.003).rotation.y=.5
  rim(g,m.chrome,0,.173,0,.097)
}
export function kettle(p,m) {
  const g=group(p,.61,0,-.119)
  shade(g,m,0,0,.264,.286)
  cylinder(g,m.black,0,.018,0,.091,.036)
  cylinder(g,m.steel,0,.133,0,.067,.216,.088)
  cylinder(g,m.ink,0,.246,0,.069,.017)
  cylinder(g,m.ink,0,.26,0,.027,.023)
  tube(g,m.black,.013,[.064,.223,0],[.113,.208,0],[.12,.134,0],[.08,.06,0])
  cylinder(g,m.steel,-.071,.205,0,.028,.073,.02).rotation.z=.63
  for(let i=-2;i<=2;i++)for(let j=0;j<2;j++)
    disk(g,m.iron,.011*i,.201+j*.013,.071-i*i*.0008,.003,.003)
}
function hanging(p,m) {
  const g=group(p,-.426,.721,-.311)
  box(g,m.iron,0,.147,0,.543,.119,.054,.008)
  for(let i=-4;i<=4;i++)disk(g,m.chrome,i*.053,.151,.028,.004,.005)
  for(const [i,x] of [-.11,.008,.153].entries()) {
    tube(g,m.iron,.005,[x,.117,.013],[x,.074,.015],[x,.071,.044],[x,.092,.046])
    box(g,i?m.black:m.red,x,.01,.047,.021,.155,.019,.007)
    if(i===1) {
      box(g,m.black,x,-.086,.047,.077,.096,.011,.004)
      for(const j of [-1,0,1]) box(g,m.slate,x+j*.019,-.087,.053,.008,.069,.002)
    } else if(i===2) {
      box(g,m.steel,x,-.115,.048,.041,.147,.008)
      for(let j=0;j<12;j++)for(const s of [-1,1])disk(g,m.iron,x+.009*s,-.051-j*.011,.053,.003,.002)
    } else ring(g,m.red,x,-.066,.041,.022,.005)
  }
  box(g,m.iron,-.045,-.317,.067,.414,.009,.117)
  for(const y of [-.295,-.257]) {
    box(g,m.iron,-.045,y,.125,.414,.004,.004)
    for(const x of [-.25,.16])box(g,m.iron,x,y,.067,.004,.004,.117)
  }
  for(const x of [-.25,-.114,.023,.16])box(g,m.iron,x,-.285,.125,.004,.064,.004)
  for(let i=0;i<5;i++)jar(g,m,-.204+i*.076,-.312,.074,[m.green,m.honey,m.leather,m.gold,m.walnut][i])
}
function cutter(p,m) {
  const g=group(p,.392,0,-.086)
  shade(g,m,0,0,.24,.399)
  const plastic=surface(0xacbfba,{roughness:.1,metalness:.21,transparent:true,opacity:.31,depthWrite:false})
  const edge=surface(0xbac3c6,{roughness:.15,metalness:.32,transparent:true,opacity:.68})
  const lid=surface(0x434751,{roughness:.32})
  box(g,plastic,0,.045,0,.151,.084,.278,.009)
  for(const s of [-1,1]) {
    for(const t of [-1,1])box(g,edge,.073*s,.046,t*.135,.005,.082,.006,.002)
    for(const y of [.006,.083]) {
      box(g,edge,.073*s,y,0,.005,.008,.272,.002)
      box(g,edge,0,y,.135*s,.149,.008,.006,.003)
    }
    box(g,lid,s*.071,.097,0,.018,.024,.293,.006)
  }
  box(g,lid,0,.097,.137,.157,.024,.02,.006)
  box(g,lid,0,.102,-.045,.147,.026,.212,.009)
  cylinder(g,m.iron,0,.12,-.137,.013,.166).rotation.z=Math.PI/2
  box(g,lid,0,.132,-.035,.158,.037,.216,.012)
  box(g,surface(0xbbd539),0,.151,-.024,.124,.004,.061,.002)
  for(let j=-3;j<=3;j++)for(let k=-1;k<=1;k++)box(g,m.black,j*.016,.154,-.024+k*.015,.007,.002,.006)
}
function fruit(p,m,x,z,color,stretch) {
  const peel=m.peel??=canvasMap((c,n)=>{
    c.fillStyle='#ccc';c.fillRect(0,0,n,n)
    let seed=3004
    const sample=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
    for(let i=1;i<11000;i++) {
      c.fillStyle=i%3?'#fff':'#999'
      c.fillRect(sample()*n,sample()*n,1.6,1.6)
    }
  })
  const skin=surface(color,{map:peel,bumpMap:peel,bumpScale:.0004,roughness:.54})
  shade(p,m,x,z,.117,.119)
  oval(p,skin,x,.039,z,.076,.077,.078*stretch).rotation.y=.57
  cylinder(p,m.walnut,x,.077,z,.004,.007)
  oval(p,m.green,x+.006,.078,z,.016,.004,.009).rotation.z=.28
}
export function table(p,m,{w,d},empty=false) {
  shade(p,m,0,0,w*1.31,.866)
  for(const s of [-1,1])for(const t of [-1,1])box(p,m.honey,s*(w/2-.043),.394,t*(d/2-.045),.048,.788,.048,.004)
  box(p,m.cross,0,.765,0,w-.054,.07,d-.046,.003)
  box(p,m.pine,0,.808,0,w,.034,d,.008)
  if(empty)return
  const top=group(p,0,.825,0)
  airFryer(top,m)
  juicer(top,m)
  kettle(top,m)
  hanging(top,m)
  for(const [i,color] of [m.red,surface(0x72398f),m.green].entries()) {
    const x=-.679+i*.044
    const z=-.204+i*.082
    cylinder(top,color,x,.118,z,.042,.236)
    cylinder(top,m.alu,x,.236,z,.043,.007)
    oval(top,m.enamel,x,.177,z+.04,.058,.045,.005)
    label(top,'Pringles',x,.141,z+.043,.057,.024,'#fff2c3')
  }
  jar(top,m,-.593,0,.136,m.gold,.127,.064,m.enamel)
  // Base do liquidificador, cortador de legumes e tábua.
  cylinder(top,m.ink,.185,.074,-.077,.068,.148,.113)
  shade(top,m,.185,-.077,.313,.323)
  rim(top,m.black,.185,.013,-.077,.109,.006)
  cylinder(top,m.alu,.185,.156,-.077,.026,.019)
  for(let i=0;i<6;i++) {
    const cog=group(top,.185,.168,-.077)
    cog.rotation.y=i*Math.PI/3
    box(cog,m.alu,0,0,.017,.007,.011,.016,.002)
  }
  disk(top,m.rubber,.185,.076,.016,.033,.022)
  ring(top,m.steel,.185,.076,.028,.028,.002)
  cutter(top,m)
  box(top,m.alu,.519,.007,.166,.373,.014,.204,.006)
  box(top,m.iron,.657,.014,.166,.018,.002,.087,.001)
  fruit(top,m,.155,.127,0xa6bf32,1.19)
  fruit(top,m,.248,.19,0xfbac31,1.04)
  box(top,m.enamel,.091,.446,-.307,.079,.118,.013)
  tube(top,m.ink,.004,[.09,.444,-.291],[.086,.386,-.209],[.009,.098,-.237],[-.037,.034,-.148])
}
function pan(p,m,y,covered) {
  const profile=[[0,0],[.095,0],[.111,.007],[.13,.052],[.125,.052],[.106,.011],[.095,.007],[0,.007]]
  mesh(p,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),48),m.black,0,y,0)
  if(!covered)mesh(p,new T.LatheGeometry(profile.slice(4).map(([r,h])=>new T.Vector2(r,h+.0008)),48),m.steel,0,y,0)
  rim(p,m.chrome,0,y+.052,0,.128)
  box(p,covered?m.honey:m.ink,0,y+.05,.199,.041,.028,.17,.012).rotation.x=-.13
  if(covered) {
    const glass=surface(0x9aadb0,{transparent:true,opacity:.47,roughness:.1})
    const lid=mesh(p,new T.SphereGeometry(1,40,12,0,2*Math.PI,0,Math.PI/2),glass,0,y+.051,0)
    lid.scale.set(.127,.041,.127)
    cylinder(p,m.black,0,y+.103,0,.032,.031)
    cylinder(p,m.ink,0,y+.075,.253,.009,.003)
  }
}
export function cart(p,m,{w,d}) {
  shade(p,m,0,0,.58,.71)
  for(const x of [-.163,.163])for(const z of [-.195,.195])cylinder(p,m.enamel,x,.392,z,.012,.784)
  for(const y of [.073,.326,.579]) {
    for(let i=-4;i<=4;i++)box(p,m.alu,i*.036,y,0,.006,.007,.396)
    for(const z of [-.19,.19])for(const dy of [0,.068])box(p,m.enamel,0,y+dy,z,.329,.009,.009)
    cushion(p,y===.326?m.slate:m.cream,0,y+.055,.01,.291,.103,.348,.36)
  }
  box(p,m.enamel,0,.794,0,w,.026,d,.006)
  box(p,m.black,0,.839,0,.306,.062,.409,.016)
  box(p,m.ink,0,.874,0,.311,.012,.413,.005)
  rim(p,m.rubber,0,.881,-.036,.128)
  for(let i=-3;i<=3;i++)rim(p,m.alu,i*.036,.881,.165,.01,.0009)
  tube(p,m.black,.004,[.144,.836,-.117],[.167,.742,-.132],[.184,.219,-.165],[.219,.077,-.09],[.222,.226,.093],[.212,.79,.159],[.3,.846,.221])
  pan(group(p,0,0,-.052),m,.882,true)
}
export function cleaning(p,m) {
  for(const [x,mat] of [[-.075,m.fireRed],[.083,surface(0x087f86)]]) {
    cylinder(p,mat,x,.661,x,.012,1.31)
    box(p,mat,x,.048,x,.314,.039,.032)
    box(p,m.rubber,x,.018,x,.314,.031,.015)
  }
  // Porta-temperos estreito junto ao peitoril, acima dos cabos.
  box(p,m.iron,-.384,1.136,-.064,.456,.015,.107,.003)
  for(const [i,color] of [m.honey,m.leather,m.ink,m.enamel,m.gold].entries())
    jar(p,m,-.543+i*.08,1.144,-.066,color,.119,.032,i>2?m.red:m.black)
}
function burner(p,m,r) {
  cylinder(p,m.steel,0,.009,0,.074,.018,.092)
  cylinder(p,m.chrome,0,.021,0,r,.015,r+.005)
  cylinder(p,m.ink,0,.032,0,r+.002,.009)
  rim(p,m.iron,0,.037,0,r-.007,.0015)
  // Trempe de arame esmaltado com quatro apoios elevados.
  for(let i=0;i<4;i++) {
    const side=group(p)
    side.rotation.y=i*Math.PI/2
    tube(side,m.ink,.0034,[-.08,.005,.108],[.078,.005,.108],[.098,.005,.103],[.106,.005,.094],[.108,.005,.08])
    tube(side,m.ink,.0034,[-.019,.005,.108],[-.019,.045,.108],[-.016,.052,.095],
      [0,.052,.054],[.016,.052,.095],[.019,.045,.108],[.019,.005,.108])
  }
}
export function oven(p,m,w) {
  box(p,m.steel,0,.137,.257,w-.006,.15,.037,.008)
  box(p,m.ink,0,.225,.264,w-.024,.024,.029)
  box(p,m.black,0,.475,.243,w-.028,.478,.036,.006)
  for(const s of [-1,1])box(p,m.steel,s*(w/2-.01),.469,.257,.019,.476,.036,.006)
  // Vidro fumê, moldura preta e grades visíveis por trás da porta.
  for(const y of [.294,.628])box(p,m.ink,0,y,.27,w-.042,.104,.019)
  for(const s of [-1,1])box(p,m.ink,s*.212,.46,.27,.054,.238,.019)
  for(const y of [.382,.492]) {
    box(p,m.steel,0,y,.272,.368,.004,.004)
    for(let j=-6;j<=6;j++)box(p,m.steel,j*.026,y,.266,.002,.002,.014)
  }
  const glass=surface(0x171b20,{roughness:.1,metalness:.4,transparent:true,opacity:.77})
  plane(p,glass,0,.461,.281,w-.043,.434)
  reflection(p,4,.461,.282,w-.043,.434,.085)
  // Puxador arqueado de ponta a ponta, com a marca na extremidade esquerda.
  const length=w-.046
  const handle=mesh(p,new T.BoxGeometry(length,.05,.012,36,1,1),m.alu,0,.672,.285)
  const badge=label(p,'BRASTEMP',-.148,.672,.292,.096,.019,'#25272b',12)
  for(const part of [handle,badge]) {
    const pos=part.geometry.attributes.position
    for(let i=0;i<pos.count;i++) {
      const x=part.position.x+pos.getX(i)
      pos.setZ(i,pos.getZ(i)+.024*(1-(2*x/length)**2))
    }
    part.geometry.computeVertexNormals()
  }
}
export function cooker(p,m,{w,d}) {
  feet(p,m.rubber,w-.09,d-.115,.068,.039)
  shade(p,m,0,0,.8,.9)
  box(p,m.iron,0,.44,-.037,w-.008,.756,d-.095,.012)
  box(p,m.steel,0,.757,.219,w,.103,.116,.012)
  disk(p,m.black,-.127,.755,.28,.013,.012)
  oven(p,m,w)
  box(p,m.steel,0,.822,-.054,w,.048,.493,.01)
  const controls=group(p,0,.816,.232)
  controls.rotation.x=.395
  box(controls,m.steel,0,0,0,w,.027,.104,.008)
  for(let i=-2;i<=2;i++) {
    const x=i*.091
    cylinder(controls,i===0?m.chrome:m.rubber,x,.016,0,.026,.006)
    cylinder(controls,m.ink,x,.029,0,.021,.022,.024)
    box(controls,m.black,x,.044,0,.019,.023,.045,.008)
    box(controls,m.alu,x,.056,-.014,.002,.001,.008)
  }
  for(const s of [-1,1]) {
    box(p,m.black,s*.224,.877,-.281,.022,.084,.028,.005)
    box(p,m.iron,s*.247,1.081,-.292,.004,.448,.005)
    for(const z of [-.167,.066])burner(group(p,s*.123,.846,z),m,z>0&&s<0?.052:.039)
  }
  plane(p,m.glass,0,1.081,-.292,.49,.448)
  box(p,m.steel,0,1.305,-.292,.496,.004,.005)
  const skillet=group(p,-.123,0,.066)
  skillet.rotation.y=-1.06
  pan(skillet,m,.901,false)
}
export function sinkTools(p,m) {
  const g=group(p,sink.x,counter.top-.019,sink.z)
  box(g,m.rubber,0,.009,-.392,.388,.018,.256,.007)
  for(let i=0;i<5;i++) {
    const z=-.486+i*.048
    tube(g,m.black,.005,[-.146,.023,z],[-.13,.118,z],[.13,.118,z],[.146,.023,z])
    if(i<4) disk(g,m.enamel,0,.134,z+.024,.112,.014)
  }
  jar(g,m,.152,0,.465,m.green,.168)
  box(g,m.rubber,.054,.016,.442,.098,.032,.137,.013)
  box(g,m.honey,.054,.038,.442,.084,.021,.119,.009)
  cylinder(g,m.enamel,-.093,.114,.451,.078,.228,.064)
  tube(g,m.enamel,.009,[-.095,.197,.521],[-.095,.164,.56],[-.095,.056,.515])
  for(const [y,h,depth] of [[.475,.717,.469],[1.934,.746,.315]]) {
    const face=6.237-depth
    box(p,m.enamel,face+depth/2,y,sink.z,depth,h,1.167,.004)
    for(const s of [-1,1]) {
      box(p,m.enamel,face-.011,y,sink.z+.293*s,.021,h-.008,.581,.004)
      const z=sink.z+.051*s
      tube(p,m.chrome,.007,[face-.018,y-.092,z],[face-.05,y-.082,z],[face-.05,y+.082,z],[face-.018,y+.092,z])
    }
  }
  for(let i=0;i<8;i++)box(p,i%2?m.slate:m.rubber,5.128,.005,7.416+i*.106,.595,.009,.105)
}
