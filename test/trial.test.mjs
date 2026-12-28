// ימי הניסיון מתחילים בחיבור הראשון, והכתובות שאנשים מגיעים אליהן עובדות גם בלשונית חדשה.
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { spawn } from "node:child_process";
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "trial-"));
const T = await import("../src/tenants.js"), { billingState, reminderDue, blockReason } = await import("../src/billing.js");
let fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fail++; };
const D = 86400000, now = Date.UTC(2026, 11, 27, 10), id = T.createTenant({ name: "עסק", ownerNumber: "0501234500" }).tenant.id, t = T.getTenant(id);
T.startBilling(id);
ok(billingState(t, now).state === "ready" && billingState(t, now + 40 * D).open && !blockReason(t, now + 40 * D), "approved, not linked: the days are not counted");
ok(!reminderDue(t, now + 40 * D) && !T.usageDue(now).length, "no reminders before linking");
T.startTrial(id, now);
ok(billingState(t, now).state === "trial" && billingState(t, now).until === now + 7 * D, "linking starts 7 days");
T.startTrial(id, now + 5 * D);
ok(billingState(t, now).until === now + 7 * D, "linking again does not restart the days");
t.billing.used = 3; T.holdTrial(id); ok(t.billing.since === now, "a trial in use is never reset");
t.billing.used = 0; T.holdTrial(id); ok(t.billing.since === 0, "approved under the old rule and never linked: waits for linking");
T.markPaid(id, "bit", now); T.startTrial(id, now + D); ok(!t.billing.since && billingState(t, now + D).state === "active", "paying before linking gives a paid month");
{
  const mk = (n) => { const x = T.createTenant({ name: "עסק", ownerNumber: n }).tenant.id; T.startBilling(x, now); return x; };
  const a = mk("0501234511"); T.startTrial(a, now, "972501234512"); T.removeTenant(a);
  const st = (x) => billingState(T.getTenant(x), now).state;
  ok(st(mk("972501234511")) === "trial_over", "signing up again with the same number: no second trial");
  const c = mk("0501234513"); T.startTrial(c, now, "972501234512"); ok(st(c) === "trial_over", "another number, same WhatsApp: no second trial");
  T.holdTrial(c); ok(st(c) === "trial_over", "a restart does not give the days back");
  ok(!!T.markPaid(c, "bit", now) && st(c) === "active", "paying turns it on");
  const d = mk("0501234514"); T.startTrial(d, now); ok(st(d) === "trial", "a new number still gets its trial");
  ok(!/50123451/.test(fs.readFileSync(path.join(process.env.DATA_DIR, "trials.json"), "utf8")), "numbers are not stored");
}
const port = "39" + (10 + process.pid % 80), srv = spawn(process.execPath, ["src/server.js"], { stdio: "ignore", env: { PATH: process.env.PATH, HOME: process.env.HOME, DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), "trial-")), PORT: port, ADMIN_CODE: "testcode123" } });
try {
  const B = "http://localhost:" + port, get = (u, h = { accept: "text/html,*/*" }) => fetch(B + u, { headers: h, redirect: "manual" });
  for (let i = 0; i < 40; i++) { try { await get("/health"); break; } catch { await new Promise(r => setTimeout(r, 200)); } }
  const to = async (u) => (await get(u)).headers.get("location");
  ok(await to("/app?next=/onboarding&utm_source=fb") === "/join?utm_source=fb&plan=bot", "old sign-up link leads to the form and keeps the campaign");
  ok(await to("/onboarding") === "/join?plan=bot" && await to("/app") === "/login" && await to("/app?next=https://evil.example") === "/login", "/onboarding and /app never leave the site");
  for (const u of ["/", "/en", "/terms", "/privacy", "/join?plan=bot", "/login"]) ok((await get(u)).status === 200, u + " opens");
  const links = new Set(); for (const u of ["/", "/en", "/terms", "/privacy"]) for (const m of (await (await get(u)).text()).matchAll(/href="(\/[^"]*)"/g)) links.add(m[1].replace(/&amp;/g, "&"));
  const bad = []; for (const u of links) if (u === "/cancel" ? !/^\/login/.test(await to(u) || "") : (await get(u)).status !== 200) bad.push(u); // ביטול: מי שלא מחובר עובר לכניסה
  ok(links.size > 6 && !bad.length, "every link on the public pages opens " + bad);
  const miss = await get("/no-such"), api = await get("/api/no-such");
  ok(miss.status === 404 && /text\/html/.test(miss.headers.get("content-type")) && /json/.test(api.headers.get("content-type")), "a wrong address shows a page, the API still answers JSON");
} finally { srv.kill(); }
console.log(fail + " FAIL"); process.exit(fail ? 1 : 0);
