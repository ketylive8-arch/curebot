import fs from "fs"; import os from "os"; import path from "path";
import { createStore, makeTasks, parseWhen, taskCommand, ilParts, waitingAlert } from "../src/tasks.js";
let fail = 0; const ok = (c, m) => { if (c) console.log("PASS", m); else { fail++; console.log("FAIL", m); } };
const NOW = Date.UTC(2026, 11, 22, 8, 0); // שלישי 10:00 בישראל
const il = (ts) => { const p = ilParts(ts); return `${p.date} ${String(p.hour).padStart(2,"0")}:${String(p.minute).padStart(2,"0")}`; };

ok(il(NOW) === "2026-12-22 10:00", "clock is Israel time: " + il(NOW));
ok(il(parseWhen("להתקשר לאמא בחמש", NOW).at) === "2026-12-22 17:00", "בחמש → 17:00 today");
ok(il(parseWhen("ב-17:30 להתקשר", NOW).at) === "2026-12-22 17:30", "ב-17:30");
ok(il(parseWhen("מחר ב-9 לשלוח", NOW).at) === "2026-12-23 09:00", "מחר ב-9");
ok(il(parseWhen("בעוד שעה", NOW).at) === "2026-12-22 11:00", "בעוד שעה");
ok(il(parseWhen("בעוד 20 דקות", NOW).at) === "2026-12-22 10:20", "בעוד 20 דקות");
ok(il(parseWhen("בשמונה בבוקר", NOW).at) === "2026-12-23 08:00", "בשמונה בבוקר (עבר) → מחר");
ok(il(parseWhen("בתשע", NOW).at) === "2026-12-22 21:00", "בתשע (עבר בבוקר) → 21:00");
ok(parseWhen("סתם טקסט", NOW) === null, "no time → null");

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tasks-"));
const file = path.join(dir, "tasks.json");
let clock = NOW;
const T = makeTasks(createStore(file), () => clock);

const a = T.add({ title: "מייל למלון בגליל", agent: "סוכן המלונות", cat: "segev", needsKety: true, detail: "טיוטה מוכנה" }).task;
ok(a.id === 1 && a.status === "waiting" && a.cat === "segev", "agent task waiting in segev");
ok(T.add({ title: "מייל למלון בגליל", agent: "סוכן המלונות", needsKety: true }).created === false, "same open task is not duplicated");
ok(/מאשרת 1/.test(waitingAlert(a)), "alert tells how to approve");

ok(/מחכה לך \(1\)/.test(taskCommand(T, "משימות", NOW)), "משימות lists waiting");
ok(/אושר/.test(taskCommand(T, "מאשרת 1", NOW)) && T.find(1).status === "approved", "מאשרת 1 → approved");
ok(/לא מצאתי/.test(taskCommand(T, "בוצע 99", NOW)), "unknown id handled");
const r = taskCommand(T, "תזכירי לי בחמש להתקשר לאמא של נועם", NOW);
const rem = T.list({ cat: "office" })[0];
ok(/17:00/.test(r) && rem.title === "להתקשר לאמא של נועם" && il(rem.remindAt) === "2026-12-22 17:00", "reminder parsed: " + rem.title);
const n = taskCommand(T, "משימה לשגב: למצוא 10 צימרים בצפון", NOW);
ok(/שגב מרקטינג/.test(n) && T.list({ status: "new" })[0].cat === "segev", "new task to segev");
ok(/נדחתה/.test(taskCommand(T, "תדחי 1 מחר ב-10", NOW)) && il(T.find(1).remindAt) === "2026-12-23 10:00", "postpone to tomorrow 10");
ok(taskCommand(T, "שלום מה נשמע", NOW) === null, "regular text is not a command");
ok(/בוצעה/.test(taskCommand(T, "בוצע 1", NOW)), "בוצע 1");

const { tick } = await import("../src/taskRuntime.js").catch(() => ({}));
if (tick) {
  const sent = [];
  clock = Date.UTC(2026, 11, 22, 15, 0); // 17:00
  await tick(async (m) => sent.push(m), clock, T);
  ok(sent.some(m => /תזכורת.*להתקשר לאמא/.test(m)), "reminder fires at 17:00");
  sent.length = 0; await tick(async (m) => sent.push(m), clock, T);
  ok(!sent.some(m => /תזכורת/.test(m)), "reminder fires once");
  sent.length = 0; clock = Date.UTC(2026, 11, 23, 5, 35); // רביעי 07:35
  await tick(async (m) => sent.push(m), clock, T);
  ok(sent.some(m => /בוקר טוב/.test(m) && /tasks\?k=/.test(m)), "morning digest with board link");
  sent.length = 0; await tick(async (m) => sent.push(m), clock, T);
  ok(!sent.some(m => /בוקר טוב/.test(m)), "morning digest once a day");
  const sat = Date.UTC(2026, 11, 26, 5, 40); sent.length = 0;
  await tick(async (m) => sent.push(m), sat, T);
  ok(!sent.some(m => /בוקר טוב/.test(m)), "no digest on Saturday");
}
ok(JSON.parse(fs.readFileSync(file, "utf8")).tasks.length >= 3, "saved to one file");
fs.rmSync(dir, { recursive: true, force: true });
console.log(fail ? `${fail} FAIL` : "0 FAIL"); process.exit(fail ? 1 : 0);
