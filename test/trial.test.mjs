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
{ // תשלום באמצע הניסיון: הימים שנשארו לא הולכים לאיבוד
  const { refundOf } = await import("../src/billing.js"); let n = 0;
  const mk = (link = true) => { const x = T.createTenant({ name: "עסק", ownerNumber: "05099000" + String(10 + n++) }).tenant.id; T.startBilling(x, now); if (link) T.startTrial(x, now); return x; };
  const B = (x) => T.getTenant(x).billing, R = (x, at) => refundOf(T.getTenant(x), at);
  const p = mk(); T.markPaid(p, "bit", now + 2 * D);
  ok(B(p).paidUntil === now + 37 * D && R(p, now + 3 * D).amount === 349 && R(p, now + 7 * D).days === 30 && R(p, now + 9 * D).days === 28, "Bit on day 2: 5 free days, then 30 paid, refund never above the payment");
  T.markPaid(p, "bit", now + 3 * D); ok(B(p).paidUntil === now + 67 * D && R(p, now + 4 * D).amount === 698, "a second payment adds 30 days, both refundable");
  const q = mk(false); T.markPaid(q, "paypal", now); ok(B(q).paidUntil === now + 37 * D, "paid before linking: all free days kept");
  const o = mk(); T.markPaid(o, "bit", now + 8 * D); ok(B(o).paidUntil === now + 38 * D && !B(o).freeUntil, "after the trial: exactly 30 days");
  const z = mk(); T.cancelBilling(z, now + D); T.markPaid(z, "bit", now + 2 * D); ok(B(z).paidUntil === now + 32 * D, "canceled the trial: exactly 30 days");
  const c = mk(); T.markPaid(c, "card", now + 2 * D); const s = now + 2 * D, full = Math.round((B(c).paidUntil - s) / D);
  ok(R(c, s + 3 * D).amount === 349 && R(c, s + 10 * D).days === full - 5, "card: canceling inside the free days returns everything, later the free days count");
  T.renewCards(B(c).paidUntil); const s2 = B(c).periodStart, f2 = Math.round((B(c).paidUntil - s2) / D); ok(B(c).months === 2 && R(c, s2 + 10 * D).days === f2 - 5, "card: free days still count after a renewal");
  const end = B(c).paidUntil, before = R(c, s2 + 10 * D).amount; T.setMethod(c, "bit", s2 + 10 * D); ok(B(c).paidUntil === end + 5 * D && R(c, s2 + 10 * D).amount === before, "card removed: free days are added at the end, same refund");
  const w = mk(); T.markPaid(w, "bit", s); T.markPaid(w, "card", s + D); ok(B(w).todo.refund === 349 && B(w).free === 4 * D, "Bit to card inside the trial: Bit returned, free days kept");
  const u = mk(); T.markPaid(u, "card", s); T.cardFailed(u, s + 20 * D); ok(T.cancelBilling(u, s + 20 * D).amount === 0, "an unpaid month is never refunded");
  const v = mk(); T.markPaid(v, "card", s); T.cancelBilling(v, s + D); T.markPaid(v, "bit", s + 2 * D); ok(B(v).paidUntil === s + 32 * D && !B(v).free, "after cancel and full refund: exactly 30 days");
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
