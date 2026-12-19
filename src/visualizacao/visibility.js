import * as T from 'three'

// A wall blocks a box only when its entire projection fits inside one solid
// rectangle. Test both depth extremes; the other six corners lie between them.
function covered(min, max, walls) {
  for (const { depth, side, up, plane, sign, left, right, bottom, top, x, y, width, height } of walls) {
    const a = (min[depth] - plane) * sign
    const b = (max[depth] - plane) * sign
    if (a <= 0 || b <= 0) continue
    if (min[side] > x + Math.max(a * left, b * left) &&
        max[side] < x + width + Math.min(a * right, b * right) &&
        min[up] > y + Math.max(a * bottom, b * bottom) &&
        max[up] < y + height + Math.min(a * top, b * top)) return true
  }
  return false
}

export function roomRenderer(renderer) {
  const matrix = new T.Matrix4()
  const frustum = new T.Frustum()
  const eye = new T.Vector3()
  const cache = new WeakMap()
  const walls = [], visible = [], hidden = [], distant = []
  const batches = []
  const membership = new WeakMap()
  let initialized = false

  // Keep the editable scene and raycasts intact. The two camera passes each
  // submit only the visible copies of an identical opaque part.
  function prepare(scene) {
    const sets = new Map()
    scene.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.children.length || o.material.transparent || Array.isArray(o.material) ||
          o.renderOrder || !o.frustumCulled || o.layers.mask !== 1 || o.distantGeometry) return
      const key = `${o.geometry.id}:${o.material.id}:${+o.receiveShadow}`
      if (!sets.has(key)) sets.set(key, [])
      sets.get(key).push(o)
    })
    for (const parts of sets.values()) {
      if (parts.length < 2) continue
      const first = parts[0]
      const mesh = new T.InstancedMesh(first.geometry, first.material, parts.length)
      mesh.receiveShadow = first.receiveShadow
      mesh.frustumCulled = false
      mesh.matrixAutoUpdate = false
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      const batch = { mesh, parts: [] }
      batches.push(batch)
      for (const part of parts) membership.set(part, batch)
    }
    initialized = true
  }

  function collect(o) {
    if (!o.isMesh || o.children.length || !o.frustumCulled || !o.layers.isEnabled(0)) return
    const shape = o.isInstancedMesh ? o : o.geometry
    let entry = cache.get(o)
    if (!entry) {
      entry = { o, box: new T.Box3(), transform: new T.Matrix4(), batch: membership.get(o) }
      cache.set(o, entry)
    }
    if (entry.shape !== shape || !entry.transform.equals(o.matrixWorld)) {
      if (!shape.boundingBox) shape.computeBoundingBox()
      entry.shape = shape
      entry.transform.copy(o.matrixWorld)
      entry.box.copy(shape.boundingBox).applyMatrix4(o.matrixWorld)
    }
    if (!frustum.intersectsBox(entry.box)) {
      hidden.push(o)
      return
    }
    visible.push(entry)
    // Never treat a group, cut-out, bevel or rotated AABB as a solid wall.
    if (shape.type !== 'BoxGeometry' || o.material.transparent || o.material.alphaTest ||
        !o.material.visible || !o.material.depthWrite) return
    const e = o.matrixWorld.elements
    if (Math.abs(e[1]) + Math.abs(e[4]) + Math.abs(e[6]) + Math.abs(e[9]) > 1e-6 ||
        Math.min(Math.abs(e[0]) + Math.abs(e[10]), Math.abs(e[2]) + Math.abs(e[8])) > 1e-6) return
    const { min, max } = entry.box
    const slab = max.y - min.y < 0.4
    const depth = slab ? 'y' : max.x - min.x > max.z - min.z ? 'z' : 'x'
    const up = slab ? 'z' : 'y'
    const side = depth === 'x' ? 'z' : 'x'
    if (max[up] - min[up] < 1.8 || max[side] - min[side] < 2 || max[depth] - min[depth] > 0.4) return
    const plane = (min[depth] + max[depth]) / 2
    const distance = Math.abs(plane - eye[depth])
    if (distance < 0.3) return
    const sign = Math.sign(plane - eye[depth])
    const x = min[side] + 0.01, y = min[up] + 0.01
    const right = max[side] - 0.01, top = max[up] - 0.01
    // Store slopes at the plane. At distance d behind it, each edge moves
    // by slope*d relative to its own origin.
    walls.push({ depth, side, up, plane, sign, x, y,
      left: (x - eye[side]) / distance, right: (right - eye[side]) / distance,
      bottom: (y - eye[up]) / distance, top: (top - eye[up]) / distance,
      width: right - x, height: top - y })
  }

  function render(scene, camera, reuseTransforms = false, moving = false) {
    // A câmera do espelho (camada 1) e a das sombras também veem objetos atrás do visitante.
    if (camera.layers.isEnabled(1) || renderer.shadowMap.needsUpdate || renderer.shadowMap.autoUpdate) return renderer.render(scene, camera)
    const auto = scene.matrixWorldAutoUpdate
    if (!initialized) prepare(scene)
    if (auto && !reuseTransforms) scene.updateMatrixWorld()
    camera.updateMatrixWorld()
    eye.setFromMatrixPosition(camera.matrixWorld)
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    scene.traverseVisible(collect)
    const height = renderer.getRenderTarget()?.height ?? renderer.domElement.height
    const focal = height * Math.abs(camera.projectionMatrix.elements[5]) / 2
    for (const entry of visible) {
      const { o, box, batch } = entry
      // Thin distant fittings projecting to less than one pixel don't need
      // individual draw calls during motion. Retain signage and transparency.
      const distance = moving || o.distantGeometry ? box.distanceToPoint(eye) : 0
      if (moving && !o.material.transparent && !o.material.map &&
          Math.max(box.max.x-box.min.x, box.max.y-box.min.y, box.max.z-box.min.z) * focal < distance)
        hidden.push(o)
      else if (covered(box.min, box.max, walls)) hidden.push(o)
      // A 5 cm cap projects to roughly eight pixels. Keep all label geometry
      // and restore the close mesh for picking, the catalogue and Cycles.
      else if (o.distantGeometry && distance > focal / (moving ? 230 : 160)) {
        entry.near = o.geometry
        o.geometry = o.distantGeometry
        distant.push(entry)
      } else if (batch && o.material === batch.mesh.material && o.geometry === batch.mesh.geometry &&
          !o.material.transparent && o.matrixWorld.determinant() > 0 && frustum.intersectsObject(o)) {
        batch.parts.push(o)
      }
    }
    for (const { mesh, parts } of batches) {
      if (parts.length < 2) continue
      mesh.count = parts.length
      for (let i = 0; i < parts.length; i++) {
        mesh.setMatrixAt(i, parts[i].matrixWorld)
        hidden.push(parts[i])
      }
      mesh.instanceMatrix.needsUpdate = true
      scene.add(mesh)
    }
    for (const o of hidden) o.visible = false
    scene.matrixWorldAutoUpdate = false
    try {
      return renderer.render(scene, camera)
    } finally {
      scene.matrixWorldAutoUpdate = auto
      for (const { mesh, parts } of batches) {
        mesh.removeFromParent()
        parts.length = 0
      }
      for (const o of hidden) o.visible = true
      for (const { o, near } of distant) o.geometry = near
      walls.length = visible.length = hidden.length = distant.length = 0
    }
  }
  render.dispose = () => {
    for (const { mesh } of batches) mesh.dispose()
  }
  return render
}
