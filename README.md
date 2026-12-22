# herdr-aquascape (Herdr layout)

An aquascape-themed [Herdr](https://herdr.dev) layout — a small underwater **aquarium panorama / zoo** for your coding agents.

![Aquascape preview](layouts/aquascape.png)

## Highlights

- **Sea Crew (agents):** animated pixel animal/fish sprites (no LOTR characters) with working/idle/blocked/done states, rare variants, and an ultra-rare dolphin variant.
- **Sea Zones (spaces):** sea-themed realms with custom emblems — *Reef, Kelp Forest, Lagoon, Tidepool, Open Sea, Deep Sea, Abyss*.
- **Aquascape themes:** `reef` (light, aqua/teal) and `abyss` (dark, deep-ocean bioluminescent).
- **Panorama backgrounds:** custom light/dark aquascape backgrounds.
- **Aquarium-style notifications:** themed toast lines and sprite banners.
- **Status bar:** aquascape wording (`needs help / returned / on patrol / drifting`, “The water is calm”).

## Animal/Fish Cast

| Agent slot | Animal | Rare name | Ultra rare |
|---|---|---|---|
| `dolphin` | Dolphin | Golden Dolphin | Disco Dolphin |
| `shark` | Shark | Great White Shark | - |
| `clownfish` | Clownfish | Royal Clownfish | - |
| `turtle` | Sea Turtle | Ancient Sea Turtle | - |
| `octopus` | Octopus | Royal Octopus | - |
| `crab` | Crab | King Crab | - |
| `angler` (dark mode) | Anglerfish | Lantern Angler | - |

**Moods:** On patrol / Drifting / Needs help / Returned
**Long-work stages:** Leaving shore (10m) → Open sea (30m) → Deep dive (60m)

## Install

### Quick install (recommended)

```sh
./install.sh
```

This copies the layout/mods/themes/backgrounds into `~/.config/herdr-app`, merges the snippet settings, runs checks, and switches to `aquascape`.

### Manual install

```sh
mkdir -p ~/.config/herdr-app/layouts ~/.config/herdr-app/mods ~/.config/herdr-app/themes ~/.config/herdr-app/backgrounds/aquascape
cp -R mods/* ~/.config/herdr-app/mods/
cp layouts/aquascape.json layouts/aquascape.png ~/.config/herdr-app/layouts/
cp -R themes/* ~/.config/herdr-app/themes/
cp -R backgrounds/aquascape/* ~/.config/herdr-app/backgrounds/aquascape/
herdr-app do layout.switch --name aquascape
```

## Project Structure

```text
.
├── layouts/
│   ├── aquascape.json          # Herdr layout (sea-realms + sea-crew + sea-status + sea-toast)
│   └── aquascape.png           # Preview image
├── mods/
│   ├── sea-crew/               # Agent sprites/casting/logic (animal & fish)
│   ├── sea-realms/             # Space zones/emblems
│   ├── sea-status/             # Status bar (usage + aquascape wording)
│   └── sea-toast/              # Notifications (animal-themed lines/banners)
├── themes/
│   ├── reef.json               # Light theme
│   └── abyss.json              # Dark theme
├── backgrounds/
│   └── aquascape/              # light.png / dark.png
├── install.sh                  # Install + merge + switch helper
├── settings.snippet.json       # Sound settings snippet
└── programs.json               # Program icon mapping snippet
```

## Customize

- **Sprites:** edit/replace SVGs in `mods/sea-crew/sprites/` (24x24 pixel-style SVGs).
- **Notification banners:** PNGs in `mods/sea-crew/banners/`.
- **Zone emblems:** edit/replace SVGs in `mods/sea-realms/emblems/` (16x16).
- **Backgrounds:** replace `backgrounds/aquascape/light.png` and `dark.png`.
- **Theme colors:** tweak `themes/reef.json` and `themes/abyss.json`.
- **Names/moods/lines:** edit `mods/sea-crew/main.js`, `mods/sea-crew/casting.js`, and `mods/sea-toast/main.js`.

## Notes

- Built for Herdr mod/layout structure (`mods/`, `layouts/`, `themes/`, `backgrounds/`).
- The layout logic/structure is adapted from middle-earth; the aquascape visual identity (animal/fish sprites, emblems, backgrounds, themes, wording) is customized in this project.

## Credits & License

- Based on [herdr-middle-earth](https://github.com/joaovitorwoliveira/herdr-middle-earth) by Joao Vitor Oliveira (MIT).
- Aquascape/animal-fish customizations in this repository are released under the MIT license (see `LICENSE`).
