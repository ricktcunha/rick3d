import * as T from 'three'

const turn = Math.PI * 2
const radial = (angle, r, y) => new T.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r)

// One mesh for the wood and one for the leaf sprays, culled together per tree.
function parts() {
  const position = [], uv = [], color = [], indices = []
  return {
    vertex(p, u, v, light) {
      position.push(p.x, p.y, p.z)
      uv.push(u, v)
      color.push(light, light, light)
      return position.length / 3 - 1
    },
    quad(a, b, c, d) {
      indices.push(a, b, d, b, c, d)
    },
    mesh(material) {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
      geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
      geo.setIndex(indices)
      geo.computeVertexNormals()
      const mesh = new T.Mesh(geo, material)
      mesh.castShadow = mesh.receiveShadow = true
      return mesh
    },
  }
}

export function streetTrees({ texture, group, surface }) {
  const map = texture('/materials/casca.webp')
  const normalMap = texture('/materials/casca-normal.webp')
  normalMap.colorSpace = T.NoColorSpace
  for (const t of [map, normalMap]) t.wrapS = t.wrapT = T.RepeatWrapping
  const bark = surface(0xffffff, {
    map, normalMap, normalScale: new T.Vector2(0.75, 0.75), roughness: 0.97, vertexColors: true,
  })
  const foliage = ['folhas', 'flores-ipe'].map((name) => {
    const map = texture(`/materials/${name}.webp`)
    // The alpha cutout also goes into the sun and streetlight depth maps.
    return new T.MeshLambertMaterial({
      name: 'foliage', map, emissiveMap: map, vertexColors: true, side: T.DoubleSide,
      alphaTest: 0.41, alphaToCoverage: true,
    })
  })

  return function tree(parent, x, z, height, flowering) {
    const root = group(parent, x, 0, z)
    // Keep the crown clear of shop fronts. Branch coordinates are for a 6 m tree.
    root.scale.set(height / 6, height / 6, Math.min(height / 6, 0.74))
    const wood = parts(), leaves = parts()
    const near = Math.abs(x) < 16
    let seed = Math.round(7901 * (x + 50) + z * 347)
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647

    // Sweep tapered rings along the branch. Vertical UV distance follows the
    // centre line so the bark keeps its scale as a branch changes direction.
    function branch(points, radii, sides) {
      let length = random()
      const axis = new T.Vector3(1, 0, 0)
      for (let i = 0; i < points.length; i++) {
        const p = points[i]
        const prev = points[i - 1] ?? p
        const tangent = (points[i + 1] ?? p).clone().sub(prev).normalize()
        const cross = new T.Vector3().crossVectors(tangent, axis).normalize()
        axis.crossVectors(cross, tangent)
        length += p.distanceTo(prev)
        for (let j = 0; j <= sides; j++) {
          const a = turn * j / sides
          const r = radii[i] * (1 + 0.06 * Math.cos(5 * a + i))
          const point = p.clone().addScaledVector(axis, r * Math.cos(a)).addScaledVector(cross, r * Math.sin(a))
          const n = wood.vertex(point, j / sides * Math.min(1, radii[0] * 6), length, 0.48 + 0.45 * Math.min(p.y, 1))
          if (i && j) wood.quad(n - sides - 2, n - sides - 1, n, n - 1)
        }
      }
    }

    function spray(base, angle, tilt, size) {
      const end = radial(angle, size * Math.cos(tilt), size * Math.sin(tilt)).add(base)
      const width = radial(angle + Math.PI / 2, size * 0.52, (random() - 0.5) * size * 0.65)
      const light = 0.8 + random() * 0.45
      const n = leaves.vertex(base.clone().sub(width), 0, 0, light * 0.7)
      leaves.vertex(base.clone().add(width), 1, 0, light * 0.7)
      leaves.vertex(end.clone().add(width), 1, 1, light)
      leaves.vertex(end.clone().sub(width), 0, 1, light)
      leaves.quad(n, n + 1, n + 2, n + 3)
    }

    const start = random() * turn
    const fork = radial(start, 0.09, 1.65 + random() * 0.68)
    branch([radial(0, 0, -0.03), radial(0, 0, 0.24), radial(start - 0.6, 0.055, 1), fork],
      [0.216, 0.145, 0.116, 0.105], 14)
    for (let i = 0; i < 5; i++) {
      const a = start + i * turn / 5
      branch([radial(a, 0.07, 0.26), radial(a, 0.17, 0.046), radial(a, 0.35, -0.015)],
        [0.069, 0.062, 0.01], 6)
      const tip = i === 4
      const elbow = fork.clone().add(radial(a, tip ? 0.14 : 0.47, 0.62 + random() * 0.65))
      const top = radial(a + random() * 0.34, tip ? 0.33 : 0.97, tip ? 4.4 : 3.42 + random() * 0.67)
      const joint = fork.clone().multiplyScalar(0.8 + i * 0.045)
      branch([joint, joint.clone().lerp(elbow, 0.43).add(radial(a + 1, 0.057, -0.08)), elbow, top],
        [0.077, 0.066, 0.052, 0.036], 8)
      const count = near ? 5 : 3
      for (let j = 0; j < count; j++) {
        const b = a + (random() - 0.5) * 1.6
        const stem = elbow.clone().lerp(top, j / (count - 1))
        const bud = stem.clone().add(radial(b, 0.48 + random() * 0.65, 0.32 + random() * 0.53))
        branch([stem, stem.clone().lerp(bud, 0.61).add(radial(b + 1, 0.11, 0.11)), bud],
          [0.036, 0.022, 0.009], 5)
        for (let k = 0; k < (near ? 4 : 3); k++) {
          const angle = b + (random() - 0.5) * 3.8
          const twig = bud.clone().add(radial(angle, random() * 0.54, random() * 0.5 - 0.16))
          if (near) branch([bud, twig], [0.014, 0.004], 4)
          for (let l = 0; l < 3; l++)
            spray(twig, angle + l * 2.1, random() * 1.98 - 0.73, (near ? 0.79 : 1.08) + random() * 0.53)
        }
      }
    }
    root.add(wood.mesh(bark), leaves.mesh(foliage[flowering ? 1 : 0]))
    return root
  }
}
