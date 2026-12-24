<p align="center"><img src="public/assets/logo.png" alt="CYBERMINE" width="620"></p>

**One breach. Six challenges. Can you escape before the attacker takes control?**

CYBERMINE is a pixel-art adventure game about cybersecurity. You are the newest investigator at CYBERMINE. At 02:47 this morning, someone calling themselves CAVE-IN sealed six buildings and turned the island's systems against it. Walk the island, question the keepers, and work out how it happened.

> **Status:** Stage 8. All six cases and the ending are playable from start to finish. Music, fuller sound, wider browser testing and a public address come next; see the [roadmap](docs/ROADMAP.md).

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
| Esc | Pause |

**Your first case:** from the dock, follow the path north to Headquarters, then west to the red roof with the CASE 01 board outside. Walk up to the blue door and press E, then choose **Begin investigation**. The compass leads the way, and the map (M) can guide you to any building. To leave a building, use the doormat or the pause menu.

Progress is saved in your browser.

## Develop

Open the repository in GitHub Codespaces (**Code > Codespaces > Create codespace on main**). It installs everything, starts the game and opens a preview.

If your Codespace is older than the latest version, update it with `git pull && npm ci`. The title screen shows the version you are playing.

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
