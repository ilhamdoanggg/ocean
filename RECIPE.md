# Ocean

An ocean-themed Herdr workspace suite featuring three switchable layouts (`ocean-wave` default, `ocean`, and `ocean-chat`) sharing animated pixel sea-creature agents, sea-zone emblems, light/dark ocean panorama backgrounds (`reef` and `abyss`), an ocean status bar, and character-voiced toast and system notifications.

![Ocean preview](layouts/ocean.png)

## What you see

1. **`ocean-wave` (default layout on install, `layouts/ocean-wave.json`, `root` column):**
   - **Ocean wave panorama (`wave`, `288px` top band, `min: 170`, `max: 480`, `window_drag: true`):** `sea-wave` full-width ocean scene over the root `backgrounds/ocean/{light,dark}.png` cover backdrop:
     - **Top header (`40px`):** Space pills with `sea-realms` emblems and live status dots, `+` (`space.new`), a clickable **Ocean weather pill** (`Calm ○`, `Breeze 〰`, `Swell ≈`, `Storm ⚡`), and live summary text.
     - **Weather-driven surface waves:** 3 overlapping translucent wave layers (`72` segments at `33ms`) hanging from the top surface that smoothly transition between flat (`Calm`), small (`Breeze`), medium (`Swell`), and big (`Storm`, with occasional lightning flashes).
     - **Underwater scene & characters:** Swaying light rays, rising bubbles, swaying kelp blades, active agent creatures (`108px` sprites with per-creature random color auras & nicknames, `Sedang bekerja...` spinner badge when `working`, `!` speech bubble when `blocked`, pearl badge when `done`, `z z` when `idle`), plus all remaining cast characters (`12+` creatures including rare variants and `dolphin-sax`) drifting/sleeping in `idle` or swimming along randomized paths when no agents are active.
     - **Marquee ticker (`24px`):** Scrolling `WAVE` status ticker along the bottom of the top band.
   - **Work area (`work`, flex column):** `tabs` (`42px`), `work-body` (`main` transparent active tab panes + hidden `panel` with `files`/`changes`), and `sea-status` (`36px`).

2. **`ocean` (`layouts/ocean.json`, `root` row):**
   - **Sidebar (`sidebar`, `268px` fixed column, `chrome` background, `min: 44`, `max: 480`, folds to `76px` on macOS or `44px` elsewhere):**
     - **Brand (`brand`, `46px`):** Shipped `workspace-chrome` header, draggable as a window handle (`window_drag: true`).
     - **Sea Zones (`spaces`, `weight: 1`, `min: 90`):** `sea-realms` list with a `Sea Zones · N` header and `+` button. Each main space is a `42px` two-line card with a `28×28` rounded `canvas` emblem frame (showing a `20×20` sea-zone pixel emblem: *Coral Reef*, *Kelp Forest*, *Lagoon*, *Tidepool*, *Open Sea*, *Deep Sea*, or *Abyss*), space name, git repo/branch/ahead/behind tail, zone subtitle, and live per-space agent summary (`N needs help`, `N on patrol`, `N returned`, `N drifting`). Active spaces show a `3px` `accent` left bar and `selected` background. Linked git worktrees nest beneath their main checkout (`28px` height). When multi-machine spaces exist, spaces group under collapsible machine headers.
     - **Agents (`agents`, `weight: 1`, `min: 90`):** `sea-crew` list showing each agent with a `36×36` (`28×28` in rail mode) pixel sea-creature sprite (`dolphin`, `shark`, `clownfish`, `turtle`, `octopus`, `crab`, `pufferfish`, `seahorse`, `jellyfish`, `tang`, plus `angler` in dark mode), program icon, title, mood/stage, optional context-usage bar, and nested live sub-agents.
     - **Footer (`sidebar-footer`, `69px`):** Shipped `workspace-chrome` with `props: { footer: true }`.
   - **Work area (`work`, flex column):** `tabs` (`42px`), `work-body` (`main` transparent panes over `backgrounds/ocean/{light,dark}.png` + hidden `panel`), **`sea-reef`** (`38px` interactive underwater strip), and **`sea-status`** (`36px`).

3. **`ocean-chat` (`layouts/ocean-chat.json`, `root` row):**
   - **Chat panel (`chat-sidebar`, `460px` resizable column, `min: 300`, `max: 760`, `chrome` background):** `workspace-chrome` brand (`46px`), **`sea-chat`** (`#channels` rail on the left for spaces with `sea-realms` emblems & attention count badges; channel message feed on the right where agents appear as sea-creature teammates posting status updates and `Open thread →` / `● Active thread` links), and `workspace-chrome` footer (`69px`).
   - **Thread pane (`work`, flex column):** `tabs` (`42px`), `work-body` (`main` active tab panes + hidden `panel`), and `sea-status` (`36px`).

4. **Toast overlay (`toast: "sea-toast"`):** Floating notification card (`popover` background) with the agent's sprite icon (or `level` dot) and character-specific message; mirrors to macOS/Linux system banners when the window is inactive.

## How it behaves

- **Agent states & animations (`sea-crew` & `sea-reef`):**
  - `working`: Cycles between `*-work.svg` and `*-2.svg` every `850ms` (`800ms` in `sea-crew`, `850ms` in `sea-reef`) with rising bubbles and a pulsing `accent` beacon; mood progresses through `On patrol` → `Leaving shore` (10m) → `Open sea` (30m) → `Deep dive` (60m).
  - `idle`: Cycles between `*-idle.svg` and `*-idle-2.svg` every `1800ms` with alternating `z`/`Z` sleep indicators; mood `Drifting`.
  - `blocked`: Displays `*-blocked.svg` with a red `!` badge and fast-pulsing `blocked` beacon (`700ms`); mood `Needs help`; increments the dock badge count in `sea-status`.
  - `done`: Displays `*-done.svg` with a golden pearl badge; mood `Returned`.
- **Rare & ultra-rare casting (`sea-crew/casting.js`):** Each new terminal picks the least-used creature from `CAST` (plus `angler` when `settings().dark` is true), with `10%` chance of a `-rare` palette + crown variant and `1%` chance for `dolphin` to draw `dolphin-sax` (*Disco Dolphin*).
- **Clicks, drags, and keys:**
  - Clicking a space selects it (`space.select`); dragging reorders within the same machine (`space.move`); right-clicking opens the shipped `menu` popup (`tab: "space"`).
  - Clicking an agent in `sea-crew` or a creature in `sea-reef` focuses its pane (`pane.focus`); clicking a sub-agent peeks or focuses it (`terminal.peek` / `pane.focus`).
  - Clicking `+` in `sea-realms` runs `space.new`; clicking the palette hint in `sea-status` runs `app.palette`.
  - `ctrl-shift-l` switches layouts; `sea-realms` automatically syncs `layout.background` between `light.png` and `dark.png` when `settings().dark` changes.

## Built from

- **Layouts:** `layouts/ocean-wave.json` (default on install), `layouts/ocean.json`, and `layouts/ocean-chat.json` (all using `theme: { light: "reef", dark: "abyss" }`, `options.usage` switch defaulting to `true`, `titlebar: "none"`, `traffic_lights: [12, 16]`).
- **Themes & backgrounds:** `themes/reef.json`, `themes/abyss.json`, `backgrounds/ocean/light.png`, `backgrounds/ocean/dark.png`.
- **Shipped mods used:** `workspace-chrome` (and `{ footer: true }`), `tabs`, `pane`, `files`, `changes`, `menu`, `machine-add`.
- **Custom mods:**
  - `mods/sea-realms/` (`main.js`, `emblems/*.svg`): Uses `spaces`, `machines`, `panes`, `agents`, `run`, `openOverlay`, `exec`, `hc`, `theme`, `shared`, `setShared`, `watchFolder`, `window`, `layout`, `checking`, `settings`. Runs `git` (`rev-parse`, `symbolic-ref`, `rev-list`) and `hc machine ls/rm/add`.
  - `mods/sea-crew/` (`main.js`, `casting.js`, `agent-stats.js`, `sprites/*.svg`, `banners/*.png`, `sounds/*.mp3`, `program-icons/*.svg`): Uses `agents`, `settings`, `terminals`, `panes`, `focused`, `spaces`, `run`, `theme`, `shared`, `setShared`, `setAgentOrder`, `openOverlay`, `closeOverlay`, `props`, `window`, `layout`, `hc`, `checking`. Runs `hc read` every `15s` to parse model/context %.
  - `mods/sea-reef/` (`main.js`): Uses `agents`, `spaces`, `theme`, `settings`, `shared`, `run` and renders `mods/sea-crew/sprites/*.svg` + `mods/sea-realms/emblems/*.svg`.
  - `mods/sea-wave/` (`main.js`, `mod.json`): Uses `agents`, `spaces`, `terminals`, `panes`, `focused`, `settings`, `theme`, `shared`, `setShared`, `run`, `window`, `layout`, `checking`. Renders the top ocean-wave scene, weather system (`Calm`/`Breeze`/`Swell`/`Storm`), marquee, and randomized creature animations/auras; syncs `layout.background` for `ocean-wave`.
  - `mods/sea-chat/` (`main.js`, `mod.json`): Uses `agents`, `spaces`, `terminals`, `panes`, `focused`, `settings`, `theme`, `shared`, `setShared`, `run`, `layout`, `checking`. Renders `#channels` and the agent message feed; syncs `layout.background` for `ocean-chat`.
  - `mods/sea-status/` (`main.js`, `usage.js`, `codex.svg`): Uses `spaces`, `agents`, `theme`, `run`, `window`, `keys`, `setBadge`, `checking`, `exec`, `layoutOptions`. Optionally runs `claude`, `codex app-server`, and `agy usage --json` every `5m` when `layoutOptions().usage === true`.
  - `mods/sea-toast/` (`main.js`): Uses `props`, `closeOverlay`, `run`, `theme`, `shared`, `exec`, `window`, `appHome`, `checking`. Runs `terminal-notifier` / `osascript` on macOS or `notify-send` on Linux when the window is inactive.

## Watch out

- **Easing names in `gpui-kit`:** `.loop("opacity", { easing })` only accepts `"linear"`, `"ease-in"`, `"ease-out"`, or `"ease-in-out"` (snake_case `"ease_in_out"` fails `herdr-app check`).
- **Dark-mode background visibility:** Because `terminal_opacity` is `0.5`, `backgrounds/ocean/dark.png` must have lifted teal/bioluminescent midtones; very dark images disappear behind the terminal layer.
- **Animating the root wallpaper:** Do not animate `layout.background` with `run("layout.set", ...)` on a timer — `layout.set` redraws every mod. Put animations in a `gpui-kit` mod block (`sea-reef`, `sea-crew`) using `.loop(...)`.
- **Optional external tools:** `sea-status` usage polling requires `claude`, `codex`, or `agy` CLIs (missing CLIs are silently hidden). macOS sprite banners require `terminal-notifier` (falls back to `osascript` without images). Sound alerts and custom program icons require merging `settings.snippet.json` and `programs.json`.

## Done when

- `herdr-app check` passes with exit code `0` on `mods/sea-crew`, `mods/sea-toast`, `mods/sea-status`, `mods/sea-realms`, `mods/sea-reef`, `mods/sea-wave`, and `mods/sea-chat`.
- Switching between `ocean-wave`, `ocean`, and `ocean-chat` (`ctrl-shift-l`) renders each layout cleanly without missing theme keys or assets.
- Toggling dark/light appearance switches both the theme (`reef` ↔ `abyss`) and `layout.background` (`light.png` ↔ `dark.png`).
- Clicking an agent in `sea-crew` or `sea-reef` focuses its pane, and `herdr-app shot` captures the rendered Ocean window cleanly.
