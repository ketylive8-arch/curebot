// תשלומים אוטומטיים מול Grow מדומה: תשלום, חידוש, חיוב שנכשל, קבלות, ביטול, החזר, ומה שאסור שיקרה.
import http from "node:http"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { spawn } from "node:child_process";
const D = 86400000, procs = new Map(), log = [], fail = {}; let seq = 100;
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
await new Promise(r => grow.listen(0, "127.0.0.1", r));
const API = `http://127.0.0.1:${grow.address().port}`, ENV = { GROW_API: API, GROW_USER_ID: "user1234", GROW_PAGE_CODE: "monthpage", GROW_PAGE_CODE_ONCE: "oncepage", GROW_WEBHOOK_KEY: "HOOK1", OWNER_NUMBER: "972541234567" };
Object.assign(process.env, ENV, { DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), "auto-")) });
const T = await import("../src/tenants.js"), B = await import("../src/billing.js"), A = await import("../src/autopay.js");
let bad = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) bad++; };
const said = [], kety = []; A.out.customer = (t, x) => said.push([t.id, x]); A.out.kety = (x) => kety.push(x);
const pay = (pid, sum) => { const id = String(++seq); procs.get(pid).tx.push({ transactionId: id, transactionToken: "tk" + id, asmachta: "as" + id, statusCode: "2", sum: String(sum ?? procs.get(pid).f.sum), paymentType: "1", transactionTypeId: "1", cardExp: "1129" }); return id; };
let n = 0; const mk = (x = {}) => { const { id } = T.createTenant({ name: "עסק " + ++n, ownerNumber: "05012345" + (10 + n) }).tenant, t = T.getTenant(id); t.contact = { name: "דנה", email: "d@example.com" }; t.billing = B.newBilling(now - 7 * D); /* הניסיון נגמר */ Object.assign(t, x); return t; };
const now = Date.UTC(2027, 0, 10, 9), st = (t, at) => B.billingState(t, at), calls = (m) => log.filter(x => x.m === m), pid = (t) => t.grow.pays.at(-1).processId;
const cancel = async (t, at) => { const r = T.cancelBilling(t.id, at); A.voidPays(t); A.plan(t); await A.carryOn(t.id, at); return r; };

// תשלום ראשון
const a = mk(); const url = await A.openPay(a.id, "card", now), c0 = calls("createPaymentProcess")[0].f;
ok(url.startsWith(API) && c0.sum === "349" && c0.pageCode === "monthpage" && c0["pageField[fullName]"].includes(" ") && c0["pageField[phone]"] === "0501234511", "personal page: server price, two names, local phone");
ok(await A.openPay(a.id, "card", now) === url && calls("createPaymentProcess").length === 1, "same page is reused");
await A.settle(a.id, now); ok(!st(a, now).paid, "opening the page is not paying");
const tx1 = pay(pid(a)); await Promise.all([A.settle(a.id, now), A.settle(a.id, now), A.settle(a.id, now)]);
ok(st(a, now).state === "active" && a.billing.live && a.billing.history.filter(x => x.type === "paid").length === 1, "confirmed with Grow, activated once");
ok(calls("approveTransaction").length === 1 && calls("approveTransaction")[0].f.transactionId === tx1, "acknowledged to Grow");
ok(said.length === 1 && /349 ₪ התקבל/.test(said[0][1]), "customer told once");
ok(!JSON.stringify(T.publicTenant(a)).match(/processToken|"grow"|tk1/) && !JSON.stringify(T.listTenants()).match(/processToken/), "payment ids never leave the server");
A.onInvoice(a.grow.pays[0].ref, { transactionId: tx1, invoiceNumber: "41", invoiceUrl: "https://meshulam.co.il/s/abc" });
ok(a.billing.history.at(-1).invoice === "https://meshulam.co.il/s/abc", "receipt attached");
ok(!A.onInvoice("0".repeat(40), { invoiceUrl: "https://meshulam.co.il/x" }) && !A.onPaid("__proto__"), "unknown address refused");
await A.openPay(a.id, "card", now).then(() => ok(false, "second subscription"), e => ok(e.sure, "active: cannot pay again"));

// חידוש חודשי
const end = a.billing.paidUntil, hook = (x) => A.onHook({ webhookKey: "HOOK1", directDebitId: "9" + a.grow.orders[0].processId, paymentSum: 349, ...x }, x.at);
ok(T.renewCards(end + D).length === 0 && a.billing.paidUntil === end && st(a, end + D).open, "never renewed on a guess, stays open meanwhile");
await A.onHook({ transactionCode: "c0", invoiceNumber: "42", invoiceUrl: "https://secure.meshulam.co.il/i/42" }, end);
const tx2 = pay(pid(a)); await hook({ asmachta: "as" + tx2, transactionCode: "c0", at: end + 3600000 });
ok(a.billing.paidUntil === B.addMonths(now, 2) && a.billing.history.at(-1).type === "renew" && a.grow.tx.length === 2 && a.grow.tx[1].token === "tk" + tx2, "monthly charge renews");
ok(/i\/42$/.test(a.billing.history.at(-1).invoice || ""), "receipt that came early is attached");
await hook({ asmachta: "as" + tx2, at: end + 7200000 }); ok(a.billing.paidUntil === B.addMonths(now, 2), "repeated notice changes nothing");
const e2 = a.billing.paidUntil; pay(pid(a)); await A.round(e2 + 3600000); ok(a.billing.paidUntil === B.addMonths(now, 3), "renews even when no notice arrives");
// הודעה מזויפת: חיוב ש-Grow לא מכירים, גם עם הסכום הנכון
{ const z = mk(); await A.openPay(z.id, "card", now); pay(pid(z)); await A.settle(z.id, now); const e = z.billing.paidUntil, rows = z.billing.history.length, ord = "9" + z.grow.orders[0].processId; log.length = 0;
  const fake = (x) => hook({ directDebitId: ord, asmachta: "forged1", at: e + 3600000, ...x });
  await fake(); await fake({ paymentSum: 999999, asmachta: "forged2" });
  ok(z.billing.paidUntil === e && z.billing.history.length === rows && z.grow.tx.length === 1 && !calls("refundTransaction").length, "forged charge notice: no renewal, no charge row, no refund");
  const k = kety.length; await A.round(e + 3 * 3600000); await A.round(e + 30 * 3600000); ok(z.billing.paidUntil === e && !z.grow.look && /לא מופיע/.test(kety.slice(k).join()), "asked again, then the manager is told");
  const real = pay(pid(z)); procs.get(pid(z)).tx.pop(); await hook({ directDebitId: ord, asmachta: "as" + real, at: e + 31 * 3600000 }); ok(z.billing.paidUntil === e, "notice before the charge is listed waits");
  procs.get(pid(z)).tx.push({ transactionId: real, transactionToken: "tk" + real, asmachta: "as" + real, statusCode: "2", sum: "349" }); await A.round(e + 31.2 * 3600000); ok(z.billing.paidUntil === B.addMonths(now, 2) && !z.grow.look, "once Grow lists it, it renews"); }
// חיוב שנכשל, ואז עובר
const e3 = a.billing.paidUntil; await A.onHook({ regular_payment_id: "9" + a.grow.orders[0].processId, error_message: "x" }, e3 - 3600000);
ok(st(a, e3 - 1000).open, "paid days are kept"); await A.round(e3 + 1000);
ok(st(a, e3 + 1000).state === "past_due" && /לא עבר/.test(said.at(-1)[1]) && a.billing.history.filter(x => x.type === "renew").length === 2, "failed charge stops and tells, past rows intact");
const tx4 = pay(pid(a)); await hook({ asmachta: "as" + tx4, at: e3 + 2 * D }); ok(st(a, e3 + 2 * D).open && a.billing.paidUntil === B.addMonths(now, 4), "later success reopens");
// ביטול: עצירה והחזר יחסי
log.length = 0; const r = await cancel(a, e3 + 5 * D);
ok(r.amount > 0 && calls("updateDirectDebit").length === 1 && calls("updateDirectDebit")[0].f.changeStatus === "2" && calls("updateDirectDebit")[0].f.transactionId === tx1, "standing order stopped");
ok(calls("refundTransaction").length === 1 && calls("refundTransaction")[0].f.transactionId === tx4 && Number(calls("refundTransaction")[0].f.refundSum) === r.amount, "unused days refunded from the last charge");
ok(a.billing.canceled.refunded && a.billing.history.at(-1).type === "refund" && !A.byHand(a) && /ההחזר/.test(said.at(-1)[1]), "nothing left for the manager");
await A.round(e3 + 6 * D); await A.carryOn(a.id, e3 + 6 * D); ok(calls("refundTransaction").length === 1, "refunded once");
const late = pay(pid(a)); await hook({ asmachta: "as" + late, at: e3 + 40 * D }); await A.carryOn(a.id, e3 + 41 * D);
ok(calls("refundTransaction").at(-1).f.transactionId === late && calls("updateDirectDebit").length === 2 && a.billing.canceled, "charge after cancel is returned in full");

{ // שילם באשראי ביום השני של הניסיון
  const early = () => { const t = mk(); t.billing.since = now - 2 * D; return t; }, sums = () => calls("refundTransaction").map(c => Number(c.f.refundSum));
  const x = early(); await A.openPay(x.id, "card", now); pay(pid(x)); await A.settle(x.id, now); log.length = 0;
  ok((await cancel(x, now + D)).amount === 349 && sums().join() === "349" && x.billing.canceled.refunded, "canceled inside the free days: everything returned, no manager");
  const y = early(); await A.openPay(y.id, "card", now); pay(pid(y)); await A.settle(y.id, now); const e = y.billing.paidUntil; const again = pay(pid(y)); await hook({ asmachta: "as" + again, directDebitId: "9" + y.grow.orders[0].processId, at: e + 3600000 }); log.length = 0;
  const back = await cancel(y, e + 2 * D + 7200000); ok(y.billing.canceled.refunded && back.amount > 349 && sums().length === 2 && Math.abs(sums().reduce((p, c) => p + c, 0) - back.amount) < 0.01 && sums().every(s => s <= 349), "free days after a renewal: returned from two charges, never above each one");
}
// ביטול ביום התשלום: Grow לא מחזירים חלק באותו יום
const b = mk(); await A.openPay(b.id, "card", now); pay(pid(b)); await A.settle(b.id, now); log.length = 0;
await cancel(b, now + 3600000); ok(calls("refundTransaction").length === 0 && !b.billing.canceled.refunded && !A.byHand(b), "same day: waits");
await A.round(now + D); ok(calls("refundTransaction").length === 1 && b.billing.canceled.refunded, "refunded the next day, alone");
// דף שנשאר פתוח אחרי ביטול
const c = mk(); await A.openPay(c.id, "card", now); await cancel(c, now); pay(pid(c)); await A.settle(c.id, now);
ok(c.billing.canceled && c.grow.orders[0].stopped && c.grow.tx[0].back === 349, "paid after cancel: not reactivated, all returned");
// תשובה לא ברורה מ-Grow: לא מחזירים פעמיים
const d = mk(); await A.openPay(d.id, "card", now); pay(pid(d)); await A.settle(d.id, now); log.length = 0; fail.refundTransaction = "drop"; kety.length = 0;
await cancel(d, now + 5 * D); delete fail.refundTransaction; await A.round(now + 6 * D); await A.round(now + 9 * D);
ok(calls("refundTransaction").length === 1 && A.byHand(d)?.refund === d.billing.canceled.refund && kety.length === 1, "unclear refund is never repeated, manager told once");
A.handled(d); T.markRefunded(d.id); await A.round(now + 20 * D); ok(calls("refundTransaction").length === 1 && !A.byHand(d), "handled by hand stays handled");
// סירוב ברור: מנסים שוב
const e = mk(); await A.openPay(e.id, "card", now); pay(pid(e)); await A.settle(e.id, now); log.length = 0; fail.refundTransaction = 115; fail.updateDirectDebit = 12;
await cancel(e, now + 5 * D); delete fail.refundTransaction; delete fail.updateDirectDebit; await A.round(now + 6 * D);
ok(calls("refundTransaction").length === 2 && e.billing.canceled.refunded && e.grow.orders[0].stopped, "clear refusal is retried");
// סכום לא נכון
const f = mk(); await A.openPay(f.id, "card", now); pay(pid(f), 1); await A.settle(f.id, now); ok(!st(f, now).paid && /במקום/.test(kety.at(-1)), "wrong amount does not activate");
// החלפת כרטיס
const g = mk(); await A.openPay(g.id, "card", now); pay(pid(g)); await A.settle(g.id, now); T.setMethod(g.id, "card", now + 9 * D); await A.openPay(g.id, "card", now + 9 * D); const t2 = pay(pid(g)); log.length = 0; await A.settle(g.id, now + 9 * D);
ok(g.grow.orders[0].stopped && !g.grow.orders[1].stop && calls("refundTransaction").length === 1 && calls("refundTransaction")[0].f.transactionId !== t2 && !g.billing.todo && g.billing.live, "new card: old order stopped, its unused days returned");
// ביט דרך Grow: חד-פעמי, ומעבר לאשראי
const h = mk(); await A.openPay(h.id, "bit", now); ok(calls("createPaymentProcess").at(-1).f.pageCode === "oncepage", "Bit opens a one-time page"); pay(pid(h)); await A.settle(h.id, now);
ok(st(h, now).state === "active" && !st(h, now).auto && !h.grow.orders.length, "Bit: 30 days, no standing order");
// הסרת כרטיס
const i = mk(); await A.openPay(i.id, "card", now); pay(pid(i)); await A.settle(i.id, now); T.setMethod(i.id, "", now + D); await A.carryOn(i.id, now + D);
ok(i.grow.orders[0].stopped && !i.billing.todo && st(i, now + 2 * D).open, "removed card: order stopped, days kept");
// לקוח מהקישור הישן: העצירה נשארת אצל קטי
const j = mk(); T.markPaid(j.id, "card", now); await cancel(j, now + 3 * D); ok(A.byHand(j).stop && A.byHand(j).refund > 0, "old link still needs the manager");
const j2 = mk(); T.markPaid(j2.id, "card", now); T.setMethod(j2.id, "card", now + D); await A.openPay(j2.id, "card", now + D); pay(pid(j2)); await A.settle(j2.id, now + D); ok(A.byHand(j2)?.stop && j2.billing.live, "old link to Grow: manager is asked to stop the old order");
// חודש בלי שום תשובה
const k = mk(); await A.openPay(k.id, "card", now); pay(pid(k)); await A.settle(k.id, now); const ke = k.billing.paidUntil; kety.length = 0;
await A.round(ke + 4 * D); await A.round(ke + 5 * D); ok(st(k, ke + 5 * D).open && kety.filter(z => z.startsWith(k.name + ":")).length === 1, "silence: stays open, manager told once"); await A.round(ke + 10.5 * D); ok(st(k, ke + 10.5 * D).state === "past_due", "after ten days it stops");
// מספר לא ישראלי
const l = mk({ ownerNumber: "97231234567" }); await A.openPay(l.id, "card", now).then(() => ok(false, "landline"), x => ok(/נייד/.test(x.message), "clear message for a landline"));

// מבחוץ, מול השרת
const P = "3984", W = "http://127.0.0.1:" + P, srv = spawn(process.execPath, ["src/server.js"], { stdio: "ignore", env: { PATH: process.env.PATH, HOME: process.env.HOME, ...ENV, DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), "auto2-")), PORT: P, ADMIN_CODE: "testcode123" } });
const q = async (m, u, ck, body, raw) => { const r = await fetch(W + u, { method: m, redirect: "manual", headers: { ...(ck && { cookie: ck }), ...(body && !raw && { "Content-Type": "application/json" }) }, body: raw ? body : body && JSON.stringify(body) }); const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch { /* html */ } return { s: r.status, j, t, l: r.headers.get("location"), c: r.headers.get("set-cookie")?.split(";")[0] }; };
try {
  for (let z = 0; z < 60; z++) { try { await fetch(W + "/health"); break; } catch { await new Promise(r => setTimeout(r, 150)); } }
  const ad = (await q("POST", "/api/login", "", { code: "testcode123" })).c, join = async (phone) => { const s = await q("POST", "/api/signup", "", { business: "מספרה", name: "דנה", phone, email: "t@example.com", businessType: "מספרה", plan: "bot", terms: true }); await q("POST", `/api/tenants/${s.j.tenant.id}/approve`, ad, {}); return { c: s.c, id: s.j.tenant.id }; };
  const x = await join("0530000001"), y = await join("0530000002"), U = `/api/billing/${x.id}`;
  ok((await q("POST", U + "/pay", y.c, { via: "card" })).s === 401 && (await q("POST", U + "/pay", "", { via: "card" })).s === 401 && (await q("POST", U + "/pay", ad, { via: "card" })).s === 403, "only the customer opens their payment");
  const o = await q("POST", U + "/pay", x.c, { via: "card", sum: 1 }), id = o.j.url.split("/").pop(), sent = procs.get(id).f; ok(o.s === 200 && sent.sum === "349", "price cannot be set from outside");
  ok((await q("POST", U + "/pay", x.c, { via: "paypal" })).s === 400, "unknown method refused");
  const at = (u) => new URL(u).pathname;
  ok((await q("POST", at(sent.notifyUrl), "", new URLSearchParams({ "data[statusCode]": "2", "data[sum]": "349" }), true)).s === 200, "notice accepted"); await new Promise(r => setTimeout(r, 300));
  let v = (await q("GET", U, x.c)).j; ok(!v.billing.paid && v.waiting && v.grow.card, "a false notice does not activate");
  const tx = pay(id); await q("POST", at(sent.notifyUrl), "", new URLSearchParams({ a: "1" }), true); await new Promise(r => setTimeout(r, 400));
  v = await q("GET", U, x.c); ok(v.j.billing.state === "active" && v.j.billing.auto && !/pt\d|tk\d|as\d/.test(v.t), "paid: active without anyone touching it");
  const inv = new FormData(); inv.set("transactionId", tx); inv.set("invoiceNumber", "7"); inv.set("invoiceUrl", "https://evil.example/x"); await q("POST", at(sent.invoiceNotifyUrl), "", inv, true);
  ok((await q("GET", U, x.c)).j.history[0].invoice === "7", "a foreign receipt address is not shown, only the number");
  ok((await q("GET", "/api/grow", x.c)).s === 401 && (await q("GET", "/api/grow", "")).s === 401, "secret address: manager only");
  const hk = at((await q("GET", "/api/grow", ad)).j.hook);
  ok((await q("POST", hk, "", { webhookKey: "bad", directDebitId: "9" + id, paymentSum: 349, asmachta: "zz" })).s === 401 && (await q("POST", "/grow/hook/" + "0".repeat(48), "", { a: 1 })).s === 404, "wrong key or address refused");
  ok((await q("GET", "/pay/done", x.c)).l === `/#/c/${x.id}/pay` && (await q("GET", "/pay/done")).l === "/login", "back from paying");
  ok((await q("DELETE", "/api/tenants/" + x.id, ad, {})).s === 409, "cannot delete a customer who is still charged");
  const cn = await q("POST", U + "/cancel", x.c, {}); await new Promise(r => setTimeout(r, 400)); v = (await q("GET", U, x.c)).j;
  ok(cn.s === 200 && v.billing.state === "canceled" && !v.hand && log.some(z => z.m === "updateDirectDebit" && z.f.transactionId === tx), "cancel stops the order in Grow");
  ok((await q("POST", `/api/tenants/${x.id}/refunded`, ad, {})).s === 400, "manager cannot skip an automatic refund by mistake");
  const key = (await q("POST", "/api/tests", ad, {})).j.link.split("/").pop(), tr = await q("POST", "/api/try", "", { key }), TU = `/api/billing/${tr.j.to.split("/")[3]}`;
  const tp = (await q("POST", TU + "/pay", tr.c, { via: "card" })).j.url.split("/").pop(); ok(procs.get(tp).f.sum === "1" && procs.get(tp).f.pageCode === "oncepage", "test account: one shekel, once");
  const tt = pay(tp); v = (await q("GET", TU, tr.c)).j; await new Promise(r => setTimeout(r, 300)); ok((await q("GET", TU, tr.c)).j.billing.state === "active", "test payment confirmed alone");
  await q("POST", TU + "/cancel", tr.c, {}); await new Promise(r => setTimeout(r, 300)); ok((await q("GET", TU, tr.c)).j.billing.refunded && log.some(z => z.m === "refundTransaction" && z.f.transactionId === tt && z.f.refundSum === "1"), "test shekel returned alone");
} catch (e) { console.log(e.stack); bad++; } finally { srv.kill("SIGKILL"); }
console.log(bad + " FAIL"); process.exit(bad ? 1 : 0);
