// Ocean Chat: spaces act as #channels, agents post status messages as sea-crew teammates,
// and clicking any message opens/focuses its live terminal thread on the right.

import { View, div, image, svg } from "gpui-kit";
import { v_flex, h_flex, ScrollHandle } from "gpui-base";
import { agents, spaces, terminals, panes, focused, settings, theme, shared, setShared, run, layout, checking } from "herdr";

const LAYOUT = "ocean-chat";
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
const AVATAR_SIZE = 32;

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

function heroSprite(spriteBase, status, size = AVATAR_SIZE) {
  if (status === "working") return twoFrames(`${spriteBase}-work`, `${spriteBase}-2`, WORK_PERIOD, size);
  if (status === "idle") return twoFrames(`${spriteBase}-idle`, `${spriteBase}-idle-2`, IDLE_PERIOD, size);
  const pose = status === "blocked" || status === "done" ? `${spriteBase}-${status}` : spriteBase;
  return image(`mods/sea-crew/sprites/${pose}.svg`).w(size).h(size).flex_none();
}

const clean = (s) => (s ?? "").replace(/^[^\p{L}\p{N}\p{Ps}\p{Pi}]+/u, "").replace(/^\[ [!.] \] /, "").trim();

function messageBody(a, allPanes) {
  const pane = allPanes.find((p) => p.id === a.pane);
  const live = clean(pane?.title);
  const hasTitle = live && live !== a.program?.name && live !== a.terminal;
  if (a.status === "blocked") return hasTitle ? `Needs your input on "${live}"` : "Waiting for your reply to continue.";
  if (a.status === "done") return hasTitle ? `Finished "${live}" and returned to the reef.` : "Finished the task and returned to the reef.";
  if (a.status === "working") return hasTitle ? `On patrol: ${live}` : "Swimming through the task...";
  return hasTitle ? `Drifting near "${live}"` : "Drifting in calm waters, ready for a prompt.";
}

const MOOD_META = {
  blocked: { label: "Needs help", key: "blocked" },
  done: { label: "Returned", key: "done" },
  working: { label: "On patrol", key: "working" },
  idle: { label: "Drifting", key: "dim" },
};

export default class SeaChat extends View {
  init() {
    this.backdropPending = false;
    this.channelScroll = ScrollHandle.new();
    this.feedScroll = ScrollHandle.new();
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
        const image = current?.background?.image;
        if (shared("layout") === LAYOUT && typeof image === "string" && image !== next.image) {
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
    const spaceList = spaces();
    const realms = ensureRealms(spaceList);
    const allPanes = panes();
    const list = agents();
    const { cast, rare } = ensureCast(list, terminals());
    const activePaneId = focused()?.pane;
    const activeSpace = spaceList.find((s) => s.active) ?? spaceList[0];

    // Map each agent to its space id.
    const paneToTab = new Map(allPanes.map((p) => [p.id, p.tab]));
    const tabToSpace = new Map();
    for (const s of spaceList) for (const tab of s.tabs ?? []) tabToSpace.set(tab.id, s.id);
    const spaceById = new Map(spaceList.map((s) => [s.id, s]));

    const agentsBySpace = new Map();
    for (const a of list) {
      const sid = tabToSpace.get(paneToTab.get(a.pane));
      if (!sid) continue;
      if (!agentsBySpace.has(sid)) agentsBySpace.set(sid, []);
      agentsBySpace.get(sid).push(a);
    }

    const channelRows = spaceList.map((s) => {
      const realm = realms[s.id] ?? "reef";
      const chAgents = agentsBySpace.get(s.id) ?? [];
      const blockedCount = chAgents.filter((a) => a.status === "blocked").length;
      const doneCount = chAgents.filter((a) => a.status === "done").length;
      const badgeCount = blockedCount || doneCount;
      const badgeColor = blockedCount ? t.blocked : t.done;

      return h_flex()
        .id(`chat-ch-${s.id}`)
        .h(30)
        .px(8)
        .gap(6)
        .rounded(6)
        .items_center()
        .cursor_pointer()
        .when(s.active, (el) => el.bg(t.selected))
        .hover((el) => el.when(!s.active, (h) => h.bg(t.hover)))
        .tooltip(`${s.name} · ${REALM_NAMES[realm] ?? realm}`)
        .on_click(() => run("space.select", { space: s.id }))
        .child(image(`mods/sea-realms/emblems/${realm}.svg`).w(14).h(14).flex_none())
        .child(
          div()
            .flex_1()
            .min_w(0)
            .truncate()
            .text_size(12)
            .text_color(s.active ? t.foreground : t.muted)
            .child(`# ${s.name}`)
        )
        .when(badgeCount > 0, (el) =>
          el.child(
            div()
              .px(5)
              .py(1)
              .rounded(8)
              .bg(badgeColor)
              .text_size(10)
              .font_bold()
              .text_color(t.chrome)
              .child(String(badgeCount))
          )
        );
    });

    const renderMessage = (a, showChannelTag = false) => {
      const hero = cast[a.address] ?? "dolphin";
      const edition = rare[a.address];
      const spriteBase = edition?.sprite ?? hero;
      const name = edition?.name ?? `${hero[0].toUpperCase()}${hero.slice(1)}`;
      const meta = MOOD_META[a.status] ?? MOOD_META.idle;
      const statusColor = t[meta.key] ?? t.dim;
      const isFocused = a.pane === activePaneId;
      const sid = tabToSpace.get(paneToTab.get(a.pane));
      const chName = spaceById.get(sid)?.name;
      const subCount = (a.children ?? []).length;

      return h_flex()
        .id(`chat-msg-${a.pane}`)
        .gap(10)
        .p(10)
        .rounded(10)
        .items_start()
        .cursor_pointer()
        .bg(isFocused ? t.selected : t.canvas)
        .border_1()
        .border_color(isFocused ? t.accent : a.status === "blocked" ? t.blocked : t.border)
        .hover((el) => el.when(!isFocused, (h) => h.bg(t.hover)))
        .on_click(() => run("pane.focus", { pane: a.pane }))
        .child(
          div()
            .flex_none()
            .p(3)
            .rounded(8)
            .bg(t.chrome)
            .border_1()
            .border_color(t.border)
            .child(heroSprite(spriteBase, a.status, AVATAR_SIZE))
        )
        .child(
          v_flex()
            .flex_1()
            .min_w(0)
            .gap(4)
            // Sender line
            .child(
              h_flex()
                .gap(6)
                .items_center()
                .child(div().text_size(12).font_bold().text_color(t.foreground).child(name))
                .when(Boolean(a.program?.name), (el) =>
                  el.child(
                    div()
                      .px(5)
                      .py(1)
                      .rounded(4)
                      .bg(t.chrome)
                      .text_size(10)
                      .text_color(t.muted)
                      .child(a.program.name)
                  )
                )
                .child(
                  h_flex()
                    .gap(4)
                    .items_center()
                    .child(div().size(6).rounded(3).bg(statusColor))
                    .child(div().text_size(10).text_color(statusColor).child(meta.label))
                )
                .when(showChannelTag && Boolean(chName), (el) =>
                  el.child(div().text_size(10).text_color(t.dim).child(`in #${chName}`))
                )
            )
            // Message body
            .child(div().text_size(12).text_color(t.foreground).child(messageBody(a, allPanes)))
            // Thread footer
            .child(
              h_flex()
                .gap(10)
                .items_center()
                .child(
                  div()
                    .text_size(11)
                    .text_color(isFocused ? t.accent : t.muted)
                    .child(isFocused ? "● Active thread" : "Open thread →")
                )
                .when(subCount > 0, (el) =>
                  el.child(
                    div()
                      .text_size(11)
                      .text_color(t.dim)
                      .child(`${subCount} ${subCount === 1 ? "reply" : "replies"}`)
                  )
                )
            )
        );
    };

    const activeRealm = activeSpace ? realms[activeSpace.id] ?? "reef" : "reef";
    const activeAgents = activeSpace ? agentsBySpace.get(activeSpace.id) ?? [] : list;
    const otherAgents = activeSpace ? list.filter((a) => !activeAgents.includes(a)) : [];

    return h_flex()
      .id("sea-chat")
      .size_full()
      .bg(t.chrome)
      // Left: #channels rail
      .child(
        v_flex()
          .w(156)
          .h_full()
          .flex_none()
          .border_r(1)
          .border_color(t.border)
          .p(8)
          .gap(6)
          .child(
            h_flex()
              .px(4)
              .justify_between()
              .items_center()
              .child(div().text_size(11).font_bold().text_color(t.muted).child("CHANNELS"))
              .child(
                div()
                  .id("chat-new-channel")
                  .p(3)
                  .rounded(5)
                  .cursor_pointer()
                  .hover((el) => el.bg(t.hover))
                  .tooltip("New channel")
                  .on_click(() => run("space.new"))
                  .child(svg("mods/workspace-chrome/plus.svg").size(12).text_color(t.muted))
              )
          )
          .child(
            v_flex()
              .id("chat-channel-list")
              .flex_1()
              .min_h(0)
              .overflow_y_scroll()
              .track_scroll(this.channelScroll)
              .gap(2)
              .children(channelRows)
          )
      )
      // Right: #channel message feed
      .child(
        v_flex()
          .flex_1()
          .min_w(0)
          .h_full()
          .child(
            // Channel header
            h_flex()
              .flex_none()
              .h(42)
              .px(12)
              .gap(8)
              .items_center()
              .border_b(1)
              .border_color(t.border)
              .child(image(`mods/sea-realms/emblems/${activeRealm}.svg`).w(16).h(16).flex_none())
              .child(
                div()
                  .text_size(13)
                  .font_bold()
                  .text_color(t.foreground)
                  .child(`#${activeSpace?.name ?? "reef"}`)
              )
              .child(
                div()
                  .text_size(11)
                  .text_color(t.dim)
                  .child(REALM_NAMES[activeRealm] ?? activeRealm)
              )
              .child(div().flex_1())
              .child(
                div()
                  .text_size(11)
                  .text_color(t.muted)
                  .child(`${activeAgents.length} ${activeAgents.length === 1 ? "agent" : "agents"}`)
              )
          )
          .child(
            // Messages list
            v_flex()
              .id("chat-message-feed")
              .flex_1()
              .min_h(0)
              .overflow_y_scroll()
              .track_scroll(this.feedScroll)
              .p(10)
              .gap(8)
              .when(activeAgents.length > 0, (el) => el.children(activeAgents.map((a) => renderMessage(a, false))))
              .when(activeAgents.length === 0, (el) =>
                el.child(
                  v_flex()
                    .p(14)
                    .gap(4)
                    .rounded(10)
                    .bg(t.canvas)
                    .border_1()
                    .border_color(t.border)
                    .child(div().text_size(12).font_bold().text_color(t.foreground).child(`Welcome to #${activeSpace?.name ?? "reef"}`))
                    .child(div().text_size(11).text_color(t.muted).child("No agents in this channel yet. Start one in the thread pane on the right."))
                )
              )
              .when(otherAgents.length > 0, (el) =>
                el
                  .child(
                    div()
                      .pt(6)
                      .px(2)
                      .text_size(10)
                      .font_bold()
                      .text_color(t.dim)
                      .child("OTHER CHANNELS")
                  )
                  .children(otherAgents.map((a) => renderMessage(a, true)))
              )
          )
      );
  }
}
