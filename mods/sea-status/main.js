import { View, div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { spaces, agents, theme, run, window, keys, setBadge, checking, exec, layoutOptions } from "herdr";
import { PROVIDERS } from "./usage.js";

// Agent counts by status, most urgent first, in aquascape wording.
const QUEST = [
  ["blocked", "needs help"],
  ["done", "returned"],
  ["working", "on patrol"],
  ["idle", "drifting"],
];

const WAITING_STATUS = "blocked";

const USAGE_PERIOD = 5 * 60 * 1000;
const USAGE_CHECK_PERIOD = 60 * 1000;
const USAGE_WARN = 60;
const USAGE_CRITICAL = 85;

const usageColor = (t, percent) => (percent >= USAGE_CRITICAL ? t.ansi1 : percent >= USAGE_WARN ? t.ansi3 : t.muted);

export default class WorkspaceStatus extends View {
  init(_props, cx) {
    this.usage = {};
    this.usageErrors = {};
    this.usageReadAt = 0;
    cx.timer.every(USAGE_CHECK_PERIOD, (cx) => this.refreshUsage(cx));
  }

  // Called on every render and by the timer, so it also catches up when the
  // option is switched on or the window comes back.
  refreshUsage(cx) {
    if (checking() || layoutOptions().usage !== true || !window()?.visible) return;
    if (Date.now() - this.usageReadAt < USAGE_PERIOD) return;
    this.usageReadAt = Date.now();
    for (const provider of PROVIDERS) cx.spawn(async (cx) => {
      this.usage[provider.name] = await this.readUsage(provider);
      cx.notify();
    });
  }

  // Null hides the provider: its CLI is missing, signed out or has no subscription.
  async readUsage({ name, command, args, parse }) {
    try {
      const { code, stdout, stderr } = await exec(command, args);
      if (code !== 0) throw new Error(stderr.trim() || `${command} exited with ${code}`);
      const limits = parse(stdout);
      this.usageErrors[name] = null;
      return limits.session || limits.week ? limits : null;
    } catch (e) {
      const message = String(e?.message ?? e);
      // Once per cause: a CLI that isn't installed would log on every read.
      if (this.usageErrors[name] !== message) console.error(`${name} usage: ${message}`);
      this.usageErrors[name] = message;
      return null;
    }
  }

  usageItem({ name, icon }, { session, week }, t) {
    const about = (label, limit) => limit && `${label} ${limit.percent}% used${limit.resets ? `, resets ${limit.resets}` : ""}`;
    const percent = (limit, prefix) => div().text_color(usageColor(t, limit.percent)).child(`${prefix}${limit.percent}%`);
    return h_flex().id(`usage-${name}`).flex_none().gap(6).items_center()
      .tooltip(`${name}: ${[about("5h", session), about("week", week)].filter(Boolean).join(" · ")}`)
      .child(svg(icon).size(16).text_color(t.muted))
      .when(Boolean(session), el => el.child(percent(session, "")))
      .when(Boolean(week), el => el.child(percent(week, "7d ")));
  }

  // The palette key as actually bound, not a hardcoded one; without a
  // binding the hint stays useful ("commands") instead of lying.
  hint(t) {
    const mac = window()?.platform === "macos";
    const mod = { cmd: mac ? "⌘" : "Ctrl+", ctrl: mac ? "⌃" : "Ctrl+", shift: mac ? "⇧" : "Shift+", alt: mac ? "⌥" : "Alt+", option: mac ? "⌥" : "Alt+" };
    const b = keys().find((k) => k.section === "global" && k.action === "app.palette");
    const parts = b && b.keys.endsWith("--") ? [...b.keys.slice(0, -2).split("-"), "-"] : b?.keys.split("-");
    const key = parts && parts.map((p) => mod[p.toLowerCase()] ?? p.toUpperCase()).join("");
    return key ? `${key}  commands` : "commands";
  }

  showWaitingOnDock(waiting) {
    if (checking()) return;
    const badge = waiting > 0 ? String(waiting) : null;
    if (badge === this.badge) return;
    this.badge = badge;
    setBadge(badge);
  }

  async close() {
    if (this.badge) setBadge(null);
  }

  render(cx) {
    const t = theme();
    this.refreshUsage(cx);
    const space = spaces().find(s => s.active);
    const list = agents();
    this.showWaitingOnDock(list.filter(a => a.status === WAITING_STATUS).length);
    const label = (icon, text) => h_flex().gap(6).items_center().child(svg(`mods/workspace-chrome/${icon}.svg`).size(16)).child(text);
    return h_flex().size_full().px(14).gap(16).items_center().bg(t.chrome).border_t(1).border_color(t.border).text_size(14).text_color(t.muted)
      .child(label(space?.machine ? "server" : "monitor", space?.machine ?? "This computer"))
      .when(Boolean(space?.branch), el => el.child(label("branch", space.branch)))
      .children(QUEST.map(([status, words]) => [status, words, list.filter(a => a.status === status).length])
        .filter(([, , count]) => count > 0)
        .map(([status, words, count]) => h_flex().gap(6).items_center()
          .child(div().size(6).rounded(3).bg(t[status] ?? t.dim))
          .text_color(status === "blocked" ? t.blocked : t.muted)
          .child(`${count} ${words}`)))
      .when(list.length === 0, el => el.child("The water is calm"))
      .child(div().flex_1())
      .when(layoutOptions().usage === true, el => el.children(PROVIDERS.filter(p => this.usage[p.name]).map(p => this.usageItem(p, this.usage[p.name], t))))
      .child(div().id("palette").text_color(t.dim).on_click(() => run("app.palette")).child(this.hint(t)));
  }
}
