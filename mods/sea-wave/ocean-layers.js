// Animated ocean scene primitives: sprites, waves, bubbles, light rays, kelp, and marquee.

import { h_flex, v_flex } from "gpui-base";
import { div, image, PathBuilder } from "gpui-kit";

const paint = (path, bg) => globalThis.window.paint_path(path, bg);

const SWAP_LOW = -6;
const SWAP_HIGH = 7;
const WORK_PERIOD = 1150;
export const IDLE_PERIOD = 2400;
const BLOCKED_PERIOD = 480;
const DONE_PERIOD = 1400;
export const SPRITE_SIZE = 108;
export const AMBIENT_SIZE = 84;

export function twoFrames(first, second, period, size, dir = "l") {
  const dirPath = dir === "r" ? "mods/sea-crew/sprites-r" : "mods/sea-crew/sprites";
  return div().relative().w(size).h(size).flex_none()
    .child(image(`${dirPath}/${first}.svg`).w(size).h(size)
      .loop("opacity", { from: SWAP_HIGH, to: SWAP_LOW, period, easing: "linear" }))
    .child(image(`${dirPath}/${second}.svg`).absolute().top(0).left(0).w(size).h(size)
      .loop("opacity", { from: SWAP_LOW, to: SWAP_HIGH, period, easing: "linear" }));
}

export function heroSprite(spriteBase, status, size = SPRITE_SIZE, auraColor = null, animate = true, dir = "l") {
  const dirPath = dir === "r" ? "mods/sea-crew/sprites-r" : "mods/sea-crew/sprites";
  const stillPose = status === "blocked" || status === "done" ? `${spriteBase}-${status}` : status === "idle" ? `${spriteBase}-idle` : spriteBase;
  const sprite = !animate
    ? image(`${dirPath}/${stillPose}.svg`).w(size).h(size).flex_none()
    : status === "working"
      ? twoFrames(`${spriteBase}-work`, `${spriteBase}-2`, WORK_PERIOD, size, dir)
      : status === "idle"
        ? twoFrames(`${spriteBase}-idle`, `${spriteBase}-idle-2`, IDLE_PERIOD, size, dir)
        : status === "blocked"
          ? twoFrames(`${spriteBase}-blocked`, spriteBase, BLOCKED_PERIOD, size, dir)
          : status === "done"
            ? twoFrames(`${spriteBase}-done`, `${spriteBase}-idle`, DONE_PERIOD, size, dir)
            : image(`${dirPath}/${spriteBase}.svg`).w(size).h(size).flex_none();

  if (!auraColor) return sprite;
  const ring = div()
    .absolute()
    .top(4)
    .left(4)
    .w(size - 8)
    .h(size - 8)
    .rounded(size)
    .bg(`${auraColor}24`)
    .border_1()
    .border_color(`${auraColor}66`);
  return div()
    .relative()
    .w(size)
    .h(size)
    .flex_none()
    .child(animate ? ring.loop("opacity", { from: 0.35, to: 0.9, period: 2000, easing: "ease-in-out" }) : ring)
    .child(sprite);
}

export function risingBubbleLayer(tick, phase, color, shimmer) {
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
        const progress = ((tick * b.speed * 0.45 + b.offset) % 150) / 150;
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

export function lightRaysLayer(phase, rayColor) {
  // Diagonal sunbeams fanning out from the bright top-center, matching backgrounds/ocean.
  const beams = [
    { topL: 34, topR: 40, botL: 4, botR: 16 },
    { topL: 41, topR: 47, botL: 20, botR: 33 },
    { topL: 48, topR: 54, botL: 42, botR: 56 },
    { topL: 55, topR: 61, botL: 64, botR: 78 },
    { topL: 62, topR: 67, botL: 82, botR: 96 },
  ];
  return div()
    .absolute()
    .top(0)
    .left(0)
    .size_full()
    .children(
      beams.map((b, i) => {
        const drift = Math.sin(phase * 0.35 + i * 1.1) * 2.2;
        const path = PathBuilder.fill()
          .move_to(`${b.topL}%`, "0%")
          .line_to(`${b.topR}%`, "0%")
          .line_to(`${(b.botR + drift).toFixed(1)}%`, "100%")
          .line_to(`${(b.botL + drift).toFixed(1)}%`, "100%")
          .close()
          .build();
        return paint(path, rayColor)
          .absolute()
          .top(0)
          .left(0)
          .size_full()
          .loop("opacity", { from: 0.18, to: 0.65, period: 3200 + i * 500, easing: "ease-in-out" });
      })
    );
}

export function kelpLayer(phase, kelpColor) {
  // Soft silhouette seaweed along the left and right corners, keeping the center open.
  const blades = [2, 4.5, 7, 11, 15, 84, 88, 92, 94.5, 97];
  return div()
    .absolute()
    .bottom(0)
    .left(0)
    .w_full()
    .h(44)
    .children(
      blades.map((pct, i) => {
        const sway = Math.round(Math.sin(phase * 0.75 + i * 0.9) * 4);
        const h = 18 + (i % 4) * 6;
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

export function coralReefLayer(phase, dark, animate = true) {
  // Soft silhouette reef mounds & branching coral at left/right edges like the reference art.
  const c1 = dark ? "#144a5a66" : "#8ac4cc55";
  const c2 = dark ? "#1a5c6e55" : "#a3d4db55";
  const clusters = [
    { left: 1.5, stems: [14, 22, 16] },
    { left: 8.5, stems: [12, 18, 11] },
    { left: 87.5, stems: [13, 20, 14] },
    { left: 93.5, stems: [16, 24, 15] },
  ];

  return div()
    .absolute()
    .bottom(0)
    .left(0)
    .w_full()
    .h(34)
    .children(
      clusters.flatMap((c, ci) =>
        c.stems.map((h, si) => {
          const sway = animate ? Math.round(Math.sin(phase * 0.7 + ci * 1.1 + si * 0.5) * 3) : 0;
          return div()
            .absolute()
            .bottom(0)
            .left(`${c.left + si * 1.1}%`)
            .ml(sway)
            .w(5)
            .h(h)
            .rounded_t(5)
            .bg(si % 2 === 0 ? c1 : c2);
        })
      )
    );
}

export function oceanCurrentsLayer(tick, speedScale, currentColor, animate = true) {
  const streams = [
    { top: 22, w: 72, speed: 1.4, offset: 0 },
    { top: 38, w: 110, speed: 1.9, offset: 37 },
    { top: 54, w: 58, speed: 1.6, offset: 74 },
    { top: 68, w: 94, speed: 2.2, offset: 15 },
    { top: 31, w: 66, speed: 1.75, offset: 58 },
    { top: 78, w: 84, speed: 1.5, offset: 91 },
  ];
  const mult = Math.max(0.5, speedScale);
  return div()
    .absolute()
    .top(0)
    .left(0)
    .size_full()
    .children(
      streams.map((s) => {
        const span = 128;
        const leftPct = animate
          ? Number((((tick * 0.55 * s.speed * mult + s.offset) % span) - 16).toFixed(1))
          : s.offset;
        return div()
          .absolute()
          .left(`${leftPct}%`)
          .top(`${s.top}%`)
          .w(s.w)
          .h(2)
          .rounded(2)
          .bg(currentColor);
      })
    );
}

export function beacon(color, period) {
  return div().size(7).rounded(4).bg(color)
    .loop("opacity", { from: 0.35, to: 1.0, period, easing: "ease-in-out" });
}

export function marqueeWindow(text, tick, width = 74) {
  const padded = `${text}   ~~~   ${text}   ~~~   `;
  const offset = Math.floor(tick / 12) % (text.length + 9);
  const doubled = padded + padded;
  return doubled.slice(offset, offset + width);
}

const SQUAD_CREATURES = ["seahorse", "clownfish", "tang", "pufferfish", "jellyfish"];

export function timeOfDayLayer(motion) {
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  // dawn: 05:30-08:00, day: 08:00-17:30, dusk: 17:30-20:00, night: 20:00-05:30
  const period =
    mins >= 330 && mins < 480 ? "dawn"
      : mins >= 480 && mins < 1050 ? "day"
        : mins >= 1050 && mins < 1200 ? "dusk"
          : "night";

  if (period === "day") return null;
  const tint = period === "dawn" ? "#f3c98b1e" : period === "dusk" ? "#e88c6622" : "#07161e3a";
  const layer = div().absolute().top(0).left(0).size_full().bg(tint);
  if (period !== "night") return layer;

  const stars = [
    { left: 11, top: 8 },
    { left: 26, top: 14 },
    { left: 43, top: 6 },
    { left: 59, top: 12 },
    { left: 77, top: 9 },
    { left: 90, top: 15 },
  ];
  return layer.children(
    stars.map((s, i) => {
      const star = div().absolute().left(`${s.left}%`).top(s.top).size(2).rounded(2).bg("#e6f8ff");
      return motion === "full"
        ? star.loop("opacity", { from: 0.15, to: 0.85, period: 1900 + i * 350, easing: "ease-in-out" })
        : star;
    })
  );
}

export function squadStrip(children, t, animate = true) {
  if (!children?.length) return null;
  return h_flex()
    .gap(4)
    .items_center()
    .children(
      children.slice(0, 5).map((k, i) => {
        const creature = SQUAD_CREATURES[i % SQUAD_CREATURES.length];
        const status = k.status === "error" ? "blocked" : k.status === "done" ? "idle" : (k.status ?? "idle");
        const dotColor = status === "blocked" ? t.blocked : status === "working" ? t.accent : t.dim;
        return h_flex()
          .gap(2)
          .items_center()
          .tooltip(`${k.name || k.program?.name || "Sub-agent"} · ${status}`)
          .child(heroSprite(creature, status, 28, null, animate))
          .child(div().size(4).rounded(2).bg(dotColor));
      })
    );
}

const MAX_FEED = 10;
const FEED_GROWTH_PX = 8;

export function foodPelletsLayer(pellets) {
  const active = (pellets ?? []).filter((p) => !p.eaten);
  if (!active.length) return null;
  return div()
    .absolute()
    .top(0)
    .left(0)
    .size_full()
    .children(
      active.map((p) =>
        div()
          .absolute()
          .left(`${p.leftPct.toFixed(1)}%`)
          .top(`${p.topPct.toFixed(1)}%`)
          .size(7)
          .rounded(7)
          .bg("#ffd166")
          .border_1()
          .border_color("#e09f3e")
      )
    );
}

export function roamingFishLayer(fishList, fishState, mode, dimColor, motion = "full", feedOpts = {}) {
  const animate = motion !== "still";
  const { feeds = {}, lastFed = null, tick = 0 } = feedOpts;
  return div()
    .absolute()
    .top(0)
    .left(0)
    .size_full()
    .children(
      fishList.map((f, idx) => {
        const st = fishState?.[f.base] ?? {
          xPct: f.homeX ?? ((idx * 17 + 8) % 80),
          yPct: f.homeY ?? (18 + ((idx * 23) % 52)),
          dir: f.dir ?? (idx % 2 === 0 ? "r" : "l"),
        };
        const feedCount = Math.min(MAX_FEED, feeds[f.base] ?? 0);
        const size = Math.min(152, (f.size ?? AMBIENT_SIZE) + feedCount * FEED_GROWTH_PX);
        const sprite = heroSprite(f.base, mode, size, f.color, animate, st.dir);
        const justFed = lastFed && lastFed.base === f.base && Math.abs(tick - lastFed.at) < 36;

        const zzz = div().text_size(10).text_color(f.color ?? dimColor).child("z z");
        const node = v_flex()
          .id(`roam-fish-${idx}`)
          .absolute()
          .left(`${st.xPct.toFixed(1)}%`)
          .top(`${st.yPct.toFixed(1)}%`)
          .items_center()
          .gap(2)
          .when(justFed, (el) =>
            el.child(
              div()
                .px(6)
                .py(1)
                .rounded(8)
                .bg("#ffd166")
                .text_size(10)
                .font_bold()
                .text_color("#1e2a33")
                .child(feedCount >= MAX_FEED ? "Max!" : "Nom! +1")
            )
          )
          .when(!justFed && mode === "idle", (el) =>
            el.child(motion === "full" ? zzz.loop("opacity", { from: 0.2, to: 0.85, period: IDLE_PERIOD, easing: "ease-in-out" }) : zzz)
          )
          .child(sprite);

        return motion === "full" && f.fadePeriod && !justFed
          ? node.loop("opacity", { from: 0.0, to: 1.0, period: f.fadePeriod, easing: "ease-in-out" })
          : node;
      })
    );
}

export function waveStrip(phase, crestColor, foamColor, baseHeight = 8, amp = 8, freq = 0.2) {
  const N = 48;
  const cycles = freq * 12;
  const fillPath = PathBuilder.fill().move_to("0%", "0%").line_to("100%", "0%");
  const foamPath = PathBuilder.stroke(2);

  for (let i = N; i >= 0; i--) {
    const pct = `${((i / N) * 100).toFixed(2)}%`;
    const y = Number((baseHeight + (Math.sin(phase + (i / N) * Math.PI * 2 * cycles) + 1) * amp).toFixed(1));
    fillPath.line_to(pct, y);
  }
  for (let i = 0; i <= N; i++) {
    const pct = `${((i / N) * 100).toFixed(2)}%`;
    const y = Number((baseHeight + (Math.sin(phase + (i / N) * Math.PI * 2 * cycles) + 1) * amp).toFixed(1));
    if (i === 0) foamPath.move_to(pct, y);
    else foamPath.line_to(pct, y);
  }

  return div()
    .w_full()
    .h(Math.max(4, Math.ceil(baseHeight + amp * 2 + 4)))
    .relative()
    .child(paint(fillPath.close().build(), crestColor).absolute().top(0).left(0).size_full())
    .child(paint(foamPath.build(), foamColor).absolute().top(0).left(0).size_full());
}
