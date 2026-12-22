# herdr-ocean (Herdr layout)

An ocean-themed [Herdr](https://herdr.dev) layout — a small underwater **ocean panorama** for your coding agents.

![Ocean preview](layouts/ocean.png)

## Layouts Included (switch anytime with `ctrl-shift-l`)

- **`ocean`** ([layouts/ocean.json](layouts/ocean.json)): Sidebar workspace with `sea-realms` (Sea Zones), `sea-crew` (Agents), `sea-reef` strip, and `sea-status` bar.
- **`ocean-wave`** ([layouts/ocean-wave.json](layouts/ocean-wave.json)): Scenic top ocean wave panorama (`sea-wave`) using `backgrounds/ocean` with animated rolling waves, a scrolling marquee ticker, and swimming sea creatures; click any creature to focus its terminal below.
- **`ocean-chat`** ([layouts/ocean-chat.json](layouts/ocean-chat.json)): Reef-channel chat (`sea-chat`) where spaces are `#channels`, agents post status messages as sea-creature teammates, and clicking a message opens its terminal thread on the right.

All three layouts share `sea-crew` sprites, `sea-realms` zone emblems, `reef`/`abyss` themes, `sea-status`, `sea-toast`, and the ocean backgrounds.

## Highlights

- **Sea Crew (agents):** animated pixel animal/fish sprites (no LOTR characters) with working/idle/blocked/done states, rare variants, and an ultra-rare dolphin variant.
- **Sea Zones (spaces):** sea-themed realms with custom emblems — *Reef, Kelp Forest, Lagoon, Tidepool, Open Sea, Deep Sea, Abyss*.
- **Ocean themes:** `reef` (light, aqua/teal) and `abyss` (dark, deep-ocean bioluminescent).
- **Panorama backgrounds:** custom light/dark ocean backgrounds.
- **Ocean-style notifications:** themed toast lines and sprite banners.
- **Status bar:** ocean wording (`needs help / returned / on patrol / drifting`, “The water is calm”).

## Animal/Fish Cast

| Agent slot | Animal | Rare name | Ultra rare |
|---|---|---|---|
| `dolphin` | Dolphin | Golden Dolphin | Disco Dolphin |
| `shark` | Shark | Great White Shark | - |
| `clownfish` | Clownfish | Royal Clownfish | - |
| `turtle` | Sea Turtle | Ancient Sea Turtle | - |
| `octopus` | Octopus | Royal Octopus | - |
| `crab` | Crab | King Crab | - |
| `pufferfish` | Pufferfish | Royal Pufferfish | - |
| `seahorse` | Seahorse | Crystal Seahorse | - |
| `jellyfish` | Jellyfish | Moon Jellyfish | - |
| `tang` | Blue Tang | Regal Tang | - |
| `angler` (dark mode) | Anglerfish | Lantern Angler | - |

**Moods:** On patrol / Drifting / Needs help / Returned
**Long-work stages:** Leaving shore (10m) → Open sea (30m) → Deep dive (60m)

<!-- ![Sea Crew sprites](mods/sea-crew/sprites-preview.png) -->

## Install

### Quick install (recommended)

```sh
./install.sh
```

This copies the layout/mods/themes/backgrounds into `~/.config/herdr-app`, merges the snippet settings, runs checks, and switches to `ocean`.

### Manual install

```sh
mkdir -p ~/.config/herdr-app/layouts ~/.config/herdr-app/mods ~/.config/herdr-app/themes ~/.config/herdr-app/backgrounds/ocean
cp -R mods/* ~/.config/herdr-app/mods/
cp layouts/ocean.json layouts/ocean.png ~/.config/herdr-app/layouts/
cp -R themes/* ~/.config/herdr-app/themes/
cp -R backgrounds/ocean/* ~/.config/herdr-app/backgrounds/ocean/
herdr-app do layout.switch --name ocean
```

## Project Structure

```text
.
├── layouts/
│   ├── ocean.json              # Herdr layout (sea-realms + sea-crew + sea-status + sea-toast)
│   ├── ocean-wave.json         # Scenic wave panorama layout (sea-wave + terminals + sea-status)
│   ├── ocean-chat.json         # Reef-channel chat layout (sea-chat + terminal threads + sea-status)
│   └── ocean.png               # Preview image
├── mods/
│   ├── sea-crew/               # Agent sprites/casting/logic (animal & fish)
│   ├── sea-realms/             # Space zones/emblems
│   ├── sea-reef/               # Animated reef strip (bubbles & swimming fish)
│   ├── sea-wave/               # Top scenic ocean wave & marquee mod for ocean-wave
│   ├── sea-chat/               # Channel & message feed mod for ocean-chat
│   ├── sea-status/             # Status bar (usage + ocean wording)
│   └── sea-toast/              # Notifications (animal-themed lines/banners)
├── themes/
│   ├── reef.json               # Light theme
│   └── abyss.json              # Dark theme
├── backgrounds/
│   └── ocean/                  # light.png / dark.png
├── install.sh                  # Install + merge + switch helper
├── settings.snippet.json       # Sound settings snippet
└── programs.json               # Program icon mapping snippet
```

## Customize

- **Sprites:** edit/replace SVGs in `mods/sea-crew/sprites/` (24x24 pixel-style SVGs).
- **Notification banners:** PNGs in `mods/sea-crew/banners/`.
- **Zone emblems:** edit/replace SVGs in `mods/sea-realms/emblems/` (16x16).
- **Backgrounds:** replace `backgrounds/ocean/light.png` and `dark.png`.
- **Theme colors:** tweak `themes/reef.json` and `themes/abyss.json`.
- **Names/moods/lines:** edit `mods/sea-crew/main.js`, `mods/sea-crew/casting.js`, and `mods/sea-toast/main.js`.

## Notes

- Built for Herdr mod/layout structure (`mods/`, `layouts/`, `themes/`, `backgrounds/`).
- The layout logic/structure is adapted from middle-earth; the ocean visual identity (animal/fish sprites, emblems, backgrounds, themes, wording) is customized in this project.

## Credits & License

- Based on [herdr-middle-earth](https://github.com/joaovitorwoliveira/herdr-middle-earth) by Joao Vitor Oliveira (MIT).
- Ocean/animal-fish customizations in this repository are released under the MIT license (see `LICENSE`).
