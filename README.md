# Humming Halls Tapes

![Concept art: A wanderer with a flashlight faces a humming yellow doorway in a night forest while a pale red-eyed stalker watches.](docs/concept-art.svg)

Top-down horror: cross a dark forest, find four tapes in humming hallways and avoid what follows you.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://humming-halls-tapes.vercel.app

![humming-halls-tapes Architecture](docs/architecture.svg)

<details>
<summary>Technical Architecture &amp; Audit Flowchart (Mermaid)</summary>

```mermaid
flowchart TB
    subgraph Entry["1. Entry & Interface (JavaScript/HTML)"]
        UI["render.js, fx.js"]
    end
    subgraph Core["2. Audited Code Modules"]
        Logic["resize, pine, paintForest, paintHalls"]
    end
    subgraph Data["3. State, Assets & Integrations"]
        Store["Stripe, Three.js"]
        Audit["[AUDIT] No CI/CD workflow (.github/workflows)"]
    end
    UI -->|"Invokes / Events"| Logic
    Logic -->|"Reads / Writes"| Store
    Logic -.->|"Audit Finding"| Audit
```

</details>

## Features

- **Flashlight with battery economy** — light reveals more of the map
  but also makes you more visible to the stalker; batteries are finite
  and must be found or carried as spares
- **A stalking entity** with wander and chase states: it sees you by
  line-of-sight (better when your light is on), hears you when you move
  nearby, loses you after a few seconds, and hits hard in melee
- **Inventory-lite survival**: painkillers heal, spare batteries
  recharge the torch, cameroid photos give lore
- **Headless-testable sim core**: all rules live in `sim.js` with no DOM
  dependency; the smoke suite drives it directly under Node

## How to Play / Controls

- **WASD or arrow keys** — move
- **F** — toggle flashlight
- **H** — use painkillers (heals 45 HP)
- **B** — install a spare battery (refills the flashlight)
- **ENTER** — start, restart after death or victory

The forest's shed door (marked ▼) leads into the back halls; the
back halls' west door (marked ◄) leads back. The exit (marked E) is on
the east side of the back halls and only opens once you carry all four
tapes.

Survival tips: the stalker sees farther when your flashlight is on, so
toggling it off in the open is safer — but you need light to find items
in the dark. Painkillers are scarce; the first one is in your pocket.
Batteries drain only while the light is on.

## Getting Started / Run

No build step, no dependencies, no install. The game is plain
HTML/CSS/JavaScript.

```sh
# from this folder, either:
open game/index.html            # macOS
# or serve it:
python3 -m http.server 8000
# then visit http://localhost:8000/game/index.html
```

## Verification

```sh
node game/tests/smoke.js        # 21 headless sim checks
node --check game/js/*.js       # syntax lint
```

The smoke suite covers the full loop: title → play, movement and wall
collision, battery drain and flashlight failure, all pickup types,
medkit/battery use, the forest→back halls transition, exit gating in
both states, monster detection/chase/attack, and the death path. The
monster AI is exercised with a `dormant` flag so mechanical tests are
deterministic.

## Game Content

- **The Forest** — 34×22 tile map, ~580 walkable cells, 5 pickups:
  2 VHS tapes, 1 cameroid photo, painkillers, a battery
- **The back halls** — 30×20 tile map, ~450 walkable cells, 6 pickups:
  2 VHS tapes, 2 photos, painkillers, a battery
- **The stalker** — wander speed 42 px/s, chase speed 118 px/s,
  sight range ~150 px (extended when lit), hearing radius ~90 px,
  22 damage per hit, 1.1 s attack cooldown
- **Player** — 110 px/s, 100 HP, flashlight sight ~190 px lit vs
  ~70 px dark, 100-point battery draining ~1.6/s

## Project Structure

```
game/
  index.html          canvas shell
  js/data.js          maps, items, tuning constants
  js/sim.js           rules: movement, AI, pickups, transitions
  js/render.js        canvas renderer + darkness overlay
  js/game.js          input, menus, main loop
  tests/smoke.js      21-check headless suite
docs/                 build plan, known issues, playtest notes
BUILD_COMMANDS.txt    install/build/lint/test/smoke commands
```

## Roadmap / Known Issues

Known gaps:

- No audio — the source's audio assets were not recoverable; the
  original's VHS-static and foley layers are absent here
- Monster pathing is steer-and-slide rather than grid A*, so it can
  occasionally hug walls; both maps are open enough that this rarely
  matters
- Balance is smoke-tuned, not long-playtested

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.
