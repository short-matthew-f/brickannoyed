# Brickannoyed

[Play Brickannoyed](https://short-matthew-f.github.io/brickannoyed/)

Tap a brick or drag anywhere on the playfield to aim. Firing continues when you lift your finger. Slide along the bottom to steer without covering your target. On a keyboard, use the arrow keys and press Escape to pause.

A brick crossing the red line ends the run. Spend coins on permanent upgrades. Power starts at 1 damage and the first 12-coin upgrade doubles it. New brick mechanics appear from wave 3 through wave 50, then waves keep scaling. Look under **Pause → Brick guide** for details. Reach wave 7 to unlock a wave 6 start, then unlock another checkpoint every five waves. Choose earlier checkpoints between runs.

## Install

On iPhone, open the game in Safari and choose **Share → Add to Home Screen**. Enable **Open as Web App** if shown. Launch from the new icon for the full-screen layout. Let the first online load finish to cache the game. Runs, upgrades, sound preferences and records are stored locally in that browser or installed app.

## Development

The game is a static site with no runtime dependencies. Use a recent Node.js (22 or later) and Python 3 for the local scripts.

- `npm start` serves the site at http://127.0.0.1:8080/.
- `npm test` runs game-rule tests.
- `npm run simulate` runs a seeded auto-aim player through about 67 minutes of simulated combat, printing time, wave, coins and upgrade levels after each run.
- `npm run release` regenerates the mascot icons and hashes the app files into the cache version in `sw.js`. Run it before committing changes to the site. GitHub Pages publishes the root of `main`.

On load and on returning to the app, the game checks for a service worker update. A new worker caches the complete build before taking control. The game saves the run and reloads into the updated version. For local development, bypass the worker in browser developer tools or run the release script after edits.

The embedded Jersey 10 font is distributed under the [SIL Open Font License](FONT-LICENSE.txt).
