<p align="center"><img src="public/assets/logo.png" alt="CYBERMINE" width="620"></p>

**One breach. Six challenges. Can you escape before the attacker takes control?**

CYBERMINE is a pixel-art adventure game about cybersecurity. You are the newest investigator at CYBERMINE. At 02:47 this morning, someone calling themselves CAVE-IN sealed six buildings and turned the island's systems against it. Walk the island, question the keepers, and work out how it happened.

> **Status:** Stage 2. The island is playable with a map, compass, score and saved progress. The six cases come next; see the [roadmap](docs/ROADMAP.md).

![The CYBERMINE title screen over the island](docs/screenshot.png)

## Play

| Key | |
| --- | --- |
| WASD or arrow keys | Walk |
| Shift | Run |
| E, Space or Enter | Talk, look, enter |
| M | Field map: pick a destination and the compass leads you there |
| C | Case file: score, cases and commendations |
| Esc | Pause |

Progress is saved in your browser.

## Develop

Open the repository in GitHub Codespaces (**Code > Codespaces > Create codespace on main**). It installs everything, starts the game and opens a preview.

```sh
npm run dev           # run the game
npm run check         # types, unit tests and build
npm run test:browser  # play through it in a real browser
npm run art           # redraw every sprite and the island
```

- [Architecture](docs/ARCHITECTURE.md)
- [Art direction](docs/ART.md)
- [Contributor instructions](AGENTS.md), including the Git attribution policy

Built with TypeScript, Phaser 3, React and Vite. All art and sound is original. Security content is simulated and never touches a real system.
