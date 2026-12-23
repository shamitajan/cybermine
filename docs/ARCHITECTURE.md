# CYBERMINE architecture

## The seven points

1. **Repository:** `shamitajan/cybermine`, public, the source of truth.
2. **Stack:** TypeScript, Phaser 3, React, Vite, CSS. No backend; progress is in `localStorage`.
3. **Structure:** see below.
4. **Codespaces:** `.devcontainer/devcontainer.json` uses Node 22, installs everything on creation, starts the game and opens a preview. CI builds the same container on every push to `main`.
5. **Architecture:** Phaser runs the world, React draws the interface, and the two share only a store and a typed event bus.
6. **Pixel art:** original, drawn by the scripts in `art/` from one palette.
7. **Deployment:** `.github/workflows/pages.yml` publishes to GitHub Pages, started by hand until launch is approved.

## Where things live

| Concern | Location |
| --- | --- |
| Game state | `src/core/store.ts` |
| Events between world and interface | `src/core/events.ts` |
| Persistent storage | `src/core/storage.ts` |
| Mission and room progression | `src/core/progression.ts` |
| Dialogue engine | `src/core/dialogue.ts` |
| Keyboard input | `src/core/input.ts` |
| World layout | `src/content/world.ts` |
| Story text and room details | `src/content/dialogue.ts`, `src/content/rooms.ts` |
| Collision | `src/game/collision.ts`, `src/game/solids.ts` |
| Movement | `src/game/Walker.ts` (everyone), `src/game/Npc.ts` (strolling) |
| World scene and interactions | `src/game/WorldScene.ts` |
| Opening cinematic | `src/game/intro.ts` |
| Weather, light and wildlife | `src/game/ambience.ts` |
| Audio | `src/audio/sound.ts` |
| Interface | `src/ui/` |
| Challenges (from Stage 3) | `src/challenges/<room>/`, one self-contained folder each |
| Art pipeline | `art/` |

## Rules that keep it maintainable

- `src/core` and `src/content` never import Phaser or React, so they are tested in plain Node.
- `src/game` and `src/ui` never import each other.
- Progress is a set of named flags (`briefed`, `met:pip`, `solved:inbox`). What the player should do next is always calculated from them, never stored.
- Whoever has focus gets the keys: `worldHasFocus()` in the store is the only place that decides.

## How the island is made

`src/content/world.ts` lists every building, person, path and biome. `npm run art` reads it, paints `ground.png` pixel by pixel, and derives the collision grid and scenery from the same shapes, so what you see and what you bump into always agree. Move a building in that file, run `npm run art`, and everything follows. A test then walks the whole island to prove every person and door can still be reached.
