# Contributing to CYBERMINE

[AGENTS.md](AGENTS.md) holds the rules every contributor follows, human or automated, including the **strict Git attribution policy**. Read it first. This page covers the practical steps.

## Set up

Follow [Develop in the README](README.md#develop). GitHub Codespaces is the preferred environment. `npm ci` also installs the commit-message hook.

Before your first commit, check whose name will be on it:

```sh
git var GIT_AUTHOR_IDENT
```

It must be your own configured identity. Never commit as a tool.

## Branches and commits

- Start a short-lived branch from `main`, named for what it does: `fix-inbox-door`, `docs-security-policy`.
- One purpose per commit. Do not mix a fix with a tidy-up.
- Write the subject as an instruction, in plain English, with no prefix or full stop: "Let E finish a line of dialogue". Use the body to say why.
- No co-author trailers and no AI attribution. The hook and CI both check.
- Do not amend or rewrite commits that have been shared without the owner's permission.

## Code

- TypeScript in strict mode. Avoid `any`, and avoid switching off a lint rule; if you must, say why beside it.
- Match the style around you: two spaces, single quotes, semicolons, compact and readable.
- Keep rules and content free of Phaser and React, and keep `src/game` and `src/ui` apart. `npm run lint` enforces this. [The architecture](docs/ARCHITECTURE.md) explains it, and how to add a case.
- Comments say why, not what.
- Art comes from the scripts in `art/`. Edit those, run `npm run art`, and commit the result. Never edit the PNGs.
- Ask before adding a dependency.
- Check the licence of anything you did not make, and list it in the README. The [licence](README.md#licence) covers program code only: talk to the owner before contributing art, story or sound.

## Tests

| Change | Needed before you push |
| --- | --- |
| Anything | `npm run check` |
| Anything the player can see or do | `npm run test:browser`, and play the change yourself |
| Layout, input, sound or saving | `npm run test:browsers` as well, for Firefox and WebKit |
| A rule or a puzzle | A unit test for it |
| A bug | A test that fails without the fix |
| Saving | A test that loads a save from an older version |

`tests/browser/journey.spec.ts` starts with nothing saved, as a new player does. Keep it that way.

## Pull requests

- Say what changed and why, what you ran, and what you did not test.
- Include a screenshot for anything visible.
- All checks must pass. The owner approves and merges.

## Documentation

Update the documents in the same pull request as the change:

- **README** for commands, setup, controls or status
- **docs/ARCHITECTURE.md** for a new system, a moved responsibility or a change to saves
- **docs/ART.md** for a change of visual direction
- **docs/ROADMAP.md** for a finished stage or a blocker found or closed

## Security

Report vulnerabilities privately, as [SECURITY.md](SECURITY.md) describes. Never commit credentials.
