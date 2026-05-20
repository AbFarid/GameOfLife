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

// 9 grid divs in a 3x3 layout; index 4 is the center (real, interactive).
const allCells = []  // allCells[i][r][c] -> the i-th grid's cell at (r,c)
let cells = []       // alias for allCells[4]
let paintValue = null

document.addEventListener('mouseup', () => {
  paintValue = null
  updateSizeLock()
})

function updateCellDom(r, c) {
  const value = state.current[r][c]
  const alive = value > 0
  for (const g of allCells) {
    const cell = g[r][c]
    cell.classList.toggle('alive', alive)
    if (alive && state.viz === 'age') {
      cell.style.setProperty('--age', value)
    } else if (alive && state.viz === 'identity') {
      cell.style.setProperty('--color', COLOR_POOL[state.colors[r][c] - 1])
    }
  }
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
  gridWrapper.innerHTML = ''
  allCells.length = 0

  for (let i = 0; i < 9; i++) {
    const g = document.createElement('div')
    g.className = 'grid'
    if (i === 4) g.id = 'grid'
    else g.classList.add('ghost')
    g.style.gridTemplateColumns = `repeat(${state.cols}, var(--cell-size))`

    const cells2d = []
    for (let r = 0; r < state.rows; r++) {
      cells2d[r] = []
      for (let c = 0; c < state.cols; c++) {
        const cell = document.createElement('div')
        cell.className = 'cell'

        if (i === 4) {
          cell.addEventListener('mousedown', (e) => {
            e.preventDefault()
            paintValue = state.current[r][c] > 0 ? 0 : 1
            paint(r, c)
          })
          cell.addEventListener('mouseenter', () => {
            if (paintValue !== null) paint(r, c)
          })
        }

        g.appendChild(cell)
        cells2d[r][c] = cell
      }
    }

    allCells.push(cells2d)
    gridWrapper.appendChild(g)
  }

  cells = allCells[4]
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

inputRows.value = state.rows
inputCols.value = state.cols
inputSpeed.value = state.speed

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
}

function onSizeChange() {
  const max = (input) => parseInt(input.max, 10) || Infinity
  state.rows = Math.max(1, Math.min(max(inputRows), parseInt(inputRows.value, 10) || 1))
  state.cols = Math.max(1, Math.min(max(inputCols), parseInt(inputCols.value, 10) || 1))
  inputRows.value = state.rows
  inputCols.value = state.cols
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
