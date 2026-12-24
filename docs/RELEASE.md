# Release checklist

For version 1.0.0. A tick means it was checked for this version.

## The game

- [x] A new player can go from the title screen to the ending with nothing saved: `tests/browser/complete.spec.ts`
- [x] Wrong answers, hints, reloads, revisits, scores, commendations and records are checked in every case
- [x] Saves from every earlier version still load
- [x] Music, effects, volumes, pausing and mute: `tests/browser/audio.spec.ts`, `tests/unit/audio.test.ts`
- [x] Any browser error, missing file or failed request fails the browser tests

## The repository

- [x] README, installation steps, controls, credits and browser support are up to date
- [x] Licence scope, third-party notices and audio sources are recorded
- [x] No known vulnerabilities in dependencies (`npm audit`)
- [x] `package.json`, the changelog and the title screen all say 1.0.0

## To publish

- [ ] Every GitHub check has passed on the exact commit to be released
- [ ] The live site shows version 1.0.0 with that commit's number
- [ ] The owner has listened to the music and approved the release
- [ ] Tag `v1.0.0` and the GitHub release, on that commit

## Known limitations

- Safari itself, and real phones and tablets, have not been tried by hand. Their engines and screen sizes are tested.
- On an iPhone or iPad, the silent switch also silences the game.
- Progress stays in one browser on one device. There are no accounts.
- The game is in English only, and its puzzles rely on reading.
- The world is drawn on a canvas, so walking about cannot be done with a screen reader.
