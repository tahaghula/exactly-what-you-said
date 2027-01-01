# Working on this project

[CONTRIBUTING.md](CONTRIBUTING.md) says how to run and change it, [docs/how-it-was-measured.md](docs/how-it-was-measured.md) what the numbers mean.

## Code Review Rules

- Treat it as P1 when a file in `plays/` or `src/results.mjs` is changed by hand. Safe path: `scripts/pack.mjs` writes them from a recording.
- Treat it as P1 when `src/rules.mjs` changes without a new recording, or when a text gives a result that `test/recordings.mjs` or `scripts/check-docs.mjs` doesn't count from the recordings.
