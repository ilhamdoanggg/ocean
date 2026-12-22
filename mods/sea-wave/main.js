// Ocean Wave: scenic top ocean panorama using backgrounds/ocean/{light,dark}.png,
// animated rolling waves, a scrolling marquee ticker, and swimming sea-crew agents.
// Click any creature to focus its terminal below.

import { View, div, image, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { agents, spaces, terminals, panes, focused, settings, theme, shared, setShared, run, window, layout, checking } from "herdr";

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

function heroSprite(spriteBase, status, size = SPRITE_SIZE) {
  if (status === "working") return twoFrames(`${spriteBase}-work`, `${spriteBase}-2`, WORK_PERIOD, size);
  if (status === "idle") return twoFrames(`${spriteBase}-idle`, `${spriteBase}-idle-2`, IDLE_PERIOD, size);
  const pose = status === "blocked" || status === "done" ? `${spriteBase}-${status}` : spriteBase;
  return image(`mods/sea-crew/sprites/${pose}.svg`).w(size).h(size).flex_none();
}

function bubble(size, period, color, low = 0.14, high = 0.78) {
  return div().size(size).rounded(size).bg(color)
    .loop("opacity", { from: low, to: high, period, easing: "ease-in-out" });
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

const AMBIENT_POOL = ["clownfish", "seahorse", "turtle", "jellyfish", "tang", "pufferfish", "crab", "octopus"];

export default class SeaWave extends View {
  init(_props, cx) {
    this.backdropPending = false;
    this.tick = 0;
    // Generate randomized swim paths for ambient fish on each load.
    const pool = [...AMBIENT_POOL].sort(() => Math.random() - 0.5).slice(0, 5);
    this.fishSeeds = pool.map((base) => ({
      base,
      period: 750 + Math.floor(Math.random() * 550),
      speed: 0.55 + Math.random() * 0.85,
      phaseX: Math.random() * Math.PI * 2,
      phaseY: Math.random() * Math.PI * 2,
      ampX: 10 + Math.random() * 22,
      ampY: 6 + Math.random() * 14,
    }));
    if (checking()) return;
    cx.timer.every(ANIM_PERIOD, (cx) => {
      this.tick = (this.tick + 1) % 100000;
      cx.notify();
    });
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
    const glass = dark ? "#091d26aa" : "#eefafcbb";

    const phase = this.tick * 0.08;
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
      const name = edition?.name ?? `${hero[0].toUpperCase()}${hero.slice(1)}`;
      const isFocused = a.pane === activePaneId;
      const statusColor = a.status === "blocked" ? t.blocked : a.status === "done" ? t.done : a.status === "working" ? t.accent : t.dim;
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
        .child(heroSprite(spriteBase, a.status, SPRITE_SIZE))
        .child(
          h_flex()
            .gap(4)
            .items_center()
            .child(
              a.status === "working" || a.status === "blocked"
                ? beacon(statusColor, a.status === "blocked" ? 700 : 1500)
                : div().size(5).rounded(3).bg(statusColor)
            )
            .child(div().text_size(12).text_color(isFocused ? t.foreground : t.muted).child(name))
        );
    });

    const fishList = dark
      ? [
          ...this.fishSeeds,
          { base: "angler", period: 1150, speed: 0.7, phaseX: 1.2, phaseY: 2.4, ampX: 16, ampY: 10 },
        ]
      : this.fishSeeds;

    const ambientFish = fishList.map((f) => {
      const y = Number(((Math.sin(phase * f.speed + f.phaseY) + 1) * f.ampY).toFixed(1));
      const x = Number(((Math.cos(phase * f.speed * 0.65 + f.phaseX) + 1) * f.ampX).toFixed(1));
      return v_flex()
        .flex_none()
        .items_center()
        .pt(y)
        .pl(x)
        .pr(Number((f.ampX * 2 - x).toFixed(1)))
        .child(twoFrames(`${f.base}-work`, `${f.base}-2`, f.period, AMBIENT_SIZE));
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
          .child(div().text_size(12).text_color(t.foreground).child(summaryText(list)))
      )
      // Main ocean wave scene
      .child(
        v_flex()
          .flex_1()
          .relative()
          .justify_between()
          // Layered animated ocean waves at the top of the scene
          .child(
            div()
              .w_full()
              .h(28)
              .relative()
              .flex_none()
              .child(div().absolute().top(0).left(0).w_full().child(waveStrip(phase * 0.75 + 2.1, waveBack, foam, 12, 6, 0.16)))
              .child(div().absolute().top(0).left(0).w_full().child(waveStrip(phase * 1.0 + 0.8, waveMid, foam, 8, 6, 0.2)))
              .child(div().absolute().top(0).left(0).w_full().child(waveStrip(phase * 1.3, waveFront, foam, 4, 5, 0.24)))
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
              .when(list.length > 0, (el) => el.children(creatureCards))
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
