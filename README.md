# Alpine Christmas theme for Claude Code

An alpine-skiing Christmas look for Claude Code, in the Claude desktop app and in the terminal.

- **Desktop app:** a ski trail map as the backdrop, with green, blue, red, black and double-black trails, a gondola, a chairlift and skiers on the runs. Snow-and-pine colors in light and dark mode, your messages as colored piste markers and replies as trail signs with a green circle, blue square, red diamond or black diamond, and optional ski sounds (press the speaker in the title bar).
- **Terminal:** a trail-map welcome header with a legend (needs a window at least 72 columns wide), a status line with a Christmas countdown, ski words in the working indicator ("Carving…", "Schussed for 3s"), and a ski-themed hint in the empty prompt.

## Live conditions from Val Thorens

At session start, and every 15 minutes after, the theme reads the current conditions for Val Thorens and redraws:

- **Weather:** snowfall in the scene follows the real snowfall (none, light, steady, heavy), and clouds follow the cloud cover. Temperature, weather and snowpack depth come from [Open-Meteo](https://open-meteo.com) (`api.open-meteo.com`), a forecast model for the village at 2,300 m, not a resort measurement.
- **Trails:** a trail color with no open pistes is drawn as a dotted grey line with no skier. Piste status comes from the Les 3 Vallées interactive map (`lumiplay.link`). Val Thorens is picked out as the pistes that finish above 2,250 m, which is an approximation.
- **Where it shows:** a line above the prompt in the desktop and mobile apps, and the status line in the terminal, for example `Val Thorens · -6°C · Snow · 185 cm snowpack · 37/84 pistes open`.

If either source cannot be reached, the theme keeps its default look and shows no conditions line.

## Install from this folder

From a shell, with this repository cloned or unzipped on your computer:

```bash
claude plugin marketplace add /path/to/alpine-christmas-theme
```

```bash
claude plugin install christmas@alpine-christmas-theme
```

Choose the user scope so it loads in every session, in the terminal and in sessions the desktop app starts on your computer.

Or, without installing, point Claude Code at the folder in `~/.claude/settings.json`:

```json
{ "env": { "CLAUDE_CODE_PLUGIN_DIRS": "/path/to/alpine-christmas-theme" } }
```

## Install from GitHub

At the prompt of a terminal session:

```
/plugin install christmas --marketplace zurawiki/claude-theme-alpine
```

From a shell:

```bash
claude plugin install christmas --marketplace zurawiki/claude-theme-alpine
```

In the desktop app: click + next to the prompt box, then Plugins, Add marketplace with `zurawiki/claude-theme-alpine`, then Add plugin.

This repository is private: it installs only for people who can read it on GitHub and whose machine already holds a git credential for github.com (an SSH key, or `gh auth login` then `gh auth setup-git`).
