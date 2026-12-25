// בדיקה: קישור חשבון שהחתימה שלו בפורמט hosted (בלי סימון accountType) — מתקבל אחרי התיקון.
import fs from "fs";
import { createRequire } from "module";
import makeWASocket, { proto, Curve, initAuthCreds, configureSuccessfulPairing } from "@whiskeysockets/baileys";
import { hmacSign } from "@whiskeysockets/baileys/lib/Utils/crypto.js";
import { WA_ADV_HOSTED_ACCOUNT_SIG_PREFIX, WA_ADV_ACCOUNT_SIG_PREFIX } from "@whiskeysockets/baileys/lib/Defaults/index.js";
let fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fail++; };
const creds = initAuthCreds();
function stanza(hosted) {
  const acct = Curve.generateKeyPair();
  const deviceDetails = proto.ADVDeviceIdentity.encode({ rawId: 1, timestamp: 1, keyIndex: 1 }).finish();
  const prefix = hosted ? WA_ADV_HOSTED_ACCOUNT_SIG_PREFIX : WA_ADV_ACCOUNT_SIG_PREFIX;
  const accountSignature = Curve.sign(acct.private, Buffer.concat([prefix, deviceDetails, creds.signedIdentityKey.public]));
  const details = proto.ADVSignedDeviceIdentity.encode({ details: deviceDetails, accountSignatureKey: acct.public, accountSignature }).finish();
  const hmac = hmacSign(Buffer.concat([hosted ? WA_ADV_HOSTED_ACCOUNT_SIG_PREFIX : Buffer.alloc(0), details]), Buffer.from(creds.advSecretKey, "base64"));
  const content = proto.ADVSignedDeviceIdentityHMAC.encode({ details, hmac }).finish(); // בלי accountType
  return { tag: "iq", attrs: { id: "1", t: "1" }, content: [{ tag: "pair-success", attrs: {}, content: [
    { tag: "device-identity", attrs: {}, content },
    { tag: "platform", attrs: { name: "smbi" } },
    { tag: "device", attrs: { jid: "972542306016:1@s.whatsapp.net", lid: "123:1@lid" } }] }] };
}
for (const hosted of [false, true]) {
  try { configureSuccessfulPairing(stanza(hosted), creds); ok(true, (hosted ? "hosted" : "regular") + " account links"); }
  catch (e) { ok(false, (hosted ? "hosted" : "regular") + " account links: " + e.message); }
}
// חתימה שגויה באמת — עדיין נדחית
try { const st = stanza(false); creds.advSecretKey = initAuthCreds().advSecretKey; configureSuccessfulPairing(st, creds); ok(false, "wrong key rejected"); }
catch (e) { ok(/Invalid account signature/.test(e.message), "wrong key still rejected"); }
// קישור מספר חדש: התהליך הנוכחי של וואטסאפ
const lib = createRequire(import.meta.url).resolve("@whiskeysockets/baileys/package.json").replace("package.json", "lib/Socket/");
ok(["socket.js", "messages-recv.js"].every(f => fs.readFileSync(lib + f, "utf8").includes("CUREBOT_LINK")), "linking fix is installed");
const errors = [], log = { level: "error", child: () => log, trace() {}, debug() {}, info() {}, warn() {}, error: (o, m) => errors.push(m + " " + (o?.error?.message || o?.err?.message || "")) };
const c2 = initAuthCreds(), store = {};
const sock = makeWASocket({ auth: { creds: c2, keys: { get: async () => store, set: async () => {} } }, logger: log, waWebSocketUrl: "ws://127.0.0.1:9/" });
sock.ev.on("creds.update", u => Object.assign(c2, u));
sock.ws.on("error", () => {});
Object.defineProperty(sock.ws, "isOpen", { get: () => true });
sock.ws.socket = { ...sock.ws.socket, send: (d, o, cb) => (cb || o)?.() , close() {}, on() {}, once() {}, removeAllListeners() {}, readyState: 1 };
const refresh = { tag: "notification", attrs: { id: "9", from: "s.whatsapp.net", type: "companion_reg_refresh" }, content: [{ tag: "pair-device-rotate-qr", attrs: {} }] };
const qrs = []; sock.ev.on("connection.update", u => u.qr && qrs.push(u.qr));
sock.ws.emit("CB:iq,type:set,pair-device", { tag: "iq", attrs: { id: "1" }, content: [{ tag: "pair-device", attrs: {}, content: [{ tag: "ref", attrs: {}, content: Buffer.from("ref-one") }, { tag: "ref", attrs: {}, content: Buffer.from("ref-two") }] }] });
await new Promise(r => setTimeout(r, 200));
const before = c2.advSecretKey;
sock.ws.emit("CB:notification,type:companion_reg_refresh", refresh);
await new Promise(r => setTimeout(r, 100));
ok(c2.advSecretKey !== before, "secret is replaced when WhatsApp asks");
ok(qrs.length === 2 && qrs[0].includes(before) && qrs[1].includes(c2.advSecretKey) && qrs[1].includes("ref-one"), "the QR on screen is redrawn with the new secret");
c2.me = { id: "972530000000@s.whatsapp.net", name: "~" };
const during = c2.advSecretKey;
sock.ws.emit("CB:notification,type:companion_reg_refresh", refresh);
ok(c2.advSecretKey === during, "secret stays while a code is being typed");
errors.length = 0;
sock.ws.emit("CB:notification", { tag: "notification", attrs: { id: "10", from: "s.whatsapp.net", type: "link_code_companion_reg" }, content: [{ tag: "link_code_companion_reg", attrs: { stage: "refresh" }, content: [{ tag: "link_code_pairing_ref", attrs: {}, content: Buffer.from("x") }] }] });
await new Promise(r => setTimeout(r, 200));
ok(!errors.some(e => /Invalid buffer/.test(e)), "first message without keys is skipped " + errors.join("|"));
// וואטסאפ דחתה את הבקשה: לא מציגים קוד שלא יעבוד, והזהות הזמנית נמחקת
c2.me = undefined; c2.pairingCode = undefined;
const p = sock.requestPairingCode("972530000000").then(() => "code", e => e.message);
await new Promise(r => setTimeout(r, 300));
ok(!!c2.me, "request is pending until WhatsApp answers");
for (const ev of sock.ws.eventNames()) if (/^TAG:/.test(String(ev))) sock.ws.emit(ev, { tag: "iq", attrs: { type: "error" }, content: [{ tag: "error", attrs: { code: "400", text: "bad-request" } }] });
ok(await Promise.race([p, new Promise(r => setTimeout(() => r("timeout"), 2000))]) === "bad-request" && !c2.me, "refused request gives no code");
const p2 = sock.requestPairingCode("972530000000").then(x => x, e => e.message);
await new Promise(r => setTimeout(r, 300));
for (const ev of sock.ws.eventNames()) if (/^TAG:/.test(String(ev))) sock.ws.emit(ev, { tag: "iq", attrs: { type: "result" }, content: [] });
ok(/^[A-Z0-9]{8}$/.test(await Promise.race([p2, new Promise(r => setTimeout(() => r("timeout"), 2000))])), "accepted request gives a code");
if (fail) process.exit(1); console.log("✅ בדיקות הקישור עברו");
process.exit(0);
