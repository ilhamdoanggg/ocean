// Animated ocean scene primitives: sprites, waves, bubbles, light rays, kelp, and marquee.

import { div, image } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";

const SWAP_LOW = -6;
const SWAP_HIGH = 7;
const WORK_PERIOD = 1150;
export const IDLE_PERIOD = 2400;
const BLOCKED_PERIOD = 480;
const DONE_PERIOD = 1400;
export const SPRITE_SIZE = 108;
export const AMBIENT_SIZE = 84;
const WAVE_SEGMENTS = 72;

export function twoFrames(first, second, period, size) {
  return div().relative().w(size).h(size).flex_none()
    .child(image(`mods/sea-crew/sprites/${first}.svg`).w(size).h(size)
      .loop("opacity", { from: SWAP_HIGH, to: SWAP_LOW, period, easing: "linear" }))
    .child(image(`mods/sea-crew/sprites/${second}.svg`).absolute().top(0).left(0).w(size).h(size)
      .loop("opacity", { from: SWAP_LOW, to: SWAP_HIGH, period, easing: "linear" }));
}

export function heroSprite(spriteBase, status, size = SPRITE_SIZE, auraColor = null) {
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

export function kelpLayer(phase, kelpColor) {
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

export function roamingFishLayer(fishList, phase, mode, dimColor) {
  return div()
    .absolute()
    .top(0)
    .left(0)
    .size_full()
    .children(
      fishList.map((f, idx) => {
        const homeX = f.homeX ?? ((idx * 17 + 8) % 80);
        const homeY = f.homeY ?? (18 + ((idx * 23) % 52));
        const roamX = f.roamX ?? 26;
        // Smooth back-and-forth horizontal swim (can cross off-screen edges and return)
        const leftPct = Number((homeX + Math.sin(phase * 0.12 * f.speed + f.phaseX) * roamX).toFixed(1));
        const topPct = Number((homeY + Math.cos(phase * 0.22 * f.speed + f.phaseY) * 10).toFixed(1));
        const sprite = heroSprite(f.base, mode, f.size ?? AMBIENT_SIZE, f.color);

        const node = v_flex()
          .absolute()
          .left(`${leftPct}%`)
          .top(`${topPct}%`)
          .items_center()
          .gap(2)
          .when(mode === "idle", (el) =>
            el.child(
              div()
                .text_size(10)
                .text_color(f.color ?? dimColor)
                .loop("opacity", { from: 0.2, to: 0.85, period: IDLE_PERIOD, easing: "ease-in-out" })
                .child("z z")
            )
          )
          .child(sprite);

        // Half the roaming fish also gently fade in and out (appear & leave)
        return f.fadePeriod
          ? node.loop("opacity", { from: 0.0, to: 1.0, period: f.fadePeriod, easing: "ease-in-out" })
          : node;
      })
    );
}

export function waveStrip(phase, crestColor, foamColor, baseHeight = 8, amp = 8, freq = 0.2) {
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
