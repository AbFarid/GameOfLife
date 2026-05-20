# Conway's Game of Life

Conway's Game of Life simulation with configurable rules, visual themes, and toroidal (wrap-around) grid.

## Running

```
npx live-server
```

## Architecture

| File | Responsibility |
|---|---|
| `game.js` | Simulation state and logic (grid, step, presets) |
| `ui.js` | DOM rendering, mouse input, controls wiring |
| `theme.js` | Dark mode, cell shape themes, visualization modes |
| `settings.js` | URL query string persistence (load on start, save on change) |
| `presets.js` | Built-in pattern data |

No build step, no dependencies — plain ES modules.

## Features

- **Configurable rules** — survive/born sets are toggle buttons; any outer-totalistic rule works
- **Toroidal grid** — edges wrap; 8 ghost boards around the center visualize this
- **Visual themes** — Grid / Boxes / Circles cell shapes
- **Visualization modes** — Mono / Age (heatmap by generation) / Identity (each cell lineage gets a color)
- **URL persistence** — all settings (grid size, speed, rules, theme, preset) are saved to the query string; share or bookmark any state
- **Presets** — built-in patterns (Glider, Pulsar, Gosper Glider Gun, etc.)

## Controls

- Click or drag to paint/erase cells
- Start/Stop toggles the simulation
- Clear resets the board
- Grid size is locked while any cell is alive
