import * as T from 'three'

const arc = Math.PI / 2 + 0.035
const rotation = -1.02

// Reuse the photographed cloud detail, separating it from the blue of the
// original sky so the light and the horizon can change independently.
const atmosphere = `
  varying vec2 vUv;
  varying vec3 ray;
  uniform sampler2D clouds;
  uniform vec3 sunDir, sunColor, zenith, horizon, cloudColor;
  uniform float glare, darkness, cloudTime, exposure;

  float hash(vec2 p) {
    vec3 h = fract(p.xyx * vec3(.1031, .1030, .0973));
    h += dot(h, h.yzx + 33.33);
    return fract((h.x + h.y) * h.z);
  }
  float noise2D(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1.,0.)), f.x),
               mix(hash(i + vec2(0.,1.)), hash(i + 1.), f.x), f.y);
  }
  float density(vec3 photo) {
    // Reject the blue-white glare around the sun in the original photograph.
    float glareKey = smoothstep(.65, 1., photo.b);
    return smoothstep(.45 + .2 * glareKey, .88 + .05 * glareKey, photo.r / max(.01, photo.b));
  }
  float cirrus(vec2 p) {
    p.y += .16 * noise2D(p * 2.6);
    p *= vec2(2., 8.);
    mat2 curl = mat2(1.9, .85, -.85, 1.9);
    float cloud = 0.;
    float weight = .48;
    for (int i = 0; i < 5; ++i) {
      cloud += weight * noise2D(p);
      p = curl * p;
      weight *= .54;
    }
    return smoothstep(.5, .88, cloud);
  }

  float stars(vec3 dir) {
    // Stereographic coordinates keep stars continuous across the dome seam.
    vec2 p = 105. * dir.xz / (1. + dir.y);
    vec3 h = fract(floor(p).xyx * vec3(.1031, .1030, .0973));
    h += dot(h, h.yzx + 33.33);
    h = fract((h.xxy + h.yzz) * h.zyx);
    vec2 d = fract(p) - (.2 + .6 * h.xy);
    float r = max(.045, fwidth(p.x) * .52);
    return smoothstep(.954, 1., h.z) * exp(-dot(d,d)/(r*r)) * .0025/(r*r);
  }
  void main() {
    vec3 dir = normalize(ray);
    float altitude = max(0., dir.y);
    vec3 sky = mix(horizon, zenith, 1. - exp(-3.9 * altitude));
    float d = distance(dir, sunDir);
    float haze = exp(-d * 2.6);
    sky += glare * haze * (horizon * .27 + sunColor * .14);

    // Project the wind onto a horizontal layer, continuous at the panorama seam.
    // High, thin streaks move more slowly than the banks of cumulus below.
    vec2 p = dir.xz / (.18 + altitude);
    vec2 wind = vec2(.005, .0014) * cloudTime;
    float air = smoothstep(.025, .32, altitude);
    sky = mix(sky, cloudColor, .12 * air * cirrus(p + .45 * wind));

    // Break up the edges as the photo drifts, without moving the sun or stars.
    vec2 low = (p + wind) * 10.;
    vec2 eddies = vec2(noise2D(low), noise2D(low * 1.7)) - .5;
    vec2 uv = vUv + vec2(cloudTime * .00064, 0.) + air * eddies * vec2(.003, .007);
    vec3 photo = texture2D(clouds, uv).rgb;
    float coverage = density(photo) * mix(.18, 1., air) * smoothstep(.01, .12, length(dir.xz));

    // Sample a softer neighbourhood towards the light. Open sky on that side
    // gives a luminous rim; dense regions retain a cooler, shaded underside.
    float radius = max(.12, length(dir.xz));
    vec3 east = vec3(dir.z, 0., -dir.x) / radius;
    vec3 up = cross(dir, east);
    vec2 light = vec2(dot(sunDir, east) / radius, dot(sunDir, up));
    vec3 nearby = textureLod(clouds, uv + light * vec2(.009, .035), 4.).rgb;
    float rim = 1. - density(nearby);
    float detail = clamp(.6 + 1.35 * (photo.g - .6) + .32 * (photo.g - nearby.g), .28, .98);
    // Restore variation where the original exposure clipped the cloud tops.
    detail += smoothstep(.78, .98, photo.g) * .15 * eddies.y;
    vec3 shade = mix(vec3(.72, .83, 1.), vec3(1.), smoothstep(.35, .88, detail));
    vec3 cloud = cloudColor * shade * detail + sunColor * glare * (.15 * haze + rim * (.23 + .6 * haze));
    sky = mix(sky, cloud, coverage);
    // Solar disc, bright inner corona and the wider scatter in the air.
    float disc = 1. - smoothstep(.015, .018, d);
    sky += glare * (1. - .99 * coverage) *
      (disc * vec3(10.,9.8,9.) + sunColor * (1.65 * exp(-d * 49.) + .43 * exp(-d * 10.)));
    float night = smoothstep(.5, 1., darkness);
    if (night > 0.) {
      float m = distance(dir, sunDir);
      float glow = .21 * exp(-m * 37.) + .047 * exp(-m * 6.);
      float lunar = 1. - smoothstep(.016,.019,m);
      sky += night * (1. - coverage * .83) * vec3(.72,.85,1.) *
        (stars(dir) * smoothstep(.07,.46,altitude) + glow + lunar * 1.5);
    }
    gl_FragColor = vec4(sky * exposure, 1.);
    #include <colorspace_fragment>
  }`

export function skyDome(map) {
  map.wrapS = T.RepeatWrapping
  const material = new T.ShaderMaterial({
    name: 'sky', side: T.BackSide, depthWrite: false,
    uniforms: {
      clouds: { value: map }, cloudTime: { value: 0 }, exposure: { value: 1 },
      sunDir: { value: new T.Vector3() }, sunColor: { value: new T.Color() },
      zenith: { value: new T.Color() }, horizon: { value: new T.Color() },
      cloudColor: { value: new T.Color() }, darkness: { value: 0 }, glare: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 ray;
      void main() {
        vUv = uv;
        ray = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        gl_Position.z = gl_Position.w;
      }`,
    fragmentShader: atmosphere,
  })
  material.map = map
  const geometry = new T.SphereGeometry(120, 96, 32, 0, Math.PI * 2, 0, arc)
  geometry.rotateY(rotation)
  const sky = new T.Mesh(geometry, material)
  sky.name = 'sky'
  // Draw behind the opaque surfaces, so interiors skip the sky shading.
  sky.renderOrder = 1
  sky.frustumCulled = false
  sky.raycast = () => {}
  sky.onBeforeRender = (_, scene, camera) => sky.matrixWorld.copyPosition(camera.matrixWorld)
  return sky
}

// Only the live camera drives time. Reflections and all six panorama faces
// reuse that instant. Test the dome against the existing depth buffer so a
// ceiling or a closed wall lets the on-demand viewer go completely idle.
export function animateSky(scene, camera, renderer, request, signal) {
  const sky = scene.getObjectByName('sky')
  if (!sky) return
  const gl = renderer.getContext()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const center = sky.onBeforeRender
  let query, timer, last
  const refresh = () => {
    if (query && !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) {
      timer = setTimeout(refresh, 85)
    } else if (!query || gl.getQueryParameter(query, gl.QUERY_RESULT)) request()
  }
  const stop = () => {
    clearTimeout(timer)
    if (query) gl.deleteQuery(query)
    query = last = null
  }
  signal.addEventListener('abort', stop, { once: true })
  renderer.domElement.addEventListener('webglcontextlost', stop, { signal })
  reduced.addEventListener('change', request, { signal })
  sky.onBeforeRender = (renderer, scene, eye) => {
    center(renderer, scene, eye)
    if (eye !== camera || reduced.matches) return
    const now = performance.now()
    sky.material.uniforms.cloudTime.value += Math.min(.5, (now - (last ?? now)) / 1000)
    last = now
    query ??= gl.createQuery()
    if (query) gl.beginQuery(gl.ANY_SAMPLES_PASSED, query)
  }
  sky.onAfterRender = (_, __, eye) => {
    if (eye !== camera || reduced.matches) return
    if (query) gl.endQuery(gl.ANY_SAMPLES_PASSED)
    clearTimeout(timer)
    timer = setTimeout(refresh, 85)
  }
}

