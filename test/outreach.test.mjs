// בדיקות לגשר מערכת הלידים → וואטסאפ
import fs from "fs"; import os from "os"; import path from "path";
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "or-"));
const { mobileOf, pickOutreach, sentToday, OPTOUT_RE } = await import("../src/outreach.js");
let fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fail++; };
ok(mobileOf("052-123-4567") === "972521234567" && mobileOf("+972 54 230 6016") === "972542306016", "Israeli mobiles normalized");
ok(mobileOf("04-8123456") === null && mobileOf("+1 415 555 0100") === null && mobileOf("") === null, "landlines / abroad / empty skipped (no WhatsApp)");
const leads = [
  { id: 1, company: "מלון ים", phone: "050-1111111", sector: "מלונות", city: "אילת" },
  { id: 2, company: "קווי", phone: "04-8111111" },
  { id: 3, company: "כבר נשלח", phone: "050-2222222" },
  { id: 4, company: "ביקש הסרה", phone: "050-3333333" },
  { id: 5, company: "איש קשר שמור", phone: "050-4444444" },
  { id: 6, company: "כפול", phone: "0501111111" },
  { id: 7, company: "תכשיטים", phone: "052-5555555", sector: "תכשיטים" }
];
const st = { sent: { "972502222222": { at: Date.now() } }, optout: { "972503333333": 1 }, pending: [] };
const p = pickOutreach(leads, st, { n: 10, isBlocked: d => d === "972504444444" }).map(x => x.company).join(",");
ok(p === "מלון ים,תכשיטים", "picks only new mobiles, skips sent / opt-out / contacts / duplicates (" + p + ")");
ok(pickOutreach(leads, st, { n: 1 }).length === 1, "respects batch size");
ok(sentToday(st) === 1 && sentToday({ sent: { a: { at: Date.now() - 2 * 86400000 } } }) === 0, "daily cap counts only today");
ok(OPTOUT_RE.test("הסר") && OPTOUT_RE.test("לא מעוניין תודה") && !OPTOUT_RE.test("מעוניין לשמוע"), "opt-out words recognized");
fs.rmSync(process.env.DATA_DIR, { recursive: true, force: true });
if (fail) process.exit(1); console.log("✅ בדיקות הגשר למערכת הלידים עברו");
