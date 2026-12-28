// גיבוי במייל, הודעה בסוף התקופה, קישור הביטול, ומחיקת חשבון על ידי הלקוח.
import http from "node:http"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { spawn } from "node:child_process";
const box = []; let down = false;
const post = http.createServer(async (req, res) => { const c = []; for await (const x of req) c.push(x); box.push({ auth: req.headers.authorization, ...JSON.parse(Buffer.concat(c)) }); res.statusCode = down ? 500 : 200; res.end('{"id":"1"}'); });
await new Promise(r => post.listen(0, "127.0.0.1", r));
let bad = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) bad++; }, wait = (n) => new Promise(r => setTimeout(r, n));
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "mail-"));
const B = await import("../src/billing.js"), D = 86400000, noon = Date.UTC(2027, 0, 10, 10);
const T = (x = {}) => ({ name: "מספרה", approved: true, contact: { name: "דנה" }, billing: { since: noon - 7 * D - 3600000, used: 0, paidUntil: 0, ...x } });
ok(B.endedDue(T(), noon) && /ימי הניסיון/.test(B.endedText(T())) && /הפסקתי לענות/.test(B.endedText(T())), "trial over: told");
ok(B.endedDue(T({ paidUntil: noon - 3600000, via: "bit" }), noon) && /החודש ששולם/.test(B.endedText(T({ paidUntil: 1 }))), "paid month over: told");
ok(!B.endedDue(T({ ended: noon - 3600000 }), noon) && !B.endedDue(T({ since: noon - 20 * D }), noon) && !B.endedDue(T({ canceled: { at: 1 } }), noon) && !B.endedDue(T({ claimedAt: 1 }), noon) && !B.endedDue(T({ since: noon - D }), noon) && !B.endedDue(T({ again: true }), noon), "once, and not to old, canceled, reported or running accounts");
ok(!B.endedDue(T(), Date.UTC(2027, 0, 10, 0)), "not at night");
ok(!B.endedDue(T({ paidUntil: noon + D, via: "card", periodStart: noon - 29 * D }), noon) && !B.endedDue(T({ paidUntil: noon - 3600000, via: "card", periodStart: 1 }), noon), "card that renews: not told");

const run = async (port, env, fn) => {
  const W = "http://127.0.0.1:" + port, dir = fs.mkdtempSync(path.join(os.tmpdir(), "mail2-"));
  const srv = spawn(process.execPath, ["src/server.js"], { stdio: "ignore", env: { PATH: process.env.PATH, HOME: process.env.HOME, DATA_DIR: dir, PORT: port, ADMIN_CODE: "testcode123", OWNER_NUMBER: "972543032349", ...env } });
  const q = async (m, u, ck, body) => { const r = await fetch(W + u, { method: m, redirect: "manual", headers: { "Content-Type": "application/json", ...(ck && { cookie: ck }) }, body: m === "GET" ? undefined : JSON.stringify(body || {}) }); const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch { /* html */ } return { s: r.status, j, t, l: r.headers.get("location"), c: r.headers.get("set-cookie")?.split(";")[0] }; };
  try { for (let i = 0; i < 60; i++) { try { await fetch(W + "/health"); break; } catch { await wait(150); } } await fn(q); } catch (e) { console.log(e.stack); bad++; } finally { srv.kill("SIGKILL"); }
};
const join = async (q, phone, email = "dana@example.com") => { const s = await q("POST", "/api/signup", "", { business: "מספרה", name: "דנה", phone, email, businessType: "מספרה", plan: "bot", terms: true }); return { c: s.c, id: s.j.tenant.id }; };
await run("3983", { MAIL_API: `http://127.0.0.1:${post.address().port}`, RESEND_API_KEY: "re_test_key", MAIL_FROM: "SMI Bot <hello@example.org>" }, async (q) => {
  const ad = (await q("POST", "/api/login", "", { code: "testcode123" })).c, x = await join(q, "0530000001"), y = await join(q, "0530000002", "ron@example.com");
  await q("POST", `/api/tenants/${x.id}/approve`, ad); await wait(300);
  ok(box.some(m => m.to[0] === "dana@example.com" && /אושר/.test(m.subject) && m.auth === "Bearer re_test_key" && m.reply_to), "approval also by mail");
  box.length = 0; const c = await q("POST", "/api/code", "", { phone: "0530000001" }), code = box[0]?.text.match(/\d{6}/)?.[0];
  ok(c.s === 200 && c.j.via === "mail" && box[0].to[0] === "dana@example.com" && !c.t.includes("dana@"), "no WhatsApp: code goes to the registered mail, address not shown");
  ok((await q("POST", "/api/login", "", { phone: "0530000002", code })).s === 401 && (await q("POST", "/api/login", "", { phone: "0530000001", code })).s === 200, "code opens only its own account");
  ok((await q("POST", "/api/code", "", { phone: "0530000001", via: "mail" })).s === 429, "still limited");
  ok((await q("POST", "/api/code", "", { phone: "0530000009", via: "mail" })).s === 404, "unknown number gets nothing");
  box.length = 0; ok((await q("POST", "/api/code", "", { phone: "0543032349", via: "mail" })).s === 503 && !box.length, "manager code never goes by mail");
  down = true; ok((await q("POST", "/api/code", "", { phone: "0530000002" })).s === 502, "mail down: honest error"); down = false;
  box.length = 0; await q("PATCH", "/api/tenants/" + x.id, x.c, { contact: { name: "דנה", email: "new@example.com" }, ownerNumber: "0530000001" }); await wait(300);
  ok(box.some(m => m.to[0] === "dana@example.com" && /הוחלף/.test(m.subject)) && !box.some(m => m.to[0] === "new@example.com"), "mail changed: the old address is told");
  ok((await q("GET", "/cancel", x.c)).l === `/#/c/${x.id}/pay` && (await q("GET", "/cancel")).l === "/login#/cancel", "cancel link");
  ok((await q("GET", "/")).t.includes('href="/cancel"') && (await q("GET", "/en")).t.includes('href="/cancel"') && (await q("GET", "/privacy")).t.includes("Resend"), "link on the home page, mail service in the privacy policy");
  const L = `/api/tenants/${x.id}/leave`, yes = { confirm: "מחיקה" };
  ok((await q("POST", L, "", yes)).s === 401 && (await q("POST", L, y.c, yes)).s === 401 && (await q("POST", L, ad, yes)).s === 403, "only the owner deletes here");
  ok((await q("POST", L, x.c, {})).s === 400, "needs the word");
  await q("POST", `/api/tenants/${x.id}/paid`, ad, { via: "bit" }); ok((await q("POST", L, x.c, yes)).s === 409, "active subscription: cancel first");
  box.length = 0; await q("POST", `/api/billing/${x.id}/cancel`, x.c); await wait(300); ok(box.some(m => /בוטל/.test(m.subject) && /יוחזרו/.test(m.text)), "cancellation also by mail");
  ok((await q("POST", L, x.c, yes)).s === 409, "refund still open: not yet"); await q("POST", `/api/tenants/${x.id}/refunded`, ad);
  box.length = 0; const g = await q("POST", L, x.c, yes); await wait(300);
  ok(g.s === 200 && (await q("GET", "/api/me", x.c)).s === 401 && (await q("GET", "/api/tenants/" + y.id, y.c)).s === 200 && !(await q("GET", "/api/tenants", ad)).t.includes(x.id), "account gone, others untouched");
  ok(box.some(m => m.to[0] === "new@example.com" && /נמחק/.test(m.subject)), "deletion confirmed");
});
box.length = 0;
await run("3982", {}, async (q) => {
  const x = await join(q, "0530000001"); ok((await q("POST", "/api/code", "", { phone: "0530000001", via: "mail" })).s === 503 && !box.length && !(await q("GET", "/privacy")).t.includes("Resend"), "mail off: as before");
  ok((await q("POST", `/api/tenants/${x.id}/leave`, x.c, { confirm: "מחיקה" })).s < 500, "leaving before approval does not crash");
});
console.log(bad + " FAIL"); process.exit(bad ? 1 : 0);
