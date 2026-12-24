// Ocean Wave: scenic top ocean panorama with weather-driven surface waves,
// scrolling marquee ticker, and animated sea-crew agents.
// Click any creature to focus its terminal below.

import { h_flex, v_flex } from "gpui-base";
import { View, div, image, svg } from "gpui-kit";
import { agents, checking, focused, layout, layoutOptions, panes, run, settings, shared, spaces, terminals, theme, window } from "herdr";
import {
  AMBIENT_POOL,
  RANDOM_COLORS,
  RANDOM_PREFIXES,
  REALM_NAMES,
  agentLabel,
  ensureCast,
  ensureRealms,
  pickRandom,
  summaryText,
} from "./casting.js";
import {
  IDLE_PERIOD,
  SPRITE_SIZE,
  beacon,
  coralReefLayer,
  foodPelletsLayer,
  heroSprite,
  kelpLayer,
  lightRaysLayer,
  marqueeWindow,
  oceanCurrentsLayer,
  risingBubbleLayer,
  roamingFishLayer,
  squadStrip,
  timeOfDayLayer,
  waveStrip
} from "./ocean-layers.js";
import { WEATHERS, WEATHER_POLL_MS, fetchOpenMeteoWeather } from "./weather.js";

const LAYOUT = "ocean-wave";
const ANIM_PERIOD = 33;
const FEEDS_KEY = "sea-wave.feeds";

export default class SeaWave extends View {
  init(_props, cx) {
    this.backdropPending = false;
    this.tick = 0;
    this.wavePhase = 0;
    this.creatureStyle = {};
    this.pellets = [];
    this.lastFed = null;
    this.W = 1200;
    this.H = 224;
    try { this.fishFeeds = JSON.parse(localStorage.getItem(FEEDS_KEY) ?? "{}"); } catch { this.fishFeeds = {}; }
    if (!this.fishFeeds || typeof this.fishFeeds !== "object" || Array.isArray(this.fishFeeds)) this.fishFeeds = {};
    this.weather = WEATHERS[1]; // start with gentle breeze until Open-Meteo responds
    this.weatherInfo = null;
    this.ampScale = this.weather.ampScale;
    this.baseScale = this.weather.baseScale;
    this.speedScale = this.weather.speedScale;

    // Generate randomized swim paths for 12 ambient sea creatures on each load.
    const pool = [...AMBIENT_POOL].sort(() => Math.random() - 0.5).slice(0, 12);
    this.fishSeeds = pool.map((base, idx) => ({
      base,
      dir: idx % 2 === 0 ? "r" : "l",
      size: 56 + ((idx * 11) % 34),
      period: 700 + Math.floor(Math.random() * 600),
      speed: 0.55 + Math.random() * 0.95,
      homeX: 6 + ((idx * 19) % 78),
      homeY: 16 + ((idx * 23) % 50),
      roamX: idx % 3 === 0 ? 52 : 20 + Math.random() * 18,
      fadePeriod: idx % 2 === 0 ? 5500 + Math.floor(Math.random() * 4500) : 0,
      phaseX: Math.random() * Math.PI * 2,
      phaseY: Math.random() * Math.PI * 2,
      ampX: 6 + Math.random() * 14,
      ampY: 6 + Math.random() * 16,
    }));
    this.fishState = {};
    for (const f of this.fishSeeds) {
      this.fishState[f.base] = { xPct: f.homeX, yPct: f.homeY, dir: f.dir };
    }

    if (checking()) return;
    this.refreshWeather(cx);
    cx.timer.every(WEATHER_POLL_MS, (cx) => this.refreshWeather(cx));
    cx.timer.every(ANIM_PERIOD, (cx) => {
      if ((layoutOptions()?.motion ?? "full") === "still") return;
      this.tick = (this.tick + 1) % 100000;
      this.ampScale += (this.weather.ampScale - this.ampScale) * 0.025;
      this.baseScale += (this.weather.baseScale - this.baseScale) * 0.025;
      this.speedScale += (this.weather.speedScale - this.speedScale) * 0.025;
      this.wavePhase += 0.032 * this.speedScale;
      this.stepFishAndFood();
      cx.notify();
    });
  }

  refreshWeather(cx) {
    if (checking()) return;
    cx.spawn(async (cx) => {
      try {
        const result = await fetchOpenMeteoWeather(this.weatherInfo?.location ?? null);
        this.weather = result.preset;
        this.weatherInfo = result;
        cx.notify();
      } catch (e) {
        console.warn(`sea-wave: Open-Meteo fetch failed: ${e?.message ?? e}`);
      }
    });
  }

  stepFishAndFood() {
    // Sink uneaten pellets gently and prune expired/eaten ones.
    for (const p of this.pellets) {
      if (!p.eaten) p.topPct = Math.min(84, p.topPct + 0.28);
    }
    this.pellets = this.pellets.filter((p) => !p.eaten && Math.abs(this.tick - p.bornAt) < 420);
    const activePellets = this.pellets;

    const allFish = settings().dark
      ? [
          ...this.fishSeeds,
          { base: "angler", dir: "r", speed: 0.7, homeX: 18, homeY: 38, phaseY: 2.4 },
          { base: "angler-rare", dir: "l", speed: 0.85, homeX: 68, homeY: 24, phaseY: 0.9 },
        ]
      : this.fishSeeds;

    for (const f of allFish) {
      if (!this.fishState[f.base]) {
        this.fishState[f.base] = { xPct: f.homeX, yPct: f.homeY, dir: f.dir };
      }
      const st = this.fishState[f.base];

      if (activePellets.length > 0) {
        // Find nearest uneaten pellet and swim toward it.
        let nearest = null;
        let bestDist = Infinity;
        for (const p of activePellets) {
          if (p.eaten) continue;
          const dx = p.leftPct - st.xPct;
          const dy = p.topPct - st.yPct;
          const d = dx * dx + dy * dy;
          if (d < bestDist) {
            bestDist = d;
            nearest = p;
          }
        }
        if (nearest) {
          const dx = nearest.leftPct - st.xPct;
          const dy = nearest.topPct - st.yPct;
          st.dir = dx >= 0 ? "r" : "l";
          const chaseSpeedX = 0.42 * (0.7 + f.speed * 0.4);
          const chaseSpeedY = 0.55;
          if (Math.abs(dx) > 0.3) st.xPct += Math.sign(dx) * Math.min(Math.abs(dx), chaseSpeedX);
          if (Math.abs(dy) > 0.3) st.yPct += Math.sign(dy) * Math.min(Math.abs(dy), chaseSpeedY);

          if (Math.abs(dx) < 4.5 && Math.abs(dy) < 10) {
            nearest.eaten = true;
            this.feedFish(f.base);
          }
          continue;
        }
      }

      // Default forward cruise (never backwards).
      const step = (st.dir === "r" ? 1 : -1) * 0.055 * f.speed;
      st.xPct += step;
      if (st.xPct > 112) st.xPct = -12;
      if (st.xPct < -12) st.xPct = 112;
      st.yPct = f.homeY + Math.cos(this.wavePhase * 0.22 * f.speed + f.phaseY) * 8;
    }
  }

  dropFoodAt(e) {
    const px = e?.position?.x;
    const py = e?.position?.y;
    const baseLeft = typeof px === "number" && this.W > 0
      ? Math.max(5, Math.min(93, (px / this.W) * 100))
      : 15 + Math.random() * 70;
    const baseTop = typeof py === "number" && this.H > 0
      ? Math.max(10, Math.min(76, ((py - 40) / this.H) * 100))
      : 14 + Math.random() * 25;

    const drop = [0, 1, 2].map((i) => ({
      leftPct: Math.max(4, Math.min(94, baseLeft + (i - 1) * 3.5 + (Math.random() - 0.5) * 2)),
      topPct: Math.max(8, baseTop - i * 2),
      bornAt: this.tick,
      eaten: false,
    }));
    this.pellets = [...this.pellets, ...drop].slice(-24);
  }

  feedFish(base) {
    const next = Math.min(10, (this.fishFeeds[base] ?? 0) + 1);
    this.fishFeeds = { ...this.fishFeeds, [base]: next };
    this.lastFed = { base, at: this.tick };
    if (!checking()) {
      try { localStorage.setItem(FEEDS_KEY, JSON.stringify(this.fishFeeds)); } catch {}
    }
  }

  feedAll() {
    const burst = Array.from({ length: 8 }, (_, i) => ({
      leftPct: 10 + i * 11 + Math.floor(Math.random() * 5),
      topPct: 8 + (i % 3) * 4,
      bornAt: this.tick,
      eaten: false,
    }));
    this.pellets = [...this.pellets, ...burst].slice(-24);
  }

  cycleWeather() {
    const idx = WEATHERS.findIndex((w) => w.id === this.weather.id);
    this.weather = WEATHERS[(idx + 1) % WEATHERS.length];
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
    const rayColor = dark ? "#5be0ea1a" : "#ffffff2c";
    const kelpColor = dark ? "#144a5a55" : "#8ac4cc55";
    const currentColor = dark ? "#7fe7f222" : "#ffffff44";
    const motion = layoutOptions()?.motion ?? "full";
    const animate = motion !== "still";
    const stormFlash = motion === "full" && this.weather.id === "storm" && (this.tick % 97 === 0 || this.tick % 97 === 2);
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
        .child(heroSprite(spriteBase, a.status, SPRITE_SIZE, customColor, animate))
        .child(
          h_flex()
            .gap(4)
            .items_center()
            .child(
              animate && (a.status === "working" || a.status === "blocked")
                ? beacon(statusColor, a.status === "blocked" ? 700 : 1500)
                : div().size(5).rounded(3).bg(statusColor)
            )
            .child(div().text_size(12).text_color(customColor).child(name))
        )
        .when((a.children ?? []).length > 0, (el) => el.child(squadStrip(a.children, t, animate)));
    });

    const fishList = dark
      ? [
        ...this.fishSeeds,
        { base: "angler", dir: "r", size: 74, period: 1150, speed: 0.7, homeX: 18, homeY: 38, roamX: 35, fadePeriod: 7200, phaseX: 1.2, phaseY: 2.4, ampX: 10, ampY: 10 },
        { base: "angler-rare", dir: "l", size: 62, period: 1050, speed: 0.85, homeX: 68, homeY: 24, roamX: 45, fadePeriod: 0, phaseX: 3.1, phaseY: 0.9, ampX: 12, ampY: 12 },
      ]
      : this.fishSeeds;

    const activeHeroes = new Set(list.map((a) => cast[a.address]).filter(Boolean));
    const sleepingFish = fishList.filter((f) => !activeHeroes.has(f.base.replace(/-rare$|-sax$/, "")));
    const feedOpts = {
      feeds: this.fishFeeds,
      lastFed: this.lastFed,
      tick: this.tick,
    };
    const roamingLayer = list.length > 0
      ? roamingFishLayer(sleepingFish, this.fishState, "idle", t.dim, motion, feedOpts)
      : roamingFishLayer(fishList, this.fishState, "working", t.dim, motion, feedOpts);
    const pelletsLayer = foodPelletsLayer(this.pellets);

    const tickerItems = list.length
      ? list.map((a) => {
        const hero = cast[a.address] ?? "dolphin";
        const name = rare[a.address]?.name ?? `${hero[0].toUpperCase()}${hero.slice(1)}`;
        const mood = a.status === "blocked" ? "NEEDS HELP" : a.status === "done" ? "Returned" : a.status === "working" ? "On patrol" : "Drifting";
        return `${name}: ${mood} (${agentLabel(a, allPanes)})`;
      }).join("  •  ")
      : `${REALM_NAMES[activeRealm] ?? "Coral Reef"} — The tide is gentle, start an agent below to ride the waves`;

    const todLayer = timeOfDayLayer(motion);
    return v_flex()
      .id("sea-wave")
      .size_full()
      .relative()
      .overflow_hidden()
      .border_b(1)
      .border_color(t.border)
      // Top header bar: space pills, weather pill, and summary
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
              .id("wave-feed-pill")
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
              .tooltip("Drop fish food into the water so fish chase and eat it")
              .on_click((_e, cx) => {
                this.feedAll();
                cx.notify();
              })
              .child(div().size(6).rounded(6).bg("#ffd166"))
              .child(div().text_size(11).text_color(t.foreground).child("Feed"))
          )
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
              .tooltip(
                this.weatherInfo
                  ? `${this.weatherInfo.location.city}: ${this.weatherInfo.temp ?? "?"}°C, wind ${this.weatherInfo.windSpeed} km/h (Open-Meteo) · click to cycle`
                  : "Ocean weather (Open-Meteo) · click to cycle"
              )
              .on_click(() => {
                this.cycleWeather();
                cx.notify();
              })
              .child(div().text_size(11).text_color(t.accent).child(this.weather.icon))
              .child(
                div()
                  .text_size(11)
                  .text_color(t.muted)
                  .child(
                    this.weatherInfo?.temp != null
                      ? `${this.weather.label} · ${this.weatherInfo.temp}°C`
                      : this.weather.label
                  )
              )
          )
          .child(div().text_size(12).text_color(t.foreground).child(summaryText(list)))
      )
      // Main ocean wave scene (click anywhere in the water to drop food)
      .child(
        v_flex()
          .id("wave-water-scene")
          .flex_1()
          .relative()
          .justify_between()
          .cursor_pointer()
          .on_size_change((size) => {
            if (size?.width > 0) this.W = size.width;
            if (size?.height > 0) this.H = size.height;
          })
          .on_click((e, cx) => {
            this.dropFoodAt(e);
            cx.notify();
          })
          .when(Boolean(todLayer), (el) => el.child(todLayer))
          .when(motion === "full", (el) => el.child(lightRaysLayer(phase, rayColor)))
          .when(motion === "full", (el) => el.child(oceanCurrentsLayer(this.tick, this.speedScale, currentColor, animate)))
          .when(animate, (el) => el.child(risingBubbleLayer(this.tick, phase, glow, shimmer)))
          .child(coralReefLayer(phase, dark, animate))
          .child(kelpLayer(phase, kelpColor))
          .when(Boolean(pelletsLayer), (el) => el.child(pelletsLayer))
          .when(stormFlash, (el) => el.child(div().absolute().top(0).left(0).size_full().bg("#ffffff33")))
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
          .when(list.length > 0, (el) =>
            el
              .child(roamingLayer)
              .child(
                h_flex()
                  .flex_1()
                  .px(20)
                  .gap(16)
                  .items_center()
                  .justify_center()
                  .children(creatureCards)
              )
          )
          .when(list.length === 0, (el) =>
            el
              .child(
                h_flex()
                  .flex_1()
                  .px(20)
                  .items_end()
                  .justify_center()
                  .pb(10)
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
              .child(roamingLayer)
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
