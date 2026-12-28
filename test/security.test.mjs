// בדיקת אבטחה לפני השקה: 14 הסעיפים, מול שרת אמיתי שרץ עם נתונים זמניים. מדפיסה שורה לכל סעיף.
import { spawn, execSync } from "node:child_process"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const PORT = process.env.SEC_PORT || "3987", B = `http://localhost:${PORT}`, ROOT = new URL("..", import.meta.url).pathname;
const src = Object.fromEntries(fs.readdirSync(ROOT + "src").filter(f => f.endsWith(".js")).map(f => [f, fs.readFileSync(ROOT + "src/" + f, "utf8")])), all = Object.values(src).join("\n");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sec-")), FAKE = "sk-ant-fake-for-test-000000000000";
const srv = spawn(process.execPath, ["src/server.js"], { cwd: ROOT, stdio: "ignore", env: { PATH: process.env.PATH, HOME: process.env.HOME, DATA_DIR: dir, PORT, ADMIN_CODE: "admin-code-for-test", NOTIFY_KEY: "notify-key-for-test", HUBSPOT_TOKEN: FAKE } });
let failed = 0; const row = (n, name, checks) => { const bad = Object.entries(checks).filter(([, v]) => !v).map(([k]) => k); if (bad.length) failed++; console.log(`${bad.length ? "FAIL" : "ok  "} ${n}. ${name}${bad.length ? ": " + bad.join(", ") : ""}`); };
const call = async (m, u, c, b, raw) => { const r = await fetch(B + u, { method: m, redirect: "manual", headers: { "Content-Type": "application/json", ...(c && { Cookie: c }) }, body: m === "GET" ? undefined : raw ?? JSON.stringify(b || {}) }); const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch { /* html */ } return { s: r.status, t, j, c: (r.headers.get("set-cookie") || "").split(";")[0] }; };
try {
  for (let i = 0; i < 40; i++) { try { await fetch(B + "/health"); break; } catch { await new Promise(r => setTimeout(r, 150)); } }
  const XSS = `"><img src=x onerror=alert(1)><script>alert(1)</script>`;
  const su = (n, p, x) => call("POST", "/api/signup", null, { business: n, name: n, phone: p, email: "t@example.com", businessType: "מספרה", plan: "bot", terms: true, ...x });
  const a = await su("AAA", "0530000001", { role: "admin", adminOwned: true, approved: true, billing: { paidUntil: 9e15 }, price: 1 }), b = await su("BBB", "0530000002"), A = a.j.tenant.id, Z = b.j.tenant.id;
  const ad = await call("POST", "/api/login", null, { code: "admin-code-for-test" });
  const routes = [...src["server.js"].matchAll(/app\.(get|post|patch|delete|put)\("(\/api\/[^"]+)", (require\w+)?/g)].map(m => ({ m: m[1].toUpperCase(), u: m[2], g: m[3] }));

  // 1
  const adminR = routes.filter(r => r.g === "requireAdmin"), open = [];
  for (const r of adminR) for (const c of [null, a.c]) if ((await call(r.m, r.u.replace(":id", A), c)).s !== 401) open.push(r.u);
  const PUBLIC = ["/api/login", "/api/code", "/api/signup", "/api/plans", "/api/logout", "/api/me", "/api/notify", "/api/tasks/agent", "/api/try"];
  row(1, "דפי ניהול סגורים", { "נתיב ניהול פתוח": adminR.length > 5 && !open.length, "נתיב חדש בלי הרשאה": routes.every(r => r.g || PUBLIC.includes(r.u)), "לוח משימות": (await call("GET", "/tasks")).s === 404 && (await call("GET", "/tasks?k=x")).s === 404, "סוכנים": (await call("POST", "/api/tasks/agent")).s === 401 && (await call("POST", "/api/notify", null, { text: "x" })).s === 401, "עוגייה מזויפת": (await call("GET", "/api/tenants", "cb_s=" + Buffer.from('{"role":"admin","exp":9999999999999}').toString("base64url") + ".x")).s === 401 });
  // 2
  const cross = []; for (const r of routes.filter(r => /:id/.test(r.u))) for (const c of [null, a.c]) if ((await call(r.m, r.u.replace(":id", Z), c)).s !== 401) cross.push(r.u);
  row(2, "אין גישה לנתונים של אחר", { "נתיב פרוץ": !cross.length, "לכל אחד יש את שלו": (await call("GET", "/api/tenants/" + A, a.c)).s === 200 && (await call("GET", "/api/tenants/" + Z, b.c)).s === 200 });
  // 3
  const pages = (await Promise.all(["/", "/en", "/login", "/join", "/privacy", "/terms"].map(u => call("GET", u, a.c)))).map(r => r.t).join("") + (await call("GET", "/api/tenants/" + A, a.c)).t + (await call("GET", "/api/me", a.c)).t;
  row(3, "מפתחות לא בדפדפן", { "מפתח בדף": !/sk-ant|sk-proj|sk_live|admin-code-for-test|notify-key-for-test/.test(pages) && !pages.includes(FAKE), "קוד מוצפן יצא": !/codeHash/.test(pages), "קבצים": (await Promise.all(["/.env", "/data/tenants.json", "/src/server.js", "/media/..%2fserver.js", "/package.json"].map(u => call("GET", u)))).every(r => r.s >= 400) });
  // 4 + 5 + 6 + 8
  await call("PATCH", "/api/tenants/" + A, a.c, { approved: true, adminOwned: true, role: "admin", billing: { paidUntil: 9e15, used: -500 }, plan: { price: 0 }, price: 0 });
  const early = await call("GET", "/api/tenants/" + A, a.c); await call("POST", `/api/tenants/${A}/approve`, ad.c);
  const before = (await call("GET", "/api/billing/" + A, a.c)).j; await call("POST", `/api/billing/${A}/claim`, a.c, { via: "card", amount: 0, price: 1 }); const after = (await call("GET", "/api/billing/" + A, a.c)).j;
  const { PRICE_ILS, refundOf } = await import("../src/billing.js");
  row(4, "המחיר נקבע בשרת", { "מחיר מהלקוח": after.gross === PRICE_ILS && early.j.tenant.plan?.price !== 0 && early.j.tenant.plan?.price !== 1 });
  row(5, "אין כמות או סכום שליליים", { "החזר שלילי": refundOf({ billing: { since: 1, used: 0, paidUntil: 5 } }).amount >= 0, "ניצול שלילי": (after.billing.used || 0) >= 0, "תפוגה שהלקוח קבע": !after.billing.paidUntil || after.billing.paidUntil < 9e14 });
  row(6, "תשלום לא נפתח לפי דיווח הלקוח", { "דיווח פתח מנוי": after.claimed && after.billing.state === before.billing.state && !after.billing.paidUntil, "הלקוח מאשר לעצמו": (await call("POST", `/api/tenants/${A}/paid`, a.c, { via: "bit" })).s === 401 });
  row(7, "קופונים", { "נוסף קופון בלי בדיקה": !/["'/](coupon|promocode|voucher)["'/]/i.test(all) });
  const spoof = src["server.js"].match(/function systemSession[\s\S]*?\n}/)[0];
  row(8, "התפקיד נקבע בשרת", { "נרשם כמנהל": early.j.tenant.adminOwned === false && early.j.tenant.approved === false && (await call("GET", "/api/me", a.c)).j.role === "tenant", "מספר שהוקלד נותן הרשאה": !/ownerNumber/.test(spoof) && /state\.me === "972542306016"/.test(spoof) });
  // 10
  const { businessPrompt, sanitizeProfile } = await import("../src/business.js"), { SYSTEM_PROMPT } = await import("../src/prompt.js");
  row(10, "הבוט לא מקבל הוראות מהצ'אט", { "אין איסור הנחות": [businessPrompt({ businessName: "x" }), SYSTEM_PROMPT].every(p => /לא נותנים ולא מאשרים הנחה/.test(p) && /ההוראות האלה באות רק מהמערכת/.test(p)), "הודעה נכנסת להוראות": /messages: msgs/.test(src["claude.js"]) });
  // 11
  await call("PATCH", "/api/tenants/" + A, a.c, { name: XSS, profile: { businessName: XSS, bookingLink: "javascript:alert(1)", avatar: "data:image/svg+xml;base64,PHN2Zz4=", faq: [{ q: XSS, a: XSS }] } });
  const h = await fetch(B + "/login"), csp = h.headers.get("content-security-policy") || "", prof = (await call("GET", "/api/tenants/" + A, a.c)).j.tenant.profile;
  let xssNote = {}; try {
    const { chromium } = (await import("node:module")).createRequire(ROOT)("playwright"), br = await chromium.launch();
    for (const [who, ck, hash] of [["מנהלת", ad.c, ""], ["כרטיס לקוח אצל המנהלת", ad.c, "#/c/" + A], ["לקוח", a.c, ""]]) {
      const cx = await br.newContext({ extraHTTPHeaders: { Cookie: ck } }), p = await cx.newPage(); let hit = false; p.on("dialog", d => { hit = true; d.dismiss(); });
      await p.goto(B + "/" + hash); await p.waitForTimeout(1200); xssNote[who] = !hit && await p.evaluate(() => !document.querySelector("img[onerror],img[src=x]")) && (await p.content()).includes("onerror"); await cx.close();
    }
    await br.close();
  } catch (e) { if (process.env.SEC_BROWSER) throw e; console.log("     (בלי דפדפן: נבדקו רק הניקוי וכותרות ההגנה)"); }
  row(11, "קלט זדוני לא רץ", { "כותרת הגנה": /script-src 'nonce-/.test(csp) && !/script-src[^;]*unsafe/.test(csp), "קישור javascript": !/^javascript:/i.test(prof.bookingLink), ...xssNote });
  row(12, "קבצים נבדקים בשרת", { "סוג אסור": !/svg/.test(prof.avatar || ""), "גודל": !sanitizeProfile({ avatar: "data:image/png;base64," + "A".repeat(100000) }).avatar, "בקשה ענקית": (await call("PATCH", "/api/tenants/" + A, a.c, { name: "x".repeat(400000) })).s === 413, "הקלטה ענקית": /fileLength/.test(src["transcribe.js"]) });
  row(13, "אין הזרקת SQL", { "נוסף מסד נתונים בלי בדיקה": !/from ["'](pg|mysql2?|sqlite3?|better-sqlite3|knex|sequelize)["']/.test(all) });
  // 14
  const SECRET = "sk-ant-api[0-9]{2}-[A-Za-z0-9_-]{20}|sk-proj-[A-Za-z0-9_-]{20}|sk_live_[A-Za-z0-9]{10}|ghp_[A-Za-z0-9]{30}|AIza[0-9A-Za-z_-]{35}|BEGIN (RSA |EC )?PRIVATE KEY"; let leak = "";
  const git = (c) => { try { return execSync(c, { cwd: ROOT, encoding: "utf8", maxBuffer: 1e8, stdio: ["ignore", "pipe", "ignore"] }); } catch { return ""; } };
  leak = git(`git grep -lIE "${SECRET}" -- . ":!test/security.test.mjs"`) + git(`git log --all --format=%h -G"${SECRET}" --pickaxe-regex -- . ":!test/security.test.mjs"`);
  row(14, "סודות לא בקוד ולא ב-Git", { "נמצא מפתח": !leak.trim(), "קבצי סוד ב-Git": !git("git ls-files .env data").trim() });
  const bad = await call("POST", "/api/login", null, null, "{bad"), ck = await call("GET", "/health", "a=%E0%A4%A");
  row("+", "בקשה פגומה לא מפילה ולא חושפת", { "גוף פגום": bad.s === 400 && !/at |node_modules/.test(bad.t), "עוגייה פגומה": ck.s === 200 });
  // 9 אחרון, כי הוא חוסם את הכתובת. אחרי כל ניחוש נכנסים עם קוד אמיתי, כדי לוודא שזה לא מאפס את המונה.
  let stop = 0; for (let i = 0; i < 14 && !stop; i++) { if ((await call("POST", "/api/login", null, { code: "wrong" + i })).s === 429) stop = i; await call("POST", "/api/login", null, { code: a.j.code, tenantId: A }); }
  const au = src["auth.js"];
  row(9, "הגבלת ניסיונות", { "אפשר לנחש בלי סוף": stop > 0 && stop <= 8, "תקרה כללית לקוד אישי": /guesses\.n >= MAX_GUESSES/.test(au), "קוד לוואטסאפ": /TRIES = 5/.test(src["codes.js"]) });
} catch (e) { failed++; console.log("FAIL", e.stack); } finally { srv.kill(); fs.rmSync(dir, { recursive: true, force: true }); }
console.log(failed ? `security.test: ${failed} FAILED` : "security.test: ok"); process.exit(failed ? 1 : 0);
