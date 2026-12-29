import fs from "node:fs"; import os from "node:os"; import path from "node:path";
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "method-"));
const T = await import("../src/tenants.js"), { billingState, newBilling, usageText, TRIAL_REPLIES, MONTH_REPLIES } = await import("../src/billing.js"), { costOf, countCost, onCost } = await import("../src/claude.js");
let fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fail++; };
const D = 86400000, t0 = Date.UTC(2026, 0, 10), mk = (n) => { const r = T.createTenant({ name: "עסק " + n, ownerNumber: "05000000" + n }); const t = T.getTenant((r.tenant || r).id); t.approved = true; t.billing = newBilling(t0); return t; };
const types = (t) => t.billing.history.map(x => x.type).join();
let t = mk("01"), b = t.billing;
ok(T.setMethod(t.id, "bit", t0).stop === false && b.method === "bit" && billingState(t, t0).state === "trial", "trial: choosing Bit starts no charge");
ok(T.setMethod(t.id, "stripe") === null, "unknown method refused");
T.claimPaid(t.id, "", t0 + D); ok(b.claimedVia === "bit", "claim uses the chosen method");
b.since = t0 - 6 * D; /* הניסיון נגמר */ T.markPaid(t.id, "", t0 + D); ok(b.history.at(-1).via === "bit" && b.paidUntil === t0 + 31 * D, "history says Bit, 30 days");
// מעבר לאשראי באמצע חודש: הימים שנשארו מוחזרים, החיוב מתחיל היום
T.setMethod(t.id, "card", t0 + 11 * D); T.markPaid(t.id, "card", t0 + 11 * D);
ok(b.via === "card" && b.todo.refund === 232.67 && b.todo.stop === "" && new Date(b.paidUntil).getUTCMonth() === 1, "Bit to card: 20 days refunded, monthly from today");
ok(T.markPaid(t.id, "card", t0 + 12 * D) === null, "active card cannot be marked twice");
T.todoDone(t.id, t0 + 12 * D); ok(!b.todo && b.history.at(-1).type === "refund", "refund handled and recorded");
// החלפת כרטיס
T.setMethod(t.id, "card", t0 + 21 * D); ok(b.swap && billingState(t, t0 + 21 * D).open, "replacing a card keeps Sami on");
T.setMethod(t.id, "keep"); ok(!b.swap, "replacement can be undone");
T.setMethod(t.id, "card", t0 + 21 * D); T.markPaid(t.id, "card", t0 + 21 * D); ok(!b.swap && b.todo.stop === "old" && b.todo.refund > 0, "new card: old order to stop, unused days refunded");
// הסרה
const until = b.paidUntil; T.todoDone(t.id); const r = T.setMethod(t.id, "", t0 + 25 * D);
ok(r.stop && !b.via && b.paidUntil === until && b.todo.stop === "all" && billingState(t, t0 + 25 * D).open, "removing the card: open until month end, order to stop");
ok(T.renewCards(until + D).length === 0 && billingState(t, until + D).state === "expired", "no renewal after removal");
ok(T.todosDue(t0 + 25 * D).length === 0 && T.todosDue(t0 + 26 * D).length === 1 && T.todosDue(t0 + 26 * D).length === 0, "daily reminder until handled");
const c = T.cancelBilling(t.id, t0 + 26 * D); ok(c.card && c.amount > 0 && !b.todo && b.canceled.card, "cancel after removal still asks to stop the order");
T.markRefunded(t.id); ok(b.history.at(-1).type === "refund", "cancel refund recorded");
T.markPaid(t.id, "paypal", t0 + 30 * D); ok(billingState(t, t0 + 30 * D).state === "active" && b.history.at(-1).via === "paypal", "back after cancel");
ok(types(t).startsWith("method,paid,method,paid,refund"), "history order: " + types(t));
// כרטיס שנכשל
t = mk("02"); b = t.billing; T.markPaid(t.id, "card", t0); T.renewCards(b.paidUntil + 1000); ok(b.history.at(-1).type === "renew", "renewal recorded");
T.cardFailed(t.id); ok(b.history.at(-1).type === "failed" && b.history.filter(x => x.type === "renew").length === 0, "failed charge replaces the renewal row");
const now = b.paidUntil - 20 * D; T.setMethod(t.id, "bit", now); ok(!billingState(t, now).open && b.todo.stop === "all", "unpaid month is not given for free when leaving the card");
// חשבונית
t = mk("03"); b = t.billing; T.markPaid(t.id, "bit", t0); const row = b.history.at(-1).id;
ok(T.setInvoice(t.id, row, "https://x.co.il/i/5") && b.history.at(-1).invoice && T.setInvoice(t.id, row, "חשבונית 1042"), "invoice link or number");
ok(!T.setInvoice(t.id, row, "javascript:alert(1)") && !T.setInvoice(t.id, row, 'https://x"onclick=') && !T.setInvoice(t.id, 999, "5"), "bad invoice refused");
ok(T.setInvoice(t.id, row, "") && !b.history.at(-1).invoice, "invoice removed");
// שימוש
t = mk("04"); b = t.billing; const lvl = () => T.usageDue(t0 + D).find(x => x.t === t)?.level;
b.used = TRIAL_REPLIES * 0.8 - 1; ok(!lvl(), "below 80%: quiet"); b.used++; ok(lvl() === 80, "80%: notice"); T.markWarned(t.id, 80); ok(!lvl(), "only once");
b.used = TRIAL_REPLIES; ok(lvl() === 100, "limit: notice"); const x = T.usageDue(t0 + D).find(x => x.t === t); ok(/ניצלתם/.test(usageText(t, 100, x.s)) && !/undefined|NaN/.test(usageText(t, 80, x.s)), "text is complete");
T.markPaid(t.id, "bit", t0 + D); ok(!lvl() && !b.warned && b.used === 0, "payment resets the counter");
T.setMethod(t.id, "bit"); b.used = MONTH_REPLIES; ok(/לא חויבתם בתוספת/.test(usageText(t, 100, T.usageDue(t0 + 2 * D).find(x => x.t === t).s)), "month limit: no extra charge");
// עלות
ok(Math.abs(costOf({ input_tokens: 1e6 }, "claude-opus-5-5") - 4) < 1e-9 && costOf({ output_tokens: 1e6 }, "claude-haiku-5-5") === 0.5, "price per model");
let told = 0; onCost.alert = () => { told++; }; const lg = console.log; console.log = () => {}; for (let i = 0; i < 5; i++) countCost({ output_tokens: 2e5 }); console.log = lg; ok(told === 1, "daily spend alert once");
console.log(fail + " FAIL"); if (fail) process.exit(1); process.exit(0);
