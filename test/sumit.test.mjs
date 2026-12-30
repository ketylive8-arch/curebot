// כרטיס אשראי מול SUMIT מדומה, לבד ויחד עם PayPal: תשלום, חיוב חודשי, חיוב שנכשל, ביטול, החזר פעם אחת בלבד, ומה שאסור שיקרה.
import http from "node:http"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { spawn } from "node:child_process";
const D = 86400000, H = 3600000, pal = new Map(), custs = new Map(), pages = new Map(), pays = [], recs = [], log = [], fail = {}; let seq = 1000, corp = "123456789", sign = -1;
const srvSM = http.createServer(async (req, res) => {
  const buf = []; for await (const c of req) buf.push(c);
  const b = JSON.parse(Buffer.concat(buf).toString() || "{}"), k = req.url.split("/").slice(-3, -1).join("/"), send = (Data) => { res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify({ Status: 0, UserErrorMessage: null, Data })); }, no = (m) => { res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify({ Status: 1, UserErrorMessage: m, Data: null })); };
  log.push({ k, b });
  if (b.Credentials?.CompanyID !== 5551234 || b.Credentials?.APIKey !== "SUMKEYSUMKEY12") return no("bad key");
  const f = fail[k]; if (f) { if (--f.n <= 0) delete fail[k]; if (f.lost) { act(() => {}, () => {}); return req.socket.destroy(); } return no("refused"); }
  act(send, no);
  function act(send, no) {
    const id = b.Customer?.ID;
    if (k === "companies/getdetails") return send({ Company: { CorporateNumber: corp } });
    if (k === "customers/create") { custs.set(++seq, b.Details); return send({ CustomerID: seq }); }
    if (k === "payments/beginredirect") { if (!custs.has(id) || !(b.Items[0].UnitPrice > 0) || !b.VATIncluded) return no("bad"); pages.set(b.ExternalIdentifier, { b, id }); return send({ RedirectURL: `http://127.0.0.1:${srvSM.address().port}/pay/${b.ExternalIdentifier}` }); }
    if (k === "payments/list") return send({ Payments: pays.slice(b.StartIndex, b.StartIndex + 1000), HasNextPage: pays.length > b.StartIndex + 1000 });
    if (k === "documents/getdetails") return send({ DocumentDownloadURL: `https://127.0.0.1/doc/${b.DocumentID}` });
    if (k === "recurring/listforcustomer") return send({ RecurringItems: recs.filter(r => r.c === id && (b.IncludeInactive || [0, 11, 12, 14].includes(r.Status))) });
    if (k === "recurring/charge") { const r = { ID: ++seq, c: id, Status: 12, b }; recs.push(r); return send({ RecurringCustomerItemIDs: [r.ID] }); }
    if (k === "recurring/cancel") { const r = recs.find(x => x.ID === b.RecurringCustomerItemID && x.c === id); if (!r) return no("none"); r.Status = 1; return send({}); }
    if (k === "payments/charge") { const n = -b.Items[0].UnitPrice; if (!(n > 0) || !b.SupportCredit) return no("bad"); if (back(id) + n > got(id) + 0.001) return no("too much"); const p = { ID: ++seq, CustomerID: id, ValidPayment: true, Amount: sign * n, Currency: 0, refund: n }; pays.push(p); return send({ Payment: p }); }
    res.writeHead(404); res.end();
  }
});
const got = (c) => pays.filter(p => p.CustomerID === c && !p.refund).reduce((n, p) => n + p.Amount, 0), back = (c) => pays.filter(p => p.CustomerID === c && p.refund).reduce((n, p) => n + p.refund, 0);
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
await new Promise(r => srvSM.listen(0, "127.0.0.1", r)); await new Promise(r => srvPP.listen(0, "127.0.0.1", r));
const AENV = { SUMIT_API: `http://127.0.0.1:${srvSM.address().port}`, SUMIT_COMPANY_ID: "5551234", SUMIT_API_KEY: "SUMKEYSUMKEY12", SUMIT_ENV: "live" }, PENV = { PAYPAL_API: `http://127.0.0.1:${srvPP.address().port}`, PAYPAL_CLIENT_ID: "client-id-1234", PAYPAL_SECRET: "secret-abcdef" }, OLD = { CARD_URL: "https://pay.grow.link/abc", BIT_PHONE: "0501234567", PAYMENT_URL: "https://paypal.me/x", OWNER_NUMBER: "972541234567" };
Object.assign(process.env, AENV, PENV, OLD, { DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), "sm-")) });
const S = await import("../src/sumit.js"), T = await import("../src/tenants.js"), B = await import("../src/billing.js"), A = await import("../src/autopay.js"), Y = await import("../src/pay.js");
let bad = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) bad++; };
const real = Date.now; let skew = 0; Date.now = () => real() + (skew += 20000); // רשימת התשלומים נשמרת 15 שניות. כאן כל רגע הוא חדש
const said = [], kety = []; A.out.customer = (t, x) => said.push(x); A.out.kety = (x) => kety.push(x);
const charge = (c, x = {}) => pays.push({ ID: ++seq, CustomerID: c, ValidPayment: true, Amount: 349, Currency: 0, DocumentID: ++seq, RecurringCustomerItemIDs: null, ...x });
const rec = (c) => recs.filter(r => r.c === c), renew = (c, x = {}) => { const r = rec(c).at(-1); r.Status = 0; charge(c, { RecurringCustomerItemIDs: [r.ID], ...x }); };
const calls = (k) => log.filter(x => x.k === k).length;
let n = 0; const now = Date.UTC(2027, 0, 10, 9), st = (t, at) => B.billingState(t, at), cid = (t) => Number(t.grow.pays.at(-1).processToken), ppid = (t) => t.grow.pays.at(-1).processId;
const mk = (at = now) => { const { id } = T.createTenant({ name: "עסק " + ++n, ownerNumber: "05012345" + (10 + n) }).tenant, t = T.getTenant(id); t.contact = { name: "דנה", email: "d@example.com" }; t.billing = B.newBilling(at - 7 * D); return t; };
const paid = async (at = now) => { const t = mk(at); await A.openPay(t.id, "card", at); charge(cid(t)); await A.settle(t.id, at); return [t, cid(t)]; };
const cancel = async (t, at) => { const r = T.cancelBilling(t.id, at); A.voidPays(t); A.plan(t); await A.carryOn(t.id, at); return r; };

const c0 = await S.connect(); ok(c0.ok && !c0.test, "keys checked");
ok(!B.CARD_URL && !B.BIT_PHONE && !B.PAYMENT_URL && Y.payMethods().join() === "card,paypal" && /בכרטיס אשראי או ב-PayPal, מהאזור האישי/.test(B.reminderText(mk())), "card first, PayPal second, Grow and manual ways gone");
const a = mk(), url = await A.openPay(a.id, "card", now), pg = pages.get(ppid(a)).b, ca = cid(a);
ok(url.endsWith("/pay/" + ppid(a)) && pg.Items[0].UnitPrice === 349 && pg.PreventSavingPaymentMethod === false && custs.get(ca).EmailAddress === "d@example.com" && custs.get(ca).SearchMode === 1, "349, invoice goes to the customer");
ok(await A.openPay(a.id, "card", now) === url, "same page is reused");
await A.settle(a.id, now); ok(!st(a, now).paid && !rec(ca).length, "opening the page does not activate");
charge(9999999); await A.settle(a.id, now); ok(!st(a, now).paid, "someone else's payment does not activate");
pays.push({ ID: ++seq, CustomerID: ca, ValidPayment: false, Amount: 349, Currency: 0 }); await A.settle(a.id, now); ok(!st(a, now).paid, "a refused payment does not activate");
charge(ca); await Promise.all([A.settle(a.id, now), A.settle(a.id, now), A.round(now)]);
ok(st(a, now).state === "active" && a.billing.live && a.billing.method === "card" && a.billing.history.filter(x => x.type === "paid").length === 1 && said.length === 1, "active once, told once");
ok(rec(ca).length === 1 && rec(ca)[0].b.Items[0].Date_Start === "2027-02-10" && rec(ca)[0].b.Items[0].UnitPrice === 349 && rec(ca)[0].b.Items[0].Duration_Months === 1 && rec(ca)[0].b.Items[0].Recurrence === 0, "one monthly charge, starting next month");
ok(/\/doc\//.test(a.billing.history.at(-1).invoice || ""), "invoice is in the customer area");
ok(!/smi-|grow"|SUMKEY/.test(JSON.stringify(T.publicTenant(a)) + JSON.stringify(T.listTenants())), "payment ids never leave the server");
await A.openPay(a.id, "card", now).then(() => ok(false, "second subscription"), e => ok(e.sure, "active: cannot pay again"));
log.length = 0; for (let i = 1; i < 20; i++) await A.round(now + i * D); ok(!log.length, "no calls to SUMIT during a quiet month");
const e1 = a.billing.paidUntil; renew(ca); await A.round(e1 + H); await A.round(e1 + 8 * H); ok(a.billing.paidUntil === B.addMonths(now, 2) && a.billing.history.filter(x => x.type === "renew").length === 1 && /\/doc\//.test(a.billing.history.at(-1).invoice || ""), "monthly charge renews once, with invoice");
const e2 = a.billing.paidUntil; await A.round(e2 + H); ok(st(a, e2 + H).open, "charge is a little late: still answering");
rec(ca)[0].Status = 14; await A.round(e2 + 8 * H); ok(st(a, e2 + 8 * H).state === "past_due" && /SUMIT ינסו/.test(said.at(-1)), "failed charge stops and tells");
renew(ca); await A.round(e2 + 3 * D); ok(st(a, e2 + 3 * D).open, "later success reopens");
{ log.length = 0; const r = await cancel(a, e2 + 7 * D); ok(r.amount > 0 && rec(ca)[0].Status === 1 && Math.abs(back(ca) - r.amount) < 0.01 && calls("payments/charge") === 1 && a.billing.canceled.refunded && !A.byHand(a), "stopped and unused days refunded alone");
  await A.round(e2 + 8 * D); await A.carryOn(a.id, e2 + 9 * D); ok(calls("payments/charge") === 1, "refunded once"); }
{ const [x, c] = await paid(); await cancel(x, now + H); ok(back(c) > 330 && x.billing.canceled.refunded && rec(c)[0].Status === 1, "same day: refunded right away"); }
// גם אם SUMIT מציגים החזר כסכום חיובי, הוא לא נחשב תשלום חדש
{ sign = 1; const [x, c] = await paid(); await cancel(x, now + 5 * D); const was = back(c); for (let i = 6; i < 9; i++) { await A.settle(x.id, now + i * D); x.billing.paidUntil && await A.carryOn(x.id, now + i * D); } ok(was > 0 && back(c) === was && x.billing.canceled.refunded, "a refund is never mistaken for a payment"); sign = -1; }
{ const [x, c] = await paid(); fail["payments/charge"] = { lost: true, n: 1 }; kety.length = 0; log.length = 0; await cancel(x, now + 5 * D); ok(!x.billing.canceled.refunded && back(c) > 0, "answer lost on the way");
  await A.carryOn(x.id, now + 5 * D + 60000); ok(calls("payments/charge") === 1, "does not rush to try again"); await A.round(now + 6 * D); ok(x.billing.canceled.refunded && calls("payments/charge") === 1 && !kety.length, "found it at SUMIT, not sent twice"); }
{ const [x, c] = await paid(); fail["payments/charge"] = { n: 2 }; const r = await cancel(x, now + 5 * D); for (let i = 1; i < 5; i++) await A.round(now + (5 + i) * D); ok(x.billing.canceled.refunded && Math.abs(back(c) - r.amount) < 0.01, "no balance yet: tried again, refunded once"); }
{ const [x, c] = await paid(); fail["payments/list"] = { n: 1 }; await cancel(x, now + 5 * D); ok(!back(c), "cannot check: nothing sent"); await A.round(now + 6 * D); ok(x.billing.canceled.refunded, "checked and refunded later"); }
{ const [x] = await paid(); fail["payments/charge"] = { n: 99 }; kety.length = 0; await cancel(x, now + 5 * D); for (let i = 1; i < 12; i++) await A.round(now + (5 + i) * D); delete fail["payments/charge"]; ok(A.byHand(x)?.firm === "SUMIT" && kety.length === 1, "refused for days: manager told once"); }
// פתיחת החיוב החודשי: תשובה שאבדה לא פותחת שניים
{ const x = mk(); await A.openPay(x.id, "card", now); charge(cid(x)); fail["recurring/charge"] = { lost: true, n: 1 }; await A.settle(x.id, now); const c = cid(x); ok(st(x, now).auto && rec(c).length === 1 && !x.grow.orders[0].sub, "monthly charge answer lost"); await A.round(now + H); ok(rec(c).length === 1 && x.grow.orders[0].sub === rec(c)[0].ID, "found, not opened twice"); }
{ const x = mk(); await A.openPay(x.id, "card", now); charge(cid(x)); fail["recurring/charge"] = { lost: true, n: 1 }; await A.settle(x.id, now); await cancel(x, now + 60000); ok(rec(cid(x))[0].Status === 1, "canceled meanwhile: that one is stopped too"); }
{ const x = mk(); await A.openPay(x.id, "card", now); charge(cid(x)); fail["recurring/charge"] = { n: 5 }; kety.length = 0; await A.settle(x.id, now); for (let i = 1; i < 9; i++) await A.round(now + i * D); ok(rec(cid(x)).length === 1 && kety.filter(k => /עוד לא נפתח/.test(k)).length === 1, "keeps trying, manager told"); }
{ const x = mk(); await A.openPay(x.id, "card", now); charge(cid(x)); await A.round(now + 60000); ok(st(x, now).auto && rec(cid(x)).length === 1, "paid and closed the page: activated by the regular check"); }
// ביטלו כשהדף פתוח
{ const x = mk(); await A.openPay(x.id, "card", now); await cancel(x, now); charge(cid(x)); await A.settle(x.id, now); ok(x.billing.canceled && back(cid(x)) === 349 && !rec(cid(x)).length, "paid after cancel: not reactivated, all returned"); }
{ const x = mk(); await A.openPay(x.id, "card", now); charge(cid(x), { Currency: 1 }); await A.settle(x.id, now); ok(!st(x, now).paid && /צריך לבדוק/.test(kety.at(-1)), "another currency does not activate"); }
{ const x = mk(); await A.openPay(x.id, "card", now); charge(cid(x), { Amount: 1 }); await A.settle(x.id, now); ok(!st(x, now).paid, "another sum does not activate"); }
const ppPay = (x, tx) => { const p = pal.get(ppid(x)); p.status = "ACTIVE"; p.tx.push({ id: tx, status: "COMPLETED", time: "2027", amount_with_breakdown: { gross_amount: { value: "349.00", currency_code: "ILS" } } }); return p; };
{ const [x, c] = await paid(); T.setMethod(x.id, "card", now + 9 * D); await A.openPay(x.id, "card", now + 9 * D); charge(cid(x)); await A.settle(x.id, now + 9 * D); const c2 = cid(x); ok(c2 !== c && rec(c)[0].Status === 1 && back(c) > 200 && rec(c2)[0].Status === 12 && back(c2) === 0 && !x.billing.todo, "new card: old one stopped, unused days returned to the old card");
  T.setMethod(x.id, "card", now + 12 * D, "paypal"); await A.openPay(x.id, "paypal", now + 12 * D); const p = ppPay(x, "TXA"); await A.settle(x.id, now + 12 * D); ok(x.billing.prov === "paypal" && rec(c2)[0].Status === 1 && back(c2) > 200 && A.firmOf(x) === "PayPal", "now PayPal, card stopped and refunded");
  T.setMethod(x.id, "card", now + 14 * D); await A.openPay(x.id, "card", now + 14 * D); charge(cid(x)); await A.settle(x.id, now + 14 * D); ok(!x.billing.prov && x.billing.live && p.status === "CANCELLED" && p.back > 200 && A.firmOf(x) === "SUMIT" && rec(cid(x)).length === 1, "and back to the card"); }
{ const x = mk(); await A.openPay(x.id, "card", now); const c = cid(x); await A.openPay(x.id, "paypal", now); const p = ppPay(x, "TXB"); charge(c); await A.settle(x.id, now); ok(st(x, now).auto && rec(c)[0]?.Status === 12 && p.status === "CANCELLED" && p.back === 349, "paid in both: one stays, the other fully returned"); }
{ const [x, c] = await paid(); T.setMethod(x.id, "", now + D); A.plan(x); await A.carryOn(x.id, now + D); ok(rec(c)[0].Status === 1 && st(x, now + 2 * D).open && back(c) === 0, "card removed: days kept"); }
{ const [x, c] = await paid(); rec(c)[0].Status = 3; await A.round(x.billing.paidUntil + H); ok(st(x, x.billing.paidUntil + H).state === "past_due", "SUMIT gave up on the card: stops"); const at = x.billing.paidUntil + D; await A.openPay(x.id, "card", at); charge(cid(x)); await A.settle(x.id, at); ok(st(x, at).open && rec(cid(x)).length === 1, "paid again with another card"); }
corp = "999999998"; await S.connect(); { const x = mk(); await A.openPay(x.id, "card", now).then(() => ok(false, "trial account"), e => ok(e.sure && !x.grow.pays.length, "SUMIT trial account: a real customer cannot pay")); } corp = "123456789"; await S.connect();
Date.now = real; log.length = 0; { const x = mk(), y = mk(); await A.openPay(x.id, "card", now); await A.openPay(y.id, "card", now); log.length = 0; for (let i = 0; i < 5; i++) { await A.settle(x.id, now); await A.settle(y.id, now); } ok(calls("payments/list") <= 1, "one list serves every customer"); }

// מבחוץ, מול השרת
const boot = async (PO, env, fn) => {
  const W = "http://127.0.0.1:" + PO, dir = fs.mkdtempSync(path.join(os.tmpdir(), "ap2-")), lines = [], srv = spawn(process.execPath, ["src/server.js"], { stdio: "pipe", env: { PATH: process.env.PATH, HOME: process.env.HOME, ...OLD, ...env, DATA_DIR: dir, PORT: PO, ADMIN_CODE: "testcode123", PUBLIC_URL: W } }); srv.stdout.on("data", x => lines.push(String(x))); srv.stderr.on("data", x => lines.push(String(x)));
  const q = async (m, u, ck, body) => { const r = await fetch(W + u, { method: m, redirect: "manual", headers: { ...(ck && { cookie: ck }), ...(body && { "Content-Type": "application/json" }) }, body: body && (typeof body === "string" ? body : JSON.stringify(body)) }); const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch { /* html */ } return { s: r.status, j, t, c: (r.headers.get("set-cookie") || "").split(";")[0] }; };
  try { for (let z = 0; z < 60; z++) { try { await fetch(W + "/health"); break; } catch { await wait(150); } } const ad = (await q("POST", "/api/login", "", { code: "testcode123" })).c; await wait(300); await fn(q, ad, lines, dir); } catch (e) { console.log(e.stack, lines.join("").slice(-1500)); bad++; } finally { srv.kill("SIGKILL"); }
}, wait = (z) => new Promise(r => setTimeout(r, z));
const join = async (q, ad, phone) => { const s = await q("POST", "/api/signup", "", { business: "מספרה", name: "דנה", phone, email: "t@example.com", businessType: "מספרה", plan: "bot", terms: true }); await q("POST", `/api/tenants/${s.j.tenant.id}/approve`, ad, {}); return { c: s.c, id: s.j.tenant.id }; };
await boot("3988", { ...AENV, ...PENV }, async (q, ad, lines, dir) => {
  const g = (await q("GET", "/api/grow", ad)).j; ok(g.sumit.on && g.sumit.ok && !g.sumit.sandbox && g.paypal.ok && !/SUMKEY|5551234|secret-abc/.test(JSON.stringify(g)), "manager sees both connected, never the keys");
  const x = await join(q, ad, "0530000001"), y = await join(q, ad, "0530000002"), U = `/api/billing/${x.id}`; let v = (await q("GET", U, x.c)).j;
  ok(v.grow.card && v.grow.paypal && v.self && !v.cardUrl && !v.bit && !v.payUrl, "customer sees card and PayPal");
  ok((await q("POST", U + "/pay", y.c, { via: "card" })).s === 401 && (await q("POST", U + "/pay", ad, { via: "card" })).s === 403 && (await q("POST", U + "/pay", x.c, { via: "constructor" })).s === 400 && (await q("POST", U + "/method", x.c, { method: "bit" })).s === 400, "only the customer, only real ways");
  const o = await q("POST", U + "/pay", x.c, { via: "card", sum: 5 }), p = pages.get(o.j.url?.split("/").pop()); ok(o.s === 200 && p.b.Items[0].UnitPrice === 349, "price cannot be set from outside");
  await q("GET", "/pay/done?OG-PaymentID=1&OG-ExternalIdentifier=" + p.b.ExternalIdentifier, x.c); ok(!(await q("GET", U, x.c)).j.billing.paid, "coming back from the page proves nothing");
  charge(p.id); await wait(16000); await q("GET", U, x.c); await wait(500); v = await q("GET", U, x.c); ok(v.j.billing.state === "active" && v.j.billing.auto && v.j.method === "card" && !/smi-/.test(v.t) && rec(p.id).length === 1, "paid: active alone");
  await q("POST", U + "/cancel", x.c, {}); await wait(600); v = (await q("GET", U, x.c)).j; ok(v.billing.refunded && !v.hand && rec(p.id)[0].Status === 1 && back(p.id) > 0, "cancel: stopped and refunded alone");
  const terms = (await q("GET", "/terms")).t, home = (await q("GET", "/")).t, priv = (await q("GET", "/privacy")).t; ok(/בכרטיס אשראי או ב-PayPal/.test(terms) && !/בביט|Grow|Allpay/.test(terms) && /<b>SUMIT/.test(priv) && /<b>PayPal/.test(priv) && !/Grow|Allpay/.test(priv) && /pay card/.test(home) && /pay paypal/.test(home) && !/pay bit|grow\.link/.test(home), "terms, privacy and home page match");
  ok((await q("POST", "/allpay/hook/" + "0".repeat(48), "", {})).s === 404 && !lines.join("").match(/SUMKEY|secret-abcdef/) && !fs.readdirSync(dir).filter(f => f.endsWith(".json")).some(f => fs.readFileSync(path.join(dir, f), "utf8").includes("SUMKEY")), "keys are never written to the log or the disk");
});
await boot("3989", AENV, async (q, ad) => { const x = await join(q, ad, "0530000001"), v = (await q("GET", `/api/billing/${x.id}`, x.c)).j, terms = (await q("GET", "/terms")).t, priv = (await q("GET", "/privacy")).t; ok(v.grow.card && !v.grow.paypal && !v.payUrl && !/PayPal|Grow/.test(terms) && !/PayPal|Grow/.test(priv), "card alone works too"); });
// מפתחות בלי SUMIT_ENV=live: רק חשבון הבדיקה
await boot("3990", { ...AENV, ...PENV, SUMIT_ENV: "" }, async (q, ad) => {
  const x = await join(q, ad, "0530000001"), v = (await q("GET", `/api/billing/${x.id}`, x.c)).j; ok(!v.grow.card && v.grow.paypal && !/SUMIT/.test((await q("GET", "/privacy")).t) && (await q("POST", `/api/billing/${x.id}/pay`, x.c, { via: "card" })).s === 400 && (await q("GET", "/api/grow", ad)).j.sumit.sandbox, "before opening: customers see no change");
  const k = (await q("POST", "/api/tests", ad, {})).j.link.split("/").pop(), tr = await q("POST", "/api/try", "", { key: k }), TU = `/api/billing/${tr.j.to.split("/")[3]}`, tp = pages.get((await q("POST", TU + "/pay", tr.c, { via: "card" })).j.url.split("/").pop());
  ok(tp.b.Items[0].UnitPrice === 1, "test account pays one shekel by card"); charge(tp.id, { Amount: 1 }); await q("GET", TU, tr.c); await wait(500); ok((await q("GET", TU, tr.c)).j.billing.state === "active" && !rec(tp.id).length, "test payment confirmed alone, no monthly charge");
  await q("POST", TU + "/cancel", tr.c, {}); await wait(600); ok((await q("GET", TU, tr.c)).j.billing.refunded && back(tp.id) === 1, "test money returned alone");
});
console.log(bad + " FAIL"); process.exit(bad ? 1 : 0);
