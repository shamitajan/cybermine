# CYBERMINE architecture

## The seven points

1. **Repository:** `shamitajan/cybermine`, public, the source of truth.
2. **Stack:** TypeScript, Phaser 3, React, Vite, CSS. No backend; progress is in `localStorage`.
3. **Structure:** see below.
4. **Codespaces:** `.devcontainer/devcontainer.json` uses Node 22, installs everything on creation, starts the game and opens a preview. CI builds the same container on every push to `main`.
5. **Architecture:** Phaser runs the world, React draws the interface, and the two share only a store and a typed event bus.
6. **Pixel art:** original, drawn by the scripts in `art/` from one palette.
7. **Deployment:** Vercel publishes every push to `main` at https://cybermine-theta.vercel.app. `.github/workflows/pages.yml` is an unused alternative for GitHub Pages, started by hand.

## Where things live

| Concern | Location |
| --- | --- |
| Game state | `src/core/store.ts` |
| Events between world and interface | `src/core/events.ts` |
| Persistent storage | `src/core/storage.ts` |
| Mission and room progression | `src/core/progression.ts` |
| Destinations and compass maths | `src/core/navigation.ts` |
| Walking directions | `src/game/route.ts` |
| Score and achievements | `src/core/score.ts`, `src/content/achievements.ts` |
| Dialogue engine | `src/core/dialogue.ts` |
| Keyboard and touch input | `src/core/input.ts`, `src/core/stick.ts`, `src/ui/TouchStick.tsx` |
| World layout | `src/content/world.ts` |
| Story text and room details | `src/content/dialogue.ts`, `src/content/rooms.ts` |
| Collision | `src/game/collision.ts`, `src/game/solids.ts` |
| Movement | `src/game/Walker.ts` (everyone), `src/game/Npc.ts` (strolling) |
| Walking, reaching and hint markers | `src/game/Explorer.ts` |
| Island scene | `src/game/WorldScene.ts` |
| Opening and victory cinematics | `src/game/intro.ts`, `src/game/finale.ts` |
| Weather, light and wildlife | `src/game/ambience.ts` |
| Audio: waking, mixing and volumes | `src/audio/sound.ts` |
| Which music and window sounds a moment calls for | `src/audio/cues.ts` |
| The music, and how it is written down | `src/audio/tracks.ts`, `src/audio/score.ts` |
| Playing the music, and the instruments | `src/audio/music.ts`, `src/audio/synth.ts` |
| Sound effects | `src/audio/effects.ts` |
| Sound settings | `src/ui/SoundSettings.tsx` |
| Interface | `src/ui/` |
| Inside a building | `src/game/RoomScene.ts`, one scene for every case |
| Cases | `src/challenges/<room>/`, one self-contained folder each, listed in `registry.ts` |
| Case screens and the shared ending | `src/ui/cases/` |
| Art pipeline | `art/` |

## Rules that keep it maintainable

- `src/core` and `src/content` never import Phaser or React, so they are tested in plain Node.
- `src/game` and `src/ui` never import each other.
- `npm run lint` enforces both of these rules (`eslint.config.js`).
- Progress is a set of named flags (`briefed`, `met:pip`, `solved:inbox`). What the player should do next is always calculated from them, never stored.
- Whoever has focus gets the keys: `worldHasFocus()` in the store is the only place that decides.

## Getting into a building

The first case is open from the start; each later one opens when the case before it is solved (`roomStatus`). Every door shows the case's introduction (`RoomDoor`), with a button to begin, or the reason it will not open. Players leave by the doormat or the pause menu.

`tests/browser/journey.spec.ts` plays from the title screen with nothing saved. Keep it that way: room tests that start from a prepared save cannot notice a room nobody can reach.

## How a case is built

Each case is a folder in `src/challenges` with no engine or interface imports:

- `room.ts`: the room's size, furniture, light and helper. `art/rooms.ts` paints the same layout.
- content, such as `mail.ts`: the evidence, with an explanation for every right and wrong reading of it.
- `case.ts`: the rules, as pure functions from one small state to the next. The score is always worked out from that state. `restore` rebuilds it from a save and drops anything it does not recognise.
- `index.ts`: ties them together as a `Challenge` (arrival, what each object does, the helper, the goal, the lessons).

`RoomScene` plays any `Challenge`. The island scene sleeps while the player is inside and wakes exactly as it was. To add a case: write the folder, add it to `registry.ts`, add its screens to `src/ui/cases/CasePanel.tsx`, and set `built` in `rooms.ts`. A test then checks that everything in the new room can be reached.

## Saving

Saves live under one `localStorage` key and carry a version number. `parseSave` accepts older versions and drops anything damaged, so an update never costs a player their progress. Totals such as the score are recalculated, never stored.

## How the sound works

There are no audio files. The music is written as text (chords, tunes and rhythms) and played live by a few small instruments, so it loops without a seam and adds almost nothing to the download.

- Nothing in the game chooses music. `trackFor` works it out from the state, so a new way to leave a room cannot leave the wrong piece playing.
- `Music` holds one piece at a time. The old one fades out completely before the new one begins.
- The pause menu and mute stop the music and keep its place. The sound settings, the map and the case file leave it playing.
- The browser's audio is only started by a key, click or tap, and rests while the tab is hidden.
- Effects are asked for with `emit('sound', name)`. Opening and closing windows, and buttons with no sound of their own, are covered in `sound.ts`.

To change a tune, edit `tracks.ts` and run `npm test`: it checks that every tune fills its bars and rests on its chords.

## How the compass finds the way

`RouteFinder` floods the collision grid outward from the destination once, then any position can read off the direction and distance on foot. The pip on the compass therefore leads round trees and over the bridge rather than through them. A test walks every route from the dock.

## How the island is made

`src/content/world.ts` lists every building, person, path and biome. `npm run art` reads it, paints `ground.png` pixel by pixel, and derives the collision grid and scenery from the same shapes, so what you see and what you bump into always agree. Move a building in that file, run `npm run art`, and everything follows. A test then walks the whole island to prove every person and door can still be reached.
