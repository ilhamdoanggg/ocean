// Subscription limits, asked of each provider's own CLI: it signs in with its own
// login, so no token is read here. Every reader returns { session, week }, each
// { percent used, resets } or null when the plan has no such limit.

const SESSION_MINUTES = 300;
const WEEK_MINUTES = 10080;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// The app server answers only while its input stays open, and exec has no stdin.
const CODEX_SCRIPT = `{ printf '%s\\n' \
  '{"id":1,"method":"initialize","params":{"clientInfo":{"name":"herdr-usage","version":"1"}}}' \
  '{"method":"initialized"}' \
  '{"id":2,"method":"account/rateLimits/read"}'; sleep 8; } | codex app-server`;

/** "Dec 22 at 1:40am", as Claude Code writes it. */
export function formatReset(date) {
  const hour = date.getHours();
  const minutes = date.getMinutes() ? `:${String(date.getMinutes()).padStart(2, "0")}` : "";
  return `${MONTHS[date.getMonth()]} ${date.getDate()} at ${hour % 12 || 12}${minutes}${hour < 12 ? "am" : "pm"}`;
}

export function parseClaude(stdout) {
  const text = JSON.parse(stdout).result ?? "";
  const limit = (label) => {
    const line = text.split("\n").find((l) => l.startsWith(label));
    const percent = line?.match(/: (\d+)% used/)?.[1];
    if (percent === undefined) return null;
    return { percent: Number(percent), resets: line.match(/resets ([^(]+)/)?.[1].trim() ?? null };
  };
  return { session: limit("Current session"), week: limit("Current week (all models)") };
}

export function parseCodex(stdout) {
  const reply = stdout.split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l)).find((m) => m.id === 2);
  if (!reply) throw new Error("codex app-server did not answer account/rateLimits/read");
  if (reply.error) throw new Error(reply.error.message);
  const { primary, secondary } = reply.result.rateLimits;
  const limit = (minutes) => {
    const found = [primary, secondary].find((l) => l?.windowDurationMins === minutes);
    if (!found) return null;
    return { percent: Math.round(found.usedPercent), resets: found.resetsAt ? formatReset(new Date(found.resetsAt * 1000)) : null };
  };
  return { session: limit(SESSION_MINUTES), week: limit(WEEK_MINUTES) };
}

export function parseGemini(stdout) {
  const buckets = (JSON.parse(stdout).command?.data?.groups ?? []).flatMap((g) => g.buckets);
  const limit = (id) => {
    const found = buckets.find((b) => b.id === id);
    if (!found) return null;
    return { percent: Math.round((1 - found.remaining_fraction) * 100), resets: found.reset_time ? formatReset(new Date(found.reset_time)) : null };
  };
  return { session: limit("gemini-5h"), week: limit("gemini-weekly") };
}

export const PROVIDERS = [
  // Safe mode keeps the person's hooks and plugins from running on every read.
  { name: "Claude", icon: "icons/claude.svg", parse: parseClaude, command: "claude", args: ["-p", "/usage", "--safe-mode", "--no-session-persistence", "--output-format", "json"] },
  { name: "Codex", icon: "mods/sea-status/codex.svg", parse: parseCodex, command: "sh", args: ["-c", CODEX_SCRIPT] },
  // Antigravity's CLI: the gemini CLI doesn't report a subscription's limits.
  { name: "Gemini", icon: "icons/gemini.svg", parse: parseGemini, command: "agy", args: ["usage", "--json"] },
];
