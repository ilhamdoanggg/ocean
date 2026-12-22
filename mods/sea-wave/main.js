// Ocean Wave: scenic top ocean panorama using backgrounds/ocean/{light,dark}.png,
// animated rolling waves, a scrolling marquee ticker, and swimming sea-crew agents.
// Click any creature to focus its terminal below.

import { h_flex, v_flex } from "gpui-base";
import { View, div, image, svg } from "gpui-kit";
import { agents, checking, focused, layout, panes, run, setShared, settings, shared, spaces, terminals, theme, window } from "herdr";

const LAYOUT = "ocean-wave";
const CAST_KEY = "sea-crew.cast";
const RARE_KEY = "sea-crew.rare";
const REALMS_KEY = "sea-realms.emblems";

const CAST = ["dolphin", "shark", "clownfish", "turtle", "octopus", "crab", "pufferfish", "seahorse", "jellyfish", "tang"];
const DARK_LORD = "angler";
const REALMS = ["reef", "kelp", "lagoon", "tidepool", "open-sea", "deep", "abyss"];
const REALM_NAMES = {
  reef: "Coral Reef",
  kelp: "Kelp Forest",
  lagoon: "Lagoon",
  tidepool: "Tidepool",
  "open-sea": "Open Sea",
  deep: "Deep Sea",
  abyss: "Abyss",
};
const RARE_NAMES = {
  dolphin: "Golden Dolphin",
  shark: "Great White Shark",
  clownfish: "Royal Clownfish",
  turtle: "Ancient Sea Turtle",
  octopus: "Royal Octopus",
  crab: "King Crab",
  pufferfish: "Royal Pufferfish",
  seahorse: "Crystal Seahorse",
  jellyfish: "Moon Jellyfish",
  tang: "Regal Tang",
  angler: "Lantern Angler",
};
const EDITION_NAMES = { rare: RARE_NAMES, sax: { dolphin: "Disco Dolphin" } };

const SWAP_LOW = -6;
const SWAP_HIGH = 7;
const WORK_PERIOD = 850;
const IDLE_PERIOD = 1800;
const BLOCKED_PERIOD = 480;
const DONE_PERIOD = 1400;
const SPRITE_SIZE = 108;
const AMBIENT_SIZE = 84;
const WAVE_SEGMENTS = 72;
const ANIM_PERIOD = 33;

function pickHero(pool, heroes) {
  const uses = (hero) => heroes.filter((h) => h === hero).length;
  const fewest = Math.min(...pool.map(uses));
  const choices = pool.filter((hero) => uses(hero) === fewest);
  return choices[Math.floor(Math.random() * choices.length)];
}

function drawEdition(hero) {
  if (hero === "dolphin" && Math.random() < 0.01) return "sax";
  return Math.random() < 0.1 ? "rare" : null;
}

function ensureCast(list, all) {
  const stored = shared(CAST_KEY) ?? {};
  const cast = { ...stored };
  const rare = { ...(shared(RARE_KEY) ?? {}) };
  let changed = false;
  let rareChanged = false;
  if (all.length) {
    const alive = new Set(all.filter((t) => t.state === "live").map((t) => t.address));
    for (const address of Object.keys(cast)) if (!alive.has(address)) { delete cast[address]; changed = true; }
    for (const address of Object.keys(rare)) if (!alive.has(address)) { delete rare[address]; rareChanged = true; }
  }
  for (const a of list) {
    const current = cast[a.address];
    if (current === DARK_LORD || CAST.includes(current)) continue;
    const heroes = list.map((b) => cast[b.address]).filter(Boolean);
    const pool = settings().dark ? [DARK_LORD, ...CAST] : CAST;
    const hero = pickHero(pool, heroes);
    cast[a.address] = hero;
    changed = true;
    const edition = drawEdition(hero);
    if (edition) { rare[a.address] = { name: EDITION_NAMES[edition][hero], sprite: `${hero}-${edition}` }; rareChanged = true; }
    else if (rare[a.address]) { delete rare[a.address]; rareChanged = true; }
  }
  if (changed) setShared(CAST_KEY, cast);
  if (rareChanged) setShared(RARE_KEY, rare);
  return { cast, rare };
}

function ensureRealms(list) {
  const stored = shared(REALMS_KEY) ?? {};
  const realms = { ...stored };
  let changed = false;
  if (list.length) {
    const alive = new Set(list.map((w) => w.id));
    for (const id of Object.keys(realms)) if (!alive.has(id)) { delete realms[id]; changed = true; }
  }
  for (const w of list) {
    if (realms[w.id]) continue;
    const taken = new Set(Object.values(realms));
    realms[w.id] = REALMS.find((r) => !taken.has(r)) ?? REALMS[taken.size % REALMS.length];
    changed = true;
  }
  if (changed) setShared(REALMS_KEY, realms);
  return realms;
}

function twoFrames(first, second, period, size) {
  return div().relative().w(size).h(size).flex_none()
    .child(image(`mods/sea-crew/sprites/${first}.svg`).w(size).h(size)
      .loop("opacity", { from: SWAP_HIGH, to: SWAP_LOW, period, easing: "linear" }))
    .child(image(`mods/sea-crew/sprites/${second}.svg`).absolute().top(0).left(0).w(size).h(size)
      .loop("opacity", { from: SWAP_LOW, to: SWAP_HIGH, period, easing: "linear" }));
}

function heroSprite(spriteBase, status, size = SPRITE_SIZE, auraColor = null) {
  const sprite =
    status === "working"
      ? twoFrames(`${spriteBase}-work`, `${spriteBase}-2`, WORK_PERIOD, size)
      : status === "idle"
        ? twoFrames(`${spriteBase}-idle`, `${spriteBase}-idle-2`, IDLE_PERIOD, size)
        : status === "blocked"
          ? twoFrames(`${spriteBase}-blocked`, spriteBase, BLOCKED_PERIOD, size)
          : status === "done"
            ? twoFrames(`${spriteBase}-done`, `${spriteBase}-idle`, DONE_PERIOD, size)
            : image(`mods/sea-crew/sprites/${spriteBase}.svg`).w(size).h(size).flex_none();

  if (!auraColor) return sprite;
  return div()
    .relative()
    .w(size)
    .h(size)
    .flex_none()
    .child(
      div()
        .absolute()
        .top(4)
        .left(4)
        .w(size - 8)
        .h(size - 8)
        .rounded(size)
        .bg(`${auraColor}24`)
        .border_1()
        .border_color(`${auraColor}66`)
        .loop("opacity", { from: 0.35, to: 0.9, period: 2000, easing: "ease-in-out" })
    )
    .child(sprite);
}

function bubble(size, period, color, low = 0.14, high = 0.78) {
  return div().size(size).rounded(size).bg(color)
    .loop("opacity", { from: low, to: high, period, easing: "ease-in-out" });
}

function risingBubbleLayer(tick, phase, color, shimmer) {
  const specs = [
    { left: 6, size: 5, speed: 1.1, sway: 8, offset: 0 },
    { left: 16, size: 3, speed: 1.5, sway: 6, offset: 38 },
    { left: 28, size: 6, speed: 0.9, sway: 10, offset: 72 },
    { left: 41, size: 4, speed: 1.35, sway: 7, offset: 19 },
    { left: 54, size: 5, speed: 1.05, sway: 9, offset: 95 },
    { left: 67, size: 3, speed: 1.6, sway: 5, offset: 51 },
    { left: 79, size: 6, speed: 0.95, sway: 11, offset: 120 },
    { left: 91, size: 4, speed: 1.25, sway: 7, offset: 11 },
  ];
  return div()
    .absolute()
    .top(0)
    .left(0)
    .size_full()
    .children(
      specs.map((b, i) => {
        const progress = ((tick * b.speed + b.offset) % 150) / 150; // 0 (bottom) -> 1 (top)
        const bottomPx = Math.round(progress * 195);
        const swayPx = Math.round(Math.sin(phase * 1.4 + i * 1.7) * b.sway);
        return div()
          .absolute()
          .bottom(bottomPx)
          .left(`${b.left}%`)
          .ml(swayPx)
          .size(b.size)
          .rounded(b.size)
          .bg(i % 2 === 0 ? color : shimmer);
      })
    );
}

function lightRaysLayer(phase, rayColor) {
  const rays = [10, 28, 48, 68, 86];
  return div()
    .absolute()
    .top(0)
    .left(0)
    .size_full()
    .children(
      rays.map((pct, i) => {
        const drift = Math.round(Math.sin(phase * 0.45 + i * 1.3) * 14);
        const w = 26 + (i % 3) * 12;
        return div()
          .absolute()
          .top(0)
          .left(`${pct}%`)
          .ml(drift)
          .w(w)
          .h_full()
          .bg(rayColor)
          .loop("opacity", { from: 0.08, to: 0.32, period: 2600 + i * 450, easing: "ease-in-out" });
      })
    );
}

function kelpLayer(phase, kelpColor) {
  const blades = [4, 9, 17, 24, 36, 49, 61, 73, 82, 90, 95];
  return div()
    .absolute()
    .bottom(0)
    .left(0)
    .w_full()
    .h(34)
    .children(
      blades.map((pct, i) => {
        const sway = Math.round(Math.sin(phase * 0.9 + i * 0.85) * 6);
        const h = 16 + (i % 4) * 5;
        return div()
          .absolute()
          .bottom(0)
          .left(`${pct}%`)
          .ml(sway)
          .w(4)
          .h(h)
          .rounded_t(4)
          .bg(kelpColor);
      })
    );
}

function beacon(color, period) {
  return div().size(7).rounded(4).bg(color)
    .loop("opacity", { from: 0.35, to: 1.0, period, easing: "ease-in-out" });
}

const clean = (s) => (s ?? "").replace(/^[^\p{L}\p{N}\p{Ps}\p{Pi}]+/u, "").replace(/^\[ [!.] \] /, "").trim();

function agentLabel(a, allPanes) {
  const pane = allPanes.find((p) => p.id === a.pane);
  const live = clean(pane?.title);
  if (live && live !== a.program?.name && live.length <= 28) return live;
  return a.program?.name ?? "Agent";
}

function summaryText(list) {
  if (!list.length) return "The water is calm";
  const blocked = list.filter((a) => a.status === "blocked").length;
  const working = list.filter((a) => a.status === "working").length;
  const done = list.filter((a) => a.status === "done").length;
  if (blocked > 0) return `${blocked} ${blocked === 1 ? "creature needs" : "creatures need"} help · ${list.length} in the wave`;
  if (working > 0) return `${list.length} ${list.length === 1 ? "creature" : "creatures"} · ${working} on patrol`;
  if (done > 0) return `${list.length} ${list.length === 1 ? "creature" : "creatures"} · ${done} returned`;
  return `${list.length} ${list.length === 1 ? "creature" : "creatures"}, calm tide`;
}

function marqueeWindow(text, tick, width = 74) {
  const padded = `${text}   ~~~   ${text}   ~~~   `;
  const offset = Math.floor(tick / 6) % (text.length + 9);
  const doubled = padded + padded;
  return doubled.slice(offset, offset + width);
}

function waveStrip(phase, crestColor, foamColor, baseHeight = 8, amp = 8, freq = 0.2) {
  const segments = [];
  for (let i = 0; i < WAVE_SEGMENTS; i++) {
    const h = Number((baseHeight + (Math.sin(phase + i * freq) + 1) * amp).toFixed(1));
    segments.push(
      v_flex()
        .flex_1()
        .justify_start()
        .child(div().h(h).bg(crestColor))
        .child(div().h(2).rounded_b(2).bg(foamColor))
    );
  }
  return h_flex().w_full().items_start().children(segments);
}

const AMBIENT_POOL = [
  "dolphin",
  "shark",
  "clownfish",
  "turtle",
  "octopus",
  "crab",
  "pufferfish",
  "seahorse",
  "jellyfish",
  "tang",
  "dolphin-rare",
  "clownfish-rare",
  "turtle-rare",
  "seahorse-rare",
  "jellyfish-rare",
  "tang-rare",
  "dolphin-sax",
];

const WEATHERS = [
  { id: "calm", label: "Calm", icon: "○", ampScale: 0, baseScale: 0, speedScale: 0.4 },
  { id: "breeze", label: "Breeze", icon: "〰", ampScale: 0.45, baseScale: 0.55, speedScale: 0.8 },
  { id: "swell", label: "Swell", icon: "≈", ampScale: 1.0, baseScale: 1.0, speedScale: 1.05 },
  { id: "storm", label: "Storm", icon: "⚡", ampScale: 1.85, baseScale: 1.35, speedScale: 1.55 },
];
const WEATHER_CHANGE_TICKS = 600; // ~20s at 33ms/tick

function pickRandomWeather(currentId) {
  const others = WEATHERS.filter((w) => w.id !== currentId);
  return others[Math.floor(Math.random() * others.length)];
}

const RANDOM_COLORS = ["#39cfd8", "#ff7eb6", "#ffd166", "#06d6a0", "#a78bfa", "#f78c6b", "#4cc9f0", "#f472b6"];
const RANDOM_PREFIXES = ["Coral", "Neon", "Aqua", "Cobalt", "Pearl", "Sunset", "Abyssal", "Starlight", "Emerald", "Prism"];

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export default class SeaWave extends View {
  init(_props, cx) {
    this.backdropPending = false;
    this.tick = 0;
    this.wavePhase = 0;
    this.creatureStyle = {};
    this.weather = WEATHERS[Math.floor(Math.random() * WEATHERS.length)];
    this.ampScale = this.weather.ampScale;
    this.baseScale = this.weather.baseScale;
    this.speedScale = this.weather.speedScale;
    this.weatherTicks = 0;
    this.nextWeatherAt = WEATHER_CHANGE_TICKS + Math.floor(Math.random() * 300);

    // Generate randomized swim paths for 12 ambient sea creatures on each load.
    const pool = [...AMBIENT_POOL].sort(() => Math.random() - 0.5).slice(0, 12);
    this.fishSeeds = pool.map((base, idx) => ({
      base,
      color: pickRandom(RANDOM_COLORS),
      size: 56 + ((idx * 11) % 34), // varied depth sizes (56..89px)
      period: 700 + Math.floor(Math.random() * 600),
      speed: 0.55 + Math.random() * 0.95,
      phaseX: Math.random() * Math.PI * 2,
      phaseY: Math.random() * Math.PI * 2,
      ampX: 6 + Math.random() * 14,
      ampY: 6 + Math.random() * 16,
    }));
    if (checking()) return;
    cx.timer.every(ANIM_PERIOD, (cx) => {
      this.tick = (this.tick + 1) % 100000;
      this.weatherTicks += 1;
      if (this.weatherTicks >= this.nextWeatherAt) {
        this.weather = pickRandomWeather(this.weather.id);
        this.weatherTicks = 0;
        this.nextWeatherAt = WEATHER_CHANGE_TICKS + Math.floor(Math.random() * 360);
      }
      // Smoothly ease wave height and speed toward the current weather.
      this.ampScale += (this.weather.ampScale - this.ampScale) * 0.025;
      this.baseScale += (this.weather.baseScale - this.baseScale) * 0.025;
      this.speedScale += (this.weather.speedScale - this.speedScale) * 0.025;
      this.wavePhase += 0.08 * this.speedScale;
      cx.notify();
    });
  }

  cycleWeather() {
    const idx = WEATHERS.findIndex((w) => w.id === this.weather.id);
    this.weather = WEATHERS[(idx + 1) % WEATHERS.length];
    this.weatherTicks = 0;
    this.nextWeatherAt = WEATHER_CHANGE_TICKS + Math.floor(Math.random() * 360);
  }

  syncBackdrop(cx) {
    if (checking() || shared("layout") !== LAYOUT || this.backdropPending) return;
    const next = { image: `backgrounds/ocean/${settings().dark ? "dark" : "light"}.png`, fit: "cover" };
    const shown = layout()?.background?.image;
    if (typeof shown !== "string" || shown === next.image) return;
    this.backdropPending = true;
    cx.spawn(async () => {
      try {
        const current = layout();
        const imagePath = current?.background?.image;
        if (shared("layout") === LAYOUT && typeof imagePath === "string" && imagePath !== next.image) {
          run("layout.set", { layout: { ...current, background: next } });
        }
      } finally {
        this.backdropPending = false;
      }
    });
  }

  render(cx) {
    this.syncBackdrop(cx);
    const t = theme();
    const dark = settings().dark;
    const mac = window()?.platform === "macos";
    const glow = dark ? "#39cfd8" : "#1fa3a8";
    const shimmer = dark ? "#7fe7f2" : "#ffffff";
    const waveBack = dark ? "#0f3c4c88" : "#78cfd688";
    const waveMid = dark ? "#12495ca0" : "#56c2cca0";
    const waveFront = dark ? "#145368c0" : "#3eb4bfc0";
    const foam = dark ? "#5be0ea88" : "#ffffffaa";
    const rayColor = dark ? "#5be0ea22" : "#ffffff44";
    const kelpColor = dark ? "#1a686466" : "#2fa89c44";
    const stormFlash = this.weather.id === "storm" && (this.tick % 97 === 0 || this.tick % 97 === 2);
    const glass = dark ? "#091d26aa" : "#eefafcbb";

    const phase = this.wavePhase;
    const ampScale = this.ampScale;
    const baseScale = this.baseScale;
    const spaceList = spaces();
    const realms = ensureRealms(spaceList);
    const allPanes = panes();
    const list = agents();
    const { cast, rare } = ensureCast(list, terminals());
    const activePaneId = focused()?.pane;
    const activeSpace = spaceList.find((s) => s.active);
    const activeRealm = activeSpace ? (realms[activeSpace.id] ?? "reef") : "reef";

    const paneToTab = new Map(allPanes.map((p) => [p.id, p.tab]));
    const tabToSpace = new Map();
    for (const s of spaceList) for (const tab of s.tabs ?? []) tabToSpace.set(tab.id, s.id);
    const spaceStatus = new Map();
    for (const a of list) {
      const sid = tabToSpace.get(paneToTab.get(a.pane));
      if (!sid) continue;
      if (a.status === "blocked") spaceStatus.set(sid, "blocked");
      else if (!spaceStatus.has(sid) && a.status === "working") spaceStatus.set(sid, "working");
    }

    const spacePills = spaceList.map((s) => {
      const realm = realms[s.id] ?? "reef";
      const st = spaceStatus.get(s.id);
      return h_flex()
        .id(`wave-space-${s.id}`)
        .flex_none()
        .gap(5)
        .px(8)
        .py(3)
        .rounded(7)
        .items_center()
        .cursor_pointer()
        .bg(s.active ? t.selected : glass)
        .border_1()
        .border_color(s.active ? t.accent : t.border)
        .hover((el) => el.bg(t.hover))
        .tooltip(`${s.name} · ${REALM_NAMES[realm] ?? realm}`)
        .on_click(() => run("space.select", { space: s.id }))
        .child(image(`mods/sea-realms/emblems/${realm}.svg`).w(13).h(13).flex_none())
        .child(div().text_size(11).text_color(s.active ? t.foreground : t.muted).child(s.name))
        .when(st === "blocked", (el) => el.child(beacon(t.blocked, 700)))
        .when(st === "working", (el) => el.child(div().size(5).rounded(3).bg(t.accent)));
    });

    const creatureCards = list.map((a, idx) => {
      const hero = cast[a.address] ?? "dolphin";
      const edition = rare[a.address];
      const spriteBase = edition?.sprite ?? hero;
      if (!this.creatureStyle[a.address]) {
        const baseName = `${hero[0].toUpperCase()}${hero.slice(1)}`;
        this.creatureStyle[a.address] = {
          color: pickRandom(RANDOM_COLORS),
          nickname: `${pickRandom(RANDOM_PREFIXES)} ${baseName}`,
        };
      }
      const styleOverride = this.creatureStyle[a.address];
      const name = edition?.name ?? styleOverride.nickname;
      const customColor = styleOverride.color;
      const isFocused = a.pane === activePaneId;
      const statusColor = a.status === "blocked" ? t.blocked : a.status === "done" ? t.done : a.status === "working" ? customColor : t.dim;
      const mood = a.status === "blocked" ? "Needs help" : a.status === "done" ? "Returned" : a.status === "working" ? "On patrol" : "Drifting";
      const bobOffset = a.status === "working"
        ? Math.round((Math.sin(phase + idx * 1.1) + 1) * 6)
        : a.status === "idle"
          ? Math.round((Math.sin(phase * 0.5 + idx) + 1) * 3) + 6
          : 0;

      return v_flex()
        .id(`wave-agent-${a.pane}`)
        .flex_none()
        .items_center()
        .gap(4)
        .pt(bobOffset)
        .px(10)
        .py(6)
        .rounded(12)
        .cursor_pointer()
        .bg(isFocused ? t.selected : glass)
        .border_1()
        .border_color(isFocused ? t.accent : a.status === "blocked" ? t.blocked : t.border)
        .hover((el) => el.when(!isFocused, (h) => h.bg(t.hover)))
        .tooltip(`${name} (${agentLabel(a, allPanes)}) · ${mood} — click to focus`)
        .on_click(() => run("pane.focus", { pane: a.pane }))
        .when(a.status === "working", (el) => {
          const dots = ".".repeat((Math.floor(this.tick / 12) % 3) + 1);
          return el.child(
            h_flex()
              .gap(4)
              .px(7)
              .py(2)
              .rounded(8)
              .bg(t.popover)
              .border_1()
              .border_color(t.accent)
              .items_center()
              .child(svg("mods/workspace-chrome/spinner.svg").size(11).text_color(t.accent).spin(900))
              .child(div().text_size(10).font_bold().text_color(t.accent).child(`Sedang bekerja${dots}`))
          );
        })
        .when(a.status === "blocked", (el) =>
          el.child(
            h_flex()
              .gap(4)
              .px(7)
              .py(2)
              .rounded(8)
              .bg(t.popover)
              .border_1()
              .border_color(t.blocked)
              .items_center()
              .child(div().text_size(10).font_bold().text_color(t.blocked).child("!"))
              .child(div().text_size(10).text_color(t.foreground).child(agentLabel(a, allPanes)))
          )
        )
        .when(a.status === "idle", (el) =>
          el.child(
            div()
              .text_size(10)
              .text_color(t.dim)
              .loop("opacity", { from: 0.25, to: 0.9, period: IDLE_PERIOD, easing: "ease-in-out" })
              .child("z z")
          )
        )
        .when(a.status === "done", (el) =>
          el.child(div().size(7).rounded(4).bg(t.done))
        )
        .child(heroSprite(spriteBase, a.status, SPRITE_SIZE, customColor))
        .child(
          h_flex()
            .gap(4)
            .items_center()
            .child(
              a.status === "working" || a.status === "blocked"
                ? beacon(statusColor, a.status === "blocked" ? 700 : 1500)
                : div().size(5).rounded(3).bg(statusColor)
            )
            .child(div().text_size(12).text_color(customColor).child(name))
        );
    });

    const fishList = dark
      ? [
        ...this.fishSeeds,
        { base: "angler", color: "#39cfd8", size: 74, period: 1150, speed: 0.7, phaseX: 1.2, phaseY: 2.4, ampX: 10, ampY: 10 },
        { base: "angler-rare", color: "#ffd166", size: 62, period: 1050, speed: 0.85, phaseX: 3.1, phaseY: 0.9, ampX: 12, ampY: 12 },
      ]
      : this.fishSeeds;

    const activeHeroes = new Set(list.map((a) => cast[a.address]).filter(Boolean));
    const sleepingCast = fishList
      .filter((f) => !activeHeroes.has(f.base.replace(/-rare$|-sax$/, "")))
      .map((f) => {
        const y = Number(((Math.sin(phase * 0.45 * f.speed + f.phaseY) + 1) * (f.ampY * 0.5)).toFixed(1)) + 8;
        const x = Number(((Math.cos(phase * 0.35 * f.speed + f.phaseX) + 1) * (f.ampX * 0.6)).toFixed(1));
        return v_flex()
          .flex_none()
          .items_center()
          .gap(2)
          .pt(y)
          .pl(x)
          .pr(Number((f.ampX * 1.2 - x).toFixed(1)))
          .child(
            div()
              .text_size(10)
              .text_color(f.color ?? t.dim)
              .loop("opacity", { from: 0.2, to: 0.85, period: IDLE_PERIOD, easing: "ease-in-out" })
              .child("z z")
          )
          .child(heroSprite(f.base, "idle", f.size ?? AMBIENT_SIZE, f.color));
      });

    const ambientFish = fishList.map((f) => {
      const y = Number(((Math.sin(phase * f.speed + f.phaseY) + 1) * f.ampY).toFixed(1));
      const x = Number(((Math.cos(phase * f.speed * 0.65 + f.phaseX) + 1) * f.ampX).toFixed(1));
      return v_flex()
        .flex_none()
        .items_center()
        .pt(y)
        .pl(x)
        .pr(Number((f.ampX * 2 - x).toFixed(1)))
        .child(heroSprite(f.base, "working", f.size ?? AMBIENT_SIZE, f.color));
    });

    const tickerItems = list.length
      ? list.map((a) => {
        const hero = cast[a.address] ?? "dolphin";
        const name = rare[a.address]?.name ?? `${hero[0].toUpperCase()}${hero.slice(1)}`;
        const mood = a.status === "blocked" ? "NEEDS HELP" : a.status === "done" ? "Returned" : a.status === "working" ? "On patrol" : "Drifting";
        return `${name}: ${mood} (${agentLabel(a, allPanes)})`;
      }).join("  •  ")
      : `${REALM_NAMES[activeRealm] ?? "Coral Reef"} — The tide is gentle, start an agent below to ride the waves`;

    return v_flex()
      .id("sea-wave")
      .size_full()
      .relative()
      .overflow_hidden()
      .border_b(1)
      .border_color(t.border)
      // Top header bar: space pills + summary
      .child(
        h_flex()
          .flex_none()
          .h(40)
          .pl(mac ? 84 : 14)
          .pr(14)
          .gap(8)
          .items_center()
          .bg(glass)
          .border_b(1)
          .border_color(t.border)
          .children(spacePills)
          .child(
            div()
              .id("wave-new-space")
              .flex_none()
              .px(6)
              .py(2)
              .rounded(6)
              .cursor_pointer()
              .hover((el) => el.bg(t.hover))
              .tooltip("New Sea Zone")
              .on_click(() => run("space.new"))
              .child(svg("mods/workspace-chrome/plus.svg").size(13).text_color(t.muted))
          )
          .child(div().flex_1())
          .child(
            h_flex()
              .id("wave-weather-pill")
              .flex_none()
              .gap(5)
              .px(8)
              .py(3)
              .rounded(7)
              .items_center()
              .cursor_pointer()
              .bg(glass)
              .border_1()
              .border_color(t.border)
              .hover((el) => el.bg(t.hover))
              .tooltip("Ocean weather (click to change)")
              .on_click(() => {
                this.cycleWeather();
                cx.notify();
              })
              .child(div().text_size(11).text_color(t.accent).child(this.weather.icon))
              .child(div().text_size(11).text_color(t.muted).child(this.weather.label))
          )
          .child(div().text_size(12).text_color(t.foreground).child(summaryText(list)))
      )
      // Main ocean wave scene
      .child(
        v_flex()
          .flex_1()
          .relative()
          .justify_between()
          // Underwater light rays, rising bubbles, and swaying kelp layers
          .child(lightRaysLayer(phase, rayColor))
          .child(risingBubbleLayer(this.tick, phase, glow, shimmer))
          .child(kelpLayer(phase, kelpColor))
          .when(stormFlash, (el) => el.child(div().absolute().top(0).left(0).size_full().bg("#ffffff33")))
          // Layered animated ocean waves at the top of the scene (scales with weather)
          .when(ampScale >= 0.03 || baseScale >= 0.03, (el) =>
            el.child(
              div()
                .w_full()
                .h(Math.max(4, Math.round(28 * Math.max(baseScale, ampScale))))
                .relative()
                .flex_none()
                .child(div().absolute().top(0).left(0).w_full().child(waveStrip(phase * 0.75 + 2.1, waveBack, foam, 10 * baseScale, 6 * ampScale, 0.16)))
                .child(div().absolute().top(0).left(0).w_full().child(waveStrip(phase * 1.0 + 0.8, waveMid, foam, 7 * baseScale, 6 * ampScale, 0.2)))
                .child(div().absolute().top(0).left(0).w_full().child(waveStrip(phase * 1.3, waveFront, foam, 3 * baseScale, 5 * ampScale, 0.24)))
            )
          )
          // Shimmering bubbles
          .child(
            h_flex()
              .px(24)
              .pt(4)
              .justify_between()
              .items_center()
              .child(bubble(4, 2100, glow))
              .child(bubble(3, 2800, shimmer, 0.1, 0.65))
              .child(bubble(5, 3200, glow))
              .child(bubble(3, 2400, shimmer, 0.1, 0.7))
              .child(bubble(4, 2600, glow))
              .child(bubble(3, 1900, shimmer, 0.1, 0.65))
          )
          // Swimming creatures
          .child(
            h_flex()
              .flex_1()
              .px(20)
              .gap(16)
              .items_center()
              .justify_center()
              .when(list.length > 0, (el) => el.children(creatureCards).children(sleepingCast))
              .when(list.length === 0, (el) =>
                el
                  .children(ambientFish)
                  .child(
                    div()
                      .px(12)
                      .py(6)
                      .rounded(8)
                      .bg(glass)
                      .border_1()
                      .border_color(t.border)
                      .text_size(12)
                      .text_color(t.foreground)
                      .child("No active agents — start one in a terminal below")
                  )
              )
          )
      )
      // Scrolling marquee ticker strip
      .child(
        h_flex()
          .flex_none()
          .h(24)
          .px(12)
          .gap(8)
          .items_center()
          .bg(t.chrome)
          .border_t(1)
          .border_color(t.border)
          .child(div().text_size(11).font_bold().text_color(t.accent).child("WAVE"))
          .child(
            div()
              .flex_1()
              .min_w(0)
              .truncate()
              .text_size(11)
              .text_color(t.muted)
              .child(marqueeWindow(tickerItems, this.tick))
          )
      );
  }
}
