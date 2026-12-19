import * as T from 'three'
import { box, cylinder, group, mesh, plane } from '../materials.js'
import { cushion, disk, feet, oval, ring, shade, tube } from './parts.js'

// Um só tecido em coordenadas de comprimento: o quadriculado continua nas
// quedas da colcha e as pontas se abrem ligeiramente abaixo do colchão.
function cover(p,m,w,d) {
  const geo=new T.PlaneGeometry(w+.7,d+.42,104,128)
  const {position,uv}=geo.attributes
  for(let i=0;i<position.count;i++) {
    const u=position.getX(i),v=-position.getY(i)+.154
    const a=Math.abs(u)-w/2,b=Math.abs(v)-d/2
    const drop=Math.hypot(Math.max(0,a),Math.max(0,b))
    const fold=Math.sin(26*u+14*v)+.53*Math.sin(46*v-39*u)
    const bulge=.018+drop*(.046+.026*fold)
    const bend=(x,t)=>t<0?x:Math.sign(x)*(Math.abs(x)-t+bulge*(1-Math.exp(-t/.023)))
    const y=.561-drop+.005*fold+.006*Math.sin(19*u+3*v)-.012*Math.cos(6*v)
    position.setXYZ(i,bend(u,a),y,bend(v,b))
    uv.setXY(i,u/.792,v/.792)
  }
  geo.computeVertexNormals()
  mesh(p,geo,m.checked)
}
export function bed(p,m,{w,d}) {
  feet(p,m.black,w-.183,d-.21,.122,.034)
  shade(p,m,0,0,1.46,2.67)
  box(p,m.dark,0,.234,0,w-.036,.228,d-.04,.037)
  box(p,m.cream,0,.437,0,w-.041,.19,d-.048,.061)
  cover(p,m,w-.036,d-.04)
  cushion(p,m.checked,0,.734,-.727,.751,.47,.204).rotation.x=-.475
  cushion(p,m.dark,-.042,.692,-.548,.649,.355,.177,.52).rotation.x=-.56
  for(const y of [.591,.634]) cushion(p,m.dark,-.02,y,.598,.816,.073,.414,.26)
  // Par de chinelos junto à cama.
  for(const z of [-.105,.006]) {
    const g=group(p,-.316,0,z+.711)
    oval(g,m.black,0,.015,0,.26,.025,.092)
    tube(g,m.cloth,.013,[.013,.026,-.041],[-.071,.053,0],[.013,.026,.041])
  }
}

export function wardrobe(p,m,{w,d}) {
  shade(p,m,0,0,1.63,.98)
  box(p,m.walnut,0,.053,0,w-.054,.106,d-.045)
  box(p,m.ash,0,1.061,-.019,w,1.985,d-.038,.005)
  box(p,m.black,0,1.047,.222,w-.041,1.926,.021)
  for(let i=0;i<3;i++) {
    const x=(i-1)*.357
    const dark=i===2
    box(p,dark?m.slate:m.ash,x,1.322,.242,.351,1.374,.026,.003)
    box(p,m.walnut,x+(i===0?.121:-.122),1.312,.27,.024,.299,.032,.005)
    box(p,m.ash,-.178,.19+i*.178,.243,.707,.162,.027,.003)
  }
  box(p,m.slate,.357,.36,.242,.352,.531,.028)
  box(p,m.ash,0,2.05,0,w+.007,.057,d,.003)
  box(p,m.enamel,-.368,2.134,0,.305,.108,.332,.003)
  for(const y of [2.14,2.23]) cushion(p,m.dark,.142,y,-.01,.606,.129,.414,.32)
}
function basket(p,m) {
  const g=group(p,.161,.796,.021)
  box(g,m.honey,0,.012,0,.357,.022,.293)
  for(const s of [-1,1]) {
    for(let i=0;i<3;i++) {
      box(g,m.hat,0,.029+.024*i,s*.146,.374,.021,.012,.005)
      box(g,m.hat,s*.182,.029+.024*i,0,.012,.021,.295,.005)
    }
    for(let i=-3;i<=3;i++)box(g,m.honey,.053*i,.052,.151*s,.018,.091,.01,.004)
    for(let i=-2;i<=2;i++)box(g,m.honey,.187*s,.052,.052*i,.012,.091,.022,.004)
  }
  for(const [x,z,h,body,lid] of [[-.099,-.045,.161,m.blue,m.red],[-.018,-.062,.158,m.dark,m.enamel],
    [-.114,.043,.092,m.cream,m.enamel],[.054,.02,.114,m.slate,m.gold]]) {
    cylinder(g,body,x,.022+h/2,z,.025,h)
    cylinder(g,lid,x,.029+h,z,.025,.02)
  }
  box(g,m.leather,.112,.091,-.065,.057,.151,.087,.005)
  box(g,m.cream,.112,.091,-.018,.052,.106,.005)
}
export function cabinet(p,m,{w,d}) {
  for(const x of [-1,1])for(const z of [-1,1])
    tube(p,m.honey,.018,[x*.336,.01,z*.166],[x*.277,.265,z*.12])
  shade(p,m,0,0,1.04,.68)
  for(const x of [-.36,0,.36])box(p,m.black,x,.53,0,.019,.533,d)
  for(const y of [.272,.787])box(p,m.black,0,y,0,w,.019,d)
  box(p,m.black,0,.524,-.184,w,.511,.019)
  box(p,m.black,-.18,.396,0,.354,.229,d)
  for(let i=0;i<3;i++)box(p,i===1?m.leather:m.dark,-.289+i*.109,.548,0,.092,.074,.243,.016)
  basket(p,m)
  box(p,m.walnut,.023,1.59,-.217,.194,.287,.014)
  plane(p,m.poster,.023,1.59,-.209,.19,.283)
  // O porta-retrato recebe uma ilustração, sem publicar a foto pessoal.
  box(p,m.walnut,.388,1.59,-.216,.197,.165,.017,.003)
  box(p,m.cream,.388,1.59,-.206,.172,.141,.003)
  for(const s of [-1,1]) {
    oval(p,m.slate,.388+s*.026,1.565,-.203,.048,.082,.003)
    disk(p,m.walnut,.388+s*.026,1.615,-.203,.019,.003)
    const shoe=group(p,.073*s,.001,.018)
    box(shoe,m.enamel,0,.012,0,.105,.024,.273,.012)
    box(shoe,m.dark,0,.046,-.013,.104,.061,.237,.028)
    oval(shoe,m.enamel,0,.035,.094,.104,.047,.085)
    oval(shoe,m.black,0,.076,-.066,.066,.015,.097)
    for(let i=0;i<4;i++)box(shoe,m.cream,0,.078,.012+i*.015,.053,.003,.005)
  }
  for(const s of [-1,1]) {
    const helmet=group(p,s*.184,s<0?.796:.282,.019)
    helmet.rotation.y=-.19*s
    oval(helmet,m.ink,0,.144,0,.28,.296,.335)
    oval(helmet,m.black,0,.054,.011,.274,.112,.339)
    const visor=mesh(helmet,new T.SphereGeometry(1,36,14,.31,Math.PI-.62,.79,.95),s<0?m.glass:m.iron,0,.15,.026)
    if(s<0) visor.rotation.x=-.58
    visor.scale.set(.147,.173,.169)
    for(const side of [-1,1])disk(helmet,m.chrome,side*.132,.162,.091,.012,.011)
    for(let i=0;i<3;i++)box(helmet,m.rubber,0,.05+i*.011,.179,.087,.004,.007)
    box(helmet,m.slate,0,.207,.176,.067,.014,.005,.002)
  }
}
export function vacuum(p,m) {
  box(p,m.black,0,.037,0,.26,.07,.198,.024)
  oval(p,m.ink,0,.256,0,.151,.397,.136)
  cylinder(p,m.iron,0,.72,0,.015,.65)
  tube(p,m.black,.022,[0,.951,0],[0,1.055,0],[0,1.075,.087],[0,1.052,.098])
  tube(p,m.black,.004,[0,.381,-.061],[.054,.89,-.041],[.092,.203,-.021],[0,.088,.039])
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
  cylinder(hat,m.hat,0,0,0,.181,.012).scale.z=1.14
  cylinder(hat,m.hat,0,.059,0,.092,.12,.109).scale.z=1.16
  cylinder(hat,m.leather,0,.029,0,.11,.036).scale.z=1.16
  oval(hat,m.hat,0,.117,0,.185,.053,.219)
  for(const [i,mat] of [m.leather,m.dark,m.green].entries()) {
    const x=-.183+i*.019
    tube(p,mat,.008,[x,1.511,0],[x-.034,1.081,.075],[x,.955,.103],[x+.035,1.222,.036],[x,1.511,0])
    ring(p,m.chrome,x,.945,.104,.019,.003)
  }
  tube(p,m.dark,.017,[-.109,.851,.137],[0,1.504,.167],[.123,.86,.12])
  box(p,m.dark,0,.615,.134,.354,.483,.216,.089)
  box(p,m.cloth,0,.538,.238,.294,.26,.095,.041)
  tube(p,m.iron,.005,[-.129,.568,.286],[0,.61,.289],[.127,.568,.286])
  cylinder(p,m.dark,.169,.835,0,.041,.642,.061)
  tube(p,m.honey,.014,[.17,1.097,0],[.17,1.246,0],[.235,1.273,0],[.267,1.219,0])
  cushion(p,m.black,-.042,.523,-.152,.361,.452,.202)
  tube(p,m.black,.013,[-.164,.682,-.129],[0,1.489,-.183],[.064,.708,-.181])
}

export function fan(p,m) {
  shade(p,m,0,0,.69,.69)
  cylinder(p,m.black,0,.026,0,.179,.045,.21)
  oval(p,m.black,0,.054,0,.348,.056,.348)
  cylinder(p,m.iron,0,.441,0,.018,.8)
  cylinder(p,m.black,0,.807,0,.027,.061)
  tube(p,m.black,.036,[0,.807,0],[0,.967,-.051],[0,1.158,-.102])
  const g=group(p,0,1.218,.012)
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
  for(let i=0;i<6;i++) {
    const blade=group(g)
    blade.rotation.z=i*Math.PI/3
    oval(blade,m.rubber,.023,.124,0,.097,.188,.022).rotation.set(0,.41,-.28)
  }
  disk(g,m.black,0,0,.079,.059,.044)
  ring(g,m.steel,0,0,.102,.049,.0015)
  tube(p,m.black,.004,[0,.939,-.04],[.078,.196,0],[.164,.018,-.079],[.259,.008,-.325],[.326,.012,-.421])
}
