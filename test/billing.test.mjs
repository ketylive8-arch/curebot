import { billingState, blockReason, reminderDue, newBilling, TRIAL_REPLIES, MONTH_REPLIES } from "../src/billing.js";
let fail = 0;
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fail++; };
const t0 = Date.UTC(2026, 11, 23), D = 86400000;
ok(billingState({}, t0) === null && blockReason({}, t0) === "", "existing connections are not limited");
const t = { billing: newBilling(t0) };
ok(billingState(t, t0 + 3 * D).open, "trial open on day 4");
ok(billingState(t, t0 + 4 * D).state === "trial_over", "trial stops after 4 days");
ok(billingState({ billing: { ...t.billing, used: TRIAL_REPLIES } }, t0).state === "cap", "trial reply cap");
const paid = { billing: { since: t0, used: 500, paidUntil: t0 + 30 * D } };
ok(billingState(paid, t0 + 10 * D).open, "paid is open");
ok(billingState({ billing: { ...paid.billing, used: MONTH_REPLIES } }, t0).state === "cap", "monthly cap");
ok(billingState(paid, t0 + 31 * D).state === "expired", "paid expires");
const at = (d, h) => t0 + d * D + (h - 2) * 3600000; // שעון ישראל בדצמבר: UTC+2
ok(!reminderDue(t, at(2, 12)) && reminderDue(t, at(3, 12)), "reminder on day 3 only");
ok(!reminderDue(t, at(3, 23)), "no reminder at night");
ok(!reminderDue({ billing: { ...t.billing, reminded: 1 } }, at(3, 12)), "reminder sent once");
console.log(fail + " FAIL"); if (fail) process.exit(1);
