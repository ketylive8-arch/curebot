// כניסת בדיקה חד-פעמית: קישור שנפתח פעם אחת, 1 ₪, ביטול והחזר מלא. לקוחות רגילים לא מושפעים.
import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { spawn } from "node:child_process";
const ROOT = new URL("..", import.meta.url).pathname, B = "http://localhost:3985", dir = fs.mkdtempSync(path.join(os.tmpdir(), "once-"));
const srv = spawn(process.execPath, ["src/server.js"], { cwd: ROOT, stdio: "ignore", env: { PATH: process.env.PATH, HOME: process.env.HOME, DATA_DIR: dir, PORT: "3985", ADMIN_CODE: "admin-code-for-test", CARD_URL: "https://pay.grow.link/regular" } });
const call = async (m, u, c, b) => { const r = await fetch(B + u, { method: m, headers: { "Content-Type": "application/json", ...(c && { Cookie: c }) }, body: m === "GET" ? undefined : JSON.stringify(b || {}) }); const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch { /* html */ } return { s: r.status, t, j, c: (r.headers.get("set-cookie") || "").split(";")[0] }; };
let code = 1;
try {
  for (let i = 0; i < 40; i++) { try { await fetch(B + "/health"); break; } catch { await new Promise(r => setTimeout(r, 150)); } }
  const ad = (await call("POST", "/api/login", null, { code: "admin-code-for-test" })).c, health = (await call("GET", "/health")).j.total;
  assert.equal((await call("POST", "/api/tests")).s, 401, "only the manager creates a link");
  const old = (await call("POST", "/api/tests", ad)).j.link.split("/").pop(), key = (await call("POST", "/api/tests", ad)).j.link.split("/").pop();
  assert.equal((await call("POST", "/api/try", null, { key: old })).s, 404, "a new link replaces the unopened one");
  for (let i = 0; i < 2; i++) assert.equal((await call("GET", "/try/" + key)).s, 200, "a preview does not use the link up");
  const a = await call("POST", "/api/try", null, { key }); assert.equal(a.s, 200); const id = a.j.to.split("/")[3];
  assert.equal((await call("POST", "/api/try", null, { key })).s, 404, "opens once");
  assert.equal((await call("GET", "/api/me", a.c)).j.role, "tenant");
  assert.equal((await call("GET", "/api/tenants", a.c)).s, 401);
  assert.doesNotMatch((await call("GET", "/api/tenants/" + id, a.c)).t + (await call("GET", "/api/tenants", ad)).t, /"once"/);
  let b = (await call("GET", "/api/billing/" + id, a.c)).j; assert.equal(b.gross, 1); assert.equal(b.test, true); assert.match(b.cardUrl, /1e50d0563954/);
  assert.equal((await call("POST", `/api/billing/${id}/claim`, a.c, { via: "card" })).s, 200);
  assert.equal((await call("GET", "/api/billing/" + id, a.c)).j.billing.paid, false, "reporting is not paying");
  assert.equal((await call("POST", `/api/tenants/${id}/paid`, ad, { via: "card" })).s, 200);
  assert.equal((await call("POST", `/api/tenants/${id}/paid`, ad, { via: "card" })).s, 400, "one shekel once");
  b = (await call("GET", "/api/billing/" + id, a.c)).j; assert.equal(b.billing.state, "active"); assert.equal(b.billing.auto, false, "no monthly charge"); assert.equal(b.history[0].amount, 1);
  const c = (await call("POST", `/api/billing/${id}/cancel`, a.c)).j.refund; assert.equal(c.amount, 1); assert.equal(c.card, false, "no standing order to stop");
  assert.equal((await call("POST", `/api/tenants/${id}/refunded`, ad)).s, 200);
  assert.equal((await call("GET", "/api/billing/" + id, a.c)).j.history[0].type, "refund");
  assert.equal((await call("POST", `/api/tenants/${id}/disconnect`, a.c)).s, 400, "no whatsapp on a test account");
  assert.equal((await call("GET", "/health")).j.total, health, "not counted as a business");
  const s = await call("POST", "/api/signup", null, { business: "מספרה", name: "דנה", phone: "0530000001", email: "t@example.com", businessType: "מספרה", plan: "bot", terms: true });
  await call("POST", `/api/tenants/${s.j.tenant.id}/approve`, ad);
  b = (await call("GET", "/api/billing/" + s.j.tenant.id, s.c)).j; assert.equal(b.gross, 349); assert.equal(b.cardUrl, "https://pay.grow.link/regular"); assert.equal(b.test, false);
  for (const u of ["/", "/en", "/join?plan=bot", "/login"]) assert.doesNotMatch((await call("GET", u)).t, /1e50d0563954/, "customers never get the 1 shekel link");
  assert.equal((await call("DELETE", "/api/tenants/" + id, ad)).s, 200);
  console.log("onetime.test: ok"); code = 0;
} catch (e) { console.log(e.stack); } finally { srv.kill(); fs.rmSync(dir, { recursive: true, force: true }); }
process.exit(code);
