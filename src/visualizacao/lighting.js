import * as T from 'three'
import { profiles } from './quality'
import { roomRenderer } from './visibility'

// A depth-aware ambient occlusion pass. Reconstructing positions from the same
// depth buffer as the colour pass keeps contact shadows attached during edits.
const vertexShader = `varying vec2 vUv;
  void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`
const ambient = `
  uniform highp sampler2D zBuffer;
  uniform sampler2D frame;
  uniform highp sampler3D spill;
  uniform mat4 eye;
  uniform vec3 spillOrigin, spillSpan;
  uniform vec2 pixel, lens, range;
  uniform int rays;
  uniform ivec2 aoSize;
  vec3 pos(ivec2 samplePixel){
    vec2 uv=(vec2(samplePixel)+.5)*pixel;
    float z = range.x / (range.y - texelFetch(zBuffer,samplePixel,0).x);
    return vec3((uv*2.-1.)*lens,-1.) * z;
  }
  vec3 slope(vec3 p,ivec2 centre,ivec2 stepPx,ivec2 size){
    if(any(lessThan(centre,stepPx))) return pos(centre+stepPx)-p;
    if(any(greaterThanEqual(centre+stepPx,size))) return p-pos(centre-stepPx);
    vec3 a=pos(centre+stepPx)-p, b=p-pos(centre-stepPx);
    return abs(a.z)<abs(b.z)?a:b;
  }
  void main(){
    // At half resolution every AO centre falls on a depth texel boundary.
    // Choose the centre once, then use distinct integer neighbours: rounding
    // UVs independently can collapse a slope to zero in entire columns.
    ivec2 size=textureSize(zBuffer,0);
    if(any(lessThan(size,ivec2(2)))) { gl_FragColor=vec4(0.); return; }
    ivec2 centre=((2*ivec2(gl_FragCoord.xy)+1)*size)/(2*aoSize);
    vec3 p=pos(centre);
    if(-p.z>32.) { gl_FragColor=vec4(0.); return; }
    vec3 n=normalize(cross(slope(p,centre,ivec2(1,0),size),slope(p,centre,ivec2(0,1),size)));
    float turn=6.2831853*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    vec2 ray=vec2(cos(turn),sin(turn));
    vec2 scale=vec2(.49)/(-p.z*abs(lens));
    float shade=0.;
    vec3 bounce=vec3(0.);
    for(int i=0;i<rays;i++){
      float t=(float(i)+.7)/float(rays);
      vec2 offset=ray*(scale*t*t+pixel*1.4);
      vec2 pt=(vec2(centre)+.5)*pixel+offset;
      vec3 delta=pos(clamp(ivec2(pt*vec2(size)),ivec2(0),size-1))-p;
      float d2=max(dot(delta,delta),.000001);
      float falloff=max(0.,1.-d2*.82)/(1.+d2*5.);
      float cosine=dot(n,delta)*inversesqrt(d2);
      float weight=max(0.,cosine-.04-.0012*inversesqrt(d2))*falloff;
      shade+=weight;
      // Approximate one local bounce using visible surfaces only. Clamp bright
      // sources so a lamp or window cannot produce a halo around silhouettes.
      vec3 radiance=min(texture2D(frame,pt).rgb,vec3(1.2));
      // A broader lobe for diffuse light than for contact occlusion. Reject
      // off-screen taps instead of stretching the last row of bright pixels.
      if(all(greaterThanEqual(pt,vec2(0.))) && all(lessThanEqual(pt,vec2(1.))))
        bounce+=radiance*weight*(1.+1.7*smoothstep(.002,.24,d2));
      ray=mat2(-.73737,.67549,-.67549,-.73737)*ray;
    }
    float norm=1./float(rays);
    vec3 cell=((eye*vec4(p,1.)).xyz-spillOrigin)/spillSpan;
    vec3 local=textureLod(spill,cell,0.).rgb;
    gl_FragColor=vec4(bounce*norm*1.3+local*.92,min(.82,shade*norm*4.85));
  }`
// Extract only high-energy highlights. The four bilinear reads integrate a
// 4x4 block; mip levels then provide two soft radii without a full-size blur.
const highlights = `
  varying vec2 vUv;
  uniform vec2 pixel;
  uniform sampler2D frame;
  vec3 bright(vec2 p){
    vec3 c=texture2D(frame,p).rgb;
    float l=dot(c,vec3(.2126,.7152,.0722));
    return min(c,vec3(5.))*smoothstep(1.35,3.4,l);
  }
  void main(){
    vec2 d=vec2(pixel.x,-pixel.y);
    vec3 sum=bright(vUv+pixel)+bright(vUv-pixel)+bright(vUv+d)+bright(vUv-d);
    gl_FragColor=vec4(sum*.05,1.);
  }`
// Sample the depth of the solar disc once per quad vertex. A roof hides the
// flare completely; branches and wires only obscure part of the source.
const compositeVertex = `
  varying vec2 vUv;
  varying float visibility;
  uniform sampler2D zBuffer, frame;
  uniform vec3 sunScreen;
  uniform vec2 lens;
  void main(){
    vUv = uv;
    gl_Position = vec4(position.xy,0.,1.);
    visibility = 0.;
    if (sunScreen.z > 0.) {
      for (int y=-1; y<=1; y++) for (int x=-1; x<=1; x++) {
        vec2 p = sunScreen.xy + vec2(float(x),float(y)) * .004 / lens;
        float clear = step(.999999, textureLod(zBuffer,p,0.).r);
        #ifdef HDR
          // Clouds have no depth. Only the unobscured disc exceeds cloud white.
          clear *= smoothstep(1.6, 7., textureLod(frame,p,0.).r);
        #endif
        visibility += clear;
      }
      visibility *= sunScreen.z / 9.;
    }
  }`
const composite = `
  varying vec2 vUv;
  varying float visibility;
  uniform vec3 sunScreen, sunColor;
  uniform sampler2D frame, occlusion, zBuffer, reflection;
  uniform sampler2D highlights;
  uniform float glowLevel;
  uniform float sharpness;
  uniform vec2 pixel,range,lens;
  uniform mat4 eye;
  uniform mat4 floorInverse;
  uniform vec2 floorSize;
  uniform float floorLevel;
  uniform vec2 tileRepeat;
  uniform sampler2D roughnessMap, normalMap, floorShade;
  uniform float finish;
  uniform bool porcelain, laminate;
  uniform float crop, blur, mirrorWeight;
  float depth(vec2 uv){return range.x/(range.y-texture2D(zBuffer,uv).x);}
  float ghost(vec2 p, float size){
    float r = length(p)/size;
    return (1.-smoothstep(.86,1.,r)) * (.46 + .54*r*r);
  }
  vec3 flare(vec2 uv){
    vec2 aspect = vec2(lens.x/lens.y,1.);
    vec2 p = (uv-.5)*aspect;
    vec2 s = (sunScreen.xy-.5)*aspect;
    vec2 q = p-s;
    float r = length(q);
    float angle = atan(q.y,q.x);
    float rays = pow(abs(cos(6.*angle+.34)),42.);
    vec3 light = sunColor * (.29*exp(-r*6.) + rays*.68*exp(-r*15.));
    light += sunColor*.17*exp(-abs(q.y)*330.-abs(q.x)*5.);
    vec3 ghosts = vec3(.28,.67,1.) * ghost(p-.62*s,.028)
                + vec3(.32,1.,.73) * ghost(p+.42*s,.039)
                + vec3(.65,.46,1.) * ghost(p+.56*s,.017)
                + vec3(1.,.54,.22) * ghost(p+1.14*s,.088);
    return light + ghosts * .12 * smoothstep(.025,.24,length(s));
  }
  void main(){
    vec2 uv=(vUv-.5)*crop+.5;
    float z=depth(uv);
    vec4 indirect=vec4(0.);
    float weights=0.;
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
      if(sharpness>0. && x!=0 && y!=0) continue;
      vec2 pt=uv+vec2(float(x),float(y))*pixel*1.7;
      float w=1./(1.+abs(depth(pt)-z)*90.);
      indirect+=texture2D(occlusion,pt)*w;
      weights+=w;
    }
    vec3 c=texture2D(frame,uv).rgb;
    // Local contrast recovery on upscaled navigation frames. Limit the
    // correction around lettering and specular highlights to avoid ringing.
    if(sharpness>0.){
      vec3 l=texture2D(frame,uv-vec2(pixel.x,0.)).rgb;
      vec3 r=texture2D(frame,uv+vec2(pixel.x,0.)).rgb;
      vec3 u=texture2D(frame,uv+vec2(0.,pixel.y)).rgb;
      vec3 d=texture2D(frame,uv-vec2(0.,pixel.y)).rgb;
      vec3 span=max(max(l,r),max(u,d))-min(min(l,r),min(u,d));
      c=max(vec3(0.),c+sharpness*(c-.25*(l+r+u+d))/(1.+6.*span));
    }
    // Project back onto the main floor's UVs. Keep the pavement, secondary
    // floors, furniture and the matte grout out of the polished reflection.
    vec3 ray=vec3((uv*2.-1.)*lens,-1.);
    vec3 direction=mat3(eye)*ray;
    vec3 world=eye[3].xyz+direction*z;
    // Resolved MSAA depth can come from an off-centre sample. Allow one
    // source pixel in world space so distant tiles don't lose their reflection.
    float pixelHeight=z*fwidth(direction.y)/crop;
    vec2 floorUV=(floorInverse*vec4(world,1.)).xy/floorSize+.5;
    vec2 tile=floorUV*tileRepeat;
    vec2 dx=dFdx(tile),dy=dFdy(tile);
    bool onFloor=abs(world.y-floorLevel)<.002+pixelHeight && all(lessThan(abs(floorUV-.5),vec2(.5)));
    // The finish maps repeat once per tile. Lock the kiln variation to it.
    float variation=0.;
    // O retângulo do piso inclui a caixa da escada e os recuos laterais.
    // A máscara reserva o valor máximo para os pontos fora do contorno.
    float contact=textureLod(floorShade,floorUV,0.).r;
    onFloor=onFloor && contact<.5;
    bool wood=laminate && (world.z>=9.405 || (world.z<6.47 && world.x>1.15));
    if(onFloor && porcelain && !wood){
      vec2 id=floor(tile);
      variation=fract(52.982*fract(dot(id,vec2(.06711,.00584))))-.5;
      c*=1.+vec3(.054,.048,.042)*variation;
    }
    if(mirrorWeight>0. && onFloor && !wood){
      float rough=textureGrad(roughnessMap,tile,dx,dy).g*finish+.024*variation;
      vec2 slope=textureGrad(normalMap,tile,dx,dy).rg*2.-1.;
      float grazing=1.-clamp((eye[3].y-floorLevel)/(z*length(ray)),0.,1.);
      float fresnel=(.14+.69*pow(grazing,3.5))*(1.-smoothstep(.25,.47,rough));
      vec2 shift=vec2(dot(eye[0].xz,slope),dot(eye[1].xz,slope))*.045;
      vec3 mirrored=textureLod(reflection,vec2(uv.x,1.-uv.y)+shift,max(0.,blur+log2(max(.04,rough*rough)))).rgb;
      c=mix(c,mirrored,fresnel*mirrorWeight);
    }
    if(onFloor) c*=1.-contact;
    indirect/=weights;
    // Suavize a granulação das sombras de contato com poucas amostras.
    if(sharpness>0.) indirect.a*=.78;
    // Allow some fill in deep shadows, tapering off on sunlit surfaces.
    vec3 receiver=sqrt(max(c,vec3(0.))) / (1. + c);
    c=c*(1.-indirect.a)+receiver*indirect.rgb;
    if(glowLevel>=0.){
      c+=.31*textureLod(highlights,uv,glowLevel).rgb
        +.24*textureLod(highlights,uv,glowLevel+1.5).rgb;
    }
    if (visibility > 0.) c += visibility * flare(uv);
    // Filmic tone mapping. The ACES fit keeps highlights luminous instead of
    // flattening them into pastel, while darker surfaces retain their depth.
    c=max(c,vec3(0.))*1.06;
    c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
    // Restore a little saturation after the curve; warm the lights and cool
    // the deepest shadows slightly so plaster, timber and sky stay distinct.
    float luma=dot(c,vec3(.2126,.7152,.0722));
    c=mix(vec3(luma),c,1.13);
    c*=mix(vec3(.975,1.,1.035),vec3(1.025,1.,.972),smoothstep(.14,.86,luma));
    // Subtle vignette keeps the eye on the centre of the framing.
    vec2 vignette=vUv-.5;
    c*=1.-.14*dot(vignette,vignette);
    // Ordered dither prevents banding in the sky and wall gradients after
    // 8-bit output without lifting the black level.
    c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
    gl_FragColor=vec4(max(c,vec3(0.)),1.);
    #include <colorspace_fragment>
  }`

export function createLighting(renderer, { floor, floorShade, bounce, exterior }) {
  const renderRoom = roomRenderer(renderer, exterior)
  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  const frameOptions = {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    colorSpace: hdr ? T.LinearSRGBColorSpace : T.SRGBColorSpace,
  }
  // Alternar entre o passeio e a foto não deve destruir e recriar os
  // buffers de cor, profundidade e MSAA a cada pausa do mouse.
  const targets = () => ({
    frame: new T.WebGLRenderTarget(1, 1, {
      ...frameOptions, depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
    }),
    ao: new T.WebGLRenderTarget(1, 1, { depthBuffer: false }),
  })
  const still = targets(), motion = targets()
  const glow = new T.WebGLRenderTarget(1, 1, {
    depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter,
  })
  const reflection = new T.WebGLRenderTarget(1, 1, {
    ...frameOptions,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const mirror = new T.PerspectiveCamera()
  mirror.matrixAutoUpdate = false
  const flip = new T.Matrix4().makeScale(1, -1, 1)
  const clip = new T.Matrix4()
  const frustum = new T.Frustum()
  const localEye = new T.Vector3()
  floor.geometry.computeBoundingBox()
  const bounds = floor.geometry.boundingBox
  const { width, height } = floor.userData.dimensions
  // Na proposta com laminado, só cozinha e corredor refletem no plano principal.
  // O eixo Y local aponta para os fundos do apartamento (-Z no mundo).
  const tiles = [
    new T.Box3(new T.Vector3(1.075-width/2,height/2-9.405,0),new T.Vector3(width/2,height/2-6.47,0)),
    new T.Box3(new T.Vector3(-width/2,height/2-7.53,0),new T.Vector3(1.15-width/2,height/2-2.5,0)),
  ]
  const { roughnessMap, normalMap, roughness } = floor.material
  const uniforms = {
    reflection: { value: reflection.texture },
    eye: { value: new T.Matrix4() },
    floorInverse: { value: new T.Matrix4() },
    floorSize: { value: new T.Vector2(width, height) },
    floorLevel: { value: 0 },
    floorShade: { value: floorShade },
    spill: { value: bounce.texture },
    spillOrigin: { value: bounce.origin },
    spillSpan: { value: bounce.span },
    tileRepeat: { value: roughnessMap.repeat },
    roughnessMap: { value: roughnessMap },
    normalMap: { value: normalMap },
    finish: { value: roughness },
    porcelain: { value: false },
    laminate: { value: false },
    blur: { value: 0 },
    mirrorWeight: { value: 0 },
    rays: { value: 24 },
    aoSize: { value: new T.Vector2() },
    pixel: { value: new T.Vector2() },
    lens: { value: new T.Vector2() },
    range: { value: new T.Vector2() },
    zBuffer: { value: null },
    frame: { value: null },
    occlusion: { value: null },
    highlights: { value: glow.texture },
    glowLevel: { value: -1 },
    sharpness: { value: 0 },
    crop: { value: 1 },
    sunScreen: { value: new T.Vector3() },
    sunColor: { value: new T.Color() },
  }
  const pass = (fragmentShader, vertex = vertexShader) =>
    new T.ShaderMaterial({ vertexShader: vertex, fragmentShader, uniforms, depthTest: false, depthWrite: false })
  const shadow = pass(ambient),
    extract = pass(highlights),
    final = pass(composite, compositeVertex)
  if (hdr) final.defines.HDR = 1
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), shadow)
  quad.frustumCulled = false
  const screen = new T.OrthographicCamera()
  return {
    addGroup: renderRoom.addGroup,
    compile(group, camera, scene) {
      // Os materiais da casa são usados primeiro no alvo HDR linear.
      const previous = renderer.getRenderTarget()
      renderer.setRenderTarget(still.frame)
      try {
        return renderer.compileAsync(group, camera, scene)
      } finally {
        renderer.setRenderTarget(previous)
      }
    },
    draw(scene, camera, target = null, face = 0, overscan = 1, profile = profiles.high, scale = 1, inside = false) {
      if (target?.isWebGLCubeRenderTarget) profile = profiles.ultra
      const w = Math.round((target?.width ?? renderer.domElement.width) * overscan * scale)
      const h = Math.round((target?.height ?? renderer.domElement.height) * overscan * scale)
      uniforms.sharpness.value = (1 - scale) * 1.8
      if (!w || !h) return
      const { frame, ao } = scale < 1 ? motion : still
      const samples = Math.min(profile.samples, renderer.capabilities.maxSamples)
      if (samples !== frame.samples) {
        frame.dispose()
        frame.samples = samples
      }
      frame.setSize(w, h)
      ao.setSize(Math.ceil(w * profile.ao), Math.ceil(h * profile.ao))
      uniforms.frame.value = frame.texture
      uniforms.zBuffer.value = frame.depthTexture
      uniforms.occlusion.value = ao.texture
      uniforms.aoSize.value.set(ao.width, ao.height)
      uniforms.rays.value = profile.rays
      const { near, far, projectionMatrix } = camera
      uniforms.range.value.set((near * far) / (far - near), far / (far - near))
      uniforms.lens.value.set(1 / projectionMatrix.elements[0], 1 / projectionMatrix.elements[5])
      uniforms.pixel.value.set(1 / w, 1 / h)
      uniforms.crop.value = 1 / overscan
      renderer.setRenderTarget(frame)
      renderRoom(scene, camera, false, scale < 1 || !profile.mirror, inside)
      // A panorama has no single optical axis. Keep the atmospheric glow
      // but omit camera-dependent lens ghosts across the six face boundaries.
      const day = scene.userData.daylight
      const sun = uniforms.sunScreen.value
      sun.z = 0
      if (day?.glare && !target?.isWebGLCubeRenderTarget) {
        sun.fromArray(day.direction).transformDirection(camera.matrixWorldInverse)
        if (sun.z < 0) {
          sun.applyMatrix4(projectionMatrix).multiplyScalar(0.5).addScalar(0.5)
          const margin = Math.min(sun.x, sun.y, 1 - sun.x, 1 - sun.y)
          sun.z = day.glare * T.MathUtils.smoothstep(margin, 0, 0.08)
          uniforms.sunColor.value.fromArray(day.sun)
        } else sun.z = 0
      }
      // Follow the editable floor plane and its UVs even after a rotation.
      uniforms.eye.value.copy(camera.matrixWorld)
      // Outside the room, transition to the prefiltered probe. In the room,
      // test the actual rectangle (not its oversized sphere) in local space.
      let visible = true
      for (let p = floor; p && visible; p = p.parent) visible = p.visible
      uniforms.floorLevel.value = visible ? floor.matrixWorld.elements[13] : -1000
      if (visible) uniforms.floorInverse.value.copy(floor.matrixWorld).invert()
      uniforms.mirrorWeight.value = 0
      uniforms.porcelain.value = floor.material.roughnessMap === roughnessMap
      uniforms.laminate.value = !!floor.userData.laminate
      if (visible && profile.mirror && uniforms.porcelain.value) {
        localEye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(uniforms.floorInverse.value)
        clip.multiplyMatrices(projectionMatrix, camera.matrixWorldInverse).multiply(floor.matrixWorld)
        frustum.setFromProjectionMatrix(clip)
        const visibleTile = uniforms.laminate.value ? tiles.some(box=>frustum.intersectsBox(box)) : frustum.intersectsBox(bounds)
        if (localEye.z > 0 && visibleTile) {
          localEye.z = 0
          uniforms.mirrorWeight.value = 1 - T.MathUtils.smoothstep(bounds.distanceToPoint(localEye), 0.4, 3)
        }
      }
      if (uniforms.mirrorWeight.value > 0) {
        const rh = Math.max(1, Math.round(h * profile.mirror))
        reflection.setSize(Math.max(1, Math.round(w * profile.mirror)), rh)
        uniforms.blur.value = Math.log2(rh * 0.175)
        mirror.matrix.multiplyMatrices(flip, camera.matrixWorld).multiply(flip)
        mirror.matrix.elements[13] += 2 * uniforms.floorLevel.value
        mirror.matrixWorldNeedsUpdate = true
        mirror.projectionMatrix.copy(camera.projectionMatrix)
        mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
        renderer.setRenderTarget(reflection)
        // The storeys directly below the tiles would block the virtual camera.
        const lower = scene.userData.belowFloor
        const shown = lower?.visible
        if (lower) lower.visible = false
        try {
          renderRoom(scene, mirror, true, scale < 1)
        } finally {
          if (lower) lower.visible = shown
        }
      }
      renderer.setRenderTarget(ao)
      quad.material = shadow
      renderer.render(quad, screen)
      uniforms.glowLevel.value = -1
      if (hdr && profile.rays > profiles.low.rays) {
        glow.setSize(Math.ceil(w / 4), Math.ceil(h / 4))
        uniforms.glowLevel.value = Math.max(0, Math.log2(h / 210))
        renderer.setRenderTarget(glow)
        quad.material = extract
        renderer.render(quad, screen)
      }
      renderer.setRenderTarget(target, face)
      quad.material = final
      renderer.render(quad, screen)
    },
    dispose() {
      renderRoom.dispose()
      still.frame.dispose()
      motion.frame.dispose()
      reflection.dispose()
      still.ao.dispose()
      motion.ao.dispose()
      glow.dispose()
      quad.geometry.dispose()
      shadow.dispose()
      extract.dispose()
      final.dispose()
    },
  }
}
