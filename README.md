# Brickannoyed

[Play Brickannoyed](https://short-matthew-f.github.io/brickannoyed/)

Tap a brick or drag anywhere on the playfield to aim. Firing continues when you lift your finger. Slide along the bottom to steer without covering your target. On a keyboard, use the arrow keys and press Escape to pause.

A brick or boss crossing the red line ends the run. Spend coins on permanent upgrades. Power starts at 1 damage and the first 12-coin upgrade doubles it. Tap or shoot falling capsules for temporary boosts. The pause menu explains the bricks and power-ups.

## Campaign

Each world has five waves of bricks followed by a boss. Each boss moves differently and brings its own guards. Defeat it to bank your coins, unlock the next world and equip its ball. After wave 60 you can continue in endless mode.

Tap the world name above the playfield to open the map. Choose an unlocked world between runs to replay it. **Upgrades → World tech** offers two permanent upgrades per world. They stack and stay active everywhere. **Upgrades → Balls** lets you swap your current ball for an earlier one.

| World | Boss | Ball | Permanent upgrades |
| --- | --- | --- | --- |
| Starfall Pines | Pine King | Comet | Thrusters, Lucky stars |
| Frost Ridge | Tusk | Snowball | Deep chill, Cold storage |
| Ember Peak | Magmaw | Ember | Heat ray, Wildfire |
| Coral Deep | Riptide | Bubble | Undertow, Current |
| Sunken Dunes | Scarab | Gilded | Prospector, Sun strike |
| Neon City | Circuit | Plasma | Twin drive, Capacitor |
| Sporewood | Morel | Venom | Acid, Root snare |
| Storm Belt | Nimbus | Thunder | Chain spark, Lightning |
| Quartz Hollow | Geode | Prism | Refraction, Fracture |
| Last Eclipse | Umbra | Void | Dark energy, Time warp |

Existing saves retain coins, purchases, records and suspended runs. Prior best waves unlock the corresponding campaign world, up to Last Eclipse.

## Install

On iPhone, open the game in Safari and choose **Share → Add to Home Screen**. Enable **Open as Web App** if shown. Launch from the new icon for the full-screen layout. Let the first online load finish to cache the game. Runs, upgrades, sound preferences and records are stored locally in that browser or installed app.

## Development

The game is a static site with no runtime dependencies. Use a recent Node.js (22 or later) and Python 3 for the local scripts.

- `npm start` serves the site at http://127.0.0.1:8080/.
- `npm test` runs game-rule tests.
- `npm run simulate` runs a seeded auto-aim player through the campaign and reports each world clear. Pass a seed with `npm run simulate -- 27`.
- `npm run release` regenerates the mascot icons and hashes the app files into the cache version in `sw.js`. Run it before committing changes to the site. GitHub Pages publishes the root of `main`.

On load and on returning to the app, the game checks for a service worker update. A new worker caches the complete build before taking control. The game saves the run and reloads into the updated version. For local development, bypass the worker in browser developer tools or run the release script after edits.

The embedded Jersey 10 font is distributed under the [SIL Open Font License](FONT-LICENSE.txt).
