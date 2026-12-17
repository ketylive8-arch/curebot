// ============================================================
//  שומר הדיסק: הדיסק הקבוע (/data) קטן, וספריית וואטסאפ שומרת קובץ נפרד לכל מפתח הצפנה
//  (לכל קבוצה, לכל איש קשר, לכל מכשיר). במספר עם הרבה קבוצות זה מתמלא, ואז הבוט לא מצליח
//  לשמור מפתחות, לא מפענח הודעות, ובסוף החיבור נופל.
//  פעם בכמה שעות (ובהפעלה) בודקים כמה הדיסק מלא, ומוחקים רק קבצים שוואטסאפ יודע לבנות מחדש לבד:
//  - מפתחות של קבוצות (sender-key-*) — הבוט לא עונה בקבוצות; אם צריך, וואטסאפ שולח מפתח חדש.
//  - מפתחות שיחה ישנים (session-*, device-list-*, tctoken-*) שלא נגעו בהם הרבה זמן — נבנים מחדש בהודעה הבאה.
//  לעולם לא נוגעים ב-creds.json, pre-key-*, app-state-*, lid-mapping-* — בלעדיהם צריך לסרוק מחדש.
// ============================================================
import fs from "fs";
import path from "path";

const DAY = 86400000;
const KEEP = /^(creds\.json|pre-key-|app-state-|lid-mapping-|_)/;

/** כמה הדיסק מלא (באחוזים), גם לפי מקום וגם לפי מספר קבצים (inodes). */
export function diskUsage(dir) {
  try {
    const s = fs.statfsSync(dir);
    const space = s.blocks ? 1 - s.bavail / s.blocks : 0;
    const inodes = s.files ? 1 - s.ffree / s.files : 0;
    return { pct: Math.round(Math.max(space, inodes) * 100), spacePct: Math.round(space * 100), inodePct: Math.round(inodes * 100), freeMB: Math.round((s.bavail * s.bsize) / 1048576) };
  } catch { return null; }
}

/** אילו קבצים מותר למחוק, לפי שם וגיל. level 1 = רגיל, 2 = הדיסק עדיין כמעט מלא. */
export function shouldDelete(name, ageMs, level = 1) {
  if (KEEP.test(name)) return false;
  if (name.startsWith("sender-key")) return level >= 2 || ageMs > 2 * DAY;
  if (/^(session|device-list|tctoken)-/.test(name)) return ageMs > (level >= 2 ? 3 : 21) * DAY;
  if (name.startsWith("identity-key-")) return level >= 2 && ageMs > 14 * DAY;
  return false;
}

/** מנקה תיקיית auth אחת. מחזיר כמה קבצים נמחקו ולפי סוג. */
export function cleanAuthDir(dir, level = 1, now = Date.now()) {
  const out = { removed: 0, byType: {} };
  let names = [];
  try { names = fs.readdirSync(dir); } catch { return out; }
  for (const name of names) {
    const f = path.join(dir, name);
    let st;
    try { st = fs.statSync(f); } catch { continue; }
    if (!st.isFile() || !shouldDelete(name, now - st.mtimeMs, level)) continue;
    try {
      fs.unlinkSync(f);
      out.removed++;
      const type = (name.match(/^(sender-key-memory|sender-key|session|device-list|tctoken|identity-key)/) || ["other"])[0];
      out.byType[type] = (out.byType[type] || 0) + 1;
    } catch { /* ignore */ }
  }
  return out;
}

/** מוחק קבצי .tmp שנשארו חצי-כתובים כשהדיסק היה מלא. */
function cleanTmp(root) {
  let n = 0;
  const walk = (d, depth) => {
    if (depth > 3) return;
    let items = [];
    try { items = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const it of items) {
      const f = path.join(d, it.name);
      if (it.isDirectory()) { if (it.name !== "auth") walk(f, depth + 1); }
      else if (it.name.endsWith(".tmp")) { try { fs.unlinkSync(f); n++; } catch { /* ignore */ } }
    }
  };
  walk(root, 0);
  return n;
}

/** כמה קבצים יש מכל סוג (לאבחון בלוג). */
export function fileCensus(root) {
  const count = {};
  const walk = (d, depth, rel) => {
    if (depth > 4) return;
    let items = [];
    try { items = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const it of items) {
      if (it.isDirectory()) { walk(path.join(d, it.name), depth + 1, rel ? rel + "/" + it.name : it.name); continue; }
      const kind = (it.name.match(/^[a-z_]+(?:-[a-z]+)*/i) || ["?"])[0];
      const key = rel.replace(/tenants\/[^/]+/, "tenants/*") + ":" + kind;
      count[key] = (count[key] || 0) + 1;
    }
  };
  walk(root, 0, "");
  return Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 12);
}

/** סבב אחד: בודק, מנקה לפי הצורך, ומדווח ללוג. alert נקרא אם גם אחרי הניקוי הדיסק כמעט מלא. */
export function runJanitor(dataDir, { alert } = {}) {
  const before = diskUsage(dataDir);
  if (!before) return null;
  const tenantsDir = path.join(dataDir, "tenants");
  let ids = [];
  try { ids = fs.readdirSync(tenantsDir); } catch { /* ignore */ }
  let removed = 0;
  const byType = {};
  const pass = (level) => {
    for (const id of ids) {
      const r = cleanAuthDir(path.join(tenantsDir, id, "auth"), level);
      removed += r.removed;
      for (const [k, v] of Object.entries(r.byType)) byType[k] = (byType[k] || 0) + v;
    }
  };
  if (before.pct >= 60) {
    removed += cleanTmp(dataDir);
    pass(1);
    if ((diskUsage(dataDir)?.pct ?? 0) >= 85) pass(2);
  }
  const after = diskUsage(dataDir) || before;
  console.log(`[disk] דיסק ${before.pct}% → ${after.pct}% (מקום ${after.spacePct}%, קבצים ${after.inodePct}%, פנוי ${after.freeMB}MB)` + (removed ? ` | נמחקו ${removed} קבצי מפתחות שנבנים מחדש: ${JSON.stringify(byType)}` : ""));
  if (after.pct >= 80) console.log(`[disk] פירוט קבצים: ${JSON.stringify(fileCensus(dataDir))}`);
  if (after.pct >= 90 && alert) alert(`⚠️ CureBot: הדיסק של השרת מלא ${after.pct}% גם אחרי ניקוי. צריך להגדיל דיסק בשרת.`);
  return { before, after, removed, byType };
}

export function startJanitor(dataDir, opts = {}) {
  runJanitor(dataDir, opts);
  setInterval(() => { try { runJanitor(dataDir, opts); } catch (e) { console.error("[disk]", e.message); } }, Number(process.env.JANITOR_MS || 3 * 3600 * 1000)).unref?.();
}
