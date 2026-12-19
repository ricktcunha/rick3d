import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { walls as planWalls } from '../plan.js'

// Una ferragens, telhas e frisos no espaço local do grupo que se move.
// Preserve objetos nomeados (interações), transparência e paredes que ocluem.
export function mergeDetails(root, animated = new Set()) {
  const sets = new Map()
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.children.length || o.name || !o.visible || animated.has(o) ||
        o.layers.mask !== 1 || o.renderOrder || o.material.transparent || Array.isArray(o.material) ||
        o.scale.x * o.scale.y * o.scale.z <= 0 ||
        !['BoxGeometry','CylinderGeometry','RoundedBoxGeometry','TubeGeometry','TorusGeometry'].includes(o.geometry.type)) return
    const { width, height, depth } = o.geometry.parameters
    if (width && [width*o.scale.x, height*o.scale.y, depth*o.scale.z].filter(v => v >= 1.8).length >= 2) return
    // Limita a extensão de cada conjunto para ainda descartar peças fora da câmera.
    const { x, y, z } = o.position
    const key = [o.parent.id, o.userData.product, o.material.id, !!o.geometry.index, o.castShadow, o.receiveShadow,
      Math.round(x/5), Math.round(y/3), Math.round(z/5)].join(':')
    if (!sets.has(key)) sets.set(key, [])
    sets.get(key).push(o)
  })
  for (const parts of sets.values()) {
    if (parts.length < 2) continue
    const first = parts[0], parent = first.parent
    const geometry = mergeGeometries(parts.map(part => {
      part.updateMatrix()
      return new T.BufferGeometry().copy(part.geometry).applyMatrix4(part.matrix)
    }))
    if (!geometry) continue
    const mesh = new T.Mesh(geometry, first.material)
    if(first.userData.product) mesh.userData.product=first.userData.product
    mesh.matrixAutoUpdate = false
    mesh.castShadow = first.castShadow
    mesh.receiveShadow = first.receiveShadow
    parent.remove(...parts)
    parent.add(mesh)
  }
}

// As malhas densas de tecido são grades deformadas. Durante o movimento
// use só um vértice a cada dois, incluindo a última linha e coluna. O novo
// índice compartilha os atributos originais (posição, UV e normal).
function coarseGrid(geometry) {
  if (geometry.type !== 'PlaneGeometry') return
  const { widthSegments: w, heightSegments: h } = geometry.parameters
  if (w*h < 1400 || w < 12 || h < 12) return
  const indices = []
  for (let y=0; y<h; y+=2) for (let x=0; x<w; x+=2) {
    const a = y*(w+1)+x, b = Math.min(h,y+2)*(w+1)+x
    const step = Math.min(2,w-x)
    indices.push(a,b,a+step,b,b+step,a+step)
  }
  const grid = new T.BufferGeometry()
  for (const [name,attribute] of Object.entries(geometry.attributes)) grid.setAttribute(name,attribute)
  grid.setIndex(indices)
  return grid
}

// A wall blocks a box only when its entire projection fits inside one solid
// rectangle. Test both depth extremes; the other six corners lie between them.
function covered(walls, near, far, x0, x1, y0, y1) {
  for (const { plane, sign, left, right, bottom, top, x, y, width, height } of walls) {
    const a = (near - plane) * sign
    const b = (far - plane) * sign
    if (a <= 0 || b <= 0) continue
    if (x0 > x + Math.max(a * left, b * left) &&
        x1 < x + width + Math.min(a * right, b * right) &&
        y0 > y + Math.max(a * bottom, b * bottom) &&
        y1 < y + height + Math.min(a * top, b * top)) return true
  }
  return false
}

// Do apartamento, a rua e os outros pavimentos só aparecem através
// de janelas ou da porta da sala. Use a seção central de cada vão.
function opening({ axis, base, outside, opening, thickness = .15 }) {
  const depth = axis === 'x' ? 'z' : 'x'
  const plane = base + thickness / 2
  const box = new T.Box3()
  box.min[depth] = box.max[depth] = plane
  box.min[axis] = opening.at - opening.w/2 - .04
  box.max[axis] = opening.at + opening.w/2 + .04
  box.min.y = (opening.sill ?? 0) - .04
  box.max.y = box.min.y + opening.h + .08
  return { axis, depth, plane, sign: outside ?? -1, box }
}

export function exteriorView() {
  const openings = planWalls.filter(w=>w.opening && (w.outside || w.opening.entry)).map(opening)
  const visible = []
  return {
    update(eye,frustum) {
      visible.length = 0
      for (const gate of openings) {
        const { axis, depth, plane, sign, box } = gate
        const distance = (plane-eye[depth])*sign
        if (distance <= 0 || !frustum.intersectsBox(box)) continue
        gate.left = (box.min[axis]-eye[axis])/distance
        gate.right = (box.max[axis]-eye[axis])/distance
        gate.bottom = (box.min.y-eye.y)/distance
        gate.top = (box.max.y-eye.y)/distance
        visible.push(gate)
      }
    },
    intersects({min,max}) {
      for (const { axis, depth, plane, sign, box, left, right, bottom, top } of visible) {
        const a = (min[depth]-plane)*sign, b = (max[depth]-plane)*sign
        const far = Math.max(a,b)
        if (far < 0) continue
        const near = Math.max(0,Math.min(a,b))
        if (max[axis] >= box.min[axis]+Math.min(near*left,far*left) &&
            min[axis] <= box.max[axis]+Math.max(near*right,far*right) &&
            max.y >= box.min.y+Math.min(near*bottom,far*bottom) &&
            min.y <= box.max.y+Math.max(near*top,far*top)) return true
      }
      return false
    },
  }
}

export function roomRenderer(renderer, exterior) {
  const matrix = new T.Matrix4()
  const frustum = new T.Frustum()
  const eye = new T.Vector3()
  const cache = new WeakMap()
  const walls = { x: [], y: [], z: [] }, visible = [], hidden = [], distant = []
  const batches = []
  const grids = new Map()
  const membership = new WeakMap()
  const windows = exteriorView()
  const outside = new WeakSet()
  if (exterior) for (const root of [exterior.lower,exterior.upper,exterior.context])
    root.traverse(o=>{if(o.isMesh) outside.add(o)})
  let throughWindows = false
  let initialized = false

  // Keep the editable scene and raycasts intact. The two camera passes each
  // submit only the visible copies of an identical opaque part.
  function prepare(scene) {
    const sets = new Map()
    scene.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.children.length || o.material.transparent || Array.isArray(o.material) ||
          o.renderOrder || !o.frustumCulled || o.layers.mask !== 1) return
      if (o.geometry.type === 'PlaneGeometry' && !grids.has(o.geometry))
        grids.set(o.geometry,coarseGrid(o.geometry))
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
      entry.grid = grids.get(shape)
      entry.transform.copy(o.matrixWorld)
      entry.box.copy(shape.boundingBox).applyMatrix4(o.matrixWorld)
      const { min, max } = entry.box
      entry.size = Math.max(max.x-min.x,max.y-min.y,max.z-min.z)
      entry.positive = o.matrixWorld.determinant() > 0
    }
    if (!frustum.intersectsBox(entry.box) || (throughWindows && outside.has(o) && !windows.intersects(entry.box))) {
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
    if (max[up] - min[up] < 1.8 || max[side] - min[side] < (slab ? 2 : .7) || max[depth] - min[depth] > 0.4) return
    const plane = (min[depth] + max[depth]) / 2
    const distance = Math.abs(plane - eye[depth])
    if (distance < 0.3) return
    const sign = Math.sign(plane - eye[depth])
    const x = min[side] + 0.01, y = min[up] + 0.01
    const right = max[side] - 0.01, top = max[up] - 0.01
    // Store slopes at the plane. At distance d behind it, each edge moves
    // by slope*d relative to its own origin.
    walls[depth].push({ plane, sign, x, y,
      left: (x - eye[side]) / distance, right: (right - eye[side]) / distance,
      bottom: (y - eye[up]) / distance, top: (top - eye[up]) / distance,
      width: right - x, height: top - y })
  }

  function render(scene, camera, reuseTransforms = false, moving = false, inside = false) {
    // A câmera do espelho (camada 1) e a das sombras também veem objetos atrás do visitante.
    if (camera.layers.isEnabled(1) || renderer.shadowMap.needsUpdate || renderer.shadowMap.autoUpdate) return renderer.render(scene, camera)
    const auto = scene.matrixWorldAutoUpdate
    if (!initialized) {
      prepare(scene)
      initialized = true
    }
    if (auto && !reuseTransforms) scene.updateMatrixWorld()
    camera.updateMatrixWorld()
    eye.setFromMatrixPosition(camera.matrixWorld)
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    throughWindows = inside && moving && !reuseTransforms
    if (throughWindows) windows.update(eye,frustum)
    scene.traverseVisible(collect)
    const height = renderer.getRenderTarget()?.height ?? renderer.domElement.height
    const focal = height * Math.abs(camera.projectionMatrix.elements[5]) / 2
    for (const entry of visible) {
      const { o, box, batch } = entry
      const { min, max } = box
      // Preserve os rótulos e os vidros mesmo longe. O restante volta à
      // geometria original antes de qualquer clique ou medição.
      if (moving && !o.material.transparent && !o.material.map && entry.size * focal < 3 * box.distanceToPoint(eye))
        hidden.push(o)
      else if (covered(walls.z,min.z,max.z,min.x,max.x,min.y,max.y) ||
               covered(walls.x,min.x,max.x,min.z,max.z,min.y,max.y) ||
               covered(walls.y,min.y,max.y,min.x,max.x,min.z,max.z)) hidden.push(o)
      else if (moving && entry.grid) {
        entry.near = o.geometry
        o.geometry = entry.grid
        distant.push(entry)
      } else if (batch && o.material === batch.mesh.material && o.geometry === batch.mesh.geometry &&
          !o.material.transparent && entry.positive) {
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
      walls.x.length = walls.y.length = walls.z.length = 0
      visible.length = hidden.length = distant.length = 0
    }
  }
  render.addGroup = group => {
    if (initialized) prepare(group)
  }
  render.dispose = () => {
    for (const { mesh } of batches) mesh.dispose()
    for (const grid of grids.values()) grid?.dispose()
  }
  return render
}
