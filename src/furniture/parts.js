import * as T from 'three'
import { box, canvasMap, cylinder, mesh, plane, surface } from '../materials.js'

export function finishes(m) {
  // A trama e os pelos têm semente fixa para que a comparação não mude ao recarregar.
  let seed=2984
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const weave=canvasMap((c,n)=>{
    const pixels=c.createImageData(n,n)
    for(let i=0;i<n*n;i++) {
      const v=176+random()*58+((i%2)===Math.floor(i/n)%2?20:0)
      pixels.data.set([v,v,v,255],i*4)
    }
    c.putImageData(pixels,0,0)
  })
  const pile=canvasMap((c,n)=>{
    c.fillStyle='#a39585'
    c.fillRect(0,0,n,n)
    c.lineWidth=1.3
    for(let i=0;i<125000;i++) {
      const x=random()*n,y=random()*n
      const v=104+random()*121+11*Math.sin(x*.085+Math.sin(y*.19))*Math.sin(y*.065)
      c.strokeStyle=`rgb(${v} ${v*.94} ${v*.88} / .7)`
      c.beginPath()
      c.moveTo(x,y)
      c.lineTo(x+2.8*Math.sin(.07*y+x*.04)+random()*3,y+random()*6)
      c.stroke()
    }
  },512)
  const grid=canvasMap((c,n)=>{
    c.fillStyle='#22232b'
    c.fillRect(0,0,n,n)
    c.strokeStyle='#eeeae1'
    c.lineWidth=4.8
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
  for(const map of [weave,pile,grid]) {
    map.wrapT=map.wrapS=T.RepeatWrapping
    map.anisotropy=8
  }
  const fabric=color=>surface(color,{roughness:.99,map:weave,bumpMap:weave,bumpScale:.0014})
  const wood=color=>{
    const mat=surface(color,{map:m.oak.map,normalMap:m.oak.normalMap,normalScale:new T.Vector2(.15,.15),roughness:.53})
    mat.userData.metres=[.56,1.5]
    return mat
  }
  const art=name=>surface(0xffffff,{map:m.texture('/materials/'+name+'.webp'),roughness:.66})
  return {...m,
    black:surface(0x16171c,{roughness:.46}), ink:surface(0x08090d,{roughness:.27}),
    cloth:fabric(0x292a32),dark:fabric(0x191c25),slate:fabric(0x515660),
    cream:fabric(0xfff0ca),red:fabric(0xac2240),
    checked:surface(0xffffff,{map:grid,roughness:1,side:T.DoubleSide,bumpMap:weave,bumpScale:.001}),
    pile:surface(0xf1ede8,{map:pile,bumpMap:pile,bumpScale:.009,roughness:1}),
    walnut:wood(0x735641), honey:wood(0xffd28b), ash:wood(0xc19871),
    hat:fabric(0xf5cd92),leather:surface(0x754930),green:surface(0x67a044),
    gold:surface(0xeeb552,{metalness:.42,roughness:.45}), blue:surface(0x2166b2),
    signal:new T.MeshBasicMaterial({color:0xe9353b}),
    led:new T.MeshBasicMaterial({color:0x8cccff}),
    covers:art('quadros'), cards:art('capas'), album:art('disco'), poster:art('poster'),
    display:new T.MeshBasicMaterial({map:m.texture('/vistas/frente.webp')}),
  }
}

export function oval(p,m,x,y,z,w,h,d) {
  const obj=mesh(p,new T.SphereGeometry(.5,24,16),m,x,y,z)
  obj.scale.set(w,h,d)
  return obj
}
export function tube(p,m,r,...points) {
  const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
  return mesh(p,new T.TubeGeometry(curve,Math.max(1,(points.length-2)*7),r,8),m)
}
export function ring(p,m,x,y,z,r,t) {
  return mesh(p,new T.TorusGeometry(r,t,6,48),m,x,y,z)
}
export function disk(p,m,x,y,z,r,t) {
  const obj=cylinder(p,m,x,y,z,r,t)
  obj.rotation.x=Math.PI/2
  return obj
}
export function shade(p,m,x,z,w,d) {
  plane(p,m.shade,x,.003,z,w,d,0,-Math.PI/2).castShadow=false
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
