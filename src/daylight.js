import * as T from 'three'
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { fixtureBounce } from './visualizacao/bounce.js'
import { skyDome } from './visualizacao/sky.js'
import { center, depth, height, level, width } from './plan.js'
import { front } from './front.js'

// Limita a contribuição das lâmpadas e das janelas ao ambiente de origem.
// A luz difusa continua entrando no corredor e pela passagem da cozinha.
const zones=`
  float zone(vec3 p) {
    if (p.x> -1.41 && p.x<1.21 && p.z>7.67 && p.z<12.25 && p.y<2.71) return 7.;
    if (p.y<-.07 || p.y>2.73 || p.z<-.06 || p.z>12.29 || p.x<-.07) return 0.;
    if (p.z>7.605 && p.x<1.275) return 0.;
    if (p.x>(p.z>6.545 && p.z<9.405?6.31:4.27)) return 0.;
    if (p.z>9.405) return 1.;
    if (p.z>6.545 && (p.x>1.075 || p.z>7.52)) return 2.;
    if (p.z<2.575 && p.x<1.275) return 6.;
    if (p.x<1.075) return 3.;
    return p.z<3.615?4.:5.;
  }
  float spillFactor(float a, vec3 lightInView) {
    float b=zone(cameraPosition + lightInView*mat3(viewMatrix));
    if(a==b) return 1.;
    if(a==7. || b==7.) return .032;
    if(a*b==0.) return .025;
    if(a+b==3.) return .54;
    if(a==3. || b==3.) return .24;
    return .052;
  }
`
// Só o sol projeta sombras. O Three normalmente expande uma cópia de todo
// o cálculo físico por lâmpada e janela, em cada variante de material.
// Mantenha os dois laços compactos e descarte luzes sem contribuição antes
// das leituras das tabelas de iluminação. Preserve o laço de sombras do sol.
function lightChunk(filtered) {
  return T.ShaderChunk.lights_fragment_begin
    .replace(/#pragma unroll_loop_start\s*for \( int i = 0; i < NUM_(POINT|RECT_AREA)_LIGHTS; i \+\+ \) \{[\s\S]*?#pragma unroll_loop_end/g,
      (_,type)=>type==='POINT'?`
        for(int i=0; i<NUM_POINT_LIGHTS; ++i) {
          pointLight=pointLights[i];
          if(pointLight.color==vec3(0.)) continue;
          vec3 offset=pointLight.position-geometryPosition;
          if(pointLight.distance>0. && dot(offset,offset)>=pointLight.distance*pointLight.distance) continue;
          ${filtered?'pointLight.color*=spillFactor(receiverZone,pointLight.position);':''}
          getPointLightInfo(pointLight,geometryPosition,directLight);
          RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
        }`:`
        for(int i=0; i<NUM_RECT_AREA_LIGHTS; ++i) {
          rectAreaLight=rectAreaLights[i];
          vec3 offset=rectAreaLight.position-geometryPosition;
          if(dot(cross(rectAreaLight.halfWidth,rectAreaLight.halfHeight),offset)<0.) continue;
          if(navigating) {
            float d2=dot(offset,offset);
            if(d2>=64.) continue;
            rectAreaLight.color*=1.-smoothstep(25.,64.,d2);
          }
          ${filtered?'rectAreaLight.color*=spillFactor(receiverZone,rectAreaLight.position);':''}
          RE_Direct_RectArea(rectAreaLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
        }`)
}
const allLights=lightChunk(false)
const roomLights=`
  float receiverZone=zone(cameraPosition-vViewPosition*mat3(viewMatrix));
  ${lightChunk(true)}
  if(receiverZone>0. && receiverZone<7.) irradiance*=receiverZone==3.?.55:.73;
`

// Horários visuais, inspirados no VistaReal3D. A trajetória do sol é ilustrativa.
const times=[
  {at:7, sun:0xffd39a, power:3.25, sky:0xffe8d2, fill:.9, diffuse:3.4, zenith:0x4c7db0, horizon:0xffd39a, clouds:0xffe9d5, dir:[-1.4,.54,1], night:0},
  {at:12, sun:0xfff0dc, power:4.8, sky:0xd2e7ff, fill:1.3, diffuse:4.7, zenith:0x1f62b6, horizon:0xa9d6fb, clouds:0xffffff, dir:[-.16,1.26,1], night:0},
  {at:16, sun:0xffe9cc, power:3.55, sky:0xdeecff, fill:1.05, diffuse:4.5, zenith:0x2668b8, horizon:0xb4d7f7, clouds:0xfff5e6, dir:[.76,.61,1], night:0},
  {at:18, sun:0xffa45c, power:2.9, sky:0xffd5b8, fill:.65, diffuse:2.1, zenith:0x4b5798, horizon:0xff975b, clouds:0xffb680, dir:[1.6,.29,.85], night:.12},
  {at:19, sun:0xff7f5c, power:0, sky:0x7d89cc, fill:.42, diffuse:.76, zenith:0x162653, horizon:0xd97868, clouds:0x986782, dir:[1.6,.02,.6], night:.61},
  {at:20, sun:0xb2cfff, power:.34, sky:0x90adf5, fill:.24, diffuse:.25, zenith:0x081533, horizon:0x385789, clouds:0x3a4c78, dir:[.25,.83,1], night:1},
]
export function daylight(scene, renderer, m, home, exterior) {
  RectAreaLightUniformsLib.init()
  const pmrem = new T.PMREMGenerator(renderer)
  const studio = new RoomEnvironment()
  const env = pmrem.fromScene(studio,.04)
  studio.dispose()
  pmrem.dispose()
  scene.environment=env.texture
  const navigating={value:false}
  const filtered=new Set(Object.values(m))
  const prepared=new WeakSet()
  function prepare(group) {
    group.traverse(({material})=>{
      if(!material?.isMeshStandardMaterial || prepared.has(material)) return
      prepared.add(material)
      const local=filtered.has(material)
      const original=material.onBeforeCompile
      const key=material.customProgramCacheKey()+':windows:'+local
      material.customProgramCacheKey=()=>key
      material.onBeforeCompile=function(shader,renderer){
        original.call(this,shader,renderer)
        shader.uniforms.navigating=navigating
        shader.fragmentShader=shader.fragmentShader
          .replace('void main() {',`uniform bool navigating;\n${local?zones:''}\nvoid main() {`)
          .replace('#include <lights_fragment_begin>',local?roomLights:allLights)
      }
    })
  }
  prepare(scene)
  const sun=new T.DirectionalLight()
  sun.castShadow=true
  const maxResolution=Math.min(renderer.capabilities.maxTextureSize,matchMedia('(pointer: coarse)').matches?2048:4096)
  sun.shadow.normalBias=.006
  sun.shadow.bias=-.00005
  sun.shadow.radius=2.35
  const ambient=new T.HemisphereLight(0xffffff,0xffedda,1)
  const dome=skyDome(m.texture('/materials/ceu.webp'))
  const u=dome.material.uniforms
  scene.add(dome,sun,sun.target,ambient)
  const portals=home.portals.map(({frame,w,h})=>{
    const area=new T.RectAreaLight(0xffffff,1,w,h)
    area.position.z=-.094
    frame.add(area)
    return area
  })
  // A janela do último andar e a entrada envidraçada iluminam os dois
  // lances por dentro. A intensidade acompanha o céu durante o passeio.
  const pane=front.stair
  const skylight=new T.RectAreaLight(0xffffff,1,pane.w,pane.h)
  skylight.position.set(center,pane.sill+pane.h/2,depth-.03)
  const doorway=new T.RectAreaLight(0xffffff,1,2.48,2.05)
  doorway.position.set(center,level.street+1.05,depth-.03)
  scene.add(skylight,doorway)
  const entrance=new T.PointLight(0xffdcab,0,9,1.7)
  entrance.position.set(-.1,-.4,14.16)
  scene.add(entrance)
  scene.fog=new T.FogExp2(0xcfe1ee,.005)
  let reflection, reflectedTime
  const bounce=fixtureBounce({room:{left:0,right:width,front:0,back:depth,height}},home.lamps.map(f=>f.lamp))
  // A câmera do piso esconde o pavimento inferior. As luzes devem continuar
  // no mesmo espaço e em igual número para reutilizar os programas da vista.
  for(const lamp of exterior.lamps) scene.attach(lamp)
  scene.userData.belowFloor=exterior.lower
  let previousHour, previousOutside
  function update(hour, light, outside, overrides, smallShadows, changingTime) {
    const resolution=Math.min(maxResolution,smallShadows?2048:4096)
    if(sun.shadow.mapSize.x!==resolution) {
      sun.shadow.map?.dispose()
      sun.shadow.map=null
      sun.shadow.mapSize.set(resolution,resolution)
      renderer.shadowMap.needsUpdate=true
    }
    // Durante o arraste do horário, reutilize o mapa até o sol parar.
    if((!changingTime && hour!==previousHour) || outside!==previousOutside) renderer.shadowMap.needsUpdate=true
    if(!changingTime) previousHour=hour
    previousOutside=outside
    const i=times.findIndex(t=>t.at>=hour)
    const a=times[Math.max(0,i-1)], b=times[i]
    const f=(hour-a.at)/(b.at-a.at||1)
    const value=k=>T.MathUtils.lerp(a[k],b[k],f)
    const color=k=>new T.Color(a[k]).lerp(new T.Color(b[k]),f)
    const night=value('night'), on=light ?? (hour>=18.5)
    const dir=new T.Vector3(...a.dir).lerp(new T.Vector3(...b.dir),f).normalize()
    const size=outside?21:8.5
    sun.target.position.set(outside?0:3,outside?-1:1,outside?13:6.1)
    sun.position.copy(sun.target.position).addScaledVector(dir,38)
    Object.assign(sun.shadow.camera,{left:-size,right:size,top:size,bottom:-size,near:1,far:80})
    sun.shadow.camera.updateProjectionMatrix()
    sun.color.copy(color('sun'))
    sun.intensity=value('power')
    ambient.color.copy(color('sky'))
    ambient.groundColor.set(0xffead7).lerp(new T.Color(0x8593b7),night)
    ambient.intensity=value('fill')*.88
    scene.environmentIntensity=.165-.144*night+(on?.067:0)
    for (const l of portals) {
      l.color.copy(color('sky'))
      l.intensity=value('diffuse')*1.27
    }
    skylight.color.copy(color('sky'))
    skylight.intensity=value('diffuse')*2.45
    doorway.color.copy(skylight.color)
    doorway.intensity=value('diffuse')*.18
    m.hallGlass.color.copy(color('sky')).multiplyScalar(value('diffuse')*1.5)
    m.hallGlass.opacity=.74-night*.61
    let pattern=0
    for (const {lamp,bulb,rocker,room} of home.lamps) {
      const lit=overrides[room]??on
      lamp.intensity=lit?4.65:0
      bulb.material.color.set(lit?0xffdfb5:0xefede4).multiplyScalar(lit?5:.75-.66*night)
      rocker.rotation.x=lit?-.18:.18
      pattern=pattern*2+Number(lit)
    }
    for (const [i,l] of exterior.lamps.entries()) l.intensity=(i<3?.38:.52)+night*(i<3?4.14:2.66)
    bounce.update(pattern)
    m.hallBulb.color.set(0xfff2db).multiplyScalar(.68+night*5)
    m.lamp.color.set(0xffd9ac).multiplyScalar(.75+night*4)
    exterior.beam.opacity=night*.72
    entrance.intensity=night*8
    scene.fog.color.copy(color('horizon'))
    scene.background=color('horizon')
    u.sunDir.value.copy(dir)
    u.sunColor.value.copy(sun.color)
    u.zenith.value.copy(color('zenith'))
    u.horizon.value.copy(color('horizon'))
    u.cloudColor.value.copy(color('clouds'))
    u.glare.value=1-night
    u.darkness.value=night
    scene.userData.daylight={direction:dir.toArray(),sun:sun.color.toArray(),glare:1-night}
    // A sonda na fachada acompanha as mudanças de luz do céu e da rua.
    if (outside && !changingTime && reflectedTime!==hour) {
      reflection??=new T.WebGLCubeRenderTarget(256,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
      const probe=new T.CubeCamera(.1,150,reflection)
      probe.position.set(0,1.1,12.85)
      m.outsideGlass.visible=m.entryGlass.visible=false
      u.exposure.value=1
      probe.update(renderer,scene)
      for (const glass of [m.outsideGlass,m.entryGlass]) {
        glass.visible=true
        glass.uniforms.street.value=reflection.texture
      }
      reflectedTime=hour
    }
    // Exposição para o interior: o céu visto pela janela é mais luminoso
    // que as paredes. Preserve essa diferença no reflexo antes do tone mapping.
    u.exposure.value=outside?1:1+.13*value('diffuse')
    m.outsideGlass.uniforms.darkness.value=m.entryGlass.uniforms.darkness.value=night
  }
  return {update,bounce,prepare,navigating,dispose:()=>{env.dispose(); reflection?.dispose(); sun.shadow.dispose(); bounce.texture.dispose()}}
}
