import { state } from './game.js'
import { loaded, save } from './settings.js'

const root = document.documentElement
const btnTheme = document.getElementById('btn-theme')
const themeIcon = btnTheme.querySelector('use')

function syncDark() {
  const isDark = root.classList.contains('dark')
  btnTheme.classList.toggle('active', isDark)
  themeIcon.setAttribute('href', isDark ? 'svg/moon.svg#icon' : 'svg/sun.svg#icon')
}

if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
  root.classList.add('dark')
}
syncDark()

btnTheme.addEventListener('click', () => {
  const isDark = root.classList.toggle('dark')
  root.classList.toggle('light', !isDark)
  syncDark()
})


// Visual themes: grid (default), boxes (cells-bordered), circles (cells-round)
const themeClass = {
  grid: null,
  boxes: 'cells-bordered',
  circles: 'cells-round',
}

const visualButtons = document.querySelectorAll('[data-theme]')

function setVisualTheme(name) {
  for (const cls of Object.values(themeClass)) {
    if (cls) root.classList.remove(cls)
  }
  if (themeClass[name]) root.classList.add(themeClass[name])
  for (const btn of visualButtons) {
    btn.classList.toggle('active', btn.dataset.theme === name)
  }
}

for (const btn of visualButtons) {
  btn.addEventListener('click', () => {
    setVisualTheme(btn.dataset.theme)
    save(state)
  })
}

setVisualTheme(loaded.theme && themeClass[loaded.theme] !== undefined ? loaded.theme : 'grid')


// Visualization mode: none / age / random
const vizButtons = document.querySelectorAll('[data-viz]')

function setViz(name) {
  state.viz = name
  root.classList.remove('viz-age', 'viz-identity')
  if (name !== 'mono') root.classList.add(`viz-${name}`)
  for (const btn of vizButtons) {
    btn.classList.toggle('active', btn.dataset.viz === name)
  }
  window.dispatchEvent(new CustomEvent('viz-change'))
}

for (const btn of vizButtons) {
  btn.addEventListener('click', () => {
    setViz(btn.dataset.viz)
    save(state)
  })
}

setViz(['mono', 'age', 'identity'].includes(state.viz) ? state.viz : 'mono')
