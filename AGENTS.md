# Herbarium: standing rules for the coding agent

This project turns the Blackheath Herbarium, a garden catalogue that currently runs as a Claude artifact, into a standalone web app hosted on GitHub Pages. **Read `BRIEF.md` in full before planning anything.** It is the specification. This file holds the rules that apply to every task.

## How to work

1. Work one milestone at a time, in the order given in `BRIEF.md`. Before writing code for a milestone, write an implementation plan and wait for Graeme's go-ahead.
2. At the end of each milestone, stop. Report what changed, which acceptance checks you ran and their results, and anything left undone or uncertain. Commit with a message naming the milestone. Do not start the next milestone until Graeme says so.
3. Claude reviews each milestone after you finish it. Keep commits small and readable, and do not squash history.
4. When a product decision is not covered by the brief, ask. Do not guess on behaviour Graeme will notice.

## Hard rules

- **Never write an API key into any file**: not into source, tests, fixtures, README, commit messages or backups. The key is entered in the app's Settings and kept in that browser's localStorage only.
- **Never commit personal data.** `data/` holds Graeme's real garden backup for testing. It must stay in `.gitignore`, and so must any `*-backup-*.json` file outside `samples/`.
- **Don't make real Claude API calls while testing** unless Graeme asks. Use the demo mode described in the brief. Real calls cost money.
- **No frameworks, no build step, no runtime dependencies.** Plain HTML, CSS and JavaScript (ES modules are fine) that runs as static files on GitHub Pages and from a local static server.
- **`reference/` is read-only.** `reference/artifact-index.html` is the working app you are porting. Copy from it; never edit it.
- **Keep the design and the words.** Same layout, typography, colours, light and dark themes, and interface copy as the reference. Keep Claude prompts word for word unless the brief says to change one. Australian English in all copy ("colour", "metre").
- **Escape everything that came from a person, a file or Claude** before it goes into HTML. The reference uses `esc()` for this. Keep doing that.
- **No `alert`, `confirm` or `prompt`.** The reference uses in-page confirmations. Follow that pattern.

## Running it locally

Serve the folder with any static server, for example `python -m http.server 8000`, and open `http://localhost:8000/`. Test at phone width (390 px) as well as desktop, in light and dark themes.
