import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { depth, width } from './plan.js'
import { facadePaint } from './front.js'
import { assetUrl } from './assets.js'

export const surface = (color, options) => new T.MeshStandardMaterial({ color, roughness: .78, ...options })
export function group(parent, x=0, y=0, z=0) {
  const node = new T.Group()
  node.position.set(x,y,z)
  parent.add(node)
  return node
}
export function mesh(parent, geometry, material, x=0, y=0, z=0) {
  const obj = new T.Mesh(geometry,material)
  obj.position.set(x,y,z)
  obj.receiveShadow = !material.isMeshBasicMaterial
  obj.castShadow = obj.receiveShadow && !material.transparent
  parent.add(obj)
  return obj
}
// Reserve a single cube for untextured repeated parts (window rails, gate, etc.).
const cube = new T.BoxGeometry()
export function box(p, m, x,y,z, w,h,d, bevel=0) {
  if (!bevel && !m.userData.metres) {
    const o = mesh(p,cube,m,x,y,z)
    o.scale.set(w,h,d)
    return o
  }
  // Frisos e botões têm chanfros de poucos milímetros. Um segmento
  // conserva as normais arredondadas com 108 triângulos em vez de 300.
  const geo = bevel ? new RoundedBoxGeometry(w,h,d,bevel<=.01?1:2,bevel) : new T.BoxGeometry(w,h,d)
  if (m.userData.metres) {
    const { position, normal, uv } = geo.attributes
    const [sx,sy] = m.userData.metres
    for (let i=0; i<position.count; i++) {
      const horizontal = Math.abs(normal.getY(i)) > .7
      const a = Math.abs(normal.getX(i)) > .7 ? z + position.getZ(i) : x + position.getX(i)
      const b = horizontal ? -z - position.getZ(i) : y + position.getY(i)
      uv.setXY(i,a/sx,b/sy)
    }
  }
  return mesh(p,geo,m,x,y,z)
}
const cylinders=new WeakMap()
export function cylinder(p, m, x,y,z, radius,h, base=radius) {
  if(!cylinders.has(m)) cylinders.set(m,new Map())
  const shapes=cylinders.get(m)
  const key=`${radius}:${base}:${h}`
  if(!shapes.has(key)) {
    const r=Math.max(radius,base)
    shapes.set(key,new T.CylinderGeometry(radius,base,h,r<.01?10:r<.035?16:24))
  }
  return mesh(p,shapes.get(key),m,x,y,z)
}
export function plane(p,m,x,y,z,w,h,ry=0,rx=0) {
  const o = mesh(p,new T.PlaneGeometry(w,h),m,x,y,z)
  o.rotation.set(rx,ry,0)
  return o
}
export function canvasMap(draw, size=256) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  draw(c.getContext('2d'),size)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  return t
}

// A sonda fica na fachada. Projetar o reflexo a partir de cada folha evita
// repetir a mesma árvore em todas as janelas de diferentes alturas.
function glazing(transmission) {
  return new T.ShaderMaterial({
    transparent:transmission>0,
    depthWrite:!transmission,
    uniforms:{
      street:{value:null},darkness:{value:0},transmission:{value:transmission},
    },
    vertexShader:`
      varying vec3 point, surfaceNormal;
      void main(){
        mat4 transform=modelMatrix;
        #ifdef USE_INSTANCING
          transform=transform*instanceMatrix;
        #endif
        vec4 p=transform*vec4(position,1.);
        point=p.xyz;
        surfaceNormal=normalize(mat3(transform)*normal);
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 point, surfaceNormal;
      uniform samplerCube street;
      uniform float transmission,darkness;
      void main(){
        vec3 eye=normalize(cameraPosition-point);
        vec3 n=normalize(surfaceNormal);
        float edge=pow(1.-clamp(dot(n,eye),0.,1.),4.);
        vec3 r=reflect(-eye,n);
        vec3 delta=point-vec3(0.,1.1,12.85);
        if(n.z>.95 && abs(delta.z)<1.) r=normalize(r+delta/21.);
        vec3 outside=textureCube(street,r).rgb;
        vec3 interior=mix(vec3(.03,.035,.038),vec3(.09,.054,.025),darkness);
        vec3 tint=vec3(.82,.87,.9);
        vec3 color=mix(interior,outside*tint,.17+.68*edge);
        gl_FragColor=vec4(color,1.-transmission*(1.-edge));
        #include <colorspace_fragment>
      }`,
  })
}

function safetySign(exit,left=false) {
  const map=canvasMap((c,s)=>{
    c.fillStyle=exit?'#085b3b':'#c41930'
    c.fillRect(0,0,s,s)
    c.fillStyle=c.strokeStyle='#fff'
    c.lineCap=c.lineJoin='round'
    if(exit) {
      c.scale(1,3)
      c.font='bold 54px Arial, sans-serif'
      c.fillText('SAÍDA',left?80:8,64,160)
      if(left) {
        c.translate(s,0)
        c.scale(-1,1)
      }
      c.lineWidth=10
      c.beginPath()
      c.moveTo(182,43)
      c.lineTo(237,43)
      c.moveTo(215,22)
      c.lineTo(237,43)
      c.lineTo(215,64)
      c.stroke()
    } else {
      c.beginPath()
      c.roundRect(105,77,72,146,[29,29,5,5])
      c.fill()
      c.fillRect(131,50,19,42)
      c.lineWidth=13
      c.beginPath()
      c.moveTo(168,33)
      c.lineTo(128,50)
      c.lineTo(173,61)
      c.moveTo(132,59)
      c.quadraticCurveTo(62,49,69,129)
      c.stroke()
      c.fillRect(55,117,29,58)
    }
  })
  map.anisotropy=8
  return surface(0xffffff,{map,roughness:.54})
}

export function materials(manager) {
  const loader = new T.TextureLoader(manager)
  function texture(url, color=true) {
    const t = loader.load(assetUrl(url))
    t.colorSpace = color ? T.SRGBColorSpace : T.NoColorSpace
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.anisotropy = color ? 8 : 4
    return t
  }
  function maps(name, strength, rough=true) {
    const path = `/materials/${name}`
    return {
      map: texture(path+'.webp'),
      normalMap: texture(path+'-normal.webp',false),
      normalScale: new T.Vector2(strength,strength),
      roughnessMap: rough ? texture(path+'-rough.webp',false) : null,
    }
  }
  function finish(color, options, x, y=x) {
    const m = surface(color,options)
    m.userData.metres = [x,y]
    return m
  }
  const plaster = maps('plaster',.33)
  const facade=color=>finish(color,{...plaster,normalScale:new T.Vector2(.54,.54),roughness:.95},3.2)
  const stone = maps('granite',.31)
  const stairTiles = maps('ceramic',.25)
  for (const t of [stairTiles.map, stairTiles.normalMap, stairTiles.roughnessMap])
    t.repeat.set(width/1.2,depth/1.2)
  // Dezesseis faces com veios diferentes. O relevo da borda e o rejunte
  // usam mapas de uma única peça, também consultados pelo reflexo do piso.
  const floorTiles = maps('piso',.55)
  const side=.52
  floorTiles.map.repeat.set(width/(4*side),depth/(4*side))
  for (const t of [floorTiles.normalMap,floorTiles.roughnessMap])
    t.repeat.set(width/side,depth/side)
  const tiles = canvasMap((c,s) => {
    c.fillStyle='#f5f3ee'
    c.fillRect(0,0,s,s)
    c.strokeStyle='#aaa497'
    c.lineWidth=2.4
    c.strokeRect(0,0,s,s)
    c.fillStyle='#aaa497'
    c.fillRect(0,s/2-1.2,s,2.4)
  },512)
  tiles.wrapS = tiles.wrapT = T.RepeatWrapping
  tiles.anisotropy=8
  const grout=canvasMap((c,s)=>{
    c.fillStyle='#9a9a9a'
    c.fillRect(0,0,s,s)
    for (const [inset,color] of [[1,'#c7c7c7'],[2,'#eaeaea'],[4,'#ffffff']]){
      c.fillStyle=color
      for(const y of [0,s/2]) c.fillRect(inset,y+inset,s-2*inset,s/2-2*inset)
    }
  },512)
  grout.colorSpace=T.NoColorSpace
  grout.wrapS=grout.wrapT=T.RepeatWrapping
  grout.anisotropy=4
  const shade = new T.MeshBasicMaterial({
    map:canvasMap((c,s) => {
      const r = s/2, g = c.createRadialGradient(r,r,0,r,r,r)
      g.addColorStop(0,'#191008')
      g.addColorStop(.5,'#19100899')
      g.addColorStop(1,'#19100800')
      c.fillStyle=g
      c.fillRect(0,0,s,s)
    }), transparent:true, depthWrite:false, opacity:.68,
  })
  return {
    texture, shade,
    plaster: finish(0xfff8ef,plaster,1.6),
    ceiling: surface(0xfffbf4),
    paint: finish(0xfaf6f0,plaster,2),
    ivory: facade(facadePaint.ivory),
    graphite: facade(facadePaint.graphite),
    trim: finish(0xb8b6b2,plaster,1.5),
    base: finish(0x606265,plaster,1.4),
    tile: finish(0xe4e1d8,{map:tiles,bumpMap:grout,bumpScale:.0018,roughness:.255},.6,.6),
    floor: surface(0xffffff,{...floorTiles,roughness:.8,envMapIntensity:.32}),
    skirting: finish(0xffffff,{map:floorTiles.map,roughness:.28},width,depth),
    granite: finish(0xf6f6f6,{map:texture('/materials/bancada.webp'),roughness:.24,envMapIntensity:.5},.34),
    inox: surface(0xf7f6f0,{roughness:.17,metalness:.74,envMapIntensity:2}),
    step: finish(0xffefd5,{...stairTiles,roughness:.43,envMapIntensity:.4},width*.75,depth*.75),
    grout: surface(0x958a77,{roughness:.96}),
    wainscot: finish(0xf1e3cf,{...plaster,roughness:.74,normalScale:new T.Vector2(.7,.7)},.92),
    nosing: surface(0x1a1a1a,{normalMap:plaster.normalMap,roughness:.94,envMapIntensity:.14}),
    railing: surface(0x25252a,{metalness:.42,roughness:.46,envMapIntensity:.4}),
    fireRed: surface(0xcd1b27,{roughness:.29,metalness:.17}),
    fireSign: safetySign(false),
    exitSign: safetySign(true),
    exitLeft: safetySign(true,true),
    hallGlass: new T.MeshBasicMaterial({transparent:true,depthWrite:false}),
    hallBulb: new T.MeshBasicMaterial(),
    stone: finish(0xd6d2c9,{...stone,roughness:.49},.84),
    sill: finish(0x484444,{...stone,roughness:.42},.62),
    oak: finish(0x9d492d,{...maps('oak',.27),roughness:.42},.83,1.9),
    chrome: surface(0xdcdcdc,{metalness:.86,roughness:.21}),
    steel: surface(0xc0c7cd,{metalness:.73,roughness:.32}),
    enamel: surface(0xfffdfc,{roughness:.26}),
    water: surface(0x94bdc5,{roughness:.06,transparent:true,opacity:.49}),
    iron: surface(0x25282b,{metalness:.47,roughness:.4}),
    alu: surface(0xe6e8ea,{metalness:.32,roughness:.32,envMapIntensity:1.15}),
    rubber: surface(0x31333a),
    glass: surface(0xbddfea,{transparent:true,opacity:.085,roughness:.09,depthWrite:false,side:T.DoubleSide}),
    entryGlass: glazing(.56),
    outsideGlass: glazing(0),
    roof: finish(0x8e4d3a,{...plaster,roughness:.88},.74),
    grass: surface(0x5c7549,{roughness:1,envMapIntensity:.22}),
    paving: finish(0xeee9df,{map:texture('/materials/paving.webp'),roughness:.94},.76),
    concrete: finish(0xe6e2d9,{...maps('concrete',.6),roughness:.96},2.9),
    road: finish(0x959595,{...maps('asfalto',.7,false),roughness:1},3.6),
    bulb: new T.MeshBasicMaterial({color:0xf6f5ef}),
    lamp: new T.MeshBasicMaterial({color:0xfff1dd}),
  }
}
