import * as T from 'three'
import { box, canvasMap, cylinder, group, mesh, plane, surface } from '../materials.js'
import { oval, sheet, weaveMap } from './parts.js'
import { part, tag } from './product.js'

export function plannedFinishes(m,lamps) {
  let seed=702
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const weave=weaveMap(random)
  const fabric=color=>surface(color,{map:weave,bumpMap:weave,bumpScale:.0014,roughness:.94,side:T.DoubleSide})
  const timber=color=>{
    const mat=surface(color,{map:m.oak.map,normalMap:m.oak.normalMap,normalScale:new T.Vector2(.18,.18),roughness:.52})
    mat.userData.metres=[.75,1.65]
    return mat
  }
  const stone=surface(0xfff9ec,{map:m.plaster.map,normalMap:m.plaster.normalMap,normalScale:new T.Vector2(.07,.07),roughness:.31})
  stone.userData.metres=[.7,.7]
  return {...m,stone,random,weave,wood:timber(0xe0ae7c),walnut:timber(0x966342),honey:timber(0xd59c60),
    ivory:surface(0xeee7d9),sage:surface(0x708779),moss:surface(0x394f45),clay:surface(0xaf6546),
    cream:fabric(0xfff7e7),linen:fabric(0xefe0ca),taupe:fabric(0xbfaa93),olive:fabric(0x7d8a6b),rust:fabric(0xbd6b46),
    cloth:fabric(0x526659),dark:fabric(0x27282d),slate:fabric(0x546373),hat:fabric(0xe3c18d),
    gold:surface(0xce995a,{metalness:.64,roughness:.35}),graphite:surface(0x373839),
    blue:surface(0x465a6c),green:surface(0x598048),red:surface(0xb34935),leather:surface(0x974d29),
    leaf:[0x416240,0x66804a,0x344e32].map(c=>surface(c,{side:T.DoubleSide})),
    black:surface(0x202123,{roughness:.42}),ink:surface(0x101317,{roughness:.22}),
    lights:Object.fromEntries(lamps.map(({room,bulb})=>[room,bulb.material])),
    display:new T.MeshBasicMaterial(),led:new T.MeshBasicMaterial({color:0x9afbc1}),
    signal:new T.MeshBasicMaterial({color:0xec573e})}
}

export function ceilingLights(root,m,lamps) {
  for(const {room,bulb} of lamps) {
    const p=part(root,`light-${room}`)
    const {x,z}=bulb.position
    const radius=room==='banheiro'||room==='corredor'?.132:.216
    cylinder(p,m.ivory,x,2.63,z,radius,.136)
    cylinder(p,m.gold,x,2.562,z,radius+.001,.012)
    cylinder(p,m.lights[room],x,2.547,z,radius-.012,.031)
  }
}

// Réguas de 19 × 138 cm, com juntas desencontradas e veios contínuos em cada peça.
export function laminate(p,m) {
  const positions=[],uv=[],colors=[],indices=[]
  function room(left,right,start,end) {
    box(p,m.walnut,(left+right)/2,.001,(start+end)/2,right-left,.002,end-start).castShadow=false
    for(let i=0;left+i*.19<right;i++) {
      const x=left+i*.19,a=x+.00065,b=Math.min(x+.19,right)-.00065
      for(let z=start-(i*5%7)*1.38/7;z<end;z+=1.38) {
        const c=Math.max(z,start)+.00065,d=Math.min(z+1.38,end)-.00065
        if(b<=a || d<=c) continue
        const base=positions.length/3, u=m.random(),v=m.random(),light=.78+m.random()*.22
        for(const [px,pz] of [[a,c],[a,d],[b,d],[b,c]]) {
          positions.push(px,.003,pz)
          uv.push(u+(px-x)/1.51,v+(pz-z)/2.24)
          colors.push(light,light,light)
        }
        indices.push(base,base+1,base+2,base,base+2,base+3)
      }
    }
  }
  room(1.35,4.2,9.405,12.23)
  room(1.35,4.2,0,3.54)
  room(1.15,1.35,2.65,3.54)
  room(1.15,4.2,3.69,6.47)
  const geo=new T.BufferGeometry()
  for(const [name,data,size] of [['position',positions,3],['uv',uv,2],['color',colors,3]])
    geo.setAttribute(name,new T.Float32BufferAttribute(data,size))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const finish=m.wood.clone()
  finish.color.set(0xb3754c)
  finish.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec3 grain=texture2D(map,vMapUv).rgb;
      diffuseColor.rgb*=max(vec3(.08),.69+1.65*(grain-.69));`)
  }
  finish.vertexColors=true
  finish.roughness=.61
  mesh(p,geo,finish).castShadow=false
  tag(box(p,m.gold,1.95,.003,9.405,1.20,.006,.024),'trim-sala')
  for(const z of [3.095,5.97])tag(box(p,m.gold,1.15,.003,z,.025,.006,.78),z<4?'trim-quarto1':'trim-quarto2')
}

export function rug(p,m,x,z,w,d,tone='#b06a49') {
  const map=canvasMap((c,n)=>{
    c.fillStyle='#e8d9bd'
    c.fillRect(0,0,n,n)
    c.strokeStyle=tone
    for(const inset of [13,18,32]) {
      c.lineWidth=inset===18?4:2
      c.strokeRect(inset,inset,n-2*inset,n-2*inset)
    }
    c.beginPath()
    for(let i=0;i<5;i++)for(let j=0;j<7;j++) {
      const u=(i+.5)*88+36,v=(j+.5)*62+39
      c.moveTo(u-38,v);c.lineTo(u,v-27);c.lineTo(u+38,v);c.lineTo(u,v+27);c.closePath()
      c.moveTo(u-9,v);c.lineTo(u,v-6);c.lineTo(u+9,v);c.lineTo(u,v+6);c.closePath()
    }
    c.globalAlpha=.52;c.stroke()
    for(let i=0;i<n;i++) {
      c.fillStyle=i%2?'#ffffff24':'#29180524'
      c.fillRect(i,0,1,n);c.fillRect(0,i,n,1)
    }
  },512)
  map.anisotropy=8
  const mat=surface(0xffffff,{map,bumpMap:m.weave,bumpScale:.002,roughness:1})
  box(p,m.linen,x,.006,z,w,.008,d,.004).castShadow=false
  plane(p,mat,x,.0105,z,w-.004,d-.004,0,-Math.PI/2).castShadow=false
}

// Uma folha de tecido ondulada de cada lado e um voil translúcido junto ao vidro.
export function curtains(p,m,x,z,angle,w,hem=.03) {
  const g=group(p,x,0,z)
  g.rotation.y=angle
  tag(box(g,m.ivory,0,2.65,0,w+.05,.077,.152),p.userData.product.replace('curtain','rod'))
  const voile=surface(0xfff9e9,{transparent:true,opacity:.29,depthWrite:false,side:T.DoubleSide})
  function fabric(mat,center,span,depth,folds) {
    sheet(g,mat,folds*8,14,(u,v)=>{
      const wave=u*folds*2*Math.PI+.26*Math.sin(4*v+u*8)
      const fold=Math.cos(wave)+.21*Math.sin(2*wave)
      return [center+(u-.5)*(span+.052*(1-v)),hem+(2.64-hem)*v+.012*fold,
        depth+(.034+.013*(1-v))*fold,u*span*2,v*3]
    })
  }
  fabric(voile,0,w-.04,-.025,17)
  for(const s of [-1,1])fabric(m.linen,s*w*.39,w*.22,.057,6)
}

export function art(p,m,x,y,z,w,h,style=0) {
  const map=canvasMap((c,n)=>{
    const colors=[['#e5d5bc','#c2734d','#ae9569','#52665b','#223e39'],
      ['#efe9d9','#d3a85b','#909d89','#be7455','#673f31'],
      ['#dfd3bc','#e6b95d','#817564','#506770','#25393e']][style]
    c.fillStyle=colors[0];c.fillRect(0,0,n,n)
    c.fillStyle=colors[1];c.beginPath()
    c.arc(style===1?157:333,163,85,0,2*Math.PI);c.fill()
    for(let i=0;i<3;i++) {
      c.fillStyle=colors[2+i];c.beginPath();c.moveTo(0,n)
      for(let a=0;a<=n;a+=2) {
        c.lineTo(a,248+i*78+47*Math.cos(a*.009+i*2+style)+18*Math.sin(a*.015+i))
      }
      c.lineTo(n,n);c.fill()
    }
    c.strokeStyle='#ffebc9';c.lineWidth=2
    for(let j=0;j<5;j++){
      c.beginPath();c.ellipse(207,494,123+j*13,245+j*13,-.55,Math.PI,2*Math.PI);c.stroke()
    }
    for(let i=0;i<18000;i++) {
      c.fillStyle=i%2?'#ffffff20':'#371e1018'
      c.fillRect(m.random()*n,m.random()*n,2,2)
    }
  },512)
  box(p,m.walnut,x,y,z,w,h,.028,.004)
  plane(p,m.ivory,x,y,z+.015,w-.023,h-.023)
  plane(p,surface(0xffffff,{map}),x,y,z+.016,w-.085,h-.085)
}

export function plant(p,m,x,y,z,size,pot=m.ivory) {
  const g=group(p,x,y,z)
  g.scale.setScalar(size)
  cylinder(g,pot,0,.128,0,.158,.256,.119)
  cylinder(g,pot,0,.248,0,.163,.032)
  cylinder(g,m.walnut,0,.267,0,.146,.008)
  // Compartilhe as geometrias entre os vasos para o renderizador instanciar as folhas.
  if(!m.foliage) {
    m.foliage=new T.Group()
    for(let i=0;i<12;i++) {
      const h=.88-i*.047,len=.11+.026*i
      const leaf=sheet(m.foliage,m.leaf[i%3],4,10,(u,v)=>{
        const a=(2*u-1)*Math.sin(Math.PI*v)**.76
        return [.096*a,h*v-.35*v**3*(i/12)+.034*Math.abs(a),len*v+.07*Math.sin(v*3)]
      })
      leaf.position.y=.258
      leaf.rotation.y=i*2.4
    }
  }
  g.add(m.foliage.clone())
}

export function books(p,m,x,y,z,n=4) {
  for(let i=0;i<n;i++) {
    const mat=[m.cream,m.sage,m.clay,m.ivory,m.walnut][i%5]
    const h=.19+(i*17%9)*.009
    box(p,mat,x+.042*i,y+h/2,z,.04,h,.156,.002)
    box(p,m.gold,x+.042*i,y+h*.79,z+.079,.028,.006,.002)
  }
}

export function pendant(p,m,x,y,z,r,room) {
  cylinder(p,m.black,x,2.68,z,.055,.04)
  cylinder(p,m.black,x,(y+2.67)/2,z,.004,2.67-y)
  cylinder(p,m.gold,x,y+.06,z,.022,.114)
  cylinder(p,m.gold,x,y,z,r*.26,r*.62,r)
  tag(oval(p,m.lights[room],x,y-r*.35,z,r*1.21,r*.93,r*1.21),`bulb-${room}`)
}

export function slats(p,m,x,y,z,w,h) {
  const count=Math.round(w/.043)
  box(p,m.walnut,x,y,z,w,h,.018)
  for(let i=0;i<count;i++)box(p,m.wood,x+w*((i+.5)/count-.5),y,z+.014,w/count*.72,h,.021)
}
