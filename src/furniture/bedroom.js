import * as T from 'three'
import { box, cylinder, group, plane, surface } from '../materials.js'
import { cushion, disk, feet, oval, pillow, ring, shade, sheet, tube } from './parts.js'

// Um só tecido em coordenadas de comprimento: o quadriculado continua nas
// quedas da colcha e as pontas se abrem ligeiramente abaixo do colchão.
export function cover(p,m,w,d) {
  sheet(p,m.checked,120,150,(s,t)=>{
    const u=(s-.5)*(w+.74),v=(.5-t)*(d+.434)+.16
    const a=Math.abs(u)-w/2,b=Math.abs(v)-d/2
    const side=Math.max(0,a),end=Math.max(0,b)
    const corner=Math.min(side,end)
    const drop=Math.hypot(side,end)
    const fold=Math.sin(26*u+14*v)+.53*Math.sin(46*v-39*u)
    const pleat=Math.sin((side-end)*27+.6*u)
    const bulge=.023+drop*(.024+.025*fold)
    const bend=(x,r,dir)=>r<=0?x:Math.sign(x)*(Math.abs(x)-r+bulge*(1-Math.exp(-r/.025))+
      corner*(.078+dir*.06*pleat))
    const y=.562-drop+.005*fold+.006*Math.sin(19*u+3*v)-.009*Math.cos(6*v)+
      drop*(.04+.054*Math.sin(7*u-9*v))+.016*corner*pleat
    return [bend(u,a,1),y,bend(v,b,-1),u/.777,v/.777]
  })
}
function blanket(p,m) {
  // Faixa dobrada de volta sobre si, com a dobra arredondada na beirada.
  const cloth=(u,v)=>{
    const x=(u-.5)*.958+.026
    const a=Math.min(1,Math.max(0,(v-.46)/.08))*Math.PI
    const z=.768-.86*Math.min(v,1-v)+.024*Math.cos(9*x)-.017*Math.sin(a)-.046*v
    const ripple=.009*Math.sin(23*x+4*z)+.006*Math.sin(49*x-13*z)+.004*Math.cos(61*z+12*x)
    const edge=Math.max(0,x-.419)
    return [Math.min(x,.443)+.012*Math.sin(z*8)+.009*Math.cos(a)+edge*.39,
      .601+ripple-.018*Math.cos(a)+.034*Math.exp(-((x+.17)**2)/.014)*v-edge*.51,z]
  }
  sheet(p,m.dark,84,72,cloth)
  for(const v of [0,1]) tube(p,m.cloth,.004,...Array.from({length:33},(_,i)=>cloth(i/32,v)))
}
export function bed(p,m,{w,d}) {
  feet(p,m.black,w-.183,d-.21,.122,.034)
  shade(p,m,0,0,1.46,2.67)
  box(p,m.dark,0,.234,0,w-.036,.228,d-.04,.037)
  box(p,m.cream,0,.437,0,w-.041,.19,d-.048,.061)
  cover(p,m,w-.036,d-.04)
  const back=pillow(p,m.checked,m.cloth,.797,.46,.209)
  back.position.set(0,.701,-.775)
  back.rotation.set(-.77,.02,.038)
  const front=pillow(p,m.dark,m.cloth,.69,.389,.19)
  front.position.set(.014,.69,-.508)
  front.rotation.set(-.84,-.048,-.028)
  blanket(p,m)
  // Par de chinelos junto à cama.
  for(const z of [-.105,.006]) {
    const g=group(p,.364,0,z+.711)
    oval(g,m.black,0,.015,0,.26,.025,.092)
    tube(g,m.cloth,.013,[.013,.026,-.041],[-.071,.053,0],[.013,.026,.041])
  }
}

export function wardrobe(p,m,{w,d}) {
  shade(p,m,0,0,1.63,.98)
  box(p,m.walnut,0,.053,0,w-.054,.106,d-.045)
  box(p,m.panel,0,1.061,-.019,w,1.985,d-.038,.005)
  box(p,m.black,0,1.047,.222,w-.041,1.926,.021)
  for(let i=0;i<3;i++) {
    const x=(i-1)*.357
    const dark=i===2
    box(p,dark?m.graphite:m.panel,x,dark?1.057:1.322,.242,.351,dark?1.905:1.374,.026,.003)
    const hx=x+(i===0?.135:-.135),hy=dark?1.01:1.263
    for(const s of [-1,1])box(p,m.walnut,hx,hy+s*.121,.268,.022,.032,.029,.002)
    box(p,m.panel,hx,hy,.291,.031,.304,.022,.004)
    box(p,m.cross,-.178,.19+i*.178,.243,.707,.163,.027,.003)
    box(p,m.walnut,-.178,.26+i*.178,.254,.668,.009,.008,.003)
  }
  box(p,m.cross,0,2.05,0,w+.007,.057,d,.003)
  box(p,m.cross,0,.062,.241,w-.013,.078,.024,.002)
  box(p,m.enamel,-.368,2.134,0,.305,.108,.332,.003)
  for(const y of [2.14,2.23]) cushion(p,m.dark,.142,y,-.01,.606,.129,.414,.32)
}
function basket(p,m) {
  const g=group(p,.161,.796,.021)
  box(g,m.honey,0,.012,0,.357,.022,.293)
  for(let side=0;side<4;side++) {
    const wall=group(g)
    wall.rotation.y=side*Math.PI/2
    const len=side%2?.292:.364,z=side%2?.182:.146,n=side%2?9:11
    for(let i=0;i<5;i++)sheet(wall,m.hat,n*6,2,(u,v)=>[
      (u-.5)*len,.012+i*.017+v*.016,z+.006*Math.sin(Math.PI*(u*n+i))])
    for(let i=0;i<n;i++)box(wall,m.honey,len*((i+.5)/n-.5),.057,z,.017,.087,.005,.002)
    box(wall,m.honey,0,.1,z,len+.008,.011,.013,.004)
  }
  for(const [x,z,h,body,lid] of [[-.099,-.045,.161,m.blue,m.red],[-.018,-.062,.158,m.dark,m.enamel],
    [-.114,.043,.092,m.cream,m.enamel],[.054,.02,.114,m.slate,m.gold]]) {
    cylinder(g,body,x,.022+h/2,z,.025,h)
    cylinder(g,lid,x,.029+h,z,.023,.02)
    cylinder(g,m.enamel,x,.023+.56*h,z,.0254,h*.24)
    cylinder(g,body,x,.021+.56*h,z,.0259,h*.032)
  }
  box(g,m.leather,.112,.091,-.065,.057,.151,.087,.005)
  box(g,m.cream,.112,.091,-.018,.052,.106,.005)
}
function helmet(p,m,raised) {
  const enamel=surface(raised?0x191a1e:0x101014,{metalness:.18,roughness:raised?.16:.38,side:T.DoubleSide})
  // Perfil do casco de baixo para cima: altura, raio lateral, profundidade e avanço do queixo.
  const profile=[[0,.105,.121,.012],[.022,.121,.144,.018],[.076,.139,.16,.012],
    [.104,.14,.161,.008],[.16,.142,.161,0],[.207,.134,.149,-.006],
    [.235,.124,.142,-.01],[.269,.093,.111,-.01],[.291,.051,.065,-.01],[.301,0,0,-.01]]
  const path=new T.CatmullRomCurve3(profile.map(([y,r,d])=>new T.Vector3(r,y,d)))
  function shell(a,k) {
    const t=k/(profile.length-1),{x,y,z}=path.getPoint(t)
    const front=Math.max(0,Math.cos(a))**5
    return [Math.sin(a)*x,y-.019*front*Math.exp(-((k-3)**2)),Math.cos(a)*z+
      T.MathUtils.lerp(profile[Math.floor(k)][3],profile[Math.ceil(k)][3],k%1)+.023*front*Math.exp(-((k-2)**2))]
  }
  const gap=1.16
  for(const [lo,hi,start,end] of [[0,3,-Math.PI,Math.PI],[3,5,gap,Math.PI*2-gap],[5,9,-Math.PI,Math.PI]])
    sheet(p,enamel,64,16,(u,v)=>shell(start+(end-start)*u,lo+(hi-lo)*v))
  for(const k of [3,5])tube(p,m.rubber,.006,...Array.from({length:25},(_,i)=>shell((i/12-1)*gap,k)))
  for(const s of [-1,1]) {
    tube(p,m.dark,.012,shell(s*gap,3),shell(s*gap,4),shell(s*gap,5))
    oval(p,m.dark,s*.088,.125,.006,.064,.134,.162)
    for(const [r,mat] of [[.023,m.rubber],[.012,m.steel],[.006,m.black]])
      cylinder(p,mat,s*(.156-r*.4),.163,.021,r,.008).rotation.z=Math.PI/2
  }
  oval(p,m.dark,0,.135,-.061,.233,.212,.143)
  oval(p,m.black,0,.028,.01,.213,.052,.237)
  const visor=group(p,0,.163,.021)
  visor.rotation.x=raised?-.827:-.13
  const clear=surface(0x8194a0,{side:T.DoubleSide,roughness:.09,metalness:.35,transparent:true,opacity:raised?.31:.46,depthWrite:false})
  const lens=(u,v)=>{
    const a=(u-.5)*Math.PI, f=Math.cos(a)
    return [.15*Math.sin(a),(.125*v-.072)*(.23+.77*f),(.157-.022*v*v)*f]
  }
  sheet(visor,clear,48,12,lens)
  for(const v of [0,1])tube(visor,m.iron,.002,...Array.from({length:25},(_,i)=>lens(i/24,v)))
  for(let i=0;i<3;i++)box(p,m.iron,0,.052+i*.009,.194,.047+i*.011,.004,.006,.002)
  for(const s of [-1,1])tube(p,m.rubber,.005,[0,.042,.193],[s*.067,.072,.162],[s*.107,.093,.115])
  box(p,m.iron,0,.227,.14,.067,.019,.006,.003)
  for(const s of [-1,1])box(p,s<0?m.alu:m.red,.012*s,.228,.144,.018,.003,.002).rotation.z=s*.27
}
export function cabinet(p,m,{w,d}) {
  for(const x of [-1,1])for(const z of [-1,1])
    tube(p,m.honey,.018,[x*.336,.01,z*.166],[x*.277,.265,z*.12])
  shade(p,m,0,0,1.04,.68)
  for(const x of [-.36,0,.36])box(p,m.black,x,.53,0,.019,.533,d)
  for(const y of [.272,.787])box(p,m.black,0,y,0,w,.019,d)
  box(p,m.black,0,.524,-.184,w,.511,.019)
  box(p,m.graphite,-.18,.396,0,.337,.229,d-.006,.005)
  box(p,m.black,-.18,.511,0,.343,.014,d)
  for(let i=0;i<3;i++) {
    const x=-.287+i*.106
    box(p,i===1?m.leather:m.dark,x,.557,.016,.092,.079,.243,.022)
    box(p,m.rubber,x,.556,.138,.078,.006,.003)
    box(p,m.steel,x+.018,.55,.141,.009,.018,.003,.001)
  }
  shade(p,m,.16,.021,.49,.38,.798)
  basket(p,m)
  box(p,m.walnut,-.124,1.52,-.217,.194,.287,.014)
  plane(p,m.poster,-.124,1.52,-.209,.19,.283)
  // O porta-retrato recebe uma ilustração, sem publicar a foto pessoal.
  const portrait=group(p,-.243,-.07,0)
  box(portrait,m.walnut,.388,1.59,-.216,.197,.165,.017,.003)
  box(portrait,m.cream,.388,1.59,-.206,.172,.141,.003)
  for(const s of [-1,1]) {
    oval(portrait,m.slate,.388+s*.026,1.565,-.203,.048,.082,.003)
    disk(portrait,m.walnut,.388+s*.026,1.615,-.203,.019,.003)
    const shoe=group(p,.073*s,.001,.018)
    box(shoe,m.enamel,0,.012,0,.105,.024,.273,.012)
    box(shoe,m.dark,0,.046,-.013,.104,.061,.237,.028)
    oval(shoe,m.enamel,0,.035,.094,.104,.047,.085)
    oval(shoe,m.black,0,.076,-.066,.066,.015,.097)
    for(let i=0;i<4;i++)for(const sign of [-1,1])
      tube(shoe,m.cream,.002,[-.026,.075,.012+i*.015],[0,.081,.012+i*.015+sign*.006],[.026,.075,.012+i*.015+sign*.012])
  }
  for(const s of [-1,1]) {
    const stand=group(p,s*.184,s<0?.797:.282,-.008)
    stand.rotation.y=s<0?.28:-.08
    shade(stand,m,0,0,.354,.39)
    helmet(stand,m,s<0)
  }
}
export function vacuum(p,m) {
  box(p,m.black,0,.037,0,.26,.07,.198,.024)
  oval(p,m.ink,0,.256,0,.151,.397,.136)
  cylinder(p,m.iron,0,.72,0,.015,.65)
  tube(p,m.black,.022,[0,.951,0],[0,1.055,0],[0,1.075,.087],[0,1.052,.098])
  for(let i=0;i<4;i++)tube(p,m.black,.004,[.022,.438,-.048],[.027,.857,-.025],
    [.019,.88,.013+i*.006],[-.017,.866,.012+i*.006],[-.022,.454,-.01],[.022,.438,-.048])
  shade(p,m,0,0,.39,.29)
}

export function coat(p,m) {
  cylinder(p,m.walnut,0,.898,0,.018,1.794)
  shade(p,m,0,0,.82,.78)
  for(let i=0;i<4;i++) {
    const arm=group(p)
    arm.rotation.y=i*Math.PI/2
    tube(arm,m.walnut,.018,[0,.019,.282],[0,.035,.085],[0,.14,0])
    tube(arm,m.walnut,.012,[0,1.43,0],[0,1.489,.166],[0,1.534,.192])
    oval(arm,m.leather,0,1.544,.19,.036,.036,.036)
  }
  const hat=group(p,.045,1.661,.139)
  hat.rotation.set(.87,-.25,.17)
  sheet(hat,m.hat,72,8,(u,v)=>{
    const a=Math.PI*2*u,r=.096+.087*v
    return [r*Math.sin(a),.016*v*v*Math.cos(2*a+.29),1.15*r*Math.cos(a)]
  })
  cylinder(hat,m.hat,0,.059,0,.092,.12,.109).scale.z=1.16
  cylinder(hat,m.leather,0,.029,0,.11,.036).scale.z=1.16
  sheet(hat,m.hat,64,14,(u,v)=>{
    const a=Math.PI*2*u
    return [.092*v*Math.sin(a),.117+.017*Math.sin(Math.PI*v)-.016*(1-v)*Math.abs(Math.cos(a))*v,.107*v*Math.cos(a)]
  })
  for(const [i,mat] of [m.leather,m.dark,m.green].entries()) {
    const x=-.183+i*.019
    tube(p,mat,.008,[x,1.511,0],[x-.034,1.081,.075],[x,.955,.103],[x+.035,1.222,.036],[x,1.511,0])
    ring(p,m.chrome,x,.945,.104,.019,.003)
  }
  tube(p,m.dark,.017,[-.109,.851,.137],[0,1.504,.167],[.123,.86,.12])
  box(p,m.dark,0,.615,.134,.354,.483,.216,.089)
  box(p,m.cloth,0,.538,.238,.294,.26,.095,.041)
  tube(p,m.rubber,.004,[-.163,.501,.2],[-.153,.768,.199],[0,.836,.203],[.15,.768,.202],[.165,.497,.195])
  box(p,m.leather,0,.532,.287,.061,.032,.004,.002)
  box(p,m.steel,.077,.581,.29,.009,.031,.006,.002).rotation.z=-.17
  tube(p,m.iron,.005,[-.129,.568,.286],[0,.61,.289],[.127,.568,.286])
  cylinder(p,m.dark,.169,.835,0,.041,.642,.061)
  tube(p,m.honey,.014,[.17,1.097,0],[.17,1.246,0],[.235,1.273,0],[.267,1.219,0])
  cushion(p,m.black,-.042,.523,-.152,.361,.452,.202)
  tube(p,m.black,.013,[-.164,.682,-.129],[0,1.489,-.183],[.064,.708,-.181])
}

export function fan(p,m,{compact=false}={}) {
  shade(p,m,0,0,.69,.69)
  cylinder(p,m.black,0,.026,0,.179,.045,.21)
  oval(p,m.black,0,.054,0,.348,.056,.348)
  if(!compact) {
    cylinder(p,m.iron,0,.441,0,.018,.8)
    cylinder(p,m.black,0,.807,0,.027,.061)
    tube(p,m.black,.004,[0,.939,-.04],[-.033,.196,0],[-.166,.018,-.079],[-.238,.008,-.138],[-.299,.012,-.241])
  }
  const mount=compact?group(p,0,-.747,0):p
  tube(mount,m.black,.036,[0,.807,0],[0,.967,-.051],[0,1.158,-.102])
  const g=group(mount,0,1.218,.012)
  g.rotation.set(.18,.37,0)
  disk(g,m.black,0,0,-.108,.083,.169)
  disk(g,m.rubber,0,0,-.177,.084,.038)
  for(const s of [-1,1]) {
    ring(g,m.ink,0,0,.046*s,.232,.007)
    for(let i=1;i<=7;i++)ring(g,m.black,0,0,s*(.093-.006*i),.028*i,.0019)
    for(let i=0;i<48;i++) {
      const a=i*Math.PI/24
      const pt=(r,d)=>[r*Math.sin(a),r*Math.cos(a),d*s]
      tube(g,m.black,.00155,pt(.04,.093),pt(.183,.073),pt(.231,.048),pt(.233,0))
    }
  }
  const rotor=group(g)
  rotor.name='hélice'
  for(let i=0;i<6;i++) {
    const blade=group(rotor)
    blade.rotation.z=i*Math.PI/3
    oval(blade,m.rubber,.023,.124,0,.097,.188,.022).rotation.set(0,.41,-.28)
  }
  disk(g,m.black,0,0,.079,.059,.044)
  ring(g,m.steel,0,0,.102,.049,.0015)
}
