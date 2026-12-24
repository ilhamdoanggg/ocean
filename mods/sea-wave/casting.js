// Casting, realm assignments, random styles, and agent labels for Ocean Wave.

import { settings, shared, setShared } from "herdr";

const CAST_KEY = "sea-crew.cast";
const RARE_KEY = "sea-crew.rare";
const REALMS_KEY = "sea-realms.emblems";

const CAST = ["dolphin", "shark", "clownfish", "turtle", "octopus", "crab", "pufferfish", "seahorse", "jellyfish", "tang"];
const DARK_LORD = "angler";
const REALMS = ["reef", "kelp", "lagoon", "tidepool", "open-sea", "deep", "abyss"];

export const REALM_NAMES = {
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

export const AMBIENT_POOL = [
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

export const RANDOM_COLORS = ["#39cfd8", "#ff7eb6", "#ffd166", "#06d6a0", "#a78bfa", "#f78c6b", "#4cc9f0", "#f472b6"];
export const RANDOM_PREFIXES = ["Coral", "Neon", "Aqua", "Cobalt", "Pearl", "Sunset", "Abyssal", "Starlight", "Emerald", "Prism"];

export function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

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

export function ensureCast(list, all) {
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

export function ensureRealms(list) {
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

const clean = (s) => (s ?? "").replace(/^[^\p{L}\p{N}\p{Ps}\p{Pi}]+/u, "").replace(/^\[ [!.] \] /, "").trim();

export function agentLabel(a, allPanes) {
  const pane = allPanes.find((p) => p.id === a.pane);
  const live = clean(pane?.title);
  if (live && live !== a.program?.name && live.length <= 28) return live;
  return a.program?.name ?? "Agent";
}

export function summaryText(list) {
  if (!list.length) return "The water is calm";
  const blocked = list.filter((a) => a.status === "blocked").length;
  const working = list.filter((a) => a.status === "working").length;
  const done = list.filter((a) => a.status === "done").length;
  if (blocked > 0) return `${blocked} ${blocked === 1 ? "creature needs" : "creatures need"} help · ${list.length} in the wave`;
  if (working > 0) return `${list.length} ${list.length === 1 ? "creature" : "creatures"} · ${working} on patrol`;
  if (done > 0) return `${list.length} ${list.length === 1 ? "creature" : "creatures"} · ${done} returned`;
  return `${list.length} ${list.length === 1 ? "creature" : "creatures"}, calm tide`;
}
