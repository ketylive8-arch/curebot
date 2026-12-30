// תשלומים אוטומטיים מול PayPal מדומה: מנוי, חידוש, חיוב שנכשל, ביטול בשני הצדדים, החזר, ומה שאסור שיקרה.
import http from "node:http"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { spawn } from "node:child_process";
const D = 86400000, subs = new Map(), plans = new Map(), hooks = [], log = [], done = new Map(), fail = {}; let seq = 1000, tokens = 0, badToken = false;
const pp = http.createServer(async (req, res) => {
  const buf = []; for await (const c of req) buf.push(c);
  const raw = Buffer.concat(buf).toString(), u = new URL(req.url, "http://x"), p = u.pathname, key = req.headers["paypal-request-id"], m = req.method;
  const send = (s, j) => { res.writeHead(s, { "Content-Type": "application/json" }); res.end(s === 204 ? "" : JSON.stringify(j)); }, no = (s, issue) => send(s, { name: "ERR", details: [{ issue }] });
  if (p === "/v1/oauth2/token") { const ok = req.headers.authorization === "Basic " + Buffer.from("client-id-1234:secret-abcdef").toString("base64") && raw === "grant_type=client_credentials"; return ok ? send(200, { access_token: "tok" + ++tokens, expires_in: 32400 }) : send(401, { error: "invalid_client" }); }
  if (!/^Bearer tok\d+$/.test(req.headers.authorization || "") || (badToken && req.headers.authorization !== "Bearer tok" + tokens)) return no(401, "AUTH");
  const b = raw ? JSON.parse(raw) : {}, kind = p.includes("/refund") ? "refund" : p.endsWith("/cancel") ? "cancel" : p.split("/").at(-1);
  log.push({ kind, m, p, b, key });
  if (fail[kind]) { const f = fail[kind]; if (f.n !== undefined && f.n-- <= 0) delete fail[kind]; else if (f.act === "lost") { act(); return req.socket.destroy(); } else return no(f.s, f.issue); }
  act(true);
  function act(reply) {
    const out = (s, j) => { if (reply) send(s, j); };
    if (key && m === "POST" && done.has(key)) return out(200, done.get(key));
    const save = (j) => { if (key) done.set(key, j); return j; };
    if (p === "/v1/catalogs/products") return out(201, save({ id: "PROD-1" }));
    if (p === "/v1/billing/plans") { const id = "P-" + ++seq; plans.set(id, b); return out(201, save({ id, status: "ACTIVE" })); }
    if (p === "/v1/notifications/webhooks") { if (m === "GET") return out(200, { webhooks: hooks }); hooks.push({ id: "W1", url: b.url }); return out(201, save({ id: "W1" })); }
    if (p === "/v1/billing/subscriptions") { const id = "I-SUB" + ++seq; subs.set(id, { status: "APPROVAL_PENDING", tx: [], b, sum: plans.get(b.plan_id).billing_cycles[0].pricing_scheme.fixed_price.value, info: {} }); return out(201, save({ id, status: "APPROVAL_PENDING", links: [{ rel: "approve", href: `http://127.0.0.1:${pp.address().port}/approve/${id}` }] })); }
    const s = subs.get(p.split("/")[4]);
    if (p.endsWith("/transactions")) return u.searchParams.get("start_time") && u.searchParams.get("end_time") > u.searchParams.get("start_time") ? out(200, { transactions: [...s.tx].reverse() }) : out(400, {});
    if (p.endsWith("/cancel")) { if (["CANCELLED", "EXPIRED"].includes(s.status)) return reply && no(422, "SUBSCRIPTION_STATUS_INVALID"); s.status = "CANCELLED"; return out(204); }
    if (s && m === "GET") return out(200, { id: p.split("/")[4], status: s.status, billing_info: s.info });
    const cap = p.match(/^\/v2\/payments\/captures\/([^/]+)\/refund$/) || p.match(/^\/v1\/payments\/sale\/([^/]+)\/refund$/);
    if (cap) {
      const x = [...subs.values()].flatMap(z => z.tx).find(z => z.id === cap[1]); if (!x || (x.old && p.startsWith("/v2"))) return reply && no(404, "INVALID_RESOURCE_ID");
      const n = Number(b.amount.value || b.amount.total); if (x.back + n > Number(x.amount_with_breakdown.gross_amount.value) + 0.001) return reply && no(422, "REFUND_AMOUNT_EXCEEDED");
      x.back = Math.round((x.back + n) * 100) / 100; x.status = "PARTIALLY_REFUNDED"; return out(201, save({ id: "R" + ++seq, status: "COMPLETED" }));
    }
    if (reply) no(404, "NOT_FOUND");
  }
});
await new Promise(r => pp.listen(0, "127.0.0.1", r));
const API = `http://127.0.0.1:${pp.address().port}`, ENV = { PAYPAL_API: API, PAYPAL_CLIENT_ID: "client-id-1234", PAYPAL_SECRET: "secret-abcdef", CARD_URL: "https://pay.grow.link/abc", BIT_PHONE: "0501234567", PAYMENT_URL: "https://paypal.me/x", OWNER_NUMBER: "972541234567" };
Object.assign(process.env, ENV, { DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), "pp-")) });
const T = await import("../src/tenants.js"), B = await import("../src/billing.js"), A = await import("../src/autopay.js"), P = await import("../src/paypal.js"), Y = await import("../src/pay.js");
let bad = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) bad++; };
const said = [], kety = []; A.out.customer = (t, x) => said.push([t.id, x]); A.out.kety = (x) => kety.push(x);
const charge = (id, x = {}) => { const s = subs.get(id), tid = "TX" + ++seq; s.status = "ACTIVE"; s.tx.push({ id: tid, status: "COMPLETED", time: new Date(1.8e12 + seq * 1000).toISOString(), back: 0, amount_with_breakdown: { gross_amount: { value: s.sum, currency_code: "ILS" } }, ...x }); s.info = { failed_payments_count: 0, last_payment: { time: new Date(1.8e12 + seq * 1000).toISOString() } }; return tid; };
const tx = (id) => [...subs.values()].flatMap(z => z.tx).find(z => z.id === id), calls = (k) => log.filter(x => x.kind === k);
let n = 0; const now = Date.UTC(2027, 0, 10, 9), st = (t, at) => B.billingState(t, at), sid = (t) => t.grow.pays.at(-1).processId;
const mk = (at = now) => { const { id } = T.createTenant({ name: "עסק " + ++n, ownerNumber: "05012345" + (10 + n) }).tenant, t = T.getTenant(id); t.contact = { name: "דנה", email: "d@example.com" }; t.billing = B.newBilling(at - 7 * D); return t; };
const paid = async (at = now, x) => { const t = mk(at); await A.openPay(t.id, "paypal", at); const id = charge(sid(t), x); await A.settle(t.id, at); return [t, id]; };
const cancel = async (t, at) => { const r = T.cancelBilling(t.id, at); A.voidPays(t); A.plan(t); await A.carryOn(t.id, at); return r; };
const hook = (id, at, type = "PAYMENT.SALE.COMPLETED") => A.onPaypal({ event_type: type, resource: type.startsWith("BILLING") ? { id } : { id: "X", billing_agreement_id: id } }, at);

// חיבור
const s0 = await P.connect("https://x.example/paypal/hook/abc"); ok(s0.ok && s0.notices && hooks.length === 1, "keys checked, plan ready, notices asked");
await P.connect("https://x.example/paypal/hook/abc"); ok(hooks.length === 1 && plans.size === 2, "connecting again creates nothing twice");
const month = [...plans.values()].find(x => x.billing_cycles[0].total_cycles === 0), once = [...plans.values()].find(x => x.billing_cycles[0].total_cycles === 1);
ok(month.billing_cycles[0].pricing_scheme.fixed_price.value === "349.00" && month.billing_cycles[0].pricing_scheme.fixed_price.currency_code === "ILS" && month.payment_preferences.auto_bill_outstanding === false, "349 shekels every month, a failed month is never added to the next");
ok(once.billing_cycles[0].pricing_scheme.fixed_price.value === "1.00", "test: one shekel, one charge only");
ok(!B.CARD_URL && !B.BIT_PHONE && !B.PAYMENT_URL && Y.payMethods().join() === "paypal" && /PayPal, מהאזור האישי/.test(B.reminderText(mk())), "manual ways disappear once PayPal is on");
// תשלום ראשון
const [a, t1] = await (async () => { const t = mk(); const url = await A.openPay(t.id, "paypal", now); const c = calls("subscriptions").at(-1).b;
  ok(url.startsWith(API + "/approve/") && !JSON.stringify(c).match(/דנה|example\.com|0501/), "personal page, no customer details sent");
  ok(await A.openPay(t.id, "paypal", now) === url, "same page is reused");
  await A.settle(t.id, now); ok(!st(t, now).paid, "opening the page is not paying");
  subs.get(sid(t)).status = "ACTIVE"; await A.settle(t.id, now); ok(!st(t, now).paid && !calls("cancel").length, "approved but not charged yet: not active, keeps waiting");
  const id = charge(sid(t)); await Promise.all([A.settle(t.id, now), hook(sid(t), now), A.settle(t.id, now)]); return [t, id]; })();
ok(st(a, now).state === "active" && a.billing.live && a.billing.prov === "paypal" && a.billing.method === "paypal" && a.billing.history.filter(x => x.type === "paid").length === 1, "active once, renews alone");
ok(said.length === 1 && /349 ₪ התקבל/.test(said[0][1]) && /PayPal/.test(said[0][1]), "customer told once");
ok(!/I-SUB|TX\d/.test(JSON.stringify(T.publicTenant(a)) + JSON.stringify(T.listTenants())), "payment ids never leave the server");
await A.openPay(a.id, "paypal", now).then(() => ok(false, "second subscription"), e => ok(e.sure, "active: cannot pay again"));
// חידוש
const e1 = a.billing.paidUntil; charge(sid(a)); await hook(sid(a), e1 + 3600000);
ok(a.billing.paidUntil === B.addMonths(now, 2) && a.billing.history.at(-1).type === "renew" && a.billing.history.at(-1).via === "paypal", "monthly charge renews");
await hook(sid(a), e1 + 7200000); ok(a.billing.paidUntil === B.addMonths(now, 2), "repeated notice changes nothing");
const e2 = a.billing.paidUntil; charge(sid(a)); await A.round(e2 + 3600000); ok(a.billing.paidUntil === B.addMonths(now, 3), "renews even when no notice arrives");
ok(await A.onPaypal({ resource: { id: "I-NOPE12345" } }) === false && await A.onPaypal(null) === false && await A.onPaypal({ resource: { id: "__proto__" } }) === false, "unknown notice ignored");
// חיוב שנכשל, ואז עובר
const e3 = a.billing.paidUntil; subs.get(sid(a)).info.last_failed_payment = { time: "2099-01-01T00:00:00Z" }; await hook(sid(a), e3 + 1000, "BILLING.SUBSCRIPTION.PAYMENT.FAILED");
ok(st(a, e3 + 1000).state === "past_due" && /PayPal ינסו/.test(said.at(-1)[1]), "failed charge stops and tells");
const t4 = charge(sid(a)); await hook(sid(a), e3 + 5 * D); ok(st(a, e3 + 5 * D).open && a.billing.paidUntil === B.addMonths(now, 4), "later success reopens");
// ביטול אצלנו
log.length = 0; const r = await cancel(a, e3 + 7 * D);
ok(r.amount > 0 && calls("cancel").length === 1 && subs.get(sid(a)).status === "CANCELLED", "monthly charge stopped in PayPal");
ok(tx(t4).back === r.amount && calls("refund").length === 1 && a.billing.canceled.refunded && !A.byHand(a) && /ההחזר/.test(said.at(-1)[1]), "unused days refunded alone, nothing left for the manager");
await A.round(e3 + 8 * D); await A.carryOn(a.id, e3 + 9 * D); ok(calls("refund").length === 1 && calls("cancel").length === 1, "refunded once");
{ const [x, id] = await paid(); await cancel(x, now + 3600000); ok(tx(id).back > 330 && x.billing.canceled.refunded, "canceled on the same day: refunded right away"); }
{ const [x, id] = await paid(now, { old: true }); await cancel(x, now + 3 * D); ok(tx(id).back === x.billing.canceled.refund && calls("refund").slice(-2).map(z => z.p.split("/")[1]).join() === "v2,v1", "older kind of charge is refunded too"); }
// תשובה לא ברורה: שולחים שוב, והכסף חוזר פעם אחת
{ const [x, id] = await paid(); fail.refund = { act: "lost", n: 1 }; kety.length = 0; await cancel(x, now + 5 * D); ok(!x.billing.canceled.refunded && tx(id).back === x.billing.canceled.refund, "answer lost on the way");
  await A.round(now + 6 * D); ok(x.billing.canceled.refunded && tx(id).back === x.billing.canceled.refund && !A.byHand(x) && !kety.length, "asked again, returned only once, no manager"); }
// אין יתרה ב-PayPal: מנסים שוב, ורק אם זה נמשך פונים לקטי
{ const [x, id] = await paid(); fail.refund = { s: 422, issue: "INSUFFICIENT_FUNDS", n: 3 }; await cancel(x, now + 5 * D); for (let i = 1; i < 6; i++) await A.round(now + (5 + i) * D); ok(x.billing.canceled.refunded && tx(id).back === x.billing.canceled.refund, "clear refusal is retried until it passes"); }
{ const [x] = await paid(); fail.refund = { s: 422, issue: "INSUFFICIENT_FUNDS" }; kety.length = 0; await cancel(x, now + 5 * D); for (let i = 1; i < 12; i++) await A.round(now + (5 + i) * D); delete fail.refund; ok(A.byHand(x)?.refund > 0 && A.byHand(x).firm === "PayPal" && kety.length === 1 && /יתרה/.test(kety[0]), "refused for days: manager told once"); }
// הלקוח ביטל בתוך PayPal
{ const [x, id] = await paid(); subs.get(sid(x)).status = "CANCELLED"; await hook(sid(x), now + 4 * D, "BILLING.SUBSCRIPTION.CANCELLED"); ok(st(x, now + 5 * D).open && !st(x, now + 5 * D).auto && tx(id).back === 0 && !x.billing.todo && /ביטלתם את החידוש/.test(said.at(-1)[1]), "stopped inside PayPal: keeps the paid month, no more charges");
  ok(!st(x, now + 40 * D).open, "and ends when the month ends"); }
// ביטלו אצלנו בזמן שהדף פתוח, ואז שילמו
{ const x = mk(); await A.openPay(x.id, "paypal", now); await cancel(x, now); const id = charge(sid(x)); await A.settle(x.id, now); ok(x.billing.canceled && tx(id).back === 349 && subs.get(sid(x)).status === "CANCELLED", "paid after cancel: not reactivated, all returned"); }
{ const x = mk(); await A.openPay(x.id, "paypal", now); await cancel(x, now); subs.get(sid(x)).status = "ACTIVE"; await A.settle(x.id, now); ok(subs.get(sid(x)).status === "CANCELLED", "approved after cancel: closed before any charge"); }
// חיוב ראשון שלא עבר: נסגר, ולא יורד פתאום אחרי חמישה ימים
{ const x = mk(); await A.openPay(x.id, "paypal", now); const s = subs.get(sid(x)); s.status = "ACTIVE"; s.info = { failed_payments_count: 0, last_failed_payment: { time: "2027-01-10T09:00:00Z" } }; await A.settle(x.id, now); ok(s.status === "CANCELLED" && !st(x, now).paid && !A.waiting(x, now) && /לא עבר/.test(said.at(-1)[1]), "first charge failed: closed, customer told");
  const old = sid(x); await A.openPay(x.id, "paypal", now + 60000); ok(sid(x) !== old, "and can try again"); charge(sid(x)); await A.settle(x.id, now + 60000); ok(st(x, now).state === "active", "second try works"); }
// PayPal מחזיקים את הכסף
{ const x = mk(); await A.openPay(x.id, "paypal", now); const id = charge(sid(x), { status: "PENDING" }); kety.length = 0; await A.settle(x.id, now); await A.settle(x.id, now); ok(!st(x, now).paid && kety.length === 1 && /מחזיקים/.test(kety[0]), "held money: not active, manager told once"); tx(id).status = "COMPLETED"; await A.settle(x.id, now); ok(st(x, now).state === "active", "released: active alone"); }
{ const x = mk(); await A.openPay(x.id, "paypal", now); charge(sid(x), { amount_with_breakdown: { gross_amount: { value: "349.00", currency_code: "USD" } } }); await A.settle(x.id, now); ok(!st(x, now).paid && /צריך לבדוק/.test(kety.at(-1)), "another currency does not activate"); }
// הסרה, וחזרה באמצע החודש
{ const [x, id] = await paid(), first = sid(x); T.setMethod(x.id, "", now + D); A.plan(x); await A.carryOn(x.id, now + D); ok(subs.get(first).status === "CANCELLED" && st(x, now + 2 * D).open && !x.billing.todo && tx(id).back === 0, "renewal removed: days kept");
  T.setMethod(x.id, "card", now + 9 * D, "paypal"); ok(x.billing.want && x.billing.method === "paypal", "chose PayPal again"); await A.openPay(x.id, "paypal", now + 9 * D); charge(sid(x)); await A.settle(x.id, now + 9 * D); ok(x.billing.live && !x.billing.want && !x.billing.todo && tx(id).back > 200 && st(x, now + 9 * D).auto, "back to renewing, unused old days returned"); }
// שילם אחרי חיוב חודשי שנכשל
{ const [x] = await paid(), first = sid(x), e = x.billing.paidUntil; subs.get(first).status = "SUSPENDED"; await A.round(e + 3600000); ok(st(x, e + 3600000).state === "past_due", "suspended in PayPal: stops"); await A.openPay(x.id, "paypal", e + D); charge(sid(x)); await A.settle(x.id, e + D); ok(st(x, e + D).state === "active" && subs.get(first).status === "CANCELLED", "new payment replaces the failed one"); }
// הכניסה ל-PayPal פגה
badToken = true; tokens++; { const [x] = await paid(); ok(st(x, now).state === "active", "expired sign-in is renewed alone"); } badToken = false;

// מבחוץ, מול השרת
const PO = "3986", W = "http://127.0.0.1:" + PO, dir = fs.mkdtempSync(path.join(os.tmpdir(), "pp2-")), lines = []; hooks.length = 0;
const srv = spawn(process.execPath, ["src/server.js"], { stdio: "pipe", env: { PATH: process.env.PATH, HOME: process.env.HOME, ...ENV, DATA_DIR: dir, PORT: PO, ADMIN_CODE: "testcode123", PUBLIC_URL: W } }); srv.stdout.on("data", x => lines.push(String(x))); srv.stderr.on("data", x => lines.push(String(x)));
const q = async (m, u, ck, body) => { const r = await fetch(W + u, { method: m, redirect: "manual", headers: { ...(ck && { cookie: ck }), ...(body && { "Content-Type": "application/json" }) }, body: body && (typeof body === "string" ? body : JSON.stringify(body)) }); const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch { /* html */ } return { s: r.status, j, t, c: (r.headers.get("set-cookie") || "").split(";")[0] }; }, wait = (ms) => new Promise(r => setTimeout(r, ms));
try {
  for (let z = 0; z < 60; z++) { try { await fetch(W + "/health"); break; } catch { await wait(150); } }
  const ad = (await q("POST", "/api/login", "", { code: "testcode123" })).c, join = async (phone) => { const s = await q("POST", "/api/signup", "", { business: "מספרה", name: "דנה", phone, email: "t@example.com", businessType: "מספרה", plan: "bot", terms: true }); await q("POST", `/api/tenants/${s.j.tenant.id}/approve`, ad, {}); return { c: s.c, id: s.j.tenant.id }; };
  for (let z = 0; z < 30 && !hooks.length; z++) await wait(100);
  const g = (await q("GET", "/api/grow", ad)).j; ok(g.paypal.on && g.paypal.ok && (await q("GET", "/api/admin/security", ad)).j.grow === true && !/client-id|secret-abc/.test(JSON.stringify(g)), "manager sees PayPal connected, never the keys");
  const hk = new URL(hooks[0].url).pathname, x = await join("0530000001"), y = await join("0530000002"), U = `/api/billing/${x.id}`;
  let v = (await q("GET", U, x.c)).j; ok(v.grow.paypal && !v.cardUrl && !v.bit && !v.payUrl, "customer sees PayPal only");
  ok((await q("POST", U + "/pay", y.c, { via: "paypal" })).s === 401 && (await q("POST", U + "/pay", "", { via: "paypal" })).s === 401 && (await q("POST", U + "/pay", ad, { via: "paypal" })).s === 403, "only the customer opens their payment");
  const o = await q("POST", U + "/pay", x.c, { via: "paypal", sum: 1 }), id = o.j.url?.split("/").pop(); ok(o.s === 200 && subs.get(id).sum === "349.00", "price cannot be set from outside");
  ok((await q("POST", U + "/pay", x.c, { via: "card" })).s === 400 && (await q("POST", U + "/pay", x.c, { via: "constructor" })).s === 400 && (await q("POST", U + "/method", x.c, { method: "bit" })).s === 400, "other ways refused");
  ok((await q("POST", hk, "", { event_type: "PAYMENT.SALE.COMPLETED", resource: { billing_agreement_id: id, state: "completed", amount: { total: "349.00" } } })).s === 200, "notice accepted"); await wait(300);
  v = (await q("GET", U, x.c)).j; ok(!v.billing.paid && v.waiting, "a false notice does not activate");
  ok((await q("POST", "/paypal/hook/" + "0".repeat(48), "", { a: 1 })).s === 404 && (await q("POST", hk, "", "{bad")).s === 400, "wrong address or broken notice refused");
  const c1 = charge(id); await q("POST", hk, "", { resource: { billing_agreement_id: id } }); await wait(400);
  v = await q("GET", U, x.c); ok(v.j.billing.state === "active" && v.j.billing.auto && v.j.method === "paypal" && !/I-SUB|TX\d/.test(v.t), "paid: active without anyone touching it");
  ok((await q("POST", U + "/claim", x.c, { via: "paypal" })).s === 200 && !(await q("GET", U, x.c)).j.claimed, "nothing to report by hand");
  ok((await q("DELETE", "/api/tenants/" + x.id, ad, {})).s === 409, "cannot delete a customer who is still charged");
  const cn = await q("POST", U + "/cancel", x.c, {}); await wait(500); v = (await q("GET", U, x.c)).j; ok(cn.s === 200 && v.billing.refunded && !v.hand && subs.get(id).status === "CANCELLED" && tx(c1).back > 0, "cancel: stopped and refunded alone");
  const k = (await q("POST", "/api/tests", ad, {})).j.link.split("/").pop(), tr = await q("POST", "/api/try", "", { key: k }), TU = `/api/billing/${tr.j.to.split("/")[3]}`;
  const ti = (await q("POST", TU + "/pay", tr.c, { via: "paypal" })).j.url.split("/").pop(); ok(subs.get(ti).sum === "1.00", "test account: one shekel"); const tc = charge(ti); await q("GET", TU, tr.c); await wait(300);
  v = (await q("GET", TU, tr.c)).j; ok(v.billing.state === "active" && v.gross === 1, "test payment confirmed alone"); await q("POST", TU + "/cancel", tr.c, {}); await wait(500);
  ok((await q("GET", TU, tr.c)).j.billing.refunded && tx(tc).back === 1 && subs.get(ti).status === "CANCELLED", "test shekel returned alone");
  const terms = (await q("GET", "/terms")).t, home = (await q("GET", "/")).t, priv = (await q("GET", "/privacy")).t; ok(/מתחדש לבד כל חודש/.test(terms) && !/בביט|Grow/.test(terms) && !/Grow|ביט ו/.test(priv) && !/pay bit|pay card/.test(home), "terms, privacy and home page match");
  ok(!lines.join("").match(/secret-abcdef|client-id-1234|Bearer|tok\d/) && !fs.readFileSync(path.join(dir, "paypal.json"), "utf8").match(/secret|client-id/), "keys are never written to the log or the disk");
} catch (e) { console.log(e.stack, lines.join("").slice(-1500)); bad++; } finally { srv.kill("SIGKILL"); }
console.log(bad + " FAIL"); process.exit(bad ? 1 : 0);
