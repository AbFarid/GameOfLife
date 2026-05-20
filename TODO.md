## Bugs / Functional issues

- **Loading too-big preset from URL alerts on startup.** If `?preset=gosper&cols=20` lands in the URL, the page alerts immediately on load. Should silently skip on initial load (or auto-resize the grid).

- **`state.preset` doesn't track manual edits.** If you load a preset, then paint additional cells, the URL still says `?preset=glider`. On reload, the paint is gone. Either drop the preset param on any manual paint, or accept that "preset" only reflects the last loaded.

## Dead code

- `.spacer { flex: 1 }` in `style.css:63` — the HTML has no `.spacer` div anymore.
- `let cells = []` and `cells = allCells[4]` in `ui.js:15,93` — assigned, never read.
- Commented-out CSS: `border: 1px solid var(--btn-border);` (`style.css:69`), `/* align-self: center */` and `/* font-size: 16px */` in `#sidebar h2`, `/* --cell-gap: 0px */` in boxes/circles themes.
- `--btn-border` CSS variable is defined but never used (other than in the commented line).

## Cleanup / Simplification

- `#controls > .field:nth-child(N)` selectors are positional and brittle. If you add a control, the grid-spans and label alignments break. Better: add explicit classes (`.field--wide`, `.field--align-right`) on those fields.

- `COLOR_POOL` lives in `ui.js` but `COLOR_POOL_SIZE` in `game.js`. They have to stay in sync manually. Both belong together — either keep the array in `game.js` and import in `ui.js`, or expose only the indices and let `ui.js` own the palette.

- `save()` reads DOM classes (`cells-bordered`, `cells-round`) directly instead of from state. Slightly leaky — state knows about `viz` but not `theme`. Adding `state.theme` and `state.dark` would keep `settings.js` purely a state→URL serializer.

- `if (selectPreset)` / `if (btnLoadPreset && selectPreset)` defensive checks — those elements are always in HTML. Drop the conditionals.

- `updateSizeLock`'s scan of the whole grid on every mouseup is O(rows × cols). Could be cached or replaced with a counter (`liveCount` incremented/decremented in `setCell` / `step`). Negligible at 40×60 but free win.

- Two-pass parse in `game.js` — `parseInt(loaded.rows) || 40` then later `inputRows.value = state.rows` in `ui.js`. Could centralize the parse-and-apply in `settings.js` so `game.js` gets clean values.

## Improvements

- **Render diffing.** `renderGrid()` updates every cell of all 9 grids every tick (~21,600 DOM ops at speed 5). Tracking the diff between current and previous would skip ~90% of those on a slow board. Significant for higher speeds and larger grids.

- **`setInterval` drifts.** At high speeds, the interval timer can lag behind. `requestAnimationFrame` + delta accumulator gives smoother pacing. More code, optional.

- **Keyboard shortcuts.** Space = start/stop, C = clear, R = reset preset, arrow keys to move cursor, etc.

- **Preset graceful resize.** Instead of alerting on too-small grid, just resize `rows`/`cols` up automatically (if `state.preset` is loading from URL, this is the only sensible thing). Could even autosize on Load button too with a confirm.

- **Settings as state.** Move `state.dark` and `state.theme` into the actual state object. `settings.js` becomes a pure serializer. Less coupling.

## Architecture notes

- File separation is clean. Single responsibility per module.
- No build step, no dependencies — pure ES modules, browser-native APIs.
- The 9-grid ghost rendering is the heaviest perf cost. Worth optimizing if it ever gets slow.
- URL persistence is well-isolated to one module.
