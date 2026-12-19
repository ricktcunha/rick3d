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
function filterLighting(shader) {
  const lights=T.ShaderChunk.lights_fragment_begin
    .replace('pointLight = pointLights[ i ];',`$&
      pointLight.color *= spillFactor(receiverZone,pointLight.position);`)
    .replace('rectAreaLight = rectAreaLights[ i ];',`$&
      rectAreaLight.color *= spillFactor(receiverZone,rectAreaLight.position);`)
  shader.fragmentShader=shader.fragmentShader
    .replace('void main() {',zones+'\nvoid main() {')
    .replace('#include <lights_fragment_begin>',`
      float receiverZone=zone(cameraPosition-vViewPosition*mat3(viewMatrix));
      ${lights}
        if(receiverZone>0. && receiverZone<7.) irradiance*=receiverZone==3.?.55:.73;
    `)
}

// Horários visuais, inspirados no VistaReal3D. A trajetória do sol é ilustrativa.
const times=[
  {at:7, sun:0xffdaab, power:3.1, sky:0xffeee0, fill:.92, diffuse:3.4, zenith:0x5487b0, horizon:0xffdda6, clouds:0xfff0e2, dir:[-1.4,.54,1], night:0},
  {at:12, sun:0xffefd8, power:4.5, sky:0xd9eaff, fill:1.4, diffuse:4.7, zenith:0x276dbc, horizon:0xc4e7ff, clouds:0xffffff, dir:[-.16,1.26,1], night:0},
  {at:16, sun:0xffead0, power:3.35, sky:0xe3efff, fill:1.1, diffuse:4.5, zenith:0x2f72c2, horizon:0xd8eaff, clouds:0xfff7e8, dir:[.76,.61,1], night:0},
  {at:18, sun:0xffac68, power:2.82, sky:0xffdac1, fill:.72, diffuse:2.1, zenith:0x585f9a, horizon:0xff9f65, clouds:0xffbf8d, dir:[1.6,.29,.85], night:.12},
  {at:19, sun:0xff8261, power:0, sky:0x818ccd, fill:.45, diffuse:.76, zenith:0x182857, horizon:0xda7c6c, clouds:0x9b6883, dir:[1.6,.02,.6], night:.61},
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
  for(const material of Object.values(m))
    if(material.isMeshStandardMaterial) material.onBeforeCompile=filterLighting
  const sun=new T.DirectionalLight()
  sun.castShadow=true
  const resolution=Math.min(renderer.capabilities.maxTextureSize,matchMedia('(pointer: coarse)').matches?2048:4096)
  sun.shadow.mapSize.set(resolution,resolution)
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
  scene.fog=new T.FogExp2(0xdcebf5,.009)
  let reflection, reflectedTime
  const bounce=fixtureBounce({room:{left:0,right:width,front:0,back:depth,height}},home.lamps)
  scene.userData.belowFloor=exterior.lower
  function update(hour, light, outside) {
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
    for (const l of home.lamps) l.intensity=on?4.65:0
    for (const [i,l] of exterior.lamps.entries()) l.intensity=(i<3?.38:.52)+night*(i<3?4.14:2.66)
    bounce.update(on)
    m.hallBulb.color.set(0xfff2db).multiplyScalar(.68+night*5)
    m.bulb.color.set(on?0xffdfb5:0xefede4).multiplyScalar(on?5:.75-.66*night)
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
    if (!reflection) {
      reflection=new T.WebGLCubeRenderTarget(256,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
    }
    if (reflectedTime!==Math.round(hour*2)) {
      const probe=new T.CubeCamera(.1,150,reflection)
      probe.position.set(0,1.1,12.85)
      m.outsideGlass.visible=m.entryGlass.visible=false
      u.exposure.value=1
      // No acesso direto a um cômodo, a sonda pode ser a primeira câmera a renderizar.
      renderer.shadowMap.needsUpdate=true
      probe.update(renderer,scene)
      for (const glass of [m.outsideGlass,m.entryGlass]) {
        glass.visible=true
        glass.uniforms.street.value=reflection.texture
      }
      reflectedTime=Math.round(hour*2)
    }
    // Exposição para o interior: o céu visto pela janela é mais luminoso
    // que as paredes. Preserve essa diferença no reflexo antes do tone mapping.
    u.exposure.value=outside?1:1+.82*value('diffuse')
    m.outsideGlass.uniforms.darkness.value=m.entryGlass.uniforms.darkness.value=night
    renderer.shadowMap.needsUpdate=true
  }
  return {update,bounce,dispose:()=>{env.dispose(); reflection?.dispose(); sun.shadow.dispose(); bounce.texture.dispose()}}
}
