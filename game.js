import { loaded, vecToSet } from './settings.js'

function parseVec(s, fallback) {
  const v = parseInt(s, 10)
  return isNaN(v) ? fallback : vecToSet(v)
}

export const state = {
  rows: parseInt(loaded.rows) || 40,
  cols: parseInt(loaded.cols) || 60,
  speed: parseInt(loaded.speed) || 5,
  survive: loaded.survive ? parseVec(loaded.survive, new Set([2, 3])) : new Set([2, 3]),
  born: loaded.born ? parseVec(loaded.born, new Set([3])) : new Set([3]),
  running: false,
  current: null,
  next: null,
  colors: null,
  viz: loaded.viz || 'mono',
  preset: loaded.preset || '',
}

export const COLOR_POOL_SIZE = 4

function makeGrid(rows, cols) {
  return Array.from({ length: rows }, () => new Uint8Array(cols))
}

export function initGrid() {
  state.current = makeGrid(state.rows, state.cols)
  state.next = makeGrid(state.rows, state.cols)
  state.colors = makeGrid(state.rows, state.cols)
}

function pickColor() {
  return 1 + Math.floor(Math.random() * COLOR_POOL_SIZE)
}

export function clearGrid() {
  for (let r = 0; r < state.rows; r++) {
    for (let c = 0; c < state.cols; c++) {
      state.current[r][c] = 0
      state.colors[r][c] = 0
    }
  }
}

export function loadPreset({ width, height, cells }) {
  const { rows, cols } = state
  
  if (width > cols || height > rows) {
    alert(`Grid too small for this preset. Minimum required: ${width}x${height}`)
    return false
  }

  clearGrid()

  const startR = Math.floor((rows - height) / 2)
  const startC = Math.floor((cols - width) / 2)

  for (const [r, c, color] of cells)
    setCell(startR + r, startC + c, 1, color)
  
  return true
}

export function setCell(r, c, value, color) {
  const { current, colors } = state
  if (!color) color = pickColor()
  
  current[r][c] = value ?     1 : 0
  colors[r][c]  = value ? color : 0
}

export function countNeighbors(r, c) {
  const { rows, cols, current } = state
  let count = 0

  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue
      if (current[(r + dr + rows) % rows][(c + dc + cols) % cols] > 0) count++
    }

  return count
}

export function step() {
  const { rows, cols, current, next, colors, survive, born } = state

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const neighbors = countNeighbors(r, c)
      const isAlive = current[r][c] > 0
      const willSurvive = survive.has(neighbors)
      const willBeBorn = born.has(neighbors)

      if (isAlive && willSurvive) {
        next[r][c] = Math.min(255, current[r][c] + 1)
      } else if (!isAlive && willBeBorn) {
        next[r][c] = 1
        colors[r][c] = pickColor()
      } else {
        next[r][c] = 0
        colors[r][c] = 0
      }
    }
  }

  const tmp = state.current
  state.current = state.next
  state.next = tmp
}

initGrid()

window.exportBoard = function(presetName = 'newPreset', displayName = 'New Preset') {
  let minR = Infinity, maxR = -Infinity;
  let minC = Infinity, maxC = -Infinity;

  for (let r = 0; r < state.rows; r++) {
    for (let c = 0; c < state.cols; c++) {
      if (state.current[r][c] > 0) {
        minR = Math.min(minR, r);
        maxR = Math.max(maxR, r);
        minC = Math.min(minC, c);
        maxC = Math.max(maxC, c);
      }
    }
  }

  if (minR === Infinity) {
    console.log("Board is empty!");
    return;
  }

  const width = maxC - minC + 1;
  const height = maxR - minR + 1;
  const cells = [];

  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      if (state.current[r][c] > 0) {
        cells.push(`[${r - minR}, ${c - minC}, ${state.colors[r][c]}]`);
      }
    }
  }

  const output = `  ${presetName}: {\n    name: '${displayName}',\n    width: ${width},\n    height: ${height},\n    cells: [${cells.join(', ')}]\n  }`;
  console.log(output);
}
