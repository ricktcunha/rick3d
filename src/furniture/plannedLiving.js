import { box, cylinder, plane, surface } from '../materials.js'
import { front } from '../front.js'
import { art, books, curtains, plant, rug, slats } from './decor.js'
import { cushion, feet, pillow, reflection, shade, sheet } from './parts.js'
import { part, tag } from './product.js'

function sofa(root,m,{w,d}) {
  const p=part(root,'sofa')
  feet(p,m.walnut,w-.21,d-.2,.135,.032)
  shade(p,m,0,0,2.4,1.4,.005)
  cushion(p,m.linen,0,.186,0,w,.302,d,.24)
  cushion(p,m.linen,0,.584,-.365,w,.682,.203,.31)
  for(const s of [-1,1]) {
    cushion(p,m.linen,s*.934,.47,0,.179,.478,d-.016,.32)
    cushion(p,m.cream,s*.42,.405,.09,.841,.201,.762,.28)
    cushion(p,m.linen,s*.42,.756,-.165,.837,.557,.249,.32).rotation.x=-.21
    const pad=tag(pillow(p,s===1?m.linen:m.taupe,m.linen,.457,.43,.179,true),'pads')
    pad.position.set(s*.624,.712,.052)
    pad.rotation.set(-.23,-s*.41,-s*.18)
  }
  const accent=tag(pillow(p,m.cream,m.linen,.403,.317,.167),'lumbar')
  accent.position.set(.303,.662,.064)
  accent.rotation.set(-.28,-.185,.174)
  // Manta dobrada sobre o assento com queda na frente.
  sheet(part(p,'throw'),m.taupe,45,42,(u,v)=>{
    const x=(u-.5)*.419-.506
    const drape=Math.max(0,.52-v)
    return [x+.022*Math.sin(5*v),.531+.011*Math.sin(33*u+v)-drape*.784,
      .498-Math.max(0,v-.52)*.842+.01*Math.sin(u*42+v*6),u,2*v]
  })
  const wall=part(root,'molding',0,0,-.482)
  for(const s of [-1,1]) {
    art(part(wall,'art'),m,s*.371,1.676,0,.661,.807,s<0?0:1)
    for(const a of [-1,1]) {
      box(wall,m.ivory,s*.594+a*.553,1.71,-.009,.027,1.559,.018,.005)
      box(wall,m.ivory,s*.594,1.71+a*.768,-.009,1.113,.027,.018,.005)
    }
  }
}
function rack(p,m,{w}) {
  // Deixe o interruptor da entrada livre à esquerda do painel.
  slats(p,m,.129,1.35,-.183,w-.258,2.665)
  box(p,m.ivory,.07,1.246,-.135,1.342,1.219,.042,.014)
  box(p,m.wood,0,.398,0,w,.32,.355,.008)
  for(let i=-1;i<=1;i++)box(p,m.matte,i*.57,.397,.179,.562,.297,.021,.006)
  tag(box(p,m.lights.sala,0,.23,.135,w-.104,.011,.017),'strip-sala')
  box(p,m.walnut,0,1.959,-.05,w,.035,.244)
  tag(box(p,m.lights.sala,0,1.936,.025,w-.07,.011,.02),'strip-sala')
  const collection=part(p,'rackBooks'),plants=part(p,'rackPlants')
  books(collection,m,-.579,1.977,-.022,6)
  plant(plants,m,.556,1.977,-.032,.47,m.clay)
  const tv=part(p,'tv',.07,1.16,-.064)
  box(tv,m.ink,0,0,0,1.235,.702,.052,.009)
  plane(tv,surface(0x08090b,{roughness:.095,metalness:.55,envMapIntensity:.4}),0,0,.027,1.21,.681)
  reflection(tv,3,0,.029,1.21,.681,.052)
  const picture=plane(tv,m.display,0,0,.028,1.21,.681)
  picture.name='tv-ligada'
  picture.visible=false
  tag(box(p,m.black,.07,.604,.067,.827,.081,.106,.018),'sound')
  tag(box(p,m.led,.434,.603,.121,.013,.003,.002),'sound')
  plant(plants,m,-.709,.558,.014,.405)
  for(let i=0;i<3;i++) box(collection,[m.matte,m.ivory,m.clay][i],.675,.576+i*.035,.045,.233,.034,.17,.003)
}
function side(p,m) {
  cylinder(p,m.walnut,0,.284,0,.072,.548,.143)
  cylinder(p,m.wood,0,.564,0,.19,.031)
  plant(part(p,'sidePlant'),m,0,.581,0,.768)
}
export function livingDecor(p,m) {
  curtains(part(p,'curtain-sala'),m,front.living.x,12.114,Math.PI,1.874)
  const wall=part(p,'gallery',.023,0,4.62)
  wall.rotation.y=Math.PI/2
  for(let i=-1;i<=1;i++) art(wall,m,i*.909,1.52,0,.572,.775,i+1)
  rug(part(p,'runner'),m,.502,4.957,.628,3.21,'#766e65')
}
export const livingModels={sofa,rack,side}
