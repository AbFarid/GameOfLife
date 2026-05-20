import { state, setCell, initGrid, step, loadPreset } from './game.js'

document.querySelector('#sidebar h1').dataset.version =
  'v' + document.querySelector('meta[name="version"]').content
import { save } from './settings.js'
import { PRESETS } from './presets.js'

// PlayStation buttons: green (triangle), red (circle), blue (cross), pink (square)
const COLOR_POOL = ['#17df1e', '#ff5252', '#208afc', '#ff5fdb']

const gridContainer = document.getElementById('grid-container')
const gridWrapper = document.createElement('div')
gridWrapper.id = 'grid-wrapper'
gridContainer.appendChild(gridWrapper)

let cells = []     // cells[r][c] -> center grid cell
let ghostMap = []  // ghostMap[r][c] -> ghost DOM cells showing this state position
let ghostN = 5     // ghost border depth in cells
let paintValue = null

document.addEventListener('mouseup', () => {
  paintValue = null
  updateSizeLock()
})

function updateCellDom(r, c) {
  const value = state.current[r][c]
  const alive = value > 0

  const apply = (cell) => {
    cell.classList.toggle('alive', alive)
    if (alive && state.viz === 'age') {
      cell.style.setProperty('--age', value)
    } else if (alive && state.viz === 'identity') {
      cell.style.setProperty('--color', COLOR_POOL[state.colors[r][c] - 1])
    }
  }

  apply(cells[r][c])
  for (const ghost of ghostMap[r][c]) apply(ghost)
}

function paint(r, c) {
  setCell(r, c, paintValue)
  updateCellDom(r, c)
}

function hasLife() {
  return state.current.some(row => row.some(c => c > 0))
}

function updateSizeLock() {
  const locked = hasLife()
  for (const el of document.querySelectorAll(
    '#input-rows, #input-cols, [data-target="input-rows"], [data-target="input-cols"]'
  )) {
    el.disabled = locked
  }
}

function buildGrid() {
  const { rows, cols } = state
  const N = Math.min(ghostN, rows, cols)
  gridWrapper.style.setProperty('--ghost-n', N)

  gridWrapper.innerHTML = ''
  cells = Array.from({ length: rows }, () => [])
  ghostMap = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => [])
  )

  // Ghost configs for positions 0-8 (null = center)
  // 0 1 2
  // 3 4 5
  // 6 7 8
  const configs = [
    { rRange: [rows - N, rows], cRange: [cols - N, cols], gradDir: 'to bottom right' },
    { rRange: [rows - N, rows], cRange: [0, cols],        gradDir: 'to bottom'       },
    { rRange: [rows - N, rows], cRange: [0, N],           gradDir: 'to bottom left'  },
    { rRange: [0, rows],        cRange: [cols - N, cols], gradDir: 'to right'        },
    null,
    { rRange: [0, rows],        cRange: [0, N],           gradDir: 'to left'         },
    { rRange: [0, N],           cRange: [cols - N, cols], gradDir: 'to top right'    },
    { rRange: [0, N],           cRange: [0, cols],        gradDir: 'to top'          },
    { rRange: [0, N],           cRange: [0, N],           gradDir: 'to top left'     },
  ]

  // Append center grid first so ghost boards paint over its box-shadow
  const centerGrid = document.createElement('div')
  centerGrid.className = 'grid'
  centerGrid.id = 'grid'
  centerGrid.style.gridTemplateColumns = `repeat(${cols}, var(--cell-size))`
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = document.createElement('div')
      cell.className = 'cell'
      cell.addEventListener('mousedown', (e) => {
        e.preventDefault()
        paintValue = state.current[r][c] > 0 ? 0 : 1
        paint(r, c)
      })
      cell.addEventListener('mouseenter', () => {
        if (paintValue !== null) paint(r, c)
      })
      centerGrid.appendChild(cell)
      cells[r][c] = cell
    }
  }
  gridWrapper.appendChild(centerGrid)

  for (let i = 0; i < 9; i++) {
    if (i === 4) continue
    const { rRange: [rStart, rEnd], cRange: [cStart, cEnd], gradDir } = configs[i]
    const g = document.createElement('div')
    g.className = 'grid ghost'
    g.style.gridTemplateColumns = `repeat(${cEnd - cStart}, var(--cell-size))`
    g.style.setProperty('--ghost-dir', gradDir)
    for (let r = rStart; r < rEnd; r++) {
      for (let c = cStart; c < cEnd; c++) {
        const cell = document.createElement('div')
        cell.className = 'cell'
        const rowDist = i < 3 ? rows - r : i > 5 ? r + 1 : 0
        const colDist = i % 3 === 0 ? cols - c : i % 3 === 2 ? c + 1 : 0
        const distFade = (N - Math.max(rowDist, colDist) + 1) / N
        cell.style.setProperty('--gf', `calc(100% - (100% - var(--ghost-fade)) * ${distFade.toFixed(3)})`)
        g.appendChild(cell)
        ghostMap[r][c].push(cell)
      }
    }
    gridWrapper.appendChild(g)
  }
}

export function renderGrid() {
  for (let r = 0; r < state.rows; r++)
    for (let c = 0; c < state.cols; c++)
      updateCellDom(r, c)
}

window.addEventListener('viz-change', renderGrid)

buildGrid()

const btnStart = document.getElementById('btn-start')
const startIcon = btnStart.querySelector('use')
const startLabel = document.querySelector('label[for="btn-start"]')

let loopId = null

function startLoop() {
  if (loopId !== null) return
  loopId = setInterval(() => {
    step()
    renderGrid()
  }, 1000 / state.speed)
}

function stopLoop() {
  if (loopId === null) return
  clearInterval(loopId)
  loopId = null
}

btnStart.addEventListener('click', () => {
  state.running = !state.running
  startIcon.setAttribute('href', state.running ? 'svg/pause.svg#icon' : 'svg/play.svg#icon')
  startLabel.textContent = state.running ? 'Stop' : 'Start'
  btnStart.setAttribute('aria-label', state.running ? 'Stop' : 'Start')
  if (state.running) startLoop()
  else stopLoop()
})

for (const btn of document.querySelectorAll('.num-input button')) {
  btn.addEventListener('click', () => {
    const input = document.getElementById(btn.dataset.target)
    const delta = btn.classList.contains('num-inc') ? 1 : -1
    const min = parseInt(input.min, 10) || 1
    const max = parseInt(input.max, 10) || Infinity
    const next = Math.max(min, Math.min(max, (parseInt(input.value, 10) || 0) + delta))
    input.value = next
    input.dispatchEvent(new Event('change'))
  })
}

const inputRows = document.getElementById('input-rows')
const inputCols = document.getElementById('input-cols')
const inputSpeed = document.getElementById('input-speed')
const inputGhostN = document.getElementById('input-ghost-n')
const btnGhostToggle = document.getElementById('btn-ghost-toggle')

inputRows.value = state.rows
inputCols.value = state.cols
inputSpeed.value = state.speed
inputGhostN.value = ghostN

function readCellUnit() {
  const s = getComputedStyle(document.documentElement)
  const size = parseFloat(s.getPropertyValue('--cell-size')) || 16
  const gap = parseFloat(s.getPropertyValue('--cell-gap')) || 1
  return size + gap
}

function updateSizeLimits() {
  const rect = gridContainer.getBoundingClientRect()
  const unit = readCellUnit()
  // Subtract 2px for the center grid's outline + outer wrapper outline
  inputCols.max = Math.max(1, Math.floor((rect.width  - 2) / unit))
  inputRows.max = Math.max(1, Math.floor((rect.height - 2) / unit))
  inputGhostN.max = Math.min(state.rows, state.cols)
  if (state.rows > parseInt(inputRows.max) || state.cols > parseInt(inputCols.max)) {
    onSizeChange()
  }
}

function onSizeChange() {
  const max = (input) => parseInt(input.max, 10) || Infinity
  state.rows = Math.max(1, Math.min(max(inputRows), parseInt(inputRows.value, 10) || 1))
  state.cols = Math.max(1, Math.min(max(inputCols), parseInt(inputCols.value, 10) || 1))
  inputRows.value = state.rows
  inputCols.value = state.cols
  inputGhostN.max = Math.min(state.rows, state.cols)
  initGrid()
  buildGrid()
  save(state)
}

inputRows.addEventListener('change', onSizeChange)
inputCols.addEventListener('change', onSizeChange)

updateSizeLimits()
new ResizeObserver(updateSizeLimits).observe(gridContainer)

document.getElementById('btn-clear').addEventListener('click', () => {
  if (state.running) btnStart.click()
  state.preset = ''
  initGrid()
  renderGrid()
  updateSizeLock()
  save(state)
})

inputSpeed.addEventListener('change', () => {
  state.speed = Math.max(1, parseInt(inputSpeed.value, 10) || 1)
  if (state.running) {
    stopLoop()
    startLoop()
  }
  save(state)
})

let ghostNStored = ghostN

btnGhostToggle.addEventListener('click', () => {
  const on = btnGhostToggle.classList.toggle('active')
  inputGhostN.disabled = !on
  ghostN = on ? ghostNStored : 0
  buildGrid()
  renderGrid()
})

inputGhostN.addEventListener('change', () => {
  ghostN = Math.max(1, Math.min(parseInt(inputGhostN.max, 10) || Infinity, parseInt(inputGhostN.value, 10) || 1))
  ghostNStored = ghostN
  inputGhostN.value = ghostN
  buildGrid()
  renderGrid()
})

function buildToggles(containerId, set) {
  const container = document.getElementById(containerId)
  for (let n = 0; n <= 8; n++) {
    const btn = document.createElement('button')
    btn.className = 'toggle'
    btn.textContent = n
    if (set.has(n)) btn.classList.add('active')
    btn.addEventListener('click', () => {
      if (set.has(n)) {
        set.delete(n)
        btn.classList.remove('active')
      } else {
        set.add(n)
        btn.classList.add('active')
      }
      save(state)
    })
    container.appendChild(btn)
  }
}

buildToggles('survive-checks', state.survive)
buildToggles('born-checks', state.born)

// Presets
const selectPreset = document.getElementById('select-preset')
const btnLoadPreset = document.getElementById('btn-load-preset')

if (selectPreset) {
  for (const [key, preset] of Object.entries(PRESETS)) {
    const opt = document.createElement('option')
    opt.value = key
    opt.textContent = preset.name
    selectPreset.appendChild(opt)
  }

  // Apply preset from URL on load
  if (state.preset && PRESETS[state.preset]) {
    selectPreset.value = state.preset
    if (loadPreset(PRESETS[state.preset])) {
      renderGrid()
      updateSizeLock()
    }
  }
}

if (btnLoadPreset && selectPreset) {
  btnLoadPreset.addEventListener('click', () => {
    const presetKey = selectPreset.value
    const preset = PRESETS[presetKey]
    if (preset) {
      if (loadPreset(preset)) {
        state.preset = presetKey
        renderGrid()
        updateSizeLock()
        save(state)
      }
    }
  })
}
