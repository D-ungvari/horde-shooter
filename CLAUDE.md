# Horde Shooter

Survival shooter (Vampire Survivors-style). Vanilla JS ES modules, Canvas 2D, Web Audio. No build step, no dependencies.

## Commands
- Run: `npx serve .` and open the page. Add `?debug` to expose the app as `window.app`.
- Test: `npm test` (Node 22+). CI runs this and blocks the deploy if it fails.
- Balance: `npm run sim -- [runs] [biome] [hero] [skill] [god] [meta]` plays headless games with the bot.

## Architecture
Dependencies point one way: `main` → `ui`, `render`, `audio`, `platform` → `sim` → `data`, `core`.

| Folder | What lives there |
|---|---|
| `src/core/` | Maths, seeded RNG, object pool, spatial hash |
| `src/data/` | Pure definitions: weapons, evolutions, passives, heroes, enemies, biomes, waves, reactions, shop |
| `src/sim/` | The game itself. Fixed 60 Hz `step(world, input)`. No DOM, no `Math.random`, no clock |
| `src/render/` | Sprite baking, creatures, scenery, icons, effects, lighting, the renderer |
| `src/audio/` | Synthesised effects and the generative score |
| `src/ui/` | HUD and menus, as DOM elements |
| `src/platform/` | Input devices and localStorage |
| `src/main.js` | The loop, screen flow, saving |

The simulation talks to the outside only through events: `emit(w, type, x, y, a, b, c, d)` appends, and `main.js` drains the queue after every tick into effects, audio and HUD. Event objects are recycled, so copy what you need if you defer work.

## Rules that keep it working
- `src/sim`, `src/data` and `src/core` must stay headless and deterministic. Use `w.rng`. A test enforces this.
- All damage to enemies goes through `hurt()` and all deaths through `kill()` in `sim/combat.js`. Never subtract `hp` directly.
- Pools are dense: iterate backwards when releasing. Enemies are only released at the start of `step()`; in between, check `e.dead`.
- Reactions are queued, not resolved inside the hit that caused them. Keep it that way or cascades recurse.
- Nothing draws paths per enemy. Art is baked to sheets at load in `render/sprites.js`.
- `w.view.hw/hh` must be set by the app; spawning and culling depend on it.

## Drawing characters
- Build bodies from `part`, `tube`, `horn`, `leg` and `hand` in `render/model.js`, back to front. Each part inks and shades itself; do not add gradients by hand.
- Emissive bits go in `glow()` with `lamp` or `flame`. Halos are added after the outline.
- `size` only has to contain the art: cells are cropped when baked. If something is clipped, raise it. Give common enemies several `looks`.
- Attack art: give the model `pose(c, a)` and use `a` in `body`/`glow` (-1 wound up, 1 the blow). The sim drives it through `windUp`, `strike` and `tell` in `sim/pose.js`, which must never affect the fight.
- Draw sheets with `drawCell` and pick an enemy's with `enemySheet(e)`.

## Adding content
- **Weapon**: entry in `data/weapons.js` with seven level steps, an evolution and the passive it needs; reuse a `pattern` or add a fire function in `sim/weapons.js`; icon in `render/icons.js`; sound in `audio/audio.js`. Tests cover it automatically.
- **Enemy**: entry in `data/enemies.js`, AI in `sim/enemies.js` if no existing one fits, a model in `render/creatures.js` (bosses in `creatures.bosses.js`), then a place in `data/waves.js` or a biome.
- **Elite affix**: entry in `AFFIXES` in `data/enemies.js` and a handler in `affixAI` in `sim/enemies.js`. The ring, HUD explanation and codex entry follow from the data.
- After changing numbers, run the simulator for several heroes and biomes and look at survival times and damage share.
