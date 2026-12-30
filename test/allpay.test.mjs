// כרטיס אשראי מול Allpay מדומה, לבד ויחד עם PayPal: מנוי, חידוש, חיוב שנכשל, ביטול, החזר פעם אחת בלבד, ומה שאסור שיקרה.
import http from "node:http"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { spawn } from "node:child_process";
const D = 86400000, H = 3600000, subs = new Map(), pal = new Map(), log = [], fail = {}; let seq = 1000, testMode = 0, S;
const srvAP = http.createServer(async (req, res) => {
  const buf = []; for await (const c of req) buf.push(c);
  const raw = Buffer.concat(buf).toString(), u = new URL(req.url, "http://x"), show = u.searchParams.get("show"), b = JSON.parse(raw || "{}"), send = (j) => { res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify(j)); }, no = (c) => send({ error_code: c, error_msg: "E" + c });
  log.push({ show, b });
  if (u.searchParams.get("mode") !== "api16" || b.login !== "pp100") return no(5);
  if (b.sign !== S.signOf(b, show)) return no(3);
  const f = fail[show]; if (f) { if (f.n-- <= 0) delete fail[show]; else if (f.lost) { act(() => {}, () => {}); return req.socket.destroy(); } else return no(f.code); }
  act(send, no);
  function act(send, no) {
    const s = subs.get(b.order_id);
    if (show === "checkkeys") return send({ last_paid_order_id: "-1", test_mode: testMode });
    if (show === "getpayment") { if (b.items.length !== 1) return no(18); if (b.items[0].price < 5) return no(21); if (s) return no(15); subs.set(b.order_id, { b, status: 0, pays: [], back: [], sum: b.items[0].price }); return send({ payment_url: `http://127.0.0.1:${srvAP.address().port}/pay/${b.order_id}`, test_mode: testMode }); }
    if (show === "gettransactions") { if (!/^\d{4}-\d\d-\d\d$/.test(b.date_from) || !/^\d{4}-\d\d-\d\d$/.test(b.date_to) || Date.parse(b.date_to) - Date.parse(b.date_from) > 30 * D) return no(2); return send({ transactions: s.back.map(x => ({ transaction_id: x.id, type: "refund", order_id: b.order_id, amount: -x.sum })) }); }
    if (!s) return no(6);
    if (show === "cancelpayment") { if (s.pays.length) return no(15); s.closed = true; return send({ status: 0, cancelled: 1 }); }
    if (!s.pays.length && !s.status) return no(6);
    if (show === "subscriptionstatus") return send({ order_id: b.order_id, status: s.status, currency_display: "ILS", currency_payment: s.cur || "ILS", payments: [...s.pays].reverse() });
    if (show === "cancelsubscription") { if (s.status !== 2) s.status = 4; return send({ status: s.status }); }
    if (show === "refund") { const all = s.pays.reduce((n, x) => n + x.amount, 0), was = s.back.reduce((n, x) => n + x.sum, 0); if (!(b.amount > 0) || was + b.amount > all + 0.001) return no(2); s.back.push({ id: ++seq, sum: b.amount }); return send({ status: was + b.amount >= all ? 3 : 4 }); }
    no(20);
  }
});
// PayPal קטן, רק כדי לבדוק מעבר בין השניים
const srvPP = http.createServer(async (req, res) => {
  const buf = []; for await (const c of req) buf.push(c); const p = req.url.split("?")[0], b = (() => { try { return JSON.parse(Buffer.concat(buf)); } catch { return {}; } })(), send = (s, j) => { res.writeHead(s, { "Content-Type": "application/json" }); res.end(s === 204 ? "" : JSON.stringify(j)); };
  if (p.includes("oauth2")) return send(200, { access_token: "t", expires_in: 9999 });
  if (p.endsWith("/products")) return send(201, { id: "PROD-1" }); if (p.endsWith("/plans")) return send(201, { id: "P-" + b.billing_cycles[0].pricing_scheme.fixed_price.value.replace(".", "") });
  if (p.endsWith("/webhooks")) return send(200, { webhooks: [] });
  if (p.endsWith("/subscriptions")) { const id = "I-S" + ++seq; pal.set(id, { status: "APPROVAL_PENDING", tx: [], back: 0, sum: Number(b.plan_id.slice(2)) / 100 }); return send(201, { id, links: [{ rel: "approve", href: `http://127.0.0.1:${srvPP.address().port}/ok/${id}` }] }); }
  if (p.includes("/refund")) { const s = [...pal.values()].find(z => z.tx[0]?.id === p.split("/")[4]); s.back += Number(b.amount.value); return send(201, { status: "COMPLETED" }); }
  const s = pal.get(p.split("/")[4]); if (p.endsWith("/transactions")) return send(200, { transactions: s.tx }); if (p.endsWith("/cancel")) { s.status = "CANCELLED"; return send(204); } send(200, { status: s.status, billing_info: {} });
});
await new Promise(r => srvAP.listen(0, "127.0.0.1", r)); await new Promise(r => srvPP.listen(0, "127.0.0.1", r));
const AENV = { ALLPAY_API: `http://127.0.0.1:${srvAP.address().port}`, ALLPAY_LOGIN: "pp100", ALLPAY_KEY: "KEYKEYKEY12345" }, PENV = { PAYPAL_API: `http://127.0.0.1:${srvPP.address().port}`, PAYPAL_CLIENT_ID: "client-id-1234", PAYPAL_SECRET: "secret-abcdef" }, OLD = { CARD_URL: "https://pay.grow.link/abc", BIT_PHONE: "0501234567", PAYMENT_URL: "https://paypal.me/x", OWNER_NUMBER: "972541234567" };
Object.assign(process.env, AENV, PENV, OLD, { DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), "ap-")) });
S = await import("../src/allpay.js");
const T = await import("../src/tenants.js"), B = await import("../src/billing.js"), A = await import("../src/autopay.js"), Y = await import("../src/pay.js");
let bad = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) bad++; };
const said = [], kety = []; A.out.customer = (t, x) => said.push(x); A.out.kety = (x) => kety.push(x);
const charge = (id, x = {}) => { const s = subs.get(id); s.status = s.b.subscription.end_n === 1 ? 2 : 1; s.pays.push({ ts: 1800000000 + ++seq, amount: s.sum, receipt: "https://receipts.example/" + seq, ...x }); };
const calls = (k) => log.filter(x => x.show === k).length, back = (id) => subs.get(id).back.reduce((n, x) => n + x.sum, 0);
let n = 0; const now = Date.UTC(2027, 0, 10, 9), st = (t, at) => B.billingState(t, at), sid = (t) => t.grow.pays.at(-1).processId;
const mk = (at = now) => { const { id } = T.createTenant({ name: "עסק " + ++n, ownerNumber: "05012345" + (10 + n) }).tenant, t = T.getTenant(id); t.contact = { name: "דנה", email: "d@example.com" }; t.billing = B.newBilling(at - 7 * D); return t; };
const paid = async (at = now) => { const t = mk(at); await A.openPay(t.id, "card", at); charge(sid(t)); await A.settle(t.id, at); return [t, sid(t)]; };
const cancel = async (t, at) => { const r = T.cancelBilling(t.id, at); A.voidPays(t); A.plan(t); await A.carryOn(t.id, at); return r; };
const hook = (id, at, x = {}) => A.onAllpay({ order_id: id, status: 1, amount: 349, ...x }, at);

const c0 = await S.connect(); ok(c0.ok && !c0.test, "keys checked");
ok(!B.CARD_URL && !B.BIT_PHONE && !B.PAYMENT_URL && Y.payMethods().join() === "card,paypal" && !/class="cm"/.test(Y.LOGO.paypal) && /בכרטיס אשראי או ב-PayPal, מהאזור האישי/.test(B.reminderText(mk())), "card first, PayPal second, Grow and manual ways gone");
// תשלום ראשון
const a = mk(), url = await A.openPay(a.id, "card", now), b0 = subs.get(sid(a)).b;
ok(url.endsWith("/pay/" + sid(a)) && !JSON.stringify(b0).match(/דנה|d@example|0501/) && b0.items[0].price === 349 && b0.items[0].vat === 1 && b0.subscription.start_type === 1 && b0.subscription.end_type === 1, "349 every month, no customer details sent");
ok(await A.openPay(a.id, "card", now) === url, "same page is reused");
await A.settle(a.id, now); await hook(sid(a), now); ok(!st(a, now).paid, "opening the page, or a notice without money, does not activate");
charge(sid(a)); await Promise.all([A.settle(a.id, now), hook(sid(a), now), hook(sid(a), now)]);
ok(st(a, now).state === "active" && a.billing.live && a.billing.method === "card" && a.billing.history.filter(x => x.type === "paid").length === 1 && said.length === 1, "active once, told once");
ok(/receipts\.example/.test(a.billing.history.at(-1).invoice), "receipt is in the customer area");
ok(!/smi-|grow"/.test(JSON.stringify(T.publicTenant(a)) + JSON.stringify(T.listTenants())), "payment ids never leave the server");
await A.openPay(a.id, "card", now).then(() => ok(false, "second subscription"), e => ok(e.sure, "active: cannot pay again"));
// חידוש
const e1 = a.billing.paidUntil; charge(sid(a)); await hook(sid(a), e1 + H); await hook(sid(a), e1 + 2 * H);
ok(a.billing.paidUntil === B.addMonths(now, 2) && a.billing.history.filter(x => x.type === "renew").length === 1, "monthly charge renews once");
const e2 = a.billing.paidUntil; charge(sid(a)); await A.round(e2 + H); ok(a.billing.paidUntil === B.addMonths(now, 3), "renews even without a notice");
ok(await A.onAllpay({ order_id: "smi-nope" }) === false && await A.onAllpay(null) === false && await A.onAllpay({ order_id: "__proto__" }) === false, "unknown notice ignored");
const e3 = a.billing.paidUntil; subs.get(sid(a)).status = 3; await hook(sid(a), e3 + 1000, { status: 0 }); ok(st(a, e3 + 1000).state === "past_due" && /Allpay ינסו/.test(said.at(-1)), "failed charge stops and tells");
charge(sid(a)); await hook(sid(a), e3 + 3 * D); ok(st(a, e3 + 3 * D).open, "later success reopens");
await hook(sid(a), e3 + 3 * D, { type: "chargeback", amount: 349 }); ok(/חברת האשראי/.test(kety.at(-1)), "chargeback reported to the manager");
// ביטול
log.length = 0; const r = await cancel(a, e3 + 7 * D);
ok(r.amount > 0 && subs.get(sid(a)).status === 4 && Math.abs(back(sid(a)) - r.amount) < 0.01 && calls("refund") === 1 && a.billing.canceled.refunded && !A.byHand(a), "stopped and unused days refunded alone");
await A.round(e3 + 8 * D); await A.carryOn(a.id, e3 + 9 * D); ok(calls("refund") === 1, "refunded once");
{ const [x, id] = await paid(); await cancel(x, now + H); ok(back(id) > 330 && x.billing.canceled.refunded, "same day: refunded right away"); }
// תשובה שאבדה: הכסף חזר, ולא חוזר שוב
{ const [x, id] = await paid(); fail.refund = { lost: true, n: 1 }; kety.length = 0; log.length = 0; await cancel(x, now + 5 * D); ok(!x.billing.canceled.refunded && subs.get(id).back.length === 1, "answer lost on the way");
  await A.carryOn(x.id, now + 5 * D + 60000); ok(calls("refund") === 1, "does not rush to try again");
  await A.round(now + 6 * D); ok(x.billing.canceled.refunded && subs.get(id).back.length === 1 && calls("refund") === 1 && !kety.length, "found it at Allpay, not sent twice"); }
// הבקשה לא הגיעה בכלל: נשלחת שוב
{ const [x, id] = await paid(); fail.refund = { code: 17, n: 2 }; await cancel(x, now + 5 * D); for (let i = 1; i < 5; i++) await A.round(now + (5 + i) * D); ok(x.billing.canceled.refunded && subs.get(id).back.length === 1, "refused twice, then refunded once"); }
{ const [x, id] = await paid(); fail.gettransactions = { code: 429, n: 1 }; await cancel(x, now + 5 * D); ok(!back(id), "cannot check: nothing sent"); await A.round(now + 6 * D); ok(subs.get(id).back.length === 1 && x.billing.canceled.refunded, "checked and refunded later"); }
{ const [x] = await paid(); fail.refund = { code: 17, n: 99 }; kety.length = 0; await cancel(x, now + 5 * D); for (let i = 1; i < 12; i++) await A.round(now + (5 + i) * D); delete fail.refund; ok(A.byHand(x)?.firm === "Allpay" && kety.length === 1, "refused for days: manager told once"); }
// ביטלו כשהדף פתוח
{ const x = mk(); await A.openPay(x.id, "card", now); await cancel(x, now); await A.settle(x.id, now); ok(subs.get(sid(x)).closed, "canceled: the open page is closed"); }
{ const x = mk(); await A.openPay(x.id, "card", now); await cancel(x, now); charge(sid(x)); await A.settle(x.id, now); ok(x.billing.canceled && back(sid(x)) === 349 && subs.get(sid(x)).status === 4, "paid after cancel: not reactivated, all returned"); }
{ const x = mk(); await A.openPay(x.id, "card", now); subs.get(sid(x)).cur = "USD"; charge(sid(x)); await A.settle(x.id, now); ok(!st(x, now).paid && /צריך לבדוק/.test(kety.at(-1)), "another currency does not activate"); }
// החלפת כרטיס, ומעבר לכל כיוון
{ const [x, id] = await paid(); T.setMethod(x.id, "card", now + 9 * D); await A.openPay(x.id, "card", now + 9 * D); charge(sid(x)); await A.settle(x.id, now + 9 * D); ok(sid(x) !== id && subs.get(id).status === 4 && back(id) > 200 && subs.get(sid(x)).status === 1 && back(sid(x)) === 0 && !x.billing.todo, "new card: old one stopped, unused days returned");
  T.setMethod(x.id, "card", now + 12 * D, "paypal"); ok(x.billing.swap.to === "paypal" && st(x, now + 12 * D).auto, "moving to PayPal: card stays until paid"); const old = sid(x); await A.openPay(x.id, "paypal", now + 12 * D); const p = pal.get(sid(x)); p.status = "ACTIVE"; p.tx.push({ id: "TXA", status: "COMPLETED", time: "2027", amount_with_breakdown: { gross_amount: { value: "349.00", currency_code: "ILS" } } }); await A.settle(x.id, now + 12 * D);
  ok(x.billing.prov === "paypal" && subs.get(old).status === 4 && back(old) > 200 && A.firmOf(x) === "PayPal", "now PayPal, card stopped and refunded");
  T.setMethod(x.id, "card", now + 14 * D); await A.openPay(x.id, "card", now + 14 * D); charge(sid(x)); await A.settle(x.id, now + 14 * D); ok(!x.billing.prov && x.billing.live && p.status === "CANCELLED" && p.back > 200 && A.firmOf(x) === "Allpay", "and back to the card"); }
// שילמו גם וגם
{ const x = mk(); await A.openPay(x.id, "card", now); const c = sid(x); await A.openPay(x.id, "paypal", now); const p = pal.get(sid(x)); p.status = "ACTIVE"; p.tx.push({ id: "TXB", status: "COMPLETED", time: "2027", amount_with_breakdown: { gross_amount: { value: "349.00", currency_code: "ILS" } } }); charge(c); await A.settle(x.id, now); ok(st(x, now).auto && subs.get(c).status === 1 && p.status === "CANCELLED" && p.back === 349, "paid in both: one stays, the other fully returned"); }
{ const [x, id] = await paid(); T.setMethod(x.id, "", now + D); A.plan(x); await A.carryOn(x.id, now + D); ok(subs.get(id).status === 4 && st(x, now + 2 * D).open && back(id) === 0, "card removed: days kept"); }
// מצב ניסיון של Allpay: לקוח אמיתי לא מקבל מנוי בכרטיס מדומה
testMode = 1; { const x = mk(); await A.openPay(x.id, "card", now).then(() => ok(false, "test mode"), e => ok(e.sure && !x.grow.pays.length, "test mode: a real customer cannot pay")); ok((await S.connect()).test, "manager sees test mode"); } testMode = 0;
{ const x = mk(); fail.getpayment = { code: 22, n: 1 }; await A.openPay(x.id, "card", now).catch(() => {}); ok(/מודול המנויים/.test(S.apState.error), "missing module is explained"); }
ok(S.signed({ ...{ order_id: "x", amount: 100.5, items: [{ name: "א" }] }, sign: S.signOf({ order_id: "x", amount: 100.5, items: [{ name: "א" }] }) }) && !S.signed({ order_id: "x", sign: "0" }) && !S.signed(null), "notice signature checked");

// מבחוץ, מול השרת
const boot = async (PO, env, fn) => {
  const W = "http://127.0.0.1:" + PO, dir = fs.mkdtempSync(path.join(os.tmpdir(), "ap2-")), lines = [], srv = spawn(process.execPath, ["src/server.js"], { stdio: "pipe", env: { PATH: process.env.PATH, HOME: process.env.HOME, ...OLD, ...env, DATA_DIR: dir, PORT: PO, ADMIN_CODE: "testcode123", PUBLIC_URL: W } }); srv.stdout.on("data", x => lines.push(String(x))); srv.stderr.on("data", x => lines.push(String(x)));
  const q = async (m, u, ck, body) => { const r = await fetch(W + u, { method: m, redirect: "manual", headers: { ...(ck && { cookie: ck }), ...(body && { "Content-Type": "application/json" }) }, body: body && (typeof body === "string" ? body : JSON.stringify(body)) }); const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch { /* html */ } return { s: r.status, j, t, c: (r.headers.get("set-cookie") || "").split(";")[0] }; };
  try { for (let z = 0; z < 60; z++) { try { await fetch(W + "/health"); break; } catch { await wait(150); } } const ad = (await q("POST", "/api/login", "", { code: "testcode123" })).c; await wait(300); await fn(q, ad, lines, dir); } catch (e) { console.log(e.stack, lines.join("").slice(-1500)); bad++; } finally { srv.kill("SIGKILL"); }
}, wait = (z) => new Promise(r => setTimeout(r, z));
const join = async (q, ad, phone) => { const s = await q("POST", "/api/signup", "", { business: "מספרה", name: "דנה", phone, email: "t@example.com", businessType: "מספרה", plan: "bot", terms: true }); await q("POST", `/api/tenants/${s.j.tenant.id}/approve`, ad, {}); return { c: s.c, id: s.j.tenant.id }; };
await boot("3988", { ...AENV, ...PENV }, async (q, ad, lines, dir) => {
  const g = (await q("GET", "/api/grow", ad)).j; ok(g.allpay.on && g.allpay.ok && !g.allpay.sandbox && g.paypal.ok && !/KEYKEY|pp100|secret-abc/.test(JSON.stringify(g)), "manager sees both connected, never the keys");
  const x = await join(q, ad, "0530000001"), y = await join(q, ad, "0530000002"), U = `/api/billing/${x.id}`; let v = (await q("GET", U, x.c)).j;
  ok(v.grow.card && v.grow.paypal && v.self && !v.cardUrl && !v.bit && !v.payUrl, "customer sees card and PayPal");
  ok((await q("POST", U + "/pay", y.c, { via: "card" })).s === 401 && (await q("POST", U + "/pay", ad, { via: "card" })).s === 403 && (await q("POST", U + "/pay", x.c, { via: "constructor" })).s === 400 && (await q("POST", U + "/method", x.c, { method: "bit" })).s === 400, "only the customer, only real ways");
  const o = await q("POST", U + "/pay", x.c, { via: "card", sum: 5 }), id = o.j.url?.split("/").pop(), hk = new URL(subs.get(id).b.webhook_url).pathname; ok(o.s === 200 && subs.get(id).sum === 349, "price cannot be set from outside");
  const m = { order_id: id, status: 1, amount: 349 }, sg = { ...m, sign: S.signOf(m) };
  ok((await q("POST", hk, "", m)).s === 401 && (await q("POST", "/allpay/hook/" + "0".repeat(48), "", sg)).s === 404 && (await q("POST", hk, "", "{bad")).s === 400, "unsigned, misplaced or broken notice refused");
  ok((await q("POST", hk, "", sg)).s === 200, "signed notice accepted"); await wait(300); ok(!(await q("GET", U, x.c)).j.billing.paid, "but money is checked at Allpay");
  charge(id); await q("POST", hk, "", sg); await wait(400); v = await q("GET", U, x.c); ok(v.j.billing.state === "active" && v.j.billing.auto && v.j.method === "card" && !/smi-/.test(v.t), "paid: active alone");
  ok((await q("POST", U + "/method", x.c, { method: "paypal" })).s === 200 && (await q("GET", U, x.c)).j.swapTo === "paypal", "can choose to move to PayPal"); await q("POST", U + "/method", x.c, { method: "keep" }); ok(!(await q("GET", U, x.c)).j.swap, "and change their mind");
  await q("POST", U + "/cancel", x.c, {}); await wait(500); v = (await q("GET", U, x.c)).j; ok(v.billing.refunded && !v.hand && subs.get(id).status === 4 && back(id) > 0, "cancel: stopped and refunded alone");
  const k = (await q("POST", "/api/tests", ad, {})).j.link.split("/").pop(), page = (await q("GET", "/try/" + k)).t, tr = await q("POST", "/api/try", "", { key: k }), TU = `/api/billing/${tr.j.to.split("/")[3]}`, ti = (await q("POST", TU + "/pay", tr.c, { via: "card" })).j.url.split("/").pop();
  ok(subs.get(ti).sum === 5 && subs.get(ti).b.subscription.end_n === 1 && /5 ₪/.test(page), "test: five shekels, one charge"); charge(ti); await q("GET", TU, tr.c); await wait(300); ok((await q("GET", TU, tr.c)).j.billing.state === "active", "test payment confirmed alone");
  await q("POST", TU + "/cancel", tr.c, {}); await wait(500); ok((await q("GET", TU, tr.c)).j.billing.refunded && back(ti) === 5, "test money returned alone");
  const terms = (await q("GET", "/terms")).t, home = (await q("GET", "/")).t, priv = (await q("GET", "/privacy")).t; ok(/בכרטיס אשראי או ב-PayPal/.test(terms) && !/בביט|Grow/.test(terms) && /Allpay/.test(priv) && /<b>PayPal/.test(priv) && !/Grow/.test(priv) && /pay card/.test(home) && /pay paypal/.test(home) && !/pay bit|grow\.link/.test(home), "terms, privacy and home page match");
  ok(!lines.join("").match(/KEYKEY|secret-abcdef/) && !fs.readdirSync(dir).filter(f => f.endsWith(".json")).some(f => fs.readFileSync(path.join(dir, f), "utf8").includes("KEYKEY")), "keys are never written to the log or the disk");
});
await boot("3989", AENV, async (q, ad) => { const x = await join(q, ad, "0530000001"), v = (await q("GET", `/api/billing/${x.id}`, x.c)).j, terms = (await q("GET", "/terms")).t, priv = (await q("GET", "/privacy")).t; ok(v.grow.card && !v.grow.paypal && !v.payUrl && !/PayPal|Grow/.test(terms) && !/PayPal|Grow/.test(priv), "card alone works too"); });
await boot("3990", { ...AENV, ALLPAY_ENV: "test" }, async (q, ad) => { const x = await join(q, ad, "0530000001"), v = (await q("GET", `/api/billing/${x.id}`, x.c)).j; ok(!v.grow.card && !v.self && v.cardUrl && !/Allpay/.test((await q("GET", "/privacy")).t), "trial setup: customers see no change"); });
console.log(bad + " FAIL"); process.exit(bad ? 1 : 0);
