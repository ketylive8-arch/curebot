// ============================================================
//  לוח המשימות של צוות הסוכנים — מקום אחד לכל מה שהסוכנים עושים ולכל מה שמחכה לקטי.
//  - הסוכנים רושמים משימות דרך /api/notify (שדה task) או /api/tasks/agent (דרך Make).
//  - קטי מקבלת בוואטסאפ: התראה מיידית רק כשמשהו מחכה לה, הודעת בוקר 07:30 וסיכום ערב 19:00.
//  - קטי עונה בוואטסאפ: "משימות", "מאשרת 12", "בוצע 12", "תדחי 12", "תזכירי לי ... בחמש",
//    "משימה לשגב: ..." — והכל נרשם בלוח. הסוכנים קוראים את הלוח בריצה הבאה שלהם.
//  נשמר בקובץ אחד (DATA_DIR/tasks.json) — לא מוסיף קבצים לדיסק.
// ============================================================
import fs from "fs";
import path from "path";
import crypto from "crypto";

export const CATS = {
  segev: { label: "שגב מרקטינג", icon: "🔵" },
  cure: { label: "CureMindset", icon: "🟠" },
  office: { label: "משרד", icon: "⚪" }
};
export const STATUS = {
  new: "חדשה לסוכן",
  waiting: "מחכה לך",
  approved: "אישרת",
  working: "בעבודה",
  postponed: "נדחתה",
  stuck: "נתקעה",
  done: "בוצעה"
};
const OPEN = new Set(["new", "waiting", "approved", "working", "postponed", "stuck"]);
const TZ = "Asia/Jerusalem";
const MAX_KEEP = 600;

// ── זמן בישראל ──
export function ilParts(ts = Date.now()) {
  const f = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23" });
  const p = Object.fromEntries(f.formatToParts(new Date(ts)).map(x => [x.type, x.value]));
  const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday);
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour), minute: Number(p.minute), wd };
}
/** חותמת זמן של שעה מסוימת היום (או בעוד days ימים) לפי שעון ישראל. */
export function ilAt(hour, minute = 0, days = 0, now = Date.now()) {
  const p = ilParts(now);
  const target = now + days * 86400000 + ((hour - p.hour) * 60 + (minute - p.minute)) * 60000;
  return Math.round(target / 60000) * 60000;
}
const hhmm = (ts) => { const p = ilParts(ts); return `${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}`; };
const dayWord = (ts, now = Date.now()) => {
  const a = ilParts(ts).date, b = ilParts(now).date, c = ilParts(now + 86400000).date;
  return a === b ? "היום" : a === c ? "מחר" : a.split("-").reverse().slice(0, 2).join(".");
};

// ── אחסון ──
export function createStore(file) {
  let db = { seq: 0, tasks: [], meta: {} };
  try { db = { ...db, ...JSON.parse(fs.readFileSync(file, "utf8")) }; } catch { /* קובץ חדש */ }
  const save = () => {
    if (db.tasks.length > MAX_KEEP) {
      const closed = db.tasks.filter(t => !OPEN.has(t.status)).sort((a, b) => a.updatedAt - b.updatedAt);
      const drop = new Set(closed.slice(0, db.tasks.length - MAX_KEEP).map(t => t.id));
      db.tasks = db.tasks.filter(t => !drop.has(t.id));
    }
    try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file + ".tmp", JSON.stringify(db)); fs.renameSync(file + ".tmp", file); }
    catch (e) { console.error("[tasks] שמירה נכשלה:", e.message); }
  };
  return { db, save };
}

const clean = (s, n) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);
export const normCat = (c) => {
  const s = String(c || "").toLowerCase();
  if (/segev|שגב|מלון|צימר|b2b/.test(s)) return "segev";
  if (/cure|קיור|קליניק|teen|תוכן|seo/.test(s)) return "cure";
  return "office";
};

export function makeTasks(store, now = () => Date.now()) {
  const { db, save } = store;
  const find = (id) => db.tasks.find(t => t.id === Number(id));
  const log = (t, what) => { (t.log ||= []).push({ at: now(), what }); if (t.log.length > 12) t.log.shift(); };

  function add(input = {}) {
    const title = clean(input.title || input.text, 200);
    if (!title) throw new Error("חסרה כותרת למשימה");
    const status = STATUS[input.status] ? input.status : (input.needsKety || input.needsApproval ? "waiting" : "working");
    // אותה משימה מאותו סוכן שעוד פתוחה — מעדכנים במקום לשכפל.
    const dup = db.tasks.find(t => OPEN.has(t.status) && t.title === title && t.agent === clean(input.agent, 40));
    if (dup) { Object.assign(dup, { status, detail: clean(input.detail, 1500) || dup.detail, updatedAt: now() }); log(dup, `עודכנה: ${STATUS[status]}`); save(); return { task: dup, created: false }; }
    const t = {
      id: ++db.seq, cat: normCat(input.cat || input.category), agent: clean(input.agent, 40) || "קטי",
      title, detail: clean(input.detail, 1500), link: clean(input.link, 400), status,
      remindAt: Number(input.remindAt) || Date.parse(input.remindAt) || 0, createdAt: now(), updatedAt: now()
    };
    log(t, `נפתחה: ${STATUS[status]}`);
    db.tasks.push(t);
    save();
    return { task: t, created: true };
  }

  function update(id, patch = {}, who = "קטי") {
    const t = find(id);
    if (!t) return null;
    if (patch.status && STATUS[patch.status]) t.status = patch.status;
    if (patch.detail) t.detail = clean(patch.detail, 1500);
    if (patch.note) t.note = clean(patch.note, 600);
    if (patch.remindAt !== undefined) { t.remindAt = Number(patch.remindAt) || 0; t.reminded = false; }
    if (patch.cat) t.cat = normCat(patch.cat);
    t.updatedAt = now();
    log(t, `${who}: ${STATUS[t.status]}${patch.note ? ` · ${clean(patch.note, 80)}` : ""}`);
    save();
    return t;
  }

  function list({ cat, status, open, since } = {}) {
    return db.tasks.filter(t =>
      (!cat || t.cat === normCat(cat)) &&
      (!status || (Array.isArray(status) ? status.includes(t.status) : t.status === status)) &&
      (!open || OPEN.has(t.status)) &&
      (!since || t.updatedAt >= since)
    ).sort((a, b) => b.updatedAt - a.updatedAt);
  }

  const line = (t) => `#${t.id} ${t.title}${t.agent && t.agent !== "קטי" ? ` (${t.agent})` : ""}`;

  /** רשימה קצרה לוואטסאפ, לפי קטגוריות. */
  function formatOpen() {
    const open = list({ open: true });
    if (!open.length) return "אין משימות פתוחות 🎉";
    const waiting = open.filter(t => t.status === "waiting");
    let out = waiting.length ? `*מחכה לך (${waiting.length})*\n${waiting.slice(0, 8).map(line).join("\n")}\n` : "";
    for (const [c, meta] of Object.entries(CATS)) {
      const rest = open.filter(t => t.cat === c && t.status !== "waiting");
      if (rest.length) out += `\n${meta.icon} *${meta.label}*\n${rest.slice(0, 6).map(t => `${line(t)} · ${STATUS[t.status]}${t.remindAt && !t.reminded ? ` · ⏰ ${dayWord(t.remindAt, now())} ${hhmm(t.remindAt)}` : ""}`).join("\n")}\n`;
    }
    return out.trim() + "\n\nלסמן: \"בוצע 12\" · \"מאשרת 12\" · \"תדחי 12\"";
  }

  /** הודעת בוקר / ערב. מחזיר null אם אין מה לספר. */
  function digest(kind = "morning") {
    const t0 = now();
    const since = kind === "morning" ? t0 - 18 * 3600000 : ilAt(7, 30, 0, t0);
    const open = list({ open: true });
    const waiting = open.filter(t => t.status === "waiting");
    const done = list({ status: "done", since });
    const today = open.filter(t => t.remindAt && !t.reminded && ilParts(t.remindAt).date === ilParts(t0).date);
    if (kind === "evening" && !done.length && !waiting.length) return null;
    const head = kind === "morning" ? "בוקר טוב קטי ☀️ זה מה שיש היום:" : "סיכום הערב 🌙";
    const parts = [head];
    if (waiting.length) parts.push(`*מחכה לך (${waiting.length})*\n${waiting.slice(0, 8).map(line).join("\n")}`);
    if (today.length) parts.push(`*תזכורות להיום*\n${today.map(t => `⏰ ${hhmm(t.remindAt)} ${t.title}`).join("\n")}`);
    for (const [c, meta] of Object.entries(CATS)) {
      const d = done.filter(t => t.cat === c), w = open.filter(t => t.cat === c && t.status === "working");
      if (!d.length && !w.length) continue;
      parts.push(`${meta.icon} *${meta.label}*${d.length ? `\nבוצע: ${d.slice(0, 4).map(t => t.title).join(" · ")}${d.length > 4 ? ` ועוד ${d.length - 4}` : ""}` : ""}${w.length ? `\nבעבודה: ${w.length}` : ""}`);
    }
    if (parts.length === 1) parts.push(kind === "morning" ? "אין משהו שמחכה לך כרגע. הסוכנים עובדים ברקע." : "");
    return parts.filter(Boolean).join("\n\n");
  }

  return { add, update, list, find, formatOpen, digest, line, db, save };
}

// ── פענוח זמן בעברית: "בחמש", "ב-17:30", "מחר ב-9", "בעוד שעה", "בעוד 20 דקות" ──
const HEB_NUM = { אחת: 1, שתיים: 2, שתים: 2, שלוש: 3, ארבע: 4, חמש: 5, שש: 6, שבע: 7, שמונה: 8, תשע: 9, עשר: 10, "אחת עשרה": 11, "שתים עשרה": 12, "שתיים עשרה": 12 };
export function parseWhen(text, now = Date.now()) {
  const s = String(text);
  let m = s.match(/בעוד\s+(\d+|חצי|רבע)?\s*(דקות|דקה|שעה|שעתיים|שעות)/);
  if (m) {
    const n = m[1] === "חצי" ? 0.5 : m[1] === "רבע" ? 0.25 : Number(m[1] || 1);
    const mins = /דק/.test(m[2]) ? n : m[2] === "שעתיים" ? 120 : n * 60;
    return { at: Math.round((now + mins * 60000) / 60000) * 60000, match: m[0] };
  }
  const tomorrow = /מחר/.test(s) ? 1 : 0;
  let hour = null, minute = 0, raw = "";
  m = s.match(/ב[-־]?\s?(\d{1,2})(?::(\d{2}))?(?!\d)/);
  if (m) { hour = Number(m[1]); minute = Number(m[2] || 0); raw = m[0]; }
  else {
    const words = Object.keys(HEB_NUM).sort((a, b) => b.length - a.length).join("|");
    m = s.match(new RegExp(`ב(${words})(\\s+וחצי|\\s+ורבע)?(?=\\s|$|[.,!?])`));
    if (m) { hour = HEB_NUM[m[1]]; minute = m[2] ? (/חצי/.test(m[2]) ? 30 : 15) : 0; raw = m[0]; }
  }
  if (hour === null) return tomorrow ? { at: ilAt(9, 0, 1, now), match: "מחר" } : null;
  if (hour > 23 || minute > 59) return null;
  const p = ilParts(now);
  // "בחמש" בשעות היום = 17:00. שעה 1-7 בלי ציון בוקר = אחר הצהריים.
  if (hour >= 1 && hour <= 7 && !/בבוקר/.test(s) && !/:\d{2}/.test(raw)) hour += 12;
  else if (hour <= 12 && /בערב|אחה"צ|אחר הצהריים/.test(s) && hour < 12) hour += 12;
  let at = ilAt(hour, minute, tomorrow, now);
  if (!tomorrow && at <= now) {
    if (hour < 12 && (p.hour * 60 + p.minute) < (hour + 12) * 60 + minute && !/בבוקר/.test(s)) at = ilAt(hour + 12, minute, 0, now);
    else at = ilAt(hour, minute, 1, now);
  }
  return { at, match: (tomorrow ? "מחר " : "") + raw };
}

/** פקודות של קטי בוואטסאפ. מחזיר טקסט תשובה, או null אם זו לא פקודת משימות. */
export function taskCommand(T, text, now = Date.now()) {
  const t = String(text || "").trim();
  if (/^(משימות|מה פתוח|מה פתוח\?|לוח|לוח משימות|מה מחכה לי\??)$/.test(t)) return T.formatOpen();

  let m = t.match(/^(מאשרת|מאושר|אישור|אשרי|מאשר)\s*#?(\d+)(?:\s+(.+))?$/);
  if (m) { const x = T.update(m[2], { status: "approved", note: m[3] }); return x ? `✓ #${x.id} אושר. ${x.agent !== "קטי" ? `${x.agent} ימשיך מכאן בריצה הבאה.` : ""}`.trim() : `לא מצאתי משימה #${m[2]}`; }

  m = t.match(/^(בוצע|בוצעה|סיימתי|נעשה|גמרתי|סגרי|סגור)\s*#?(\d+)$/);
  if (m) { const x = T.update(m[2], { status: "done" }); return x ? `✓ #${x.id} סומנה כבוצעה.` : `לא מצאתי משימה #${m[2]}`; }

  m = t.match(/^(תדחי|דחי|לדחות|תדחה)\s*#?(\d+)(.*)$/);
  if (m) {
    const when = parseWhen(m[3], now)?.at || ilAt(9, 0, 1, now);
    const x = T.update(m[2], { status: "postponed", remindAt: when });
    return x ? `✓ #${x.id} נדחתה ל${dayWord(when, now)} ${hhmm(when)}. אזכיר לך.` : `לא מצאתי משימה #${m[2]}`;
  }

  m = t.match(/^(לא|בטלי|ביטול|תבטלי)\s*#?(\d+)$/);
  if (m) { const x = T.update(m[2], { status: "done", note: "בוטלה" }); return x ? `✓ #${x.id} בוטלה.` : `לא מצאתי משימה #${m[2]}`; }

  m = t.match(/^תזכיר(?:י|ו)?\s+לי\s+(.+)$/s);
  if (m) {
    const w = parseWhen(m[1], now);
    const title = clean(w ? m[1].replace(w.match, "").replace(/\s+(ב|בשעה)$/, "") : m[1], 200) || clean(m[1], 200);
    const { task } = T.add({ title, cat: "office", agent: "קטי", status: "working", remindAt: w?.at || 0 });
    return w ? `⏰ אזכיר לך ${dayWord(w.at, now)} ב-${hhmm(w.at)}: ${task.title} (#${task.id})` : `רשמתי במשרד: ${task.title} (#${task.id}). מתי להזכיר? כתבי למשל "תדחי ${task.id} מחר ב-10".`;
  }

  m = t.match(/^משימה(?:\s+חדשה)?(?:\s+(?:ל|של)\s*(\S+))?\s*[:：-]\s*(.+)$/s);
  if (m) {
    const { task } = T.add({ title: m[2], cat: normCat(m[1] || m[2]), agent: "קטי", status: "new" });
    return `✓ נפתחה משימה #${task.id} ב${CATS[task.cat].label}: ${task.title}\nהסוכן של המחלקה יקח אותה בריצה הבאה, ואעדכן אותך כאן.`;
  }
  return null;
}

/** קישור אישי ללוח (בלי סיסמה), חתום במפתח ההתראות. */
export const boardToken = (key = process.env.NOTIFY_KEY || "") => key ? crypto.createHmac("sha256", key).update("tasks-board").digest("hex").slice(0, 24) : "";

/** הודעה מיידית לקטי על משימה שמחכה לה. */
export const waitingAlert = (t) => `${CATS[t.cat].icon} *מחכה לך* · #${t.id} ${t.title}${t.agent && t.agent !== "קטי" ? `\nמ: ${t.agent}` : ""}${t.detail ? `\n\n${t.detail.slice(0, 700)}` : ""}${t.link ? `\n${t.link}` : ""}\n\nלענות: "מאשרת ${t.id}" · "תדחי ${t.id}" · "בוצע ${t.id}"`;
