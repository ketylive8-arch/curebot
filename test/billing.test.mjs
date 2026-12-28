import { refundOf, PRICE_ILS, billingState, blockReason, reminderDue, reminderText, cancelText, newBilling, TRIAL_REPLIES, MONTH_REPLIES } from "../src/billing.js";
let fail = 0;
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fail++; };
const t0 = Date.UTC(2026, 11, 23), D = 86400000;
ok(billingState({}, t0) === null && blockReason({}, t0) === "", "existing connections are not limited");
const t = { billing: newBilling(t0) };
ok(billingState(t, t0 + 6 * D).open, "trial open on day 7");
ok(billingState(t, t0 + 7 * D).state === "trial_over", "trial stops after 7 days");
ok(billingState({ billing: { ...t.billing, used: TRIAL_REPLIES } }, t0).state === "cap", "trial reply cap");
const paid = { billing: { since: t0, used: 500, paidUntil: t0 + 30 * D } };
ok(billingState(paid, t0 + 10 * D).open, "paid is open");
ok(billingState({ billing: { ...paid.billing, used: MONTH_REPLIES } }, t0).state === "cap", "monthly cap");
ok(billingState(paid, t0 + 31 * D).state === "expired", "paid expires");
const at = (d, h) => t0 + d * D + (h - 2) * 3600000; // שעון ישראל בדצמבר: UTC+2
ok(!reminderDue(t, at(4, 19)) && reminderDue(t, at(5, 9)) && reminderDue(t, at(6, 12)) && !reminderDue(t, at(7, 12)), "reminder from two calendar days before the end");
{
  const T = { name: "עסק", contact: { name: "דנה" }, billing: t.billing }, txt = (n) => reminderText(T, "", "https://x.example", n);
  ok(/בעוד יומיים מסתיימים/.test(txt(at(5, 9))) && /מחר מסתיימים/.test(txt(at(6, 9))) && /https:\/\/x\.example\/login/.test(txt(at(5, 9))), "the reminder names the right day and links to the account");
  const free = cancelText(T, { amount: 0, wasPaid: false }, "https://x.example"), paid = cancelText(T, { amount: 100.5, wasPaid: true, card: true }, "https://x.example");
  ok(/בוטל/.test(free) && /אין חיוב/.test(free) && !/הוראת הקבע/.test(free) && /100\.50/.test(paid) && /הוראת הקבע/.test(paid) && !/אין חיוב/.test(paid), "cancel confirmation matches what was paid");
}
ok(!reminderDue(t, at(6, 23)), "no reminder at night");
ok(!reminderDue({ billing: { ...t.billing, reminded: 1 } }, at(6, 12)), "reminder sent once");
{
  const p = (x) => ({ billing: { ...t.billing, reminded: 1, paidUntil: at(31, 12), ...x } });
  ok(reminderDue(p(), at(29, 9)) && reminderDue(p(), at(31, 9)) && !reminderDue(p(), at(28, 12)) && !reminderDue(p(), at(32, 12)), "Bit / PayPal month: reminder from two days before");
  ok(!reminderDue(p({ reminded: at(31, 12) }), at(31, 9)) && !reminderDue(p({ via: "card" }), at(31, 9)) && !reminderDue(p({ claimedAt: 1 }), at(31, 9)), "monthly reminder once, not for standing orders or a reported payment");
}
ok(PRICE_ILS === 349, "price");
ok(refundOf(paid, t0 + 10 * D).amount === 232.67, "pro-rata refund after 10 days");
ok(refundOf(t, t0).amount === 0 && refundOf(paid, t0 + 31 * D).amount === 0, "no refund in trial or after expiry");
const gone = { billing: { ...paid.billing, canceled: { at: t0, days: 20, refund: 235.21 } } };
ok(!billingState(gone, t0 + D).open && blockReason(gone, t0 + D) === "המנוי בוטל", "cancel stops the bot at once");
ok(!reminderDue({ billing: { ...t.billing, canceled: { at: t0 } } }, at(6, 12)), "no reminder after cancel");
console.log(fail + " FAIL"); if (fail) process.exit(1);
