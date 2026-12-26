process.env.LOG_RAW = "1"; // בודקים את הפונקציות, לא את הקונסול של הבדיקה
const { mask, clean, guardConsole, pinoSafe } = await import("../src/logsafe.js");
const { createRequire } = await import("node:module");
let fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fail++; };
for (const [t, bad] of [["מחובר כ-972501234567", "972501234567"], ["שליחה ל-972501234567@s.whatsapp.net נכשלה", "50123456"], ["מ: 050-1234567", "050-123"], ["+972 50-123-4567", "123-45"], ["12345678901234@lid", "1234567890"], ["972501234567:12@s.whatsapp.net", "9725012"], ["+14155550123", "4155550"], ["035551234", "035551"], ["Bearer abcdefghijklmnop", "abcdefgh"], ["sk-ant-abc123DEF456ghi", "abc123DEF"], ["/login?code=483920", "483920"], ["key " + Buffer.from("0123456789abcdef0123456789ABCDEFxyz").toString("base64"), "MDEyMzQ1"]])
  ok(!mask(t).includes(bad), "masked: " + mask(t));
for (const t of ["[e81eafb79c] ✉️ נשלחה תשובה ל…123 (45 תווים)", "פנוי 58361MB", "קלט 1234 | מטמון 98304+0 | פלט 220 | היום 1.23$", "[server] פועל על פורט 10000", "2026-12-26T14:42:10.123Z"]) ok(mask(t) === t, "untouched: " + t);
// הדפסות אמיתיות של libsignal, עם מפתחות אמיתיים
const need = createRequire(import.meta.url), Record = need("libsignal/src/session_record.js"), Entry = Record.createEntry().constructor;
const out = [], fake = {}; for (const k of ["log", "info", "warn", "error", "debug", "trace", "dir"]) fake[k] = (...a) => out.push(a);
guardConsole(fake);
const real = {}; for (const k of ["log", "info", "warn", "error"]) { real[k] = console[k]; console[k] = fake[k]; }
try {
  const s = Object.assign(new Entry(), { registrationId: 1, currentRatchet: { ephemeralKeyPair: { privKey: Buffer.from("SECRETPRIVATEKEY") }, rootKey: Buffer.from("ROOT") }, indexInfo: { baseKey: Buffer.from("BASE"), closed: -1, used: 1, created: 1 } });
  const r = new Record(); r.closeSession(s); r.closeSession(s); r.openSession(s);
  console.error("Session error:Error: Bad MAC", "Error: Bad MAC\n at x"); console.log("session", s, Buffer.from("SECRET"));
} finally { Object.assign(console, real); }
const all = JSON.stringify(out);
ok(!/SECRET|privKey|rootKey|baseKey|83,69,67/.test(all), "libsignal keys never printed: " + all.slice(0, 120));
ok(clean([new Error("נכשל ל-972501234567")])[0].includes("…567"), "errors keep their message, masked");
const p = pinoSafe([{ key: { remoteJid: "972501234567@s.whatsapp.net" }, err: new Error("Bad MAC") }, "failed to decrypt message"]);
ok(p[0] === "failed to decrypt message | Bad MAC", "pino keeps text and cause only");
const { readFileSync } = await import("node:fs");
ok(readFileSync(new URL("../src/server.js", import.meta.url), "utf8").match(/^import .*$/m)[0].includes("logsafe.js"), "loaded first in server.js");
console.log(fail + " FAIL"); if (fail) process.exit(1);
