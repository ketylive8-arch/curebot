// בדיקות להודעת ההמשך: מי נבחר/ת ומי לא, ושמירת הודעות מהיסטוריה
import fs from "fs"; import os from "os"; import path from "path";
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "cu-"));
const { pickCatchupTargets, captureMessages, loadRecent, parseCatchup } = await import("../src/catchup.js");
let fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fail++; };
const now = Date.now(), H = 3600000;
const AUTO = "תודה שפנית לשגב מרקטינג, נחזור אלייך בהקדם";
const data = {
  "a@s.whatsapp.net": { alt: null, msgs: [{ me: false, at: now - 20 * H, text: "מעוניין בפרטים על הסוכן" }, { me: true, at: now - 20 * H + 3000, text: AUTO }] },
  "b@s.whatsapp.net": { alt: null, msgs: [{ me: false, at: now - 30 * H, text: "אפשר פרטים?" }, { me: true, at: now - 29 * H, text: AUTO }] },
  "c@s.whatsapp.net": { alt: null, msgs: [{ me: false, at: now - 10 * H, text: "היי" }, { me: true, at: now - 9 * H, text: "היי, כאן שגב, אחזור אלייך בערב אישית" }] },
  "d@s.whatsapp.net": { alt: null, msgs: [{ me: false, at: now - 5 * 24 * H, text: "ישן" }] },
  "e@s.whatsapp.net": { alt: null, msgs: [{ me: false, at: now - 2 * H, text: "שלום, ראיתי בגוגל" }] },
  "f@s.whatsapp.net": { alt: null, msgs: [{ me: false, at: now - 3 * H, text: "פרסום" }] }
};
const t = pickCatchupTargets(data, { days: 3, isBlocked: (j) => j.startsWith("f"), now }).map(x => x.jid[0]).sort().join("");
ok(t === "abe", "picks only unanswered/auto-answered leads from the last 3 days (" + t + ")");
const n = captureMessages("abcdef0123", [
  { key: { remoteJid: "972501234567@s.whatsapp.net", fromMe: false, id: "M1" }, messageTimestamp: Math.floor(now / 1000) - 3600, message: { conversation: "מעוניין בפרטים" } },
  { key: { remoteJid: "120363@g.us", fromMe: false, id: "G1" }, messageTimestamp: Math.floor(now / 1000), message: { conversation: "קבוצה" } },
  { key: { remoteJid: "972501234567@s.whatsapp.net", fromMe: false, id: "OLD" }, messageTimestamp: Math.floor(now / 1000) - 10 * 86400, message: { conversation: "ישן" } }
]);
const saved = loadRecent("abcdef0123");
ok(n === 1 && Object.keys(saved).length === 1 && saved["972501234567@s.whatsapp.net"].msgs[0].text === "מעוניין בפרטים", "stores recent private messages only (no groups, no old)");
ok(parseCatchup("e81eafb79c|2026-12-08T17:00:00+02:00|3")?.days === 3 && parseCatchup("bad") === null, "parses the schedule");
fs.rmSync(process.env.DATA_DIR, { recursive: true, force: true });
if (fail) process.exit(1); console.log("✅ בדיקות הודעת ההמשך עברו");
