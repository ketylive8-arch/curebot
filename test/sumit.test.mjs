// השרת האמיתי מול SUMIT מדומה: תשלום, חידוש, חיוב שנכשל, ביטול והחזר, וכל המקרים שבהם כסף עלול ללכת לאיבוד.
import http from "node:http"; import crypto from "node:crypto"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { spawn } from "node:child_process";
let bad = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) bad++; };
const DAY = 864e5, dir = fs.mkdtempSync(path.join(os.tmpdir(), "smi-")), file = path.join(dir, "tenants.json");
process.env.DATA_DIR = dir;
const { addMonth } = await import("../src/subscriptions.js");
const iso = (x) => new Date(x).toISOString();
ok(iso(addMonth(Date.UTC(2027, 0, 31))).startsWith("2027-02-28") && iso(addMonth(Date.UTC(2026, 11, 23))).startsWith("2027-01-23"), "next charge date, including short months");

const calls = [], pays = [], recs = []; let n = 100; const mode = {};
const sumit = http.createServer((q, r) => { let s = ""; q.on("data", d => s += d); q.on("end", () => {
  const b = JSON.parse(s), p = q.url, cust = b.Customer?.ExternalIdentifier; calls.push({ p, b });
  const out = (Data) => { r.writeHead(200, { "content-type": "application/json" }); r.end(JSON.stringify({ Status: 0, UserErrorMessage: null, Data })); };
  if (mode[p] === "down") { r.writeHead(500); return r.end("x"); }
  if (mode[p] === "reject") { r.writeHead(200); return r.end(JSON.stringify({ Status: 1, UserErrorMessage: "no" })); }
  if (p.includes("beginredirect")) return out({ RedirectURL: "https://pay.sumit.co.il/" + b.ExternalIdentifier });
  if (p.includes("payments/get")) return out({ Payment: pays.find(x => x.ID === b.PaymentID) || null });
  if (p.includes("payments/list")) return out({ Payments: pays, HasNextPage: false });
  if (p.includes("payments/charge")) return out({ Payment: { ID: ++n, ValidPayment: true, Amount: b.Items[0].UnitPrice } });
  if (p.includes("listforcustomer")) return out({ RecurringItems: recs.filter(x => x.cust === cust && x.Status === 0) });
  if (p.includes("recurring/charge")) { const x = { ID: ++n, cust, Status: 0, Item: { Name: b.Items[0].Item.Name } }; recs.push(x); if (mode.lost) { r.writeHead(500); return r.end("x"); } return out({ RecurringCustomerItemIDs: [x.ID] }); }
  if (p.includes("recurring/cancel")) { recs.find(x => x.ID === b.RecurringCustomerItemID).Status = 1; return out({}); }
  r.writeHead(404); r.end();
}); }).listen(0);
await new Promise(r => sumit.once("listening", r));
const PORT = 20000 + crypto.randomInt(20000), U = `http://127.0.0.1:${PORT}`; let srv;
const start = async (sync = 1e9) => {
  srv = spawn(process.execPath, ["src/server.js"], { stdio: ["ignore", "ignore", process.env.DEBUG ? "inherit" : "ignore"], env: { PATH: process.env.PATH, DATA_DIR: dir, PORT, ADMIN_CODE: "admin-test-code", NODE_ENV: "development", MAX_TENANTS: "20", SUMIT_COMPANY_ID: "1", SUMIT_API_KEY: "k", SUMIT_SYNC_MS: sync, SUMIT_API: `http://127.0.0.1:${sumit.address().port}` } });
  for (let i = 0; i < 60; i++) { try { await fetch(U + "/health"); return; } catch { await new Promise(r => setTimeout(r, 100)); } }
};
const stop = () => new Promise(r => { srv.once("exit", r); srv.kill("SIGKILL"); });
const db = (id) => JSON.parse(fs.readFileSync(file)).find(t => t.id === id).billing;
// סריקה תקופתית: מפעילים מחדש את השרת עם סריקה מהירה, אחרי שינוי התאריכים בנתונים
const rescan = async (id, fn) => { await stop(); const l = JSON.parse(fs.readFileSync(file)); if (fn) fn(l.find(t => t.id === id).billing); fs.writeFileSync(file, JSON.stringify(l)); await start(200); await new Promise(r => setTimeout(r, 1200)); await stop(); await start(); };
const age = (d) => (b) => { b.periodStart -= d * DAY; b.paidUntil -= d * DAY; b.orders.forEach(o => { o.at -= d * DAY; }); };
const count = (p) => calls.filter(c => c.p.includes(p)).length;
try {
  await start();
  const req = async (m, p, cookie, body = {}) => { const r = await fetch(U + p, { method: m, headers: { "content-type": "application/json", ...(cookie && { cookie }) }, body: m === "GET" ? undefined : JSON.stringify(body) }); return { s: r.status, b: await r.json(), c: (r.headers.get("set-cookie") || "").split(";")[0] }; };
  const admin = (await req("POST", "/api/login", "", { code: "admin-test-code" })).c;
  const signup = async (phone) => {
    const r = await req("POST", "/api/signup", "", { business: "עסק לדוגמה", name: "דנה", phone, email: "test@example.com", businessType: "קוסמטיקה", plan: "bot", terms: true }), id = r.b.tenant.id;
    ok((await req("POST", `/api/billing/${id}/checkout`, r.c)).s === 403, "no checkout before approval");
    await req("POST", `/api/tenants/${id}/approve`, admin);
    const go = (what, body) => req("POST", `/api/billing/${id}/${what}`, r.c, body);
    return { id, c: r.c, go, st: async () => (await req("GET", "/api/billing/" + id, r.c)).b };
  };
  const pay = (x) => { const p = { ID: ++n, Date: iso(Date.now()), ValidPayment: true, Amount: 352.82, Currency: 0, ...x }; pays.push(p); return String(p.ID); };
  const wait = () => new Promise(r => setTimeout(r, 2600)); // מגבלת קצב באימות

  const a = await signup("0500000001"), z = await signup("0500000002");
  ok((await a.go("checkout")).b.url.startsWith("https://pay.sumit.co.il/"), "payment page opens");
  const sent = calls.findLast(c => c.p.includes("beginredirect")).b, order = sent.ExternalIdentifier;
  ok(sent.Items[0].UnitPrice === 352.82 && sent.VATIncluded === true && sent.Items[0].Currency === 0 && sent.MaximumPayments === 1 && sent.Customer.ExternalIdentifier === "smi-" + a.id, "352.82 ILS including VAT, one payment, tied to the business");
  await a.go("checkout"); ok(count("beginredirect") === 1, "second click reuses the same link");
  await a.go("confirm", { payment: pay({ ExternalIdentifier: order, ValidPayment: false }) }); ok((await a.st()).billing.state === "trial", "declined card does not activate"); await wait();
  await a.go("confirm", { payment: pay({ ExternalIdentifier: order, Amount: 1 }) }); ok((await a.st()).billing.state === "trial", "wrong amount does not activate");
  await z.go("checkout"); const p1 = pay({ ExternalIdentifier: order });
  await z.go("confirm", { payment: p1 }); ok((await z.st()).billing.state === "trial", "nobody can claim another customer's payment"); await wait();
  mode.lost = true; await a.go("confirm", { payment: p1 }); mode.lost = false;
  ok((await a.st()).billing.state === "active" && db(a.id).subscriptionId === "pending", "paid and active even if the standing order answer was lost");
  await rescan(a.id);
  ok(recs.length === 1 && db(a.id).subscriptionId === String(recs[0].ID), "retry adopts the existing standing order, no double billing");
  const rc = calls.find(c => c.p.includes("recurring/charge")).b.Items[0];
  ok(rc.UnitPrice === 352.82 && rc.Duration_Months === 1 && rc.Date_Start === new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(db(a.id).paidUntil), "standing order starts when the paid month ends");
  ok((await a.go("checkout")).s === 409, "no second subscription while active");
  ok((await req("POST", `/api/tenants/${a.id}/paid`, admin)).s === 400 && (await req("DELETE", `/api/tenants/${a.id}`, admin)).s === 409, "cannot mark manually or delete a customer who is still being charged");

  const sub = recs[0].ID;
  pay({ RecurringCustomerItemIDs: [sub] }); await rescan(a.id, age(31)); let x = await a.st();
  ok(x.billing.state === "active" && x.billing.until > Date.now() + 26 * DAY, "monthly renewal extends the subscription");
  pay({ RecurringCustomerItemIDs: [sub], ValidPayment: false }); await rescan(a.id, age(31));
  ok((await a.st()).billing.state === "past_due", "failed monthly charge stops the bot");
  await a.go("checkout"); ok(recs[0].Status === 1 && count("beginredirect") === 3, "paying after a failure closes the old standing order first");
  pays.length = 0; pay({ ExternalIdentifier: calls.findLast(c => c.p.includes("beginredirect")).b.ExternalIdentifier, Date: iso(Date.now() - 9.5 * DAY) });
  await rescan(a.id, b => { b.orders.at(-1).at -= 10 * 6e4; }); x = await a.st();
  ok(x.billing.state === "active" && recs.filter(r => r.Status === 0).length === 1, "customer who paid and closed the page is activated by the scan");
  const total = Math.round((db(a.id).paidUntil - db(a.id).periodStart) / DAY), sum = Math.round(352.82 * (total - 10) / total * 100) / 100;
  ok(x.refund.amount === sum, `refund quote on day 10 of ${total}: ${sum}`);

  mode["/billing/recurring/cancel/"] = "down"; ok((await a.go("cancel")).s === 502 && (await a.st()).billing.state === "active", "SUMIT down: cancel is not faked"); delete mode["/billing/recurring/cancel/"];
  const [c1, c2] = await Promise.all([a.go("cancel"), a.go("cancel")]), rf = calls.filter(c => c.p.includes("payments/charge"));
  ok([c1.s, c2.s].sort().join() === "200,409" && rf.length === 1 && rf[0].b.Items[0].UnitPrice === -sum && rf[0].b.SupportCredit === true, "double click refunds once, exact amount");
  x = await a.st(); ok(x.billing.state === "canceled" && x.billing.refunded && recs.every(r => r.Status === 1), "canceled, refunded, nothing left to charge");
  ok((await a.go("cancel")).s === 400, "no double cancel");
  ok((await z.go("cancel")).b.refund.amount === 0 && rf.length === count("payments/charge"), "canceling a trial touches no money");
  ok((await req("POST", `/api/billing/${a.id}/cancel`, z.c)).s === 401 && (await req("POST", `/api/billing/${a.id}/confirm`, z.c)).s === 401, "another customer cannot touch it");

  await a.go("checkout"); await wait();
  await a.go("confirm", { payment: pay({ ExternalIdentifier: calls.findLast(c => c.p.includes("beginredirect")).b.ExternalIdentifier }) });
  ok((await a.st()).billing.state === "active", "customer can come back");
  mode["/billing/payments/charge/"] = "reject"; const c3 = await a.go("cancel");
  ok(c3.b.refund.refunded === false && (await a.st()).billing.refund > 0 && !(await a.st()).billing.refunded, "rejected refund stays visible as open");
} catch (e) { console.error(e); bad++; }
srv.kill("SIGKILL"); sumit.close(); sumit.closeAllConnections(); fs.rmSync(dir, { recursive: true, force: true });
console.log(bad + " FAIL"); process.exit(bad ? 1 : 0);
