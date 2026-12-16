# Brickannoyed

[Play Brickannoyed](https://short-matthew-f.github.io/brickannoyed/)

Tap a brick or drag anywhere on the playfield to aim. Firing continues when you lift your finger. Slide along the bottom to steer without covering your target. On a keyboard, use the arrow keys and press Escape to pause.

A brick or boss crossing the red line ends the run. Spend coins on permanent upgrades. Power starts at 1 damage and the first 12-coin upgrade doubles it. Tap or shoot falling capsules for temporary boosts. The pause menu explains the bricks and power-ups.

Clear the board to earn a coin per world number and bring in the next row immediately, even during Freeze. Keep breaking bricks less than 1.8 seconds apart to charge **Starfall**. Every sixth break launches three homing stars at the lowest bricks. Each star deals twice your ball damage plus 5% of the brick's max HP. Stars can continue the chain. Against an unguarded boss they deal twice your ball damage.

## Passives and run perks

Open **Passives** between runs to inspect the collection. Tap any symbol to see its effect and unlock condition. Each boss unlocks a pair at rank 1 and awards 3 cores on the first clear. Replays award 1 core. Spend 2 cores for rank 2 and 4 more for rank 3. Previously cleared worlds receive their first-clear rewards automatically.

The first two passives equip automatically. Start with three slots, then gain another after worlds 3, 6 and 9. Select an equipped passive and tap **Remove** to make room. All passive ranks and equipped slots carry across worlds.

Each world pauses for a choice of three perks on its second, fourth and boss waves. Endless mode offers a choice every other wave. Temporary perks include a chance to try abilities before their permanent unlock. Tap **Build** during play to review active effects. Reloading restores your current choices.

Try Penetration with Chain Lightning to start a chain at every impact. Frozen bricks conduct lightning farther. Pair Freeze with Burn to deal thermal shock damage, or combine Black Hole and Momentum to build extra damage in orbit.

## Campaign

Each world has five waves of bricks followed by a boss. Each boss moves differently and brings its own guards. Defeat it to bank your coins, unlock the next world and equip its ball. After wave 60 you can continue in endless mode.

Tap the world name above the playfield to open the map. Choose an unlocked world between runs to replay it. **Upgrades → World tech** offers two permanent upgrades per world. They stack and stay active everywhere. **Upgrades → Balls** lets you swap your current ball for an earlier one.

| World | Boss | Ball | Permanent upgrades | Boss passives |
| --- | --- | --- | --- | --- |
| Starfall Pines | Pine King | Comet | Thrusters, Lucky stars | Split Shot, Ricochet |
| Frost Ridge | Tusk | Snowball | Deep chill, Cold storage | Freeze, Shatter |
| Ember Peak | Magmaw | Ember | Heat ray, Wildfire | Burn, Explosion |
| Coral Deep | Riptide | Bubble | Undertow, Current | Penetration, Boomerang |
| Sunken Dunes | Scarab | Gilded | Prospector, Sun strike | Midas Touch, Gambler |
| Neon City | Circuit | Plasma | Twin drive, Capacitor | Chain Lightning, Overcharge |
| Sporewood | Morel | Venom | Acid, Root snare | Poison, Parasite |
| Storm Belt | Nimbus | Thunder | Chain spark, Lightning | Satellite, Momentum |
| Quartz Hollow | Geode | Prism | Refraction, Fracture | Echo, Recursive Split |
| Last Eclipse | Umbra | Void | Dark energy, Time warp | Black Hole, Singularity |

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
