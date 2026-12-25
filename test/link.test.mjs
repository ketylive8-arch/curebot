// קישור מספר חדש: כל ניסיון מתחיל מזהות נקייה, מספר שכבר מקושר לא נמחק, והיומן מראה מה וואטסאפ ענתה בלי סודות.
import fs from "fs"; import os from "os"; import path from "path"; import { EventEmitter } from "events";
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "link-"));
const { createTenant, authDirOf, listTenants } = await import("../src/tenants.js");
const { WaSession } = await import("../src/session.js");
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
const s = new WaSession(id), sock = mk({}), out = [], log = console.log; s.sock = sock; s.traceLink(sock); s.state.pairingCode = "ABCD-1234";
console.log = (...a) => out.push(a.join(" "));
sock.ws.emit("frame", { tag: "notification", attrs: { type: "link_code_companion_reg" }, content: [{ tag: "link_code_companion_reg", attrs: { stage: "primary_hello" }, content: [{ tag: "primary_identity_pub", attrs: {}, content: Buffer.from("SECRET") }] }] });
sock.ws.emit("frame", { tag: "iq", attrs: { type: "error" }, content: [{ tag: "error", attrs: { code: "406", text: "not-acceptable" } }] });
sock.ws.emit("frame", { tag: "iq", attrs: { type: "result" } });
sock.ws.emit("frame", new Uint8Array(3));
console.log = log;
ok(out.length === 3 && /primary_hello/.test(out[0]) && /406 not-acceptable/.test(out[1]) && !/SECRET|ABCD/.test(out.join()), "log shows WhatsApp's answers without secrets");
if (fail) process.exit(1); console.log("✅ בדיקות קישור מספר חדש עברו"); process.exit(0);
