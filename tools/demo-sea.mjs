// A pretend agent for previewing Ocean Wave without a real LLM agent:
// reports status to Herdr with OSC 7501 and walks through states, then waits.
//   node tools/demo-sea.mjs <app> <state:seconds> [<state:seconds> ...] [--squad <app>:<state>:<s>...]
//   node tools/demo-sea.mjs claude working:8 done
//   node tools/demo-sea.mjs claude working:30 done --squad codex:working:10:done --squad gemini:working:6:blocked
//
// app: claude, codex, pi, gemini, agy, or any name.
// Last step of `exit` ends the helper instead of waiting.

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const squads = [];
const rest = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--squad") squads.push(args[++i]);
  else rest.push(args[i]);
}

const [app = "claude", ...steps] = rest;
const plan = (steps.length ? steps : ["working:8", "done"]).map((s) => {
  const [state, secs] = s.split(":");
  return { state, secs: Number(secs) || 0 };
});

const report = (state) => process.stdout.write(`\x1b]7501;state=${state}:app=${app}\x1b\\`);
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));

function hcPath() {
  if (process.env.HC) return process.env.HC;
  const win = process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, "Programs", "herdr-core", "hc.exe");
  return win && existsSync(win) ? win : "hc";
}

console.log(`demo sea (${app}): ${plan.map((p) => p.state + (p.secs ? ` ${p.secs}s` : "")).join(" -> ")}`);
report(plan[0].state);

for (const spec of squads) {
  const [sApp, ...parts] = spec.split(":");
  const sSteps = [];
  for (let i = 0; i < parts.length; i += 2) sSteps.push(parts[i + 1] ? `${parts[i]}:${parts[i + 1]}` : parts[i]);
  const me = fileURLToPath(import.meta.url);
  const r = spawnSync(hcPath(), ["run", "--bg", "--no-notify", "--", process.execPath, me, sApp, ...sSteps], { encoding: "utf8" });
  let addr = "";
  try { addr = JSON.parse(r.stdout).address ?? ""; } catch {}
  console.log(addr ? `  recruited ${sApp} -> ${addr}` : `  could not recruit ${sApp}: ${(r.stderr || String(r.error ?? "")).trim()}`);
}

for (const [i, p] of plan.entries()) {
  if (p.state === "exit") process.exit(0);
  report(p.state);
  console.log(`  ${new Date().toLocaleTimeString()}  ${p.state}`);
  if (i < plan.length - 1) await sleep(p.secs);
}

process.on("SIGINT", () => { report("clear"); process.exit(0); });
setInterval(() => {}, 1 << 30);
