// כניסת הניהול: שני קודים בכל הדרכים, הודעה על כניסה, וניתוק כל המכשירים. השרת רץ כאן בפנים, עם וואטסאפ מדומה.
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const PORT = "3978", W = "http://127.0.0.1:" + PORT, dir = fs.mkdtempSync(path.join(os.tmpdir(), "admin-"));
Object.assign(process.env, { DATA_DIR: dir, PORT, ADMIN_CODE: "fixed-code-77", OWNER_NUMBER: "972500000001" });
let bad = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) bad++; }, wait = (n) => new Promise(r => setTimeout(r, n));
const lg = console.log; console.error = () => {};
await import("../src/server.js"); const T = await import("../src/tenants.js"), S = await import("../src/session.js"), C = await import("../src/codes.js");
let ip = 1; const q = async (m, u, ck, body) => { const r = await fetch(W + u, { method: m, redirect: "manual", headers: { "Content-Type": "application/json", "X-Forwarded-For": "10.0.0." + ip, "User-Agent": "Mozilla/5.0 (iPhone)", ...(ck && { cookie: ck }) }, body: m === "GET" ? undefined : JSON.stringify(body || {}) }); const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch { /* html */ } return { s: r.status, j, l: r.headers.get("location"), c: r.headers.get("set-cookie")?.split(";")[0] }; };
const box = [], login = (b) => q("POST", "/api/login", "", b), last = () => box.filter(x => /קוד הכניסה/.test(x.text)).at(-1)?.text.match(/\d{6}/)[0], admin = async (c) => (await q("GET", "/api/tenants", c)).s === 200;
for (let i = 0; i < 40; i++) { try { await fetch(W + "/health"); break; } catch { await wait(100); } }
await wait(300);
// בלי וואטסאפ מחובר
const first = await login({ code: "fixed-code-77" }); ok(first.s === 200 && await admin(first.c), "no WhatsApp at all: the access code still opens, so it can be reconnected");
const s = S.getSession(T.listTenants()[0].id); await s.stop().catch(() => {});
const up = () => { s.sock = {}; s.state.status = "connected"; s.state.me = "972542306016"; s.send = async (to, m) => { box.push({ to, ...m }); }; }; up();
// קוד גישה, ואז קוד לוואטסאפ
const a = await login({ code: "fixed-code-77" }); ok(a.s === 200 && a.j.step === "phone" && !a.c && box.at(-1).to === "972500000001@s.whatsapp.net", "access code alone does not open, a second code goes to the owner only");
ok((await login({ pending: a.j.pending, code: "000000" })).s === 401 && (await login({ pending: "x".repeat(48), code: last() })).s === 401, "wrong code or made-up step refused");
const one = last(), b = await login({ pending: a.j.pending, code: one }); ok(b.s === 200 && await admin(b.c), "both codes open");
ok((await login({ pending: a.j.pending, code: one })).s === 401, "cannot be used twice");
await wait(100); ok(box.some(x => /נכנסו עכשיו/.test(x.text) && /אייפון/.test(x.text)), "every login is reported");
ok((await login({ code: "fixed-code-77" })).s === 429, "codes are limited"); ip++;
// קישור ישן
const real = Date.now; let shift = 61000; Date.now = () => real() + shift;
const k = await q("GET", "/?key=fixed-code-77"); ok(k.s === 302 && !k.c && /^\/login#2=[a-f0-9]{48}$/.test(k.l), "old link asks for the second code too");
const kk = await login({ pending: k.l.split("=")[1], code: last() }); ok(await admin(kk.c), "old link works with the code");
const n = box.length; ok((await q("GET", "/?key=fixed-code-77", kk.c)).l === "/" && box.length === n, "already inside: no new code");
shift += 61000; const id = T.listTenants()[0].id, u = await q("GET", `/u/${id}?c=fixed-code-77`); ok(!u.c && /#2=/.test(u.l), "the other old link too");
// טלפון, לפני ואחרי בחירת קוד אישי
await q("POST", "/api/code", "", { phone: "0500000001" }); const p0 = await login({ phone: "0500000001", code: last() }); ok(await admin(p0.c), "phone login works before a personal code is chosen");
for (const x of ["12345", "111111", "123456", "987654"]) ok((await q("POST", "/api/admin/pin", p0.c, { code: x })).s === 400, "weak code refused: " + x);
const set = await q("POST", "/api/admin/pin", p0.c, { code: "gan-28-tal" }); ok(set.s === 200 && await admin(set.c) && !await admin(p0.c) && !await admin(b.c), "personal code saved, other devices signed out");
ok(!fs.readFileSync(path.join(dir, "admin.json"), "utf8").includes("gan-28-tal"), "stored hashed only");
ok((await q("POST", "/api/admin/pin", set.c, { code: "other-code-9" })).s === 400, "changing needs the old code");
shift += 61000; await q("POST", "/api/code", "", { phone: "0500000001" }); const p1 = await login({ phone: "0500000001", code: last() }); ok(p1.j.step === "pin" && !p1.c, "phone code alone no longer opens");
ok((await login({ pending: p1.j.pending, code: "fixed" })).s === 401 && await admin((await login({ pending: p1.j.pending, code: "gan-28-tal" })).c), "phone code and personal code open");
shift += 61000; await q("POST", "/api/code", "", { phone: "0500000001" }); const p2 = await login({ phone: "0500000001", code: last() }); ok(await admin((await login({ pending: p2.j.pending, code: "fixed-code-77" })).c), "forgot the personal code: the access code replaces it");
ip++; shift += 61000; await q("POST", "/api/code", "", { phone: "0500000001" }); const p3 = await login({ phone: "0500000001", code: last() }); for (let i = 0; i < 5; i++) await login({ pending: p3.j.pending, code: "no" + i }); ok((await login({ pending: p3.j.pending, code: "gan-28-tal" })).s === 401, "five wrong guesses end the attempt"); ip++;
// לקוח לא מושפע
const c = await q("POST", "/api/signup", "", { business: "מספרה", name: "דנה", phone: "0530000001", email: "d@example.com", businessType: "מספרה", plan: "bot", terms: true });
const ag = () => T.getTenant(c.j.tenant.id).agreed, was = JSON.stringify(ag()); await q("PATCH", "/api/tenants/" + c.j.tenant.id, c.c, { agreed: { at: 1, version: "x" } }); ok(ag().at > 0 && /2026/.test(ag().version) && JSON.stringify(ag()) === was, "approval of the terms is kept with its date and wording, and cannot be changed");
shift += 61000; const out = await q("POST", "/api/admin/logout-all", set.c); ok(await admin(out.c) && !await admin(set.c) && (await q("GET", "/api/me", c.c)).j.role === "tenant", "sign out everywhere: this device stays, customers stay");
ok((await q("GET", "/api/admin/security", c.c)).s === 401 && (await q("POST", "/api/admin/pin", c.c, { code: "gan-28-tal" })).s === 401 && (await q("POST", "/api/admin/logout-all", c.c)).s === 401, "customers cannot reach it");
const sec = (await q("GET", "/api/admin/security", out.c)).j; ok(sec.pin && sec.whatsapp && sec.logins.length >= 5 && !JSON.stringify(sec).includes("hash"), "manager screen data, no secrets");
await q("POST", "/api/code", "", { phone: "0530000001" }); const t = await login({ phone: "0530000001", code: last() }); ok(t.s === 200 && t.j.role === "tenant" && !t.j.step, "customer login unchanged");
s.send = async () => { throw new Error("x"); }; shift += 3600000; const f = await login({ code: "fixed-code-77" }); ok(f.s === 502 && !f.c, "sending failed: stays closed");
lg(bad + " FAIL"); process.exit(bad ? 1 : 0);
