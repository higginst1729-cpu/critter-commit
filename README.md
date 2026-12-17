<div align="center">

# Critter Commit

**Small critters. Big commits.**

A cozy terminal game where GitHub contributions unlock exotic pixel-art pets. Adopt an animal, name it, and watch its little terrarium grow alongside your Git repositories.

[Quick start](#quick-start) · [Your critters](#the-adoption-center) · [Controls](#keyboard-controls) · [Ghostty setup](#play-alongside-your-coding-agent)

</div>

![Critter Commit adoption center with six original pixel-art animals](docs/adoption.png)

![Indie the blue-tongued skink in a repository terrarium](docs/habitat.png)

## Quick start

You'll need Node.js 20 or newer. Git is used to recognize your repositories, and the [GitHub CLI](https://cli.github.com/) is optional for syncing contribution totals. Critter Commit has no runtime npm dependencies.

**Install once** from any directory:

```sh
npm install -g git+https://github.com/higginst1729-cpu/critter-commit.git
```

Then open a terminal in any Git project and run:

```sh
crittercommit
```

You can immediately adopt the free leopard gecko and name it. To unlock more animals using your real GitHub contributions, see [Connect your GitHub account](#connect-your-github-account).

Want to explore everything before adopting? Run the demo:

```sh
crittercommit --demo --color
```

The demo includes 342 example contributions, a sample repository, and two adopted pets. Demo progress lasts for that session. Use the regular command to create a permanent collection.

## Revisit your pet

Open a terminal in the same local Git repository and run:

```sh
crittercommit
```

Or go straight to the terrarium with:

```sh
crittercommit visit
```

The game remembers your adopted animal, its name, the treats you've given it, the repository's earned decorations, and your contribution unlocks across terminal sessions. Multiple open game windows in the same repository share the saved pet. Press **V** to revisit it from inside the game.

You can visit a different project and choose which of your adopted critters should live there. When opened outside a Git repository, the game uses your personal terrarium.

## Play alongside your coding agent

Critter Commit works beautifully in Ghostty and other compatible ANSI truecolor terminals.

1. Open a new terminal tab or split alongside your Claude Code, Codex, or other coding session.
2. Open the same Git repository in the new pane. Run `pwd` to check your working directory if needed.
3. Run `crittercommit` directly at the shell prompt.

The game needs an interactive terminal for its live sprites and keyboard controls. When a coding agent executes the command through a noninteractive subprocess, you'll see a readable text summary. For a colored, noninteractive preview, use `crittercommit --demo --snapshot`.

The interface uses your terminal's default background. In Ghostty, your existing theme, background image, and transparency settings apply to the interface and transparent areas of the sprites. The habitat art and decorations use their own pixel colors.

If your terminal environment suppresses color, run:

```sh
crittercommit --color
```

For a monochrome experience, use `crittercommit --no-color`. Narrow terminal windows show paginated animal cards. A window around 110×36 cells shows the full grid.

## Connect your GitHub account

Install the [GitHub CLI](https://cli.github.com/) if you don't already have it, then sign in:

```sh
gh auth login -h github.com
crittercommit sync
```

Critter Commit reads your GitHub contribution calendar for the past year. The game refreshes this total automatically at most once every 12 hours on interactive launch, and you can press **S** or run `crittercommit sync` for a manual refresh.

If the game is showing zero contributions or cannot sync, verify your login with `gh auth status`. An expired or invalid login can be renewed with `gh auth login -h github.com`.

Your free leopard gecko and previously unlocked pets are available offline. Run `crittercommit --no-sync` to skip the automatic GitHub refresh.

## The adoption center

| Species | Contributions required |
| --- | ---: |
| Leopard gecko | 0 |
| Tree frog | 25 |
| Corn snake | 75 |
| Bearded dragon | 150 |
| Blue-tongued skink | 300 |
| Tarantula | 500 |

Each contribution counts toward species unlocks. Once you've reached a threshold, that species remains unlocked in your local save, even if your rolling contribution count decreases. You can collect all six animals.

Every species has its own habitat, original two-frame pixel sprite, behaviors, and coding-themed messages.

## Evolving habitats

Your repository's local Git history unlocks decorations. Contributions across your GitHub account determine which species you can adopt.

| Repository milestone | Decoration |
| --- | --- |
| 10 commits | Plant |
| 25 commits | Decorative hide |
| 50 commits | Driftwood |
| 100 commits | Milestone trophy |
| Any version tag | Version flag |
| Additional contributor | Stepping stones |

Press **R** to refresh repository history after making commits in another pane. Press **D** to show or hide earned decorations. Treats are just for fun, and your critters happily wait for you on quiet days.

## Keyboard controls

Press **?** or **H** at any time to open the keyboard guide.

| Key | Action |
| --- | --- |
| Arrow keys | Navigate between animals or decorations |
| 1–6 | Select an animal |
| Enter | Adopt, visit, confirm a name, or toggle a decoration |
| V | Visit your repository's pet |
| A | Open the adoption center |
| C | View your collection |
| F | Give your pet a treat |
| D | Decorate your habitat |
| I | View contribution and repository statistics |
| R | Refresh the local repository and saved pet |
| S | Sync GitHub contributions |
| ? / H | Show or close keyboard help |
| Esc | Cancel naming or close help; otherwise exit |
| Q / Ctrl+C | Exit the game |

## Terminal commands

| Command | Action |
| --- | --- |
| `crittercommit` | Open your terrarium or adoption center |
| `crittercommit visit` | Visit your current repository's pet |
| `crittercommit adopt` | Open the adoption center |
| `crittercommit adopt gecko Mango` | Adopt or select a species directly |
| `crittercommit collection` | See unlocked and adopted species |
| `crittercommit feed` | Give the current pet a treat |
| `crittercommit decorate` | View available decorations |
| `crittercommit decorate plant` | Toggle a decoration |
| `crittercommit stats` | View your progress |
| `crittercommit sync` | Refresh GitHub contributions |
| `crittercommit --demo visit` | Visit the sample terrarium |
| `crittercommit --demo --snapshot` | Print a colored screenshot frame |
| `crittercommit --color` | Force truecolor art |
| `crittercommit --no-color` | Use monochrome shading |
| `crittercommit --no-sync` | Skip the automatic GitHub refresh |
| `crittercommit --version` | Show the version |
| `crittercommit --help` | See the CLI options |

Species IDs: `gecko`, `frog`, `snake`, `bearded-dragon`, `skink`, `tarantula`.

Decoration IDs: `plant`, `hide`, `log`, `gem`, `flag`, `stones`.

## Local data and privacy

- Saves live in `~/.crittercommit/state.json`. Set `CRITTER_COMMIT_HOME` to choose a different save directory.
- The GitHub CLI handles authentication. Critter Commit requests only the authenticated account name and contribution calendar total and stores no credentials.
- Local Git commands read repository history and tags. The game writes no files or hooks into visited repositories and sends no repository content to a game server.
- Each GitHub account has a separate collection. Your offline collection is carried over when you connect your first account.
- Demo mode uses an in-memory save.
- Reinstalling or updating the program preserves the separate save file.

## Install from source

```sh
git clone https://github.com/higginst1729-cpu/critter-commit.git
cd critter-commit
npm install -g .
crittercommit --demo --color
```

If you already have a local checkout and want to keep developing it, run `npm link` once inside the Critter Commit directory. This makes `crittercommit` available from any terminal, while keeping it linked to your local source.

You can also run `node bin/crittercommit.js --demo --color` from the checkout. If you want to play from another repository without installing, use the absolute path to the executable from that project's terminal.

Install updates from GitHub by running the quick-start installation command again.

## Contributing

Have a favorite reptile or invertebrate? We'd love to see your ideas.

The original 28×18 pixel sprites are stored in [assets/sprites.json](assets/sprites.json) as palettes and two animation frames. A dot represents a transparent pixel. The other characters map to hex colors in the palette.

- [src/pets.js](src/pets.js) — species definitions, personalities, and unlocks
- [src/art.js](src/art.js) — pixel-art habitats and animations
- [src/terminal.js](src/terminal.js) — terminal cell rendering
- [src/screens.js](src/screens.js) — terminal game screens
- [src/state.js](src/state.js) — saved collections and repository habitats
- [src/github.js](src/github.js) — contribution syncing

Run the tests with:

```sh
npm test
```

## License

[MIT](LICENSE). Created by Tanya Higgins.
