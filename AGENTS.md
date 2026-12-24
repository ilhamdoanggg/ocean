# AGENTS.md

Guidelines for coding agents working in the **herdr-ocean** repository.

## Overview

This repository provides three ocean-themed [Herdr](https://herdr.dev) layouts and their supporting mods, themes, and backgrounds:

- **`ocean-wave`** ([layouts/ocean-wave.json](layouts/ocean-wave.json)) — Default layout on install. Scenic top ocean panorama (`mods/sea-wave/`) with Open-Meteo weather-driven surface waves (`Calm`, `Breeze`, `Swell`, `Storm`), light rays, rising bubbles, swaying kelp, marquee ticker, and roaming sea creatures above the terminal workspace and `sea-status` bar.
- **`ocean`** ([layouts/ocean.json](layouts/ocean.json)) — Left sidebar (`sea-realms` + `sea-crew`), transparent terminal area over `backgrounds/ocean/{light,dark}.png`, `38px` `sea-reef` strip, and `sea-status` bar.
- **`ocean-chat`** ([layouts/ocean-chat.json](layouts/ocean-chat.json)) — Team-chat style layout (`mods/sea-chat/`) with `#channels` for spaces, agent status messages, and live terminal threads on the right.

All three layouts share `themes/reef.json` (light), `themes/abyss.json` (dark), `backgrounds/ocean/{light,dark}.png`, `mods/sea-crew/sprites/*.svg`, `mods/sea-realms/emblems/*.svg`, `mods/sea-status/`, and `mods/sea-toast/`.

## Project Structure

- `layouts/` — Layout definitions (`ocean-wave.json`, `ocean.json`, `ocean-chat.json`, `ocean.png`)
- `mods/`
  - `sea-wave/` — `main.js`, `casting.js`, `ocean-layers.js`, `weather.js` (Open-Meteo via `exec("curl", ...)`), `mod.json`
  - `sea-chat/` — `main.js`, `mod.json`
  - `sea-crew/` — `main.js`, `casting.js`, `agent-stats.js`, `sprites/*.svg`, `banners/*.png`, `sounds/*.mp3`, `program-icons/*.svg`, `mod.json`
  - `sea-realms/` — `main.js`, `emblems/*.svg`, `mod.json`
  - `sea-reef/` — `main.js`, `mod.json`
  - `sea-status/` — `main.js`, `usage.js`, `codex.svg`, `mod.json`
  - `sea-toast/` — `main.js`, `mod.json`
  - `sea-prefix/` — `main.js`, `mod.json` (tmux-style `Ctrl+B` prefix popup, bound via `keys.json`)
- `themes/` — `reef.json` (light), `abyss.json` (dark)
- `backgrounds/ocean/` — `light.png`, `dark.png`
- `install.sh` — Installs mods, themes, backgrounds, and layouts into `$HERDR_APP_HOME` (default `~/.config/herdr-app`), merges `settings.snippet.json` and `programs.json`, runs `herdr-app check`, and switches to `ocean-wave`.

## Herdr & `gpui-kit` Conventions

- **Theme colors:** Primary text color in `theme()` is `t.foreground` (not `t.text`). Other keys: `t.chrome`, `t.canvas`, `t.popover`, `t.border`, `t.hover`, `t.selected`, `t.accent`, `t.muted`, `t.dim`, `t.blocked`, `t.done`, `t.working`.
- **Conditional backgrounds:** Use `.when(cond, (el) => el.bg(...))` instead of passing `"transparent"` as a color string.
- **Easing names:** `.loop("opacity", { easing })` only accepts `"linear"`, `"ease-in"`, `"ease-out"`, or `"ease-in-out"` (never `ease_in_out`).
- **Check-mode safety:** Guard background timers, `exec(...)` calls, and `run("layout.set", ...)` with `if (checking()) return;` so `herdr-app check` exits cleanly.
- **Cross-mod isolation:** Keep JS imports within each mod's own directory; reference shared image/SVG assets by path (`mods/sea-crew/sprites/...`, `mods/sea-realms/emblems/...`).
- **No timer-driven `layout.set` animations:** Only use `run("layout.set", ...)` when syncing `layout.background` on dark/light appearance changes; put frame animations inside `gpui-kit` views.

## Verification

- Validate JSON and installer syntax:
  ```sh
  python3 -m json.tool layouts/ocean-wave.json >/dev/null
  python3 -m json.tool layouts/ocean-chat.json >/dev/null
  bash -n install.sh
  ```
- Install and run Herdr mod checks:
  ```sh
  ./install.sh
  ```
  `install.sh` runs `herdr-app check` on every mod in `MODS` and switches to `ocean-wave`.
