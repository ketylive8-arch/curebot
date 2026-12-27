// קישור מספר חדש: כל ניסיון מתחיל מזהות נקייה, מספר שכבר מקושר לא נמחק, והיומן מראה מה וואטסאפ ענתה בלי סודות.
import fs from "fs"; import os from "os"; import path from "path"; import { EventEmitter } from "events";
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "link-"));
const { createTenant, authDirOf, listTenants } = await import("../src/tenants.js");
const { WaSession, onFirstLink, codeMayMatch, easyCode } = await import("../src/session.js");
let fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fail++; };
createTenant({ name: "עסק", ownerNumber: "0530000000", kind: "business" });
const id = listTenants()[0].id, dir = authDirOf(id), file = path.join(dir, "creds.json");
const mk = (creds) => ({ authState: { creds }, ev: new EventEmitter(), ws: new EventEmitter(), end() {}, requestPairingCode: async () => "ABCD1234" });
const run = async (creds, age) => {
  const s = new WaSession(id); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file, "{}");
  let starts = 0; s.start = async () => { starts++; s.sock = mk({}); s.state.status = "qr"; };
  s.sock = mk(creds); s.state.status = "qr"; s.qrSince = Date.now() - age;
  const code = await s.pairingCode("0530000000");
  return { code, starts, kept: fs.existsSync(file) };
};
let r = await run({}, 1000); ok(r.code === "ABCD-1234" && r.starts === 0 && r.kept, "fresh window is used as is");
r = await run({ me: { id: "x" } }, 1000); ok(r.starts === 1 && !r.kept, "second attempt starts from a clean identity");
r = await run({ me: { id: "x" } }, 60000); ok(r.starts === 1 && !r.kept, "old window starts from a clean identity");
r = await run({ me: { id: "x" }, account: { details: "x" } }, 60000); ok(r.starts === 1 && r.kept, "a linked number is never erased");
{ // בקשת קוד בהפסקה שבין שני חלונות פותחת חלון חדש, ולא נדחית
  const g = new WaSession(id); let starts = 0; g.start = async () => { starts++; g.sock = mk({}); g.state.status = "qr"; g.qrSince = Date.now(); };
  g.state.status = "disconnected"; g.sock = null;
  ok(await g.pairingCode("0530000000") === "ABCD-1234" && starts === 1, "a code asked for between two windows opens a new window");
}
const s = new WaSession(id), sock = mk({}), out = [], log = console.log; s.sock = sock; s.traceLink(sock); s.state.pairingCode = "ABCD-1234";
console.log = (...a) => out.push(a.join(" "));
sock.ws.emit("frame", { tag: "notification", attrs: { type: "link_code_companion_reg" }, content: [{ tag: "link_code_companion_reg", attrs: { stage: "primary_hello" }, content: [{ tag: "primary_identity_pub", attrs: {}, content: Buffer.from("SECRET") }] }] });
sock.ws.emit("frame", { tag: "iq", attrs: { type: "error" }, content: [{ tag: "error", attrs: { code: "406", text: "not-acceptable" } }] });
sock.ws.emit("frame", { tag: "iq", attrs: { type: "result" } });
sock.ws.emit("frame", new Uint8Array(3));
console.log = log;
ok(out.length === 4 && /primary_hello/.test(out.join()) && /406 not-acceptable/.test(out.join()) && !/SECRET|ABCD/.test(out.join()), "log shows WhatsApp's answers without secrets");
// הקוד שהוקלד מול הקוד שהוצג, כמו שהטלפון שולח
const crypto = (await import("node:crypto")).default;
const wrap = (code) => { const pub = crypto.generateKeyPairSync("x25519").publicKey.export({ type: "spki", format: "der" }).subarray(-32), salt = crypto.randomBytes(32), iv = crypto.randomBytes(16);
  return Buffer.concat([salt, iv, crypto.createCipheriv("aes-256-ctr", crypto.pbkdf2Sync(code, salt, 2 << 16, 32, "sha256"), iv).update(pub)]); };
let right = 0, wrong = 0; for (let i = 0; i < 24; i++) { const c = easyCode(); right += codeMayMatch(c, wrap(c)); wrong += codeMayMatch(c, wrap(easyCode())); }
ok(right === 24 && wrong < 16, `right code always fits, another code is usually spotted (${24 - wrong}/24)`);
ok(/^[3479ACEFHJKMNPRTWXY]{8}$/.test(easyCode()), "code has no look-alike characters");
s.state.pairingCode = "ABCD-1234"; const logs2 = []; console.log = (...a) => logs2.push(a.join(" "));
sock.ws.emit("frame", { tag: "notification", attrs: { type: "link_code_companion_reg" }, content: [{ tag: "link_code_companion_reg", attrs: { stage: "refresh_code" } }] });
console.log = log; ok(s.state.pairingCode === null && /קבלת קוד/.test(s.state.pairNote), "a rejected code is removed and the customer is told what to do");
const told = []; onFirstLink.send = (t, me) => told.push(me);
const own = createTenant({ name: "חדש", ownerNumber: "0530000001", kind: "business", contactName: "דנה", email: "a@example.com", pending: true });
const nid = listTenants().find(t => t.ownerNumber === "972530000001").id; fs.mkdirSync(authDirOf(nid), { recursive: true });
const n = new WaSession(nid); n.state.me = "972530000001"; n.markLinked(); n.markLinked(); new WaSession(nid).markLinked();
ok(told.length === 1 && told[0] === "972530000001", "customer is told once, on the first link only");
// מספר של עסק אחר לא נכנס לחשבון הזה
const say = async (f) => { try { await f(); return ""; } catch (e) { return e.message; } };
n.state.status = "qr"; n.sock = mk({}); n.qrSince = Date.now();
ok(/053-0000001/.test(await say(() => n.pairingCode("053-0000000"))), "no code for another business's number");
ok(await n.pairingCode("053-0000001") === "ABCD-1234", "a code for the business's own number");
ok(n.wrongNumber("972530000000", false) && n.wrongNumber("972539999999", true) && !n.wrongNumber("972530000001", true) && !n.wrongNumber("972539999999", false), "a scan from another number is recognised; an existing link is left alone");
const { captureMessages, loadRecent } = await import("../src/catchup.js"); const { getTenant } = await import("../src/tenants.js");
captureMessages(nid, [{ key: { remoteJid: "972500000009@s.whatsapp.net", id: "a" }, messageTimestamp: Date.now() / 1000, message: { conversation: "שלום" } }]);
n.start = async () => {}; n.state.status = "wrong"; const mark = path.join(path.dirname(authDirOf(nid)), "_was_linked"), had = fs.existsSync(mark) && Object.keys(loadRecent(nid)).length === 1;
await n.disconnect(); ok(had && !fs.existsSync(mark) && !Object.keys(loadRecent(nid)).length && !getTenant(nid).billing?.since, "replacing a wrong number leaves nothing behind and the free days wait");
if (fail) process.exit(1); console.log("✅ בדיקות קישור מספר חדש עברו"); process.exit(0);
