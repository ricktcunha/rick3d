import * as T from 'three'

// Approximate the short-range spill from diffusers onto nearby ceilings and
// walls. Bake it in world space only on structural edits, not while walking.
export function fixtureBounce({ room, site }, fixtures) {
  const { left, right, front, back } = site ?? room
  const origin = new T.Vector3(left - 1, -1, front - 1)
  const span = new T.Vector3(right - left + 2, (room.height ?? 2.8) + 5, back - front + 2)
  const size = span.clone().multiplyScalar(4).ceil().min(new T.Vector3(112, 64, 192))
  const step = span.clone().divide(size)
  const first = origin.clone().addScaledVector(step, 0.5)
  const { x: w, y: h, z: d } = size
  const data = new Uint8Array(w * h * d * 4)
  const texture = new T.Data3DTexture(data, w, h, d)
  texture.minFilter = texture.magFilter = T.LinearFilter
  const center = new T.Vector3(), extent = new T.Vector3()
  const lo = new T.Vector3(), hi = new T.Vector3()
  // Keep a black border: clamped samples beyond the shop must not light
  // neighbouring buildings. The upper bound is exclusive.
  const start = new T.Vector3(1, 1, 1), end = size.clone().subScalar(1)
  let previous = Symbol()

  function illuminate(lamp) {
    if (!lamp.visible || !lamp.intensity || !lamp.userData.diffuser) return
    for (let p = lamp.parent; p; p = p.parent) if (!p.visible) return
    lamp.updateWorldMatrix(true, false)
    center.setFromMatrixPosition(lamp.matrixWorld)
    const [width, depth] = lamp.userData.diffuser
    const m = lamp.matrixWorld.elements
    extent.set(
      (Math.abs(m[0]) * width + Math.abs(m[8]) * depth) / 2, 0,
      (Math.abs(m[2]) * width + Math.abs(m[10]) * depth) / 2,
    )
    const radius = 1.65
    lo.copy(center).sub(extent).subScalar(radius).sub(first).divide(step).ceil().max(start)
    hi.copy(center).add(extent).addScalar(radius).sub(first).divide(step).ceil().min(end)
    const energy = 220 * Math.min(1, Math.sqrt(lamp.intensity / 6))
    const { r, g, b } = lamp.color
    for (let z = lo.z; z < hi.z; z++) {
      const dz = Math.max(0, Math.abs(first.z + z * step.z - center.z) - extent.z)
      for (let y = lo.y; y < hi.y; y++) {
        const dy = first.y + y * step.y - center.y
        const yz = dz * dz + dy * dy
        if (yz >= radius * radius) continue
        for (let x = lo.x; x < hi.x; x++) {
          const dx = Math.max(0, Math.abs(first.x + x * step.x - center.x) - extent.x)
          const dist = yz + dx * dx
          if (dist >= radius * radius) continue
          const k = energy * (1 - dist / (radius * radius)) / (1 + 6 * dist)
          const i = ((z * h + y) * w + x) * 4
          data[i] = Math.min(255, data[i] + k * r)
          data[i + 1] = Math.min(255, data[i + 1] + k * g)
          data[i + 2] = Math.min(255, data[i + 2] + k * b)
        }
      }
    }
  }
  return {
    texture, origin, span,
    update(structure) {
      if (structure === previous) return
      previous = structure
      data.fill(0)
      for (const lamp of fixtures) illuminate(lamp)
      texture.needsUpdate = true
    },
  }
}
