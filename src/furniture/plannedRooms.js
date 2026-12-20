import * as T from 'three'
import { box, cylinder, group, plane, surface } from '../materials.js'
import { art, books, curtains, pendant, plant, rug, slats } from './decor.js'
import { cover, fan } from './bedroom.js'
import { chair, computer } from './studio.js'
import { cushion, feet, pillow, shade, sheet, tube } from './parts.js'
import { part, tag } from './product.js'

function bed(root,m,{w,d}) {
  const p=part(root,'bed')
  shade(p,m,0,0,w+.52,d+.57,.012)
  feet(p,m.walnut,w-.22,d-.25,.138)
  cushion(p,m.linen,0,.235,0,w,.237,d,.23)
  tag(cushion(p,m.cream,0,.432,0,w,.205,d,.21),'linen')
  cover(part(p,'cover'),{checked:m.cream},w,d)
  // Painel de parede inteira com cabeceira estofada em gomos.
  const panel=part(root,'panel')
  box(panel,m.graphite,0,1.354,-1.045,2.844,2.68,.018)
  box(panel,m.wood,0,.533,-1.009,2.842,1.066,.052)
  tag(box(panel,m.lights.quarto1,0,1.072,-.99,2.791,.015,.017),'strip-quarto1')
  const head=part(p,'head')
  for(let i=-4;i<=4;i++)cushion(head,m.linen,i*.183,.839,-.948,.185,.742,.123,.27)
  art(part(panel,'bedArt'),m,0,1.849,-1.017,1.255,.784)
  for(const s of [-1,1]) {
    const back=tag(pillow(p,m.cream,m.linen,.645,.478,.223),'pillow')
    back.position.set(s*.341,.742,-.703)
    back.rotation.set(-.65,.015*s,-.05*s)
    const front=tag(pillow(p,m.charcoal,m.charcoal,.531,.401,.173,true),'green')
    front.position.set(s*.297,.711,-.48)
    front.rotation.set(-.457,.095*s,.06*s)
  }
  const lumbar=tag(pillow(p,m.rust,m.linen,.54,.24,.147),'clay')
  lumbar.position.set(-.025,.669,-.298)
  lumbar.rotation.set(-.49,-.033,-.032)
  const throwPoint=(u,v)=>{
    const x=(u-.5)*1.929,drop=Math.max(0,Math.abs(x)-.708)
    const fold=.011*Math.sin(16*x+6*v)+.008*Math.cos(33*x-8*v)+.009*Math.sin(v*17)
    return [x-Math.sign(x)*drop*.92,.614+fold-drop,.274+.523*v+.018*Math.sin(7*x),u*2,v]
  }
  const blanket=part(p,'blanket')
  sheet(blanket,m.cloth,86,42,throwPoint)
  for(const v of [.04,.074,.926,.96])tube(blanket,m.linen,.003,...Array.from({length:42},(_,i)=>throwPoint(i/41,v).slice(0,3)))
}
function nightstand(p,m,{w,d,id}) {
  box(p,m.wood,0,.492,0,w,.188,d,.009)
  box(p,m.matte,0,.491,.195,w-.022,.157,.02,.006)
  box(p,m.gold,0,.502,.212,.104,.009,.017,.004)
  pendant(part(p,'pendant-quarto1'),m,0,1.324,.021,.118,'quarto1')
  if(id==='nightLeft') {
    const stand=part(p,'fan',0,.587,0)
    stand.scale.setScalar(.66)
    stand.rotation.y=.36
    fan(stand,{...m,black:m.ivory,ink:m.gold},{compact:true})
  }
  else for(let i=0;i<3;i++) tag(box(p,[m.cloth,m.ivory,m.walnut][i],0,.605+i*.036,0,.236,.035,.161,.004),'nightBooks')
}
function wardrobe(p,m,{w,d}) {
  box(p,m.walnut,0,1.347,-.034,w,2.684,d-.068)
  box(p,m.wood,0,.075,.219,w,.138,.085)
  for(let i=-1;i<=1;i++) {
    const x=i*w/3,z=d/2-(i?.054:.022)
    box(p,m.matte,x,1.158,z,w/3-.004,2.082,.039,.006)
    box(p,m.wood,x,2.45,.246,w/3-.006,.473,.052,.003)
    const handle=x+(i===-1?.303:-.303)
    box(p,m.walnut,handle,1.129,z+.022,.028,1.89,.01,.004)
    box(p,m.gold,handle,1.129,z+.03,.008,1.852,.012,.002)
  }
  for(const y of [.108,2.206])box(p,m.gold,0,y,.248,w,.013,.084)
}
function desk(root,m,{w,d}) {
  const p=part(root,'desk')
  box(p,m.wood,0,.74,0,w,.05,d,.007)
  slats(part(p,'slats'),m,0,1.31,-.318,w,1.091)
  for(const x of [-.826,.826]) {
    box(p,m.walnut,x,.384,-.019,.42,.662,.557)
    for(let j=0;j<3;j++) {
      box(p,m.matte,x,.167+j*.216,.27,.411,.211,.028,.003)
      box(p,m.gold,x,.229+j*.216,.291,.13,.011,.022,.003)
    }
  }
  computer(group(root,.175,0,0),m)
  const upper=part(p,'overhead'), collection=part(p,'deskBooks')
  box(upper,m.wood,0,1.718,-.186,w,.036,.294)
  tag(box(p,m.lights.quarto2,0,1.693,-.059,w-.06,.014,.025),'strip-quarto2')
  box(upper,m.walnut,0,2.386,-.155,w,.592,.324)
  for(let i=0;i<4;i++)box(upper,m.matte,(i-1.5)*w/4,2.386,.021,w/4-.007,.585,.029,.004)
  books(collection,m,-.853,1.738,-.166,8)
  plant(part(p,'deskPlant'),m,.739,1.738,-.177,.292)
  for(let i=0;i<3;i++)box(collection,m.graphite,-.16,1.759+i*.044,-.18,.292,.043,.194,.004)
}
function library(p,m,{w,d}) {
  const collection=part(p,'libraryBooks')
  box(p,m.wood,0,1.348,-.223,w,2.685,.032)
  for(const s of [-1,1]) {
    box(p,m.wood,s*(w/2-.011),1.348,0,.022,2.685,d)
    box(p,m.matte,s*.185,.487,.218,.362,.834,.026,.004)
    box(p,m.matte,s*.185,2.387,.218,.362,.581,.026,.004)
  }
  for(let i=0;i<=3;i++) {
    const y=.913+i*.39
    box(p,m.wood,0,y,0,w,.023,d)
    if(i===3) break
    books(collection,m,i===1?.021:-.277,y+.012,.048,i===1?7:6)
    if(i===1) plant(part(p,'libraryPlant'),m,-.192,y+.012,.057,.3,m.clay)
    else for(let j=0;j<3;j++)box(collection,[m.ivory,m.clay,m.charcoal][j],.18,y+.036+j*.049,.031,.238,.048,.166)
  }
}
function bench(p,m,{w,d}) {
  box(p,m.wood,0,.223,.014,w,.371,d-.042,.007)
  for(const s of [-1,1]) {
    box(p,m.matte,s*.421,.219,.265,.827,.31,.026,.004)
    box(p,m.gold,s*.421,.287,.285,.157,.012,.02,.003)
    const pad=tag(pillow(p,s===1?m.rust:m.charcoal,m.linen,.438,.409,.168),s===1?'benchClay':'benchGreen')
    pad.position.set(s*.594,.687,.024)
    pad.rotation.set(-.28,-.607*s,-.058*s)
  }
  tag(cushion(p,m.linen,0,.461,.033,w,.132,d-.047,.24),'upholstery')
}

function screen(p,m) {
  // Folha móvel recolhida atrás do fixo: entrada livre do lado esquerdo.
  const glass=surface(0x91babb,{transparent:true,opacity:.17,roughness:.14,metalness:.32,side:T.DoubleSide,depthWrite:false})
  for(const s of [-1,1])box(p,m.black,-.287+s*.579,.965,0,.026,1.991,.044)
  for(const y of [-.011,1.956])box(p,m.black,-.287,y,0,1.192,.045,.052)
  for(const s of [-1,1]) {
    const x=s*.016,z=s*.012
    plane(p,glass,x,.967,z,.564,1.946)
    for(const a of [-1,1]) box(p,m.chrome,x+a*.28,.967,z,.008,1.936,.009)
  }
  tube(p,m.black,.011,[-.239,.93,.01],[-.239,.949,.067],[-.239,1.164,.067],[-.239,1.189,.01])
}
function vanity(p,m,{w,d}) {
  box(p,m.walnut,0,.438,.005,w,.473,d-.019,.007)
  for(const y of [.329,.552]) {
    box(p,m.matte,0,y,.209,w-.008,.213,.022,.004)
    box(p,m.gold,0,y+.049,.227,.174,.012,.017,.003)
  }
  box(p,m.wood,0,1.61,-.204,.581,1.02,.018)
  for(const x of [-.223,.223])tag(box(p,m.lights.banheiro,x,1.602,-.163,.014,.644,.028),'strip-banheiro')
  box(p,m.wood,0,1.281,-.127,.564,.024,.159)
  plant(part(p,'bathPlant'),m,.154,1.293,-.115,.177,m.ivory)
}
export function roomDecor(p,m) {
  curtains(part(p,'curtain-quarto1'),m,4.084,1.56,-Math.PI/2,1.936)
  curtains(part(p,'curtain-quarto2'),m,4.087,5.04,-Math.PI/2,1.65,.534)
}
export const roomModels={bed,nightLeft:nightstand,nightRight:nightstand,wardrobe,desk,chair,library,bench,screen,vanity,
  rug:(p,m,{w,d})=>rug(p,m,0,0,w,d,'#a6937a')}
