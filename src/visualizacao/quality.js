// The pixel budget covers the main HDR pass, not the DOM or exported images.
export const profiles = {
  low:    { label: 'Baixa', dpr: 1, pixels: 850000, samples: 0, ao: 0.45, rays: 12, mirror: 0.16 },
  medium: { label: 'Média', dpr: 1.25, pixels: 1800000, samples: 2, ao: 0.5, rays: 16, mirror: 0.24 },
  high:   { label: 'Alta', dpr: 1.65, pixels: 4000000, samples: 4, ao: 0.65, rays: 24, mirror: 0.36 },
  ultra:  { label: 'Ultra', dpr: 2, pixels: 6000000, samples: 4, ao: 0.85, rays: 32, mirror: 0.55 },
}
const levels = Object.keys(profiles)
const key = 'casa:quality'
export function savedQuality() {
  try {
    const mode = localStorage.getItem(key)
    if (levels.includes(mode) || mode === 'eco') return mode
  } catch { /* Storage can be disabled in embedded tours. */ }
  return 'auto'
}

export function saveQuality(mode) {
  try { localStorage.setItem(key, mode) } catch { /* Session only. */ }
}

export function pixelRatio(profile, width, height, dpr) {
  return Math.min(profile.dpr, dpr, Math.sqrt(profile.pixels / Math.max(1, width * height)))
}

const economy = { ...profiles.low, label: 'Economia', pixels: 680000, mirror: 0, rays: 8 }
// Durante a navegação automática há uma única vista, sem MSAA, brilho
// ou reflexos planares. Os três níveis usam os mesmos programas da GPU.
const motion = [
  { ...economy, dpr: 1.2, pixels: 540000, ao: .38, rays: 6 },
  { ...economy, dpr: 1.45, pixels: 1000000, ao: .4 },
  { ...economy, dpr: 1.6, pixels: 1650000, ao: .45, rays: 10 },
]

export function hardwareTier(nav, touch, width, height, dpr) {
  const small = nav.deviceMemory <= 4 || nav.hardwareConcurrency <= 4 || nav.connection?.saveData
  if (small || (touch && nav.deviceMemory == null)) return 0
  if (touch || width * height * dpr * dpr > 5000000) return 1
  return 2
}

export function adaptiveQuality(mode) {
  const tier = hardwareTier(navigator, matchMedia('(pointer: coarse)').matches,
    innerWidth, innerHeight, devicePixelRatio)
  const key = `casa:speed:2:${tier}`
  let initial = tier
  try {
    const cached = JSON.parse(localStorage.getItem(key))
    if (cached && Date.now() - cached.at < 7 * 86400000 && [0,1,2].includes(cached.level))
      initial = Math.min(tier, cached.level)
  } catch { /* Optional device history */ }
  return qualityControl(mode, tier === 0, initial, level => {
    try { localStorage.setItem(key, JSON.stringify({ level, at: Date.now() })) } catch { /* Session only */ }
  })
}

// Count consecutive navigation frames only. A still camera, the cloud timer,
// thumbnail readbacks and background tabs tell us nothing about sustained FPS.
export function qualityControl(mode, constrained, initial = constrained ? 0 : 2, remember = () => {}) {
  let level = mode === 'auto' ? initial : Math.max(0, levels.indexOf(mode))
  let last, count = 0, slow = 0, fast = 0, stalls = 0
  return {
    mode, constrained,
    get profile() { return mode === 'auto' ? motion[level] : mode === 'eco' ? economy : profiles[levels[level]] },
    get still() { return mode === 'auto' ? (constrained ? profiles.medium : profiles.high) : this.profile },
    get smallShadows() { return mode === 'auto' ? constrained : mode === 'eco' || mode === 'low' },
    get motionScale() { return mode === 'auto' ? [0.78, 0.86, 0.92][level] : 1 },
    sample(time, active) {
      if (mode !== 'auto') return false
      const delta = time - last
      last = active ? time : undefined
      if (!active) {
        count = slow = fast = stalls = 0
        return false
      }
      if (!(delta > 0)) return false
      count++
      if (delta > 24) slow++
      stalls = delta > 48 ? stalls + 1 : 0
      fast = delta < 18.5 ? fast + 1 : Math.max(0, fast - 6)
      // Recover more cautiously than we step down. Ultra is opt-in.
      if (stalls >= 3 && level > 0) level = 0
      else if (slow >= 5 && level > 0) level--
      else if (fast >= 120 && level < (constrained ? 1 : 2)) level++
      else {
        if (count === 30) count = slow = 0
        return false
      }
      count = slow = fast = stalls = 0
      last = undefined
      remember(level)
      return true
    },
  }
}
