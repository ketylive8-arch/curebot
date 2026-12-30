// כרטיס אשראי דרך Grow ליד PayPal, שניהם מדומים: תשלום, חידוש, מעבר ביניהם, ביטול והחזר, והעמודים הציבוריים.
import http from "node:http"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { spawn } from "node:child_process";
const D = 86400000, H = 3600000, pal = new Map(), procs = new Map(), log = [], fail = {}; let seq = 1000;
const grow = http.createServer(async (req, res) => {
  const buf = []; for await (const c of req) buf.push(c);
  const f = Object.fromEntries(await new Response(Buffer.concat(buf), { headers: { "Content-Type": req.headers["content-type"] } }).formData()), m = req.url.split("/").pop();
  log.push({ m, f });
  const ok = (data) => res.end(JSON.stringify({ status: 1, err: "", data })), no = (id) => res.end(JSON.stringify({ status: 0, err: { id, message: "לא" }, data: "" }));
  res.setHeader("Content-Type", "application/json");
  if (fail[m]) { const x = fail[m]; if (x === "drop") return req.socket.destroy(); return no(x); }
  if (m === "createPaymentProcess") { const id = String(++seq); procs.set(id, { token: "pt" + id, f, tx: [] }); return ok({ processId: id, processToken: "pt" + id, url: `http://127.0.0.1:${grow.address().port}/pay/${id}` }); }
  if (m === "getPaymentProcessInfo") { const p = procs.get(f.processId); return p && p.token === f.processToken ? ok({ transactions: p.tx }) : no(730); }
  if (m === "getTransactionInfo") { for (const [id, p] of procs) for (const x of p.tx) if (x.transactionId === f.transactionId && x.transactionToken === f.transactionToken) return ok({ ...x, directDebitId: p.f.pageCode === "monthpage" ? "9" + id : "", processId: id, processToken: p.token }); return no(716); }
  ok("");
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
await new Promise(r => grow.listen(0, "127.0.0.1", r)); await new Promise(r => srvPP.listen(0, "127.0.0.1", r));
const GENV = { GROW_API: `http://127.0.0.1:${grow.address().port}`, GROW_USER_ID: "user1234", GROW_PAGE_CODE: "monthpage", GROW_PAGE_CODE_ONCE: "oncepage", GROW_WEBHOOK_KEY: "HOOK1" }, PENV = { PAYPAL_API: `http://127.0.0.1:${srvPP.address().port}`, PAYPAL_CLIENT_ID: "client-id-1234", PAYPAL_SECRET: "secret-abcdef" }, OLD = { CARD_URL: "https://pay.grow.link/abc", BIT_PHONE: "0501234567", PAYMENT_URL: "https://paypal.me/x", OWNER_NUMBER: "972541234567" };
Object.assign(process.env, GENV, PENV, OLD, { DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), "both-")) });
const T = await import("../src/tenants.js"), B = await import("../src/billing.js"), A = await import("../src/autopay.js"), Y = await import("../src/pay.js");
let bad = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) bad++; };
const said = [], kety = []; A.out.customer = (t, x) => said.push(x); A.out.kety = (x) => kety.push(x);
const calls = (m) => log.filter(x => x.m === m), pid = (t) => t.grow.pays.at(-1).processId;
const pay = (id) => { const x = String(++seq); procs.get(id).tx.push({ transactionId: x, transactionToken: "tk" + x, asmachta: "as" + x, statusCode: "2", sum: procs.get(id).f.sum, paymentType: "1", transactionTypeId: "1", cardExp: "1129" }); return x; };
const ppPay = (x, tx) => { const p = pal.get(pid(x)); p.status = "ACTIVE"; p.tx.push({ id: tx, status: "COMPLETED", time: "2027", amount_with_breakdown: { gross_amount: { value: "349.00", currency_code: "ILS" } } }); return p; };
let n = 0; const now = Date.UTC(2027, 0, 10, 9), st = (t, at) => B.billingState(t, at);
const mk = () => { const { id } = T.createTenant({ name: "עסק " + ++n, ownerNumber: "05012345" + (10 + n) }).tenant, t = T.getTenant(id); t.contact = { name: "דנה", email: "d@example.com" }; t.billing = B.newBilling(now - 7 * D); return t; };
const cancel = async (t, at) => { const r = T.cancelBilling(t.id, at); A.voidPays(t); A.plan(t); await A.carryOn(t.id, at); return r; };

ok(Y.payMethods().join() === "card,paypal" && !B.CARD_URL && !B.BIT_PHONE && !B.PAYMENT_URL && /בכרטיס אשראי או ב-PayPal, מהאזור האישי/.test(B.reminderText(mk())), "card and PayPal, no manual ways");
const a = mk(); await A.openPay(a.id, "card", now); ok(calls("createPaymentProcess")[0].f.sum === "349" && calls("createPaymentProcess")[0].f.pageCode === "monthpage", "card opens Grow, monthly, 349");
await A.openPay(a.id, "bit", now).then(() => ok(false, "bit"), e => ok(e.sure, "no other way opens"));
await A.settle(a.id, now); ok(!st(a, now).paid, "opening is not paying");
pay(pid(a)); await A.round(now + 300000); ok(st(a, now).auto && a.billing.live && !a.billing.prov && A.firmOf(a) === "Grow", "paid and closed the page: active alone");
const e1 = a.billing.paidUntil; pay(pid(a)); await A.round(e1 + H); ok(a.billing.paidUntil === B.addMonths(now + 300000, 2), "renews alone");
const g1 = pid(a); T.setMethod(a.id, "card", e1 + 9 * D, "paypal"); await A.openPay(a.id, "paypal", e1 + 9 * D); log.length = 0; const p = ppPay(a, "TXA"); await A.settle(a.id, e1 + 9 * D);
ok(a.billing.prov === "paypal" && A.firmOf(a) === "PayPal" && calls("updateDirectDebit").length === 1 && calls("refundTransaction").length === 1 && Number(calls("refundTransaction")[0].f.refundSum) > 200, "moved to PayPal: Grow stopped, unused days returned");
T.setMethod(a.id, "card", e1 + 12 * D); await A.openPay(a.id, "card", e1 + 12 * D); pay(pid(a)); await A.settle(a.id, e1 + 12 * D);
ok(pid(a) !== g1 && !a.billing.prov && a.billing.live && p.status === "CANCELLED" && p.back > 200, "back to the card: PayPal stopped and refunded");
{ log.length = 0; const r = await cancel(a, e1 + 15 * D); ok(calls("updateDirectDebit").length === 1 && Number(calls("refundTransaction")[0].f.refundSum) === r.amount && a.billing.canceled.refunded && !A.byHand(a), "cancel: stopped and refunded alone"); }
{ const x = mk(); await A.openPay(x.id, "card", now); const c = pid(x); await A.openPay(x.id, "paypal", now); const q = ppPay(x, "TXB"); pay(c); await A.settle(x.id, now); ok(st(x, now).auto && x.grow.orders.filter(o => !o.stop).length === 1 && q.status === "CANCELLED" && q.back === 349, "paid in both: one stays, the other returned"); }

// מבחוץ, מול השרת
const boot = async (PO, env, fn) => {
  const W = "http://127.0.0.1:" + PO, dir = fs.mkdtempSync(path.join(os.tmpdir(), "ap2-")), lines = [], srv = spawn(process.execPath, ["src/server.js"], { stdio: "pipe", env: { PATH: process.env.PATH, HOME: process.env.HOME, ...OLD, ...env, DATA_DIR: dir, PORT: PO, ADMIN_CODE: "testcode123", PUBLIC_URL: W } }); srv.stdout.on("data", x => lines.push(String(x))); srv.stderr.on("data", x => lines.push(String(x)));
  const q = async (m, u, ck, body) => { const r = await fetch(W + u, { method: m, redirect: "manual", headers: { ...(ck && { cookie: ck }), ...(body && { "Content-Type": "application/json" }) }, body: body && (typeof body === "string" ? body : JSON.stringify(body)) }); const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch { /* html */ } return { s: r.status, j, t, c: (r.headers.get("set-cookie") || "").split(";")[0] }; };
  try { for (let z = 0; z < 60; z++) { try { await fetch(W + "/health"); break; } catch { await wait(150); } } const ad = (await q("POST", "/api/login", "", { code: "testcode123" })).c; await wait(300); await fn(q, ad, lines, dir); } catch (e) { console.log(e.stack, lines.join("").slice(-1500)); bad++; } finally { srv.kill("SIGKILL"); }
}, wait = (z) => new Promise(r => setTimeout(r, z));
const join = async (q, ad, phone) => { const s = await q("POST", "/api/signup", "", { business: "מספרה", name: "דנה", phone, email: "t@example.com", businessType: "מספרה", plan: "bot", terms: true }); await q("POST", `/api/tenants/${s.j.tenant.id}/approve`, ad, {}); return { c: s.c, id: s.j.tenant.id }; };
await boot("3991", { ...GENV, ...PENV }, async (q, ad) => {
  const g = (await q("GET", "/api/grow", ad)).j; ok(g.on && g.paypal.ok && !g.sumit.on && !/user1234|monthpage|secret-abc/.test(JSON.stringify(g)), "manager sees both, never the keys");
  const x = await join(q, ad, "0530000001"), U = `/api/billing/${x.id}`; let v = (await q("GET", U, x.c)).j; ok(v.self && v.grow.card && v.grow.paypal && !v.grow.bit && !v.cardUrl && !v.payUrl, "customer sees card and PayPal");
  const o = await q("POST", U + "/pay", x.c, { via: "card", sum: 5 }), id = o.j.url.split("/").pop(); ok(procs.get(id).f.sum === "349", "price cannot be set from outside");
  pay(id); await wait(3100); await q("GET", U, x.c); await wait(500); v = (await q("GET", U, x.c)).j; ok(v.billing.state === "active" && v.billing.auto && v.method === "card", "paid: active alone");
  const terms = (await q("GET", "/terms")).t, priv = (await q("GET", "/privacy")).t, home = (await q("GET", "/")).t; ok(/בכרטיס אשראי או ב-PayPal/.test(terms) && !/בביט/.test(terms) && /<b>Grow:/.test(priv) && /<b>PayPal/.test(priv) && !/SUMIT|ביט ו-/.test(priv) && /pay card/.test(home) && /pay paypal/.test(home) && !/pay bit|grow\.link/.test(home), "terms, privacy and home page match");
});
await boot("3992", { ...GENV, ...PENV, GROW_ENV: "sandbox" }, async (q, ad) => { const x = await join(q, ad, "0530000001"), v = (await q("GET", `/api/billing/${x.id}`, x.c)).j; ok(!v.grow.card && v.grow.paypal && !/Grow/.test((await q("GET", "/privacy")).t), "Grow trial mode: customers see no change"); });
console.log(bad + " FAIL"); process.exit(bad ? 1 : 0);
