const p = new URLSearchParams(window.location.search)

export const loaded = {
  theme: p.get('theme'),
  viz: p.get('viz'),
  speed: p.get('speed'),
  rows: p.get('rows'),
  cols: p.get('cols'),
  survive: p.get('survive'),
  born: p.get('born'),
  preset: p.get('preset'),
}

export const DEFAULTS = {
  rows: 40,
  cols: 60,
  speed: 5,
  survive: 12, // {2,3}
  born: 8,     // {3}
  theme: 'grid',
  viz: 'mono',
  preset: '',
}

export function setToVec(set) {
  let vec = 0
  for (const n of set) vec |= 1 << n
  return vec
}

export function vecToSet(vec) {
  const set = new Set()
  for (let n = 0; n <= 8; n++) if (vec & (1 << n)) set.add(n)
  return set
}

export function save(state) {
  const params = new URLSearchParams()
  const root = document.documentElement

  let theme = 'grid'
  if (root.classList.contains('cells-bordered')) theme = 'boxes'
  else if (root.classList.contains('cells-round')) theme = 'circles'
  if (theme !== DEFAULTS.theme) params.set('theme', theme)

  if (state.viz !== DEFAULTS.viz) params.set('viz', state.viz)
  if (state.speed !== DEFAULTS.speed) params.set('speed', state.speed)
  if (state.rows !== DEFAULTS.rows) params.set('rows', state.rows)
  if (state.cols !== DEFAULTS.cols) params.set('cols', state.cols)

  const surviveVec = setToVec(state.survive)
  if (surviveVec !== DEFAULTS.survive) params.set('survive', surviveVec)

  const bornVec = setToVec(state.born)
  if (bornVec !== DEFAULTS.born) params.set('born', bornVec)

  if (state.preset && state.preset !== DEFAULTS.preset) params.set('preset', state.preset)

  const qs = params.toString()
  const url = qs ? `${window.location.pathname}?${qs}` : window.location.pathname
  window.history.replaceState(null, '', url)
}
