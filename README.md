<p align="center"><img src="public/assets/logo.png" alt="CYBERMINE" width="620"></p>

**One breach. Six challenges. Can you escape before the attacker takes control?**

### ▶ [Play CYBERMINE](https://cybermine-theta.vercel.app)

CYBERMINE is a pixel-art adventure game about cybersecurity. You are the newest investigator at CYBERMINE. At 02:47 this morning, someone calling themselves CAVE-IN sealed six buildings and turned the island's systems against it. Walk the island, question the keepers, and work out how it happened.

**Version 1.0.0 is the complete game:** six cases, one story from the opening to the ending, original music and sound, and 14 commendations to earn. It takes a keyboard and mouse or a touch screen, and there is nothing to install. See [what is in it](CHANGELOG.md).

![The CYBERMINE title screen over the island](docs/screenshot.png)

## The cases

| | |
| --- | --- |
| ![Pip's mail terminal, with a forged sender stamped as evidence](docs/case-01.png) | ![The Cipher Tower, with its great wheel, star chart and locked chest](docs/case-02.png) |
| **Case 01, The Inbox.** Examine seven messages, prove which are traps, and report the one that opened the gate. Phishing, spoofing, lookalike domains, disguised links and files, safe reporting. | **Case 02, The Hidden Message.** Search the tower for clues and read three messages. Caesar ciphers, Base64, and why encoding is not encryption. |
| ![Silka's pavilion, with a great silver web, a booking desk and a loom](docs/case-03.png) | ![The practice site, showing which part of a name the desk reads as an order](docs/case-03-desk.png) |
| **Case 03, The Web Trap.** Find the three requests that cut the pavilion's website, repeat each trick on a practice copy, then mend it and test the mend. | SQL injection, cross-site scripting, weak logins, stolen sessions, and why a good fix still lets honest guests in. Everything is a simulation: nothing the player builds is ever run. |
| ![The relay station, with a great round scope, a call box and five humming machines](docs/case-04.png) | ![The traffic scope, showing one machine calling out every sixty seconds](docs/case-04-scope.png) |
| **Case 04, The Network.** Tune out an hour of honest traffic, find the machine that calls home every minute, and work out which one it really is. | Network logs, ports, DNS, the TCP handshake, beaconing, borrowed addresses, and why you pull the cable but leave the power on. The traffic is invented and no connection is ever made. |
| ![Wren's archive, with a great stopped clock, a clock bench, a memory cabinet and a story board](docs/case-05.png) | ![The story board, with eight picture cards in the order the attack happened](docs/case-05-board.png) |
| **Case 05, The Evidence Room.** Three clocks were tampered with. Put them right, match each event to the program behind it, then tell the whole attack in order and name the way in. | Timestamps, clock tampering, system logs, memory evidence, process trees, false file dates, chain of custody, and why the first event is not always the point of compromise. |
| ![The AI Vault, with LODE's great red eye on the far wall](docs/case-06.png) | ![The last gate, with CAVE-IN's messages arriving line by line](docs/case-06-gate.png) |
| **Case 06, The AI Vault.** Sort everything an assistant can see by how far it should be trusted, find what is speaking for it, then hold the last gate against three waves of attacks. | Direct and indirect prompt injection, instruction hierarchy, poisoned memory, hidden and encoded orders, data leaks, least privilege, and why blocking honest people is a failure too. The assistant is a scripted puppet: no AI model is run. |

## Play

| Key | |
| --- | --- |
| WASD or arrow keys | Walk |
| Shift | Run |
| E, Space or Enter | Talk, look, go through a door |
| M | Field map: pick a destination and the compass leads you there |
| C | Case file: score, cases and commendations |
| Esc | Pause, and sound settings |

On a touch screen, slide a thumb to walk, slide it further to run, and tap to do everything else. The controls appear by themselves.

**Your first case:** from the dock, follow the path north to Headquarters, then west to the red roof with the CASE 01 board outside. Walk up to the blue door and press E, then choose **Begin investigation**. The compass leads the way, and the map (M) can guide you to any building. To leave a building, use the doormat or the pause menu.

**Sound:** the game has music and sound effects, which start after your first key, click or tap. Set the volumes or mute everything under **Sound**, on the title screen or in the pause menu.

Progress and settings are saved in your browser, on this device only. Clearing the site's data erases them.

### Browsers

| | |
| --- | --- |
| Chromium (the engine in Chrome, Edge and Brave), Firefox, WebKit (the engine in Safari) | Every case is played by automated tests in each |
| Touch screens, upright and on their side | Tested at phone sizes in the same three engines |
| Safari itself, and real phones and tablets | Expected to work, but not yet tried by hand |

It needs JavaScript and a browser from the last three years or so. On an iPhone or iPad, the silent switch also silences the game.

## Develop

**Technology:** TypeScript, Phaser 3 (the world), React (the interface), Vite (development and builds) and CSS. There is no backend, no account and nothing to configure: the game needs no environment variables or keys.

### In GitHub Codespaces (preferred)

Choose **Code > Codespaces > Create codespace on main**. The container installs everything, including the test browser, starts the game and opens a preview.

If your Codespace is older than the latest version, update it with `git pull && npm ci`, then restart `npm run dev`. The title screen shows the version you are playing.

### On your own computer

You need Git and Node.js 22.18 or newer.

```sh
git clone https://github.com/shamitajan/cybermine.git
cd cybermine
npm ci
npx playwright install chromium firefox webkit   # only needed for the browser tests
npm run dev                       # then open http://localhost:5173
```

### Commands

| Command | |
| --- | --- |
| `npm run dev` | Run the game, reloading as you edit |
| `npm run check` | Types, lint, unit tests and production build |
| `npm test` | Unit tests only |
| `npm run test:browser` | Play through the game in Chromium. Takes several minutes |
| `npm run test:browsers` | The same in Firefox and WebKit |
| `npm run lint` | Lint, including the rules that keep the architecture separate |
| `npm run build`, `npm run preview` | Build into `dist/`, then serve that build |
| `npm run art` | Redraw every sprite and the island |

To run one browser test file: `npm run test:browser -- journey`. To use a Chromium you already have, set `CHROMIUM_PATH` to its executable.

### Project structure

| Folder | |
| --- | --- |
| `src/core` | State, saving, progression, dialogue and input. No engine or interface code |
| `src/content` | The island, story text, rooms and achievements |
| `src/challenges` | The six cases, one folder each |
| `src/game` | The Phaser world |
| `src/ui` | The React interface |
| `src/audio` | Original music and sound effects, played by the browser from code |
| `art` | Scripts that draw every image in `public/assets` |
| `tests/unit`, `tests/browser` | Node unit tests, Playwright browser tests |
| `docs` | Architecture, art direction and roadmap |

### Deployment

The live game is at **https://cybermine-theta.vercel.app**. Vercel is connected to this repository and publishes every push to `main` automatically. It does not wait for the GitHub checks, so run `npm run check` and the browser tests before you push.

`.github/workflows/pages.yml` is an unused alternative that would publish to GitHub Pages, only from `main` and only after every check passes. It is started by hand and has never been run.

### More

- [Contributing](CONTRIBUTING.md) and the [rules for coding agents](AGENTS.md), including the Git attribution policy
- [Reporting a security problem](SECURITY.md)
- [Architecture](docs/ARCHITECTURE.md), [art direction](docs/ART.md), [roadmap](docs/ROADMAP.md), [changelog](CHANGELOG.md) and [release checklist](docs/RELEASE.md)

Security content is simulated and never touches a real system.

## Credits

CYBERMINE is a project by Shamita. The art, story, music and sound effects were made for this game. Built with Phaser and React, and set in the Jersey 15 and Silkscreen typefaces: their authors and licences are below.

## Licence

**The source code is open. The creative work is not.**

| | |
| --- | --- |
| **Source code** | [MIT License](LICENSE), copyright (c) 2026 Shamita |
| **Creative content** | Copyright (c) 2026 Shamita. **All rights reserved** |
| **Third-party material** | Belongs to its authors, under its own licence |

**The MIT License covers the program code only:** the game's logic, interface, styles, tests, build scripts and configuration.

**It does not cover the creative content**, which remains the property of the project owner and may not be reused, adapted or redistributed without written permission, unless a separate licence is provided. That includes:

- the original artwork and pixel-art assets: everything in `public/assets`, the pictures in `docs`, and `src/generated/world.json`
- the drawings in `art/`. The tools there (`build.ts`, `canvas.ts`, `png.ts`, `sheet.ts`) are MIT. The files that describe the pictures (`buildings.ts`, `characters.ts`, `ground.ts`, `icons.ts`, `palette.ts`, `props.ts`, `rooms.ts`) are not, and neither is anything they draw
- the characters, story, dialogue, puzzle text and island design, including where they are written inside source files, such as in `src/content` and `src/challenges`. The logic around them is MIT
- the music in `src/audio/tracks.ts` and the sound effects in `src/audio/effects.ts`. The code that plays them is MIT
- the CYBERMINE name, logos and branding

You may run an unmodified copy of this repository to play or evaluate the game. To build something of your own from the code, replace the creative content with yours.

**Third-party material** is not the owner's work and is not relicensed here:

| Used in the game | Licence |
| --- | --- |
| [Phaser](https://phaser.io) | MIT. It includes smaller libraries by others, under MIT, ISC and BSD: see [the notices](public/PHASER-NOTICES.txt) |
| [React](https://react.dev), React DOM and scheduler | MIT |
| [Jersey 15](https://github.com/scfried/soft-type-jersey) font, by The Soft Type Project Authors | SIL Open Font License 1.1 |
| [Silkscreen](https://github.com/googlefonts/silkscreen) font, by The Silkscreen Project Authors | SIL Open Font License 1.1 |

The game contains no third-party music, sound effects, recordings or samples.

Each build writes the licences of these packages to `THIRD-PARTY-LICENSES.md`, and `PHASER-NOTICES.txt` travels with it. Development tools are listed in `package-lock.json` and are not part of the game.
