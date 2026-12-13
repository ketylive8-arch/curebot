// בדיקת הגשר למפקח: בלי טוקן כבוי; עם טוקן שולח POST נכון; כשל רשת מחזיר false.
import assert from "node:assert/strict";
const { supervisorEnabled, forwardToSupervisor } = await import("../src/supervisor.js");

delete process.env.SUPERVISOR_ROUTINE_TOKEN;
assert.equal(supervisorEnabled(), false);
assert.equal(await forwardToSupervisor("שלום"), false);

process.env.SUPERVISOR_ROUTINE_TOKEN = "tok-test";
let seen = null;
globalThis.fetch = async (url, opts) => { seen = { url, opts }; return { ok: true, status: 200, text: async () => "" }; };
assert.equal(supervisorEnabled(), true);
assert.equal(await forwardToSupervisor("תבדוק מה עם המלונות", { voice: true }), true);
assert.match(seen.url, /\/v1\/claude_code\/routines\/trig_01AF5sopzm1BmsBKiSTidYGi\/fire$/);
assert.equal(seen.opts.method, "POST");
assert.equal(seen.opts.headers.Authorization, "Bearer tok-test");
const body = JSON.parse(seen.opts.body);
assert.match(body.text, /הודעה חדשה מקטי בוואטסאפ/);
assert.match(body.text, /קולית/);
assert.match(body.text, /תבדוק מה עם המלונות/);

globalThis.fetch = async () => ({ ok: false, status: 401, text: async () => "bad token" });
assert.equal(await forwardToSupervisor("x"), false);
globalThis.fetch = async () => { throw new Error("network"); };
assert.equal(await forwardToSupervisor("x"), false);
assert.equal(await forwardToSupervisor("   "), false);
console.log("supervisor.test: ok");
