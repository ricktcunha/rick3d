import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { box, canvasMap, cylinder, mesh, plane, surface } from '../materials.js'

export function weaveMap(random) {
  const weave=canvasMap((c,n)=>{
    const pixels=c.createImageData(n,n)
    for(let i=0;i<n*n;i++) {
      const v=176+random()*58+((i%2)===Math.floor(i/n)%2?20:0)
      const j=i*4
      pixels.data[j]=pixels.data[j+1]=pixels.data[j+2]=v
      pixels.data[j+3]=255
    }
    c.putImageData(pixels,0,0)
  })
  weave.wrapT=weave.wrapS=T.RepeatWrapping
  weave.anisotropy=8
  return weave
}

export function finishes(m) {
  // A trama e os pelos têm semente fixa para que a comparação não mude ao recarregar.
  let seed=2984
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const weave=weaveMap(random)
  const pile=canvasMap((c,n)=>{
    // Uma única transferência para o canvas, sem desenhar 125 mil linhas.
    const pixels=c.createImageData(n,n), data=pixels.data
    for(let y=0;y<n;y++) {
      const offset=Math.sin(y*.19), wave=11*Math.sin(y*.065)
      for(let x=0;x<n;x++) {
        const i=4*(y*n+x)
        const v=117+random()*96+wave*Math.sin(x*.085+offset)
        data[i]=v
        data[i+1]=v*.94
        data[i+2]=v*.88
        data[i+3]=255
      }
    }
    c.putImageData(pixels,0,0)
  },512)
  const grid=canvasMap((c,n)=>{
    c.fillStyle='#17181e'
    c.fillRect(0,0,n,n)
    c.strokeStyle='#eeeae1'
    c.lineWidth=3.6
    for(let i=0;i<4;i++) {
      const v=(i+.5)*n/4
      c.beginPath()
      for(let k=0;k<=n;k+=4) {
        const a=v+1.3*Math.sin(k*Math.PI/64+i)+random()
        c.lineTo(a,k)
      }
      c.stroke()
      c.translate(n,0)
      c.rotate(Math.PI/2)
      c.stroke(new Path2D(`M${v} 0v${n}`))
      c.rotate(-Math.PI/2)
      c.translate(-n,0)
    }
  },512)
  for(const map of [pile,grid]) {
    map.wrapT=map.wrapS=T.RepeatWrapping
    map.anisotropy=8
  }
  const fabric=color=>surface(color,{roughness:.97,map:weave,bumpMap:weave,bumpScale:.0014,side:T.DoubleSide})
  const wood=color=>{
    const mat=surface(color,{map:m.oak.map,normalMap:m.oak.normalMap,normalScale:new T.Vector2(.15,.15),roughness:.53})
    mat.userData.metres=[.56,1.5]
    return mat
  }
  const art=name=>surface(0xffffff,{map:m.texture('/materials/'+name+'.webp'),roughness:.66})
  // Recortes sem objetos das fotos 2992 e 3004. Cada chapa recebe sua orientação.
  const panel=art('portas')
  panel.userData.metres=[.63,2.05]
  const cross=panel.clone()
  cross.map=panel.map.clone()
  cross.map.rotation=Math.PI/2
  cross.userData.metres=[1.75,.52]
  const pine=art('mesa')
  pine.userData.metres=[1.51,.59]
  pine.map.offset.set(.5,.5)
  const brush=canvasMap((c,n)=>{
    for(let y=0;y<n;y++) {
      c.fillStyle=`hsl(0 0% ${58+random()*40}%)`
      c.fillRect(0,y,n,1)
    }
  })
  const brushed=surface(0xbdbcb8,{metalness:.76,roughness:.46,roughnessMap:brush,
    bumpMap:brush,bumpScale:.00018,envMapIntensity:1.45})
  return {...m,
    panel,cross,pine,steel:brushed,graphite:surface(0x393b3e,{roughness:.59}),
    black:surface(0x16171c,{roughness:.46}), ink:surface(0x08090d,{roughness:.27}),
    cloth:fabric(0x292a32),dark:fabric(0x191c25),slate:fabric(0x515660),
    cream:fabric(0xfff0ca),red:fabric(0xac2240),
    checked:surface(0xffffff,{map:grid,roughness:1,side:T.DoubleSide,bumpMap:weave,bumpScale:.001}),
    pile:surface(0xf1ede8,{map:pile,bumpMap:pile,bumpScale:.009,roughness:1}),
    walnut:wood(0x553f31), honey:wood(0xffd28b), ash:wood(0xc19871),
    hat:fabric(0xf5cd92),leather:surface(0x754930),green:surface(0x67a044),
    gold:surface(0xeeb552,{metalness:.42,roughness:.45}), blue:surface(0x2166b2),
    signal:new T.MeshBasicMaterial({color:0xe9353b}),
    led:new T.MeshBasicMaterial({color:0x8cccff}),
    covers:art('quadros'), cards:art('capas'), album:art('disco'), poster:art('poster'),
    display:new T.MeshBasicMaterial(),
  }
}

const sphere=new T.SphereGeometry(.5,18,12)
export function oval(p,m,x,y,z,w,h,d) {
  const obj=mesh(p,sphere,m,x,y,z)
  obj.scale.set(w,h,d)
  return obj
}
export function tube(p,m,r,...points) {
  const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
  const segments=points.length>10?points.length*2:Math.max(1,(points.length-2)*6)
  return mesh(p,new T.TubeGeometry(curve,segments,r,r<.006?5:8),m)
}
export function ring(p,m,x,y,z,r,t) {
  return mesh(p,new T.TorusGeometry(r,t,6,r<.04?24:40),m,x,y,z)
}
export function disk(p,m,x,y,z,r,t) {
  const obj=cylinder(p,m,x,y,z,r,t)
  obj.rotation.x=Math.PI/2
  return obj
}
export function shade(p,m,x,z,w,d,y=.003) {
  plane(p,m.shade,x,y,z,w,d,0,-Math.PI/2).castShadow=false
}
// O reflexo fraco se sobrepõe ao material escuro. Câmeras auxiliares só veem a camada 0.
export function reflection(p,layer,y,z,w,h,opacity) {
  const panel=new Reflector(new T.PlaneGeometry(w,h),{
    textureWidth:512,textureHeight:320,multisample:0,clipBias:.001,color:0xbcbcbc,
  })
  panel.getRenderTarget().texture.type=T.UnsignedByteType
  panel.position.set(0,y,z)
  panel.layers.set(layer)
  panel.material.transparent=true
  panel.material.depthWrite=false
  panel.material.blending=T.CustomBlending
  panel.material.blendSrc=T.ConstantAlphaFactor
  panel.material.blendDst=T.OneMinusConstantAlphaFactor
  panel.material.blendAlpha=opacity
  panel.renderOrder=2
  p.add(panel)
}
// Superfície parametrizada: o UV acompanha o pano mesmo nas dobras.
export function sheet(p,mat,cols,rows,sample) {
  const geo=new T.PlaneGeometry(1,1,cols,rows)
  const {position,uv}=geo.attributes
  for(let i=0;i<position.count;i++) {
    const u=uv.getX(i),v=uv.getY(i)
    const [x,y,z,s=u,t=v]=sample(u,v)
    position.setXYZ(i,x,y,z)
    uv.setXY(i,s,t)
  }
  geo.computeVertexNormals()
  return mesh(p,geo,mat)
}

// Duas faces se encontram na costura. O enchimento cede na base e nos cantos.
export function pillow(p,mat,seam,w,h,d,quilt=false) {
  const g=new T.Group()
  p.add(g)
  function sample(u,v,side) {
    const a=2*u-1,b=2*v-1
    const edge=(1-a*a)*(1-b*b)
    const puff=edge**.57
    const stitch=quilt?.005*Math.abs(Math.sin(17*(a+b))*Math.sin(17*(a-b))):0
    const crease=.008*Math.sin(a*19+3*b)*Math.cos(b*15-a)*Math.exp(-5*edge)
    return [a*(w*.5-.021*(1-b*b)),b*(h*.5-.017*(1-a*a))+.013*Math.sin(4*a)*b,
      .036*a*a+.011*Math.sin(6*b+a)+crease+side*(d*.54*puff+stitch*puff),u*w/.79,v*h/.79]
  }
  for(const s of [-1,1]) sheet(g,mat,quilt?84:48,quilt?80:32,(u,v)=>sample(s<0?1-u:u,v,s))
  for(const edge of [0,1])for(const horizontal of [false,true]) {
    const points=Array.from({length:17},(_,i)=>sample(horizontal?i/16:edge,horizontal?edge:i/16,0).slice(0,3))
    tube(g,seam,.0025,...points)
  }
  return g
}
export function feet(p,m,w,d,h,r=.025) {
  for(const x of [-w/2,w/2]) for(const z of [-d/2,d/2])
    cylinder(p,m,x,h/2,z,r,h,r*.71)
}
// Volume abaulado com vincos leves nas bordas do tecido.
export function cushion(p,m,x,y,z,w,h,d,power=.42) {
  const geo=new T.SphereGeometry(1,52,32)
  const pos=geo.attributes.position
  const round=t=>Math.abs(t)<1e-6?0:Math.sign(t)*Math.abs(t)**power
  for(let i=0;i<pos.count;i++) {
    const a=round(pos.getX(i)),b=round(pos.getY(i)),c=round(pos.getZ(i))
    const ripple=Math.min(.007,h*.036)*Math.sin(a*18+Math.sin(c*5))*Math.sin(c*14+b)*Math.abs(b)
    pos.setXYZ(i,a*w/2,b*h/2+ripple,c*d/2+Math.min(.005,d*.06)*Math.sin(b*9+a*12)*Math.abs(c))
  }
  geo.computeVertexNormals()
  return mesh(p,geo,m,x,y,z)
}
export function print(p,mat,x,y,z,w,h,n=1) {
  for(let i=0;i<n;i++) {
    const side=w/n
    const a=x-w/2+side*(i+.5)
    box(p,mat,a,y,z,side-.006,h,.008)
    const geo=new T.PlaneGeometry(side-.006,h)
    const uv=geo.attributes.uv
    for(let j=0;j<uv.count;j++) uv.setX(j,(i+uv.getX(j))/n)
    mesh(p,geo,mat,a,y,z+.0045)
  }
}
