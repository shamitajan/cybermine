# CYBERMINE roadmap

The owner reviews and approves each phase before it begins. A tick means built and passing its automated tests. It does not mean the owner has played and accepted it; where that has happened, the entry says "Approved".

## Open blockers

**The owner cannot reach the Inbox investigation (Case 01).** Reported 2026-12-23, reported again 2026-12-24. Open, awaiting the owner's own verification.

- **Seen:** the Case 01 introduction ends with "Lock released. This case opens in the next chapter of CYBERMINE." and offers no way in. Every later case depends on this one.
- **Known:** that sentence appears at the Inbox door only in builds made before `6a09d10` (2026-12-23), and is gone from the code since `6954b38`. A build of `bd70310` shows it. With the same save, `8cdc0d0` shows "Begin investigation" instead.
- **Not known:** which address and version the owner was playing. The title screen shows the version from `6954b38` on; a title screen without one is an older build.
- **Closed when:** the owner personally confirms that the complete investigation is playable, on a named version. Neither passing tests nor a browser check by anyone else closes it.

## Outstanding decisions

- **Licence:** none has been chosen, so the repository has no licence file. Do not add one until the owner decides.

## Stages

- [x] **Stage 1, foundation:** repository, Codespaces, identity, opening, explorable island, movement, collision, six buildings, residents and dialogue. Approved.
- [x] **Stage 2, navigation and systems:** interactive map, compass, destinations and walking directions, objective and entrance markers, score, achievements, case file, pause, saving and reset.
- [ ] **Stage 3, Case 01: The Inbox:** built, but see the open blocker above. Includes room entry, exit and revisiting; mail terminal, lens, evidence stamps, hints, incident report, ranks and ending.
- [x] **Stage 4, Case 02: The Hidden Message:** a room of clues, a letter wheel for Caesar ciphers, a lamp machine for Base64, a message wrapped in both, and an access key to recover.
- [x] **Stage 5, Case 03: The Web Trap:** a reel of requests to read, a practice site to repeat SQL injection, XSS and a weak login on, a loom that tests every mend on honest guests and intruders, and stolen passes to end.
- [x] **Stage 6, Case 04: The Network:** a traffic scope to find a heartbeat on, a name log for DNS, a call box that teaches the TCP handshake, address leases that moved in the night, and one machine to catch and contain.
- [x] **Stage 7, Case 05: The Evidence Room:** a bench where three false clocks are set against one shared moment, a cabinet of the urn's running programs to match to what they did, and a board where the night is told in order and the way in is named.
- [x] **Stage 8, Case 06: The AI Vault**, the final boss: a ribbon of everything the assistant can see, sorted by trust; a horn that shows which strips steer each answer; a last gate of ten messages in three waves; and the victory that ends the story.
- [ ] **Launch:** music, fuller sound, browser compatibility, GitHub Pages
