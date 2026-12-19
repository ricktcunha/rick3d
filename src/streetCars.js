import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const half = Math.PI / 2
const sides = [-1, 1]
const { lerp } = T.MathUtils

// Loft a panel between two edges. Keeping the same parameterisation for the
// body and its trim lets the lamps and door seams follow curved surfaces.
function panel(cols, rows, point, flip) {
  const xyz = [], uv = [], indices = []
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const u = i / cols, v = j / rows
      xyz.push(...point(u, v))
      uv.push(u, v)
      if (i && j) {
        const n = j * (cols + 1) + i
        const a = n - cols - 2, b = a + 1
        if (flip) indices.push(a, n - 1, b, b, n - 1, n)
        else indices.push(a, b, n - 1, b, n, n - 1)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function alloy(c, size) {
  c.translate(size / 2, size / 2)
  const disc = (r, fill) => {
    c.fillStyle = fill
    c.beginPath()
    c.arc(0, 0, r, 0, 4 * half)
    c.fill()
  }
  disc(258, '#212021')
  disc(247, '#b1b4b7')
  disc(232, '#333233')
  disc(209, '#0e1014')
  disc(166, '#505050')
  disc(160, '#454545')
  disc(82, '#252526')
  for (let i = 0; i < 10; i++) {
    c.rotate(Math.PI / 5)
    for (const side of sides) {
      c.save()
      c.scale(side, 1)
      const gradient = c.createLinearGradient(4, 0, 60, 0)
      gradient.addColorStop(0, '#cccfd3')
      gradient.addColorStop(0.7, '#f4f3ed')
      gradient.addColorStop(1, '#71757b')
      c.fillStyle = gradient
      c.beginPath()
      c.moveTo(-1, 40)
      c.lineTo(27, 60)
      c.lineTo(60, 238)
      c.lineTo(28, 238)
      c.closePath()
      c.fill()
      c.restore()
    }
  }
  disc(78, '#9e9fa1')
  disc(44, '#424449')
  disc(37, '#b8bbbf')
  disc(29, '#282a30')
  for (let i = 0; i < 5; i++) {
    c.rotate(Math.PI * 0.4)
    c.save()
    c.translate(0, 59)
    disc(12, '#202020')
    disc(7, '#777a80')
    c.restore()
  }
}

export function parkedCars(parent, kit, roadY, shade) {
  const { group, surface, canvasMap, plane } = kit
  const finish = (color, roughness, metalness, intensity = 1) =>
    surface(color, { roughness, metalness, envMapIntensity: intensity })
  const glass = finish(0x243944, 0.065, 0.52, 1.5)
  const chrome = finish(0xdde0e3, 0.18, 0.82, 1.45)
  const rubber = finish(0x1a1919, 0.95, 0)
  const trim = finish(0x101114, 0.52, 0.17)
  const red = finish(0xc70d15, 0.16, 0.23)
  const lens = finish(0xd8e4ed, 0.12, 0.59, 1.8)
  const rim = surface(0xffffff, { map: canvasMap(alloy, 512), metalness: 0.38, roughness: 0.38 })
  rim.map.anisotropy = 8
  const contact = new T.MeshBasicMaterial({
    color: 0x161313, map: shade.map, transparent: true, opacity: 0.94, depthWrite: false,
  })
  const plate = (code) => new T.MeshLambertMaterial({ map: canvasMap((c) => {
    c.fillStyle = '#efeee7'
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#204a93'
    c.fillRect(0, 0, 256, 58)
    c.fillStyle = '#fff'
    c.textAlign = 'center'
    c.font = 'bold 18px Arial'
    c.fillText('BRASIL', 128, 39)
    c.fillStyle = '#15171a'
    c.scale(1, 3)
    c.font = 'bold 47px monospace'
    c.fillText(code, 128, 72)
  }) })

  const paint = finish(0xffffff, 0.19, 0.43, 1.46)
  const plateBacking = new T.MeshBasicMaterial()
  function model(sedan) {
    const panels = new Map()
    function add(material, geo) {
      if (!panels.has(material)) panels.set(material, [])
      panels.get(material).push(geo)
    }
    function oval(m, x, y, z, w, h, d) {
      add(m, new T.SphereGeometry(1, 12, 7).scale(w / 2, h / 2, d / 2).translate(x, y, z))
    }
    const rear = sedan ? -2.09 : -1.71
    const front = sedan ? 1.96 : 1.78
    const axle = sedan ? 1.36 : 1.26
    const belt = (x) => 0.925 - 0.045 * x - 0.113 * Math.max(0, x - 1)
    const width = (y) => 0.892 - 0.31 * (y - 0.61) ** 2 - 0.19 * Math.max(0, 0.32 - y)
    const arch = (x) => {
      const dx = Math.abs(Math.abs(x) - axle)
      return dx > 0.35001 ? 0.185 : 0.32 + Math.sqrt(Math.max(0, 0.35 ** 2 - dx ** 2))
    }
    // The sill rises over each tyre. Cluster sections along the circular lip.
    const sections = [rear]
    for (const s of sides) {
      sections.push(s * axle - 0.36)
      for (let i = 0; i <= 20; i++) sections.push(s * axle - 0.35 * Math.cos(Math.PI * i / 20))
      sections.push(s * axle + 0.36)
    }
    sections.push(front)
    function sidePoint(x, y, s, lift = 0) {
      const gap = belt(x) - y
      const bevel = 0.069 * Math.exp(-gap * 24) - 0.012 * Math.exp(-Math.abs(gap - 0.092) * 70)
        + 0.015 * Math.exp(-Math.abs(0.329 - 0.028 * x - y) * 26)
      return [x, y, s * (width(y) - bevel + lift)]
    }
    const roof = sedan ? 1.367 : 1.419
    const backGlass = sedan ? -1.685 : -1.66
    const backRoof = sedan ? -0.962 : -1.244
    const frontGlass = 0.957, frontRoof = 0.196
    const roofY = x => roof + 0.067 * Math.sin(Math.PI * (x - backRoof) / (frontRoof - backRoof))
    const edgeX = (s, v) => s > 0 ? lerp(frontGlass, frontRoof, v) : lerp(backGlass, backRoof, v)
    function cabin(x, v, s, lift = 0) {
      const y = lerp(belt(x), roofY(x), v)
      const z = lerp(sidePoint(x, belt(x), 1)[2], 0.601, v) + 0.042 * Math.sin(v * Math.PI)
        + 0.055 * (v - v ** 8)
      return [x, y, s * (z + lift)]
    }

    for (const s of sides) {
      const side = (u, v) => {
        const x = sections[Math.round(u * (sections.length - 1))]
        const y = lerp(arch(x), belt(x), v)
        return sidePoint(x, y, s)
      }
      add(paint, panel(sections.length - 1, 22, side, s < 0))
      add(trim, panel(sections.length - 1, 1, (u, v) => {
        const [x, y, z] = side(u, 0)
        return [x, y - v * 0.055, z - s * v * 0.35]
      }, s > 0))
      // Painted A/C pillars, black seals and two inset windows per side.
      add(paint, panel(18, 10, (u, v) => cabin(lerp(edgeX(-1, v), edgeX(1, v), u), v, s), s < 0))
      for (const frontDoor of [false, true]) {
        for (const seal of [true, false]) {
          const inset = seal ? 0 : 0.036
          add(seal ? trim : glass, panel(12, 10, (u, t) => {
            const v = lerp(0.036 + inset, 0.916 - inset, t)
            const post = -0.158 - 0.069 * v
            const lo = frontDoor ? post + 0.007 : edgeX(-1, v) + (sedan ? 0.13 : 0.205) + 0.095 * v ** 4
            const hi = frontDoor ? edgeX(1, v) - 0.076 - 0.063 * v ** 4 : post - 0.008
            const rounding = (2 * t - 1) ** 8 * 0.052
            const x = lerp(lo + inset + rounding, hi - inset - rounding, u)
            return cabin(x, v, s, seal ? 0.008 : 0.014)
          }, s < 0))
        }
        const hx = frontDoor ? 0.005 : -0.944
        const hy = belt(hx) - 0.137
        const hz = width(hy)
        oval(trim, hx, hy, s * hz, 0.197, 0.051, 0.024)
        oval(paint, hx, hy + 0.008, s * (hz + 0.019), 0.185, 0.032, 0.038)
      }
      add(trim, panel(18, 1, (u, v) => cabin(lerp(-0.24, -0.155, v) - 0.068 * u,
        0.05 + 0.83 * u, s, 0.018), s > 0))
      add(chrome, panel(10, 1, (u, v) => cabin(lerp(-1.41, 0.826, u), 0.025 + v * 0.022, s, 0.011), s < 0))
      add(trim, panel(12, 1, (u, v) => sidePoint(lerp(-axle + 0.36, axle - 0.36, u), 0.18 + v * 0.044, s, 0.008), s < 0))
      for (const [top, base, low] of [[-1.28, -0.89, 0.335], [-0.16, -0.12, 0.225], [0.88, 0.816, 0.225]]) {
        add(trim, panel(1, 18, (u, v) => {
          const x = lerp(base, top, v) + (u - 0.5) * 0.009
          return sidePoint(x, lerp(Math.max(low, arch(x)), belt(x), v), s, 0.005)
        }, s < 0))
      }
      oval(trim, 0.685, 0.92, s * 0.865, 0.13, 0.056, 0.23)
      oval(trim, 0.66, 0.976, s * 0.972, 0.144, 0.139, 0.22)
      oval(paint, 0.679, 1.002, s * 0.972, 0.127, 0.108, 0.221)
      oval(chrome, 0.601, 0.981, s * 0.975, 0.034, 0.092, 0.174)

      for (const x of [-axle, axle]) {
        const tyre = [[0.174, -0.1], [0.27, -0.1], [0.302, -0.084], [0.312, -0.069],
          [0.312, -0.042], [0.303, -0.038], [0.312, -0.034], [0.312, 0.034], [0.303, 0.038], [0.312, 0.042],
          [0.312, 0.068], [0.302, 0.086], [0.268, 0.101], [0.227, 0.104], [0.208, 0.097], [0.2, 0.068]]
        add(rubber, new T.LatheGeometry(tyre.map(([r, z]) => new T.Vector2(r, z)), 36)
          .rotateX(s * half).translate(x, 0.308, s * 0.756))
        add(rim, new T.CircleGeometry(0.213, 36).rotateY(s < 0 ? Math.PI : 0).translate(x, 0.308, s * 0.848))
        add(chrome, new T.TorusGeometry(0.2, 0.006, 5, 36).translate(x, 0.308, s * 0.852))
        add(trim, new T.CircleGeometry(0.354, 24, 0, Math.PI).rotateY(s < 0 ? Math.PI : 0).translate(x, 0.308, s * 0.63))
      }
    }

    // Each end wraps from one side of the vehicle to the other. A superellipse
    // gives the bumper a broad face and rounded corners without a boxy silhouette.
    for (const s of sides) {
      const edge = s > 0 ? front : rear
      const end = (t, y, lift = 0) => {
        const w = sidePoint(edge, y, 1)[2]
        const bumper = 0.3 - 0.3 * (y - 0.49) ** 2 - 0.037 * Math.exp(-Math.abs(y - 0.465) * 36)
        const bulge = bumper * Math.max(0, 1 - t ** 4) ** 0.45
        return [edge + s * (bulge + lift), y, w * t]
      }
      add(paint, panel(32, 16, (u, v) => end(2 * u - 1, lerp(0.185, belt(edge), v)), s > 0))
      const windscreen = (t, v, lift = 0) => {
        const [x, y, z] = cabin(edgeX(s, v), v, 1)
        return [x + s * ((1 - t * t) * 0.098 + lift), y + (1 - t * t) * 0.047, z * t]
      }
      add(paint, panel(20, 8, (u, v) => windscreen(2 * u - 1, v), s > 0))
      for (const seal of [true, false]) {
        const inset = seal ? 0 : 0.043
        add(seal ? trim : glass, panel(20, 8, (u, v) => windscreen(
          (2 * u - 1) * (0.954 - inset - 0.035 * (2 * v - 1) ** 6),
          lerp(0.033 + inset, 0.961 - inset, v), seal ? 0.009 : 0.015,
        ), s > 0))
      }
      if (s < 0 && !sedan) {
        add(trim, panel(12, 1, (u, v) => windscreen(-0.52 + u * 0.9, 0.157 + v * 0.029, 0.034), false))
        add(red, panel(12, 1, (u, v) => windscreen(0.4 * (2 * u - 1), 0.934 + v * 0.048, 0.022), false))
        add(paint, panel(16, 3, (u, v) => {
          const [x, y, z] = windscreen((2 * u - 1) * 0.99, 1)
          return [x - v * 0.112, y + 0.011 * Math.sin(v * Math.PI), z]
        }, true))
      }
      add(paint, panel(32, 6, (u, v) => {
        const t = 2 * u - 1
        const from = windscreen(t, 0)
        const to = end(t, belt(edge))
        const p = from.map((n, i) => lerp(n, to[i], v))
        p[1] += 0.031 * Math.sin(Math.PI * v) * (1 - t * t)
        return p
      }, s < 0))

      const strip = (m, lo, hi, y, h, lift, rise = 0) => add(m, panel(16, 2, (u, v) => {
        const t = lerp(lo, hi, u)
        return end(t, y + h * v + rise * Math.abs(t), lift)
      }, s * (hi - lo) > 0))
      if (s > 0) {
        strip(trim, -0.67, 0.67, 0.243, 0.141, 0.006)
        strip(trim, -0.52, 0.52, 0.501, 0.158, 0.008)
        for (const y of [0.521, 0.576, 0.633]) strip(chrome, -0.52, 0.52, y, 0.012, 0.014)
      } else {
        strip(trim, -0.86, 0.86, 0.204, 0.088, 0.007)
        strip(chrome, -0.61, 0.61, 0.686, 0.023, 0.012)
      }
      for (const k of sides) {
        const y = s > 0 ? 0.455 : 0.604
        const lamp = s > 0 ? lens : red
        strip(trim, 0.475 * k, k, y, 0.153, 0.009, 0.106)
        strip(lamp, 0.49 * k, k, y + 0.012, 0.129, 0.018, 0.106)
        strip(s > 0 ? chrome : lens, 0.55 * k, 0.95 * k, y + 0.041, 0.021, 0.023, 0.106)
        add(lamp, panel(8, 3, (u, v) => {
          const x = edge + s * (0.018 - (s > 0 ? 0.277 : 0.227) * u)
          const h = y + 0.118 + 0.129 * v * (1 - u ** 4) + 0.097 * u
          return sidePoint(x, h, k, 0.009)
        }, s === k))
        strip(s > 0 ? trim : red, 0.72 * k, 0.94 * k, 0.296, 0.045, 0.013)
      }
      const y = s > 0 ? 0.38 : 0.482
      add(trim, new T.BoxGeometry(0.039, 0.162, 0.49).translate(edge + s * 0.308, y + 0.068, 0))
      add(plateBacking, new T.PlaneGeometry(0.462, 0.136).rotateY(s * half).translate(edge + s * 0.329, y + 0.068, 0))
      oval(chrome, edge + 0.279 * s, s > 0 ? 0.603 : 0.804, 0, 0.053, 0.084, 0.112)
    }
    add(paint, panel(18, 10, (u, v) => {
      const t = 2 * u - 1
      const x = lerp(backRoof, frontRoof, v)
      return [x + 0.098 * (1 - t * t) * (2 * v - 1), roofY(x) + (1 - t * t) * 0.047, t * 0.601]
    }))
    add(trim, new T.BoxGeometry(front - rear, 0.085, 1.32).translate((front + rear) / 2, 0.188, 0))
    const geometry = Array.from(panels, ([m, parts]) => {
      const geo = mergeGeometries(parts)
      // Studio can reuse the wheels, trim and glazing across parked cars too.
      geo.userData.component = true
      return [m, geo]
    })
    return { geometry, axle, length: front - rear + 0.58 }
  }

  // Cars of the same body style share vertex buffers, including all wheel details.
  function park(x, z, { geometry, axle, length }, color, code) {
    const g = group(parent, x, roadY, z)
    const enamel = paint.clone()
    enamel.color.setHex(color)
    for (const [material, geo] of geometry) {
      const m = material === paint ? enamel : material === plateBacking ? plate(code) : material
      const mesh = new T.Mesh(geo, m)
      mesh.castShadow = mesh.receiveShadow = true
      g.add(mesh)
    }
    for (const dx of [-axle, axle])
      for (const s of sides) plane(g, contact, dx, 0.016, s * 0.756, 0.66, 0.39, 0, -half).userData.previewOnly = true
    plane(g, shade, 0, 0.009, 0, length * 1.1, 1.98, 0, -half).userData.previewOnly = true
    g.traverse((o) => { if (o.isMesh) o.raycast = () => {} })
  }
  park(-4.14, 15.99, model(false), 0xe3e2db, 'ABC0A00')
}
