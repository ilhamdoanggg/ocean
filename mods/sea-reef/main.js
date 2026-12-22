// Live interactive ocean reef panorama above the status bar:
// shows the active sea zone and every live agent swimming/drifting/alerting in real time.
// Click any creature in the reef to focus its pane.

import { View, div, image } from "gpui-kit";
import { h_flex } from "gpui-base";
import { agents, spaces, theme, settings, shared, run } from "herdr";

const CAST_KEY = "sea-crew.cast";
const RARE_KEY = "sea-crew.rare";
const REALMS_KEY = "sea-realms.emblems";
const REALM_NAMES = {
  reef: "Coral Reef",
  kelp: "Kelp Forest",
  lagoon: "Lagoon",
  tidepool: "Tidepool",
  "open-sea": "Open Sea",
  deep: "Deep Sea",
  abyss: "Abyss",
};

const SWAP_LOW = -6;
const SWAP_HIGH = 7;
const SWIM_SIZE = 24;
const AMBIENT_SIZE = 20;
const WORK_PERIOD = 850;
const IDLE_PERIOD = 1800;

function twoFrames(first, second, period, size) {
  return div().relative().w(size).h(size).flex_none()
    .child(image(`mods/sea-crew/sprites/${first}.svg`).w(size).h(size)
      .loop("opacity", { from: SWAP_HIGH, to: SWAP_LOW, period, easing: "linear" }))
    .child(image(`mods/sea-crew/sprites/${second}.svg`).absolute().top(0).left(0).w(size).h(size)
      .loop("opacity", { from: SWAP_LOW, to: SWAP_HIGH, period, easing: "linear" }));
}

function heroSprite(spriteBase, status, size = SWIM_SIZE) {
  if (status === "working") return twoFrames(`${spriteBase}-work`, `${spriteBase}-2`, WORK_PERIOD, size);
  if (status === "idle") return twoFrames(`${spriteBase}-idle`, `${spriteBase}-idle-2`, IDLE_PERIOD, size);
  const pose = status === "blocked" || status === "done" ? `${spriteBase}-${status}` : spriteBase;
  return image(`mods/sea-crew/sprites/${pose}.svg`).w(size).h(size).flex_none();
}

function bubble(size, period, color, low = 0.12, high = 0.75) {
  return div().size(size).rounded(size).bg(color)
    .loop("opacity", { from: low, to: high, period, easing: "ease-in-out" });
}

function beacon(color, period) {
  return div().size(6).rounded(3).bg(color)
    .loop("opacity", { from: 0.35, to: 1.0, period, easing: "ease-in-out" });
}

export default class OceanReef extends View {
  render() {
    const t = theme();
    const dark = settings().dark;
    const glow = dark ? "#39cfd8" : "#1fa3a8";
    const shimmer = dark ? "#7fe7f2" : "#ffffff";

    const activeSpace = spaces().find((s) => s.active);
    const realm = activeSpace ? shared(REALMS_KEY)?.[activeSpace.id] : null;
    const cast = shared(CAST_KEY) ?? {};
    const rare = shared(RARE_KEY) ?? {};
    const list = agents();

    const zonePill = realm
      ? h_flex().flex_none().gap(6).px(8).py(3).rounded(6).bg(t.canvas).border_1().border_color(t.border).items_center()
          .child(image(`mods/sea-realms/emblems/${realm}.svg`).w(14).h(14).flex_none())
          .child(div().text_size(11).text_color(t.muted).child(REALM_NAMES[realm] ?? realm))
      : null;

    const crewNodes = list.map((a) => {
      const hero = cast[a.address] ?? "dolphin";
      const edition = rare[a.address];
      const spriteBase = edition?.sprite ?? hero;
      const label = edition?.name ?? `${hero[0].toUpperCase()}${hero.slice(1)}`;
      const statusColor = a.status === "blocked" ? t.blocked : a.status === "done" ? t.done : a.status === "working" ? t.accent : t.dim;
      const period = a.status === "blocked" ? 700 : 1800;

      return h_flex()
        .id(`reef-agent-${a.pane}`)
        .flex_none()
        .gap(5)
        .px(6)
        .py(2)
        .rounded(8)
        .items_center()
        .cursor_pointer()
        .hover((s) => s.bg(t.hover))
        .tooltip(`${label} · ${a.status} (click to focus)`)
        .on_click(() => run("pane.focus", { pane: a.pane }))
        .child(heroSprite(spriteBase, a.status, SWIM_SIZE))
        .child(a.status === "working" || a.status === "blocked" ? beacon(statusColor, period) : div().size(5).rounded(3).bg(statusColor));
    });

    const ambientNodes = [
      bubble(4, 2100, glow),
      twoFrames("clownfish-work", "clownfish-2", 850, AMBIENT_SIZE),
      bubble(3, 2800, shimmer, 0.1, 0.65),
      div().flex_1(),
      bubble(3, 2400, glow),
      twoFrames("seahorse-work", "seahorse-2", 1100, AMBIENT_SIZE),
      bubble(5, 3200, shimmer, 0.08, 0.55),
      div().flex_1(),
      twoFrames("jellyfish-work", "jellyfish-2", 1000, AMBIENT_SIZE),
      bubble(4, 2600, glow),
      div().flex_1(),
      bubble(3, 1900, shimmer, 0.1, 0.7),
      twoFrames("tang-work", "tang-2", 800, AMBIENT_SIZE),
      bubble(4, 3000, glow),
      ...(dark ? [twoFrames("angler-work", "angler-2", 1200, AMBIENT_SIZE)] : []),
    ];

    return h_flex()
      .id("sea-reef")
      .size_full()
      .px(14)
      .gap(10)
      .items_center()
      .bg(t.chrome)
      .border_t(1)
      .border_color(t.border)
      .when(Boolean(zonePill), (el) => el.child(zonePill))
      .when(list.length > 0, (el) => el
        .child(bubble(3, 2200, glow))
        .children(crewNodes)
        .child(div().flex_1())
        .child(bubble(4, 2900, shimmer, 0.1, 0.6))
        .child(bubble(3, 2400, glow)))
      .when(list.length === 0, (el) => el.children(ambientNodes));
  }
}
