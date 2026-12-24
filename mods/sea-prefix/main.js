// Sea Prefix: tmux-style Ctrl+B prefix popup for Herdr.
// Press Ctrl+B (or run `sea-prefix.open`), then press a key or click an action
// to split panes, switch tabs, zoom, or create a new Sea Zone.

import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { props, openOverlay, closeOverlay, run, theme, nextCommand, checking } from "herdr";

const ACTIONS = [
  { key: "%", match: ["%", "5"], label: "Split right", group: "Pane", cmd: "pane.split", args: { direction: "right" } },
  { key: "\"", match: ["\"", "'"], label: "Split down", group: "Pane", cmd: "pane.split", args: { direction: "down" } },
  { key: "z", match: ["z"], label: "Toggle zoom", group: "Pane", cmd: "pane.zoom" },
  { key: "o", match: ["o"], label: "Next pane", group: "Pane", cmd: "pane.next" },
  { key: "x", match: ["x"], label: "Close pane", group: "Pane", cmd: "pane.close", danger: true },
  { key: "c", match: ["c"], label: "New tab", group: "Tab", cmd: "tab.new" },
  { key: "n", match: ["n"], label: "Next tab", group: "Tab", cmd: "tab.next" },
  { key: "p", match: ["p"], label: "Prev tab", group: "Tab", cmd: "tab.prev" },
  { key: "s", match: ["s"], label: "New Sea Zone", group: "Space", cmd: "space.new" },
  { key: "l", match: ["l"], label: "Switch layout", group: "Layout", cmd: "app.palette" },
];

export default class SeaPrefix extends View {
  init(_p, cx) {
    this.isPopup = Boolean(props()?.overlay);
    if (this.isPopup || checking()) return;
    // Background listener: opens the prefix popup when `sea-prefix.open` fires.
    cx.spawn(async () => {
      for (;;) {
        const cmd = await nextCommand();
        if (cmd === "sea-prefix.open") {
          openOverlay("sea-prefix", {
            anchor: "center",
            width: 360,
            backdrop: true,
          });
        }
      }
    });
  }

  trigger(action) {
    const overlayId = props()?.overlay;
    if (overlayId) closeOverlay(overlayId);
    run(action.cmd, action.args ?? {});
  }

  handleKey(e) {
    const key = e?.key ?? "";
    if (key === "Escape" || key === "escape" || key === "q") {
      const overlayId = props()?.overlay;
      if (overlayId) closeOverlay(overlayId);
      return;
    }
    const found = ACTIONS.find((a) => a.match.includes(key));
    if (found) this.trigger(found);
  }

  render() {
    if (!this.isPopup) return div();
    const t = theme();

    return v_flex()
      .id("sea-prefix-popup")
      .w_full()
      .p(12)
      .gap(10)
      .rounded(12)
      .bg(t.popover)
      .border_1()
      .border_color(t.accent)
      .on_key_down((e) => this.handleKey(e))
      .child(
        h_flex()
          .justify_between()
          .items_center()
          .pb(6)
          .border_b(1)
          .border_color(t.border)
          .child(
            h_flex()
              .gap(6)
              .items_center()
              .child(
                div()
                  .px(6)
                  .py(2)
                  .rounded(5)
                  .bg(t.selected)
                  .border_1()
                  .border_color(t.accent)
                  .text_size(11)
                  .font_bold()
                  .text_color(t.accent)
                  .child("Ctrl+B")
              )
              .child(div().text_size(13).font_bold().text_color(t.foreground).child("Sea Prefix"))
          )
          .child(div().text_size(11).text_color(t.dim).child("Esc to close"))
      )
      .child(
        v_flex()
          .gap(4)
          .children(
            ACTIONS.map((a) =>
              h_flex()
                .id(`prefix-${a.label.toLowerCase().replace(/\s+/g, "-")}`)
                .h(28)
                .px(8)
                .gap(10)
                .rounded(7)
                .items_center()
                .cursor_pointer()
                .hover((el) => el.bg(t.hover))
                .on_click(() => this.trigger(a))
                .child(
                  div()
                    .w(24)
                    .h(20)
                    .rounded(5)
                    .bg(t.canvas)
                    .border_1()
                    .border_color(a.danger ? t.blocked : t.border)
                    .flex()
                    .items_center()
                    .justify_center()
                    .text_size(11)
                    .font_bold()
                    .text_color(a.danger ? t.blocked : t.accent)
                    .child(a.key)
                )
                .child(div().flex_1().text_size(12).text_color(a.danger ? t.blocked : t.foreground).child(a.label))
                .child(div().text_size(10).text_color(t.dim).child(a.group))
            )
          )
      );
  }
}
