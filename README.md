# Horde Shooter

One survivor, a thousand monsters, fifteen minutes. A survival shooter in the browser: dodge, level up, set the horde on fire, freeze it, and find out what happens when you do both.

Vanilla JavaScript and Canvas 2D. No dependencies, no build step, no image or sound files.

![Level 60 in the Void](docs/void.jpg)

## Play

Serve the folder with any static file server and open it:

```bash
npx serve .
```

Pushing to `master` runs the tests and deploys to GitHub Pages (repo Settings > Pages > Source: GitHub Actions).

| | Keyboard and mouse | Gamepad | Touch |
|---|---|---|---|
| Move | WASD or arrows | Left stick | Drag anywhere |
| Aim | Mouse | Right stick, or automatic | Automatic |
| Dash | Space, Shift, right click | A, RB, RT | Tap with a second finger |
| Pause | Escape or P | Start or B | Pause button |

Weapons fire on their own. Your job is where you stand, where you aim and when you dash.

## What is in it

- **16 weapons and 16 evolutions.** Each weapon changes how it behaves at levels 4 and 7. At level 8, with the matching passive, it can evolve.
- **7 reactions.** Statuses combine: fire meets ice and explodes into steam, frozen enemies shatter and chain, poison ignites. Weapons that look average alone are strong in the right pair.
- **3 biomes**, each with its own specialist enemy, floor hazard, boss order and music.
- **5 bosses**, all with telegraphed attacks and three phases. The Hollow King arrives at 15:00. Kill him to win, then keep going if you dare.
- **6 survivors**, 11 permanent upgrades, and a codex that fills in as you discover things.
- **Comfort settings**: screen shake, particle density, flashes, freeze frames, damage numbers, automatic aim.

Runs save themselves. Close the tab and continue later.

## Development

```bash
npm test
```

```bash
npm run sim -- 6 volcano pyro
```

The first runs the test suite (Node 22 or newer). The second plays full games headlessly with a bot and prints pacing, survival and damage share, which is how the balance is tuned. See [CLAUDE.md](CLAUDE.md) for the architecture.

Fonts are [Barlow Condensed](https://github.com/jpt/barlow) and [Grenze Gotisch](https://github.com/Omnibus-Type/Grenze-Gotisch), both under the SIL Open Font License (in `fonts/`).
