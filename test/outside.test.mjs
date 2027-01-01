// ניסיונות פריצה מבחוץ לכסף, מול שרת אמיתי וחברות תשלום מדומות: בלי כניסה, מחשבון של לקוח אחר, עם עוגייה מזויפת, הודעות מזויפות וסכום מזויף.
// הכלל: שום ניסיון כזה לא מגיע לחברת התשלומים ולא משנה מנוי.
import http from "node:http"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { spawn } from "node:child_process";
const log = []; let seq = 500;
const bank = http.createServer(async (req, res) => {
  const buf = []; for await (const c of req) buf.push(c);
  const b = JSON.parse(Buffer.concat(buf).toString() || "{}"); log.push({ u: req.url, b });
  const d = req.url.includes("customers/create") ? { CustomerID: ++seq } : req.url.includes("beginredirect") ? { RedirectURL: `http://127.0.0.1:${bank.address().port}/pay` } : req.url.includes("payments/list") ? { Payments: [] } : req.url.includes("getdetails") ? { Company: {} } : {};
  res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify({ Status: 0, Data: d }));
});
await new Promise(r => bank.listen(0, "127.0.0.1", r));
const PORT = process.env.OUT_PORT || "3993", W = `http://127.0.0.1:${PORT}`, dir = fs.mkdtempSync(path.join(os.tmpdir(), "out-"));
const srv = spawn(process.execPath, ["src/server.js"], { stdio: "ignore", env: { PATH: process.env.PATH, HOME: process.env.HOME, DATA_DIR: dir, PORT, ADMIN_CODE: "admin-code-for-test", OWNER_NUMBER: "972541234567", PUBLIC_URL: W, SUMIT_API: `http://127.0.0.1:${bank.address().port}`, SUMIT_COMPANY_ID: "123456", SUMIT_API_KEY: "key-for-test-1234", SUMIT_ENV: "live" } });
let bad = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) bad++; };
const call = async (m, u, { c, b, type = "application/json", raw } = {}) => { const r = await fetch(W + u, { method: m, redirect: "manual", headers: { ...(type && { "Content-Type": type }), ...(c && { Cookie: c }) }, body: m === "GET" ? undefined : raw ?? JSON.stringify(b || {}) }); const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch { /* html */ } return { s: r.status, j, t, c: (r.headers.get("set-cookie") || "").split(";")[0] }; };
const money = () => log.filter(x => !/getdetails|payments\/list/.test(x.u));
try {
  for (let i = 0; i < 60; i++) { try { await fetch(W + "/health"); break; } catch { await new Promise(r => setTimeout(r, 150)); } }
  const su = (n, p) => call("POST", "/api/signup", { b: { business: n, name: n, phone: p, email: "t@example.com", businessType: "מספרה", plan: "bot", terms: true } });
  const a = await su("AAA", "0530000001"), v = await su("BBB", "0530000002"), A = a.j.tenant.id, V = v.j.tenant.id;
  const ad = await call("POST", "/api/login", { b: { code: "admin-code-for-test" } });
  for (const id of [A, V]) await call("POST", `/api/tenants/${id}/approve`, { c: ad.c });
  const file = path.join(dir, "tenants.json"), bill = () => JSON.stringify(JSON.parse(fs.readFileSync(file, "utf8")).find(t => t.id === V).billing), was = bill();
  ok(was && was !== "{}", "victim has a plan to attack");

  const doors = [["POST", `/api/billing/${V}/pay`, { via: "card" }], ["POST", `/api/billing/${V}/cancel`], ["POST", `/api/billing/${V}/method`, { method: "card" }], ["POST", `/api/billing/${V}/claim`, { via: "card" }], ["GET", `/api/billing/${V}`], ["POST", `/api/tenants/${V}/leave`, { confirm: "מחיקה" }],
    ["POST", `/api/tenants/${V}/paid`, { via: "card" }], ["POST", `/api/tenants/${V}/refunded`], ["POST", `/api/tenants/${V}/card-failed`], ["POST", `/api/tenants/${V}/todo-done`], ["POST", `/api/tenants/${V}/invoice`, { row: "1", invoice: "https://x.example" }], ["DELETE", `/api/tenants/${V}`], ["POST", "/api/tests"], ["GET", "/api/grow"]];
  const b64 = (x) => Buffer.from(JSON.stringify(x)).toString("base64url"), sig = a.c.split(".").pop();
  const who = { "no login": "", "another customer": a.c, "invented cookie": `cb_s=${b64({ role: "admin", v: 0, exp: 9e15 })}.${"a".repeat(43)}`, "own signature on changed identity": `cb_s=${b64({ role: "tenant", t: V, exp: 9e15 })}.${sig}` };
  for (const [n, c] of Object.entries(who)) { const open = []; for (const [m, u, b] of doors) if ((await call(m, u, { c, b })).s !== 401) open.push(u); ok(!open.length, `${n}: every money door is closed${open.length ? " " + open : ""}`); }
  ok((await call("POST", `/api/tenants/${A}/paid`, { c: a.c, b: { via: "card" } })).s === 401, "a customer cannot mark himself as paid");
  // אתר זר ששולח טופס מהדפדפן של לקוח מחובר
  for (const type of ["application/x-www-form-urlencoded", "text/plain", "multipart/form-data; boundary=x"]) ok((await call("POST", `/api/billing/${V}/cancel`, { c: v.c, type, raw: "a=1" })).s === 415, `form from another site refused (${type.split(";")[0]})`);
  // הודעות תשלום מזויפות
  const fake = { event_type: "PAYMENT.SALE.COMPLETED", directDebitId: "1", asmachta: "1", paymentSum: 349, resource: { id: "I-AAAAAAAAAA" } };
  for (const u of ["/paypal/hook/" + "0".repeat(48), "/grow/hook/" + "0".repeat(48), "/paypal/hook/x", "/grow/paid/" + "0".repeat(40), "/grow/paid/__proto__", "/grow/invoice/" + "0".repeat(40)]) ok((await call("POST", u, { b: fake })).s === 404, `forged notice refused: ${u.slice(0, 15)}`);
  const key = JSON.parse(fs.readFileSync(path.join(dir, "grow.json"), "utf8")).hook;
  for (const u of ["/paypal/hook/", "/grow/hook/"]) await call("POST", u + key, { b: fake });
  ok((await call("POST", "/api/try", { b: { key: "0".repeat(48) } })).s === 404, "guessed test link refused");
  const seen = (await Promise.all([call("GET", "/api/me", { c: a.c }), call("GET", "/api/tenants/" + A, { c: a.c }), call("GET", "/api/billing/" + A, { c: a.c }), call("GET", "/", { c: a.c })])).map(x => x.t).join("");
  ok(!seen.includes(key) && !seen.includes("key-for-test-1234"), "the secret address and the provider key never reach a browser");
  await new Promise(r => setTimeout(r, 600));
  ok(!money().length, "none of it reached the payment company"); ok(bill() === was, "the victim's plan did not change at all");
  // ביקורת: הלקוח עצמו כן יכול, והסכום שלו לא נחשב. גם המנהלת לא פותחת תשלום בשם לקוח
  ok((await call("POST", `/api/billing/${V}/pay`, { c: ad.c, b: { via: "card" } })).s === 403 && !money().length, "not even the manager opens a payment for a customer");
  const mine = await call("POST", `/api/billing/${V}/pay`, { c: v.c, b: { via: "card", sum: 1, price: 1, amount: -5, UnitPrice: 1 } }), sent = money().find(x => /beginredirect/.test(x.u));
  ok(mine.s === 200 && mine.j.url && sent?.b.Items[0].UnitPrice === 349, "the customer himself can, and the price is the server's"); ok(!JSON.parse(bill()).paidUntil, "opening the page is not paying");
  let n = 0; for (let i = 0; i < 9; i++) if ((await call("POST", `/api/billing/${V}/pay`, { c: v.c, b: { via: "card" } })).s === 200) n++;
  ok(money().filter(x => /beginredirect/.test(x.u)).length === 1, "pressing again and again opens one page only");
} catch (e) { bad++; console.log("FAIL", e.stack); } finally { srv.kill(); bank.close(); fs.rmSync(dir, { recursive: true, force: true }); }
console.log(bad ? `${bad} FAIL` : "outside.test: ok"); process.exit(bad ? 1 : 0);
