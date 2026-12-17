import fs from "fs";
import os from "os";
import path from "path";
import { shouldDelete, cleanAuthDir, runJanitor, diskUsage, cleanLegacyAuth } from "../src/janitor.js";

let fail = 0;
const ok = (c, m) => { if (c) console.log("PASS", m); else { fail++; console.log("FAIL", m); } };
const D = 86400000;

ok(!shouldDelete("creds.json", 99 * D, 2), "never deletes creds.json");
ok(!shouldDelete("pre-key-11981.json", 99 * D, 2), "never deletes pre-keys");
ok(!shouldDelete("app-state-sync-key-AAA.json", 99 * D, 2), "never deletes app-state keys");
ok(!shouldDelete("lid-mapping-123.json", 3 * D, 1), "keeps recent lid mapping at level 1");
ok(shouldDelete("lid-mapping-123.json", 20 * D, 1), "deletes old lid mapping cache");
ok(!shouldDelete("_saved_contacts.json", 99 * D, 2), "never deletes bot files");
ok(!shouldDelete("sender-key-120@g.us--1-0.json", 1 * D, 1), "keeps fresh group key at level 1");
ok(shouldDelete("sender-key-120@g.us--1-0.json", 3 * D, 1), "deletes old group key");
ok(shouldDelete("sender-key-memory-120@g.us.json", 0, 2), "level 2 deletes any group key");
ok(!shouldDelete("session-9725.0.json", 10 * D, 1), "keeps 10-day session at level 1");
ok(shouldDelete("session-9725.0.json", 30 * D, 1), "deletes 30-day session");
ok(shouldDelete("session-9725.0.json", 5 * D, 2), "level 2 deletes 5-day session");

const root = fs.mkdtempSync(path.join(os.tmpdir(), "jan-"));
const auth = path.join(root, "tenants", "t1", "auth");
fs.mkdirSync(auth, { recursive: true });
const old = (Date.now() - 40 * D) / 1000;
for (const n of ["pre-key-1.json", "pre-key-2499.json", "pre-key-2501.json", "sender-key-g@g.us--1-0.json", "session-1.0.json", "app-state-sync-key-A.json"]) {
  fs.writeFileSync(path.join(auth, n), "{}");
  fs.utimesSync(path.join(auth, n), old, old);
}
fs.writeFileSync(path.join(auth, "session-2.0.json"), "{}"); // fresh
fs.writeFileSync(path.join(auth, "creds.json"), JSON.stringify({ nextPreKeyId: 4000 }));
const r = cleanAuthDir(auth, 1);
const left = fs.readdirSync(auth).sort();
ok(r.removed === 4, "removed 4 old rebuildable files: " + r.removed);
ok(JSON.stringify(left) === JSON.stringify(["app-state-sync-key-A.json", "creds.json", "pre-key-2501.json", "session-2.0.json"]), "kept essentials, recent pre-keys, fresh session: " + left.join(","));
ok(r.byType["sender-key"] === 1 && r.byType.session === 1 && r.byType["pre-key"] === 2, "counts by type");
// תיקייה ישנה נמחקת רק כשיש חיבור פעיל בתיקייה החדשה
fs.mkdirSync(path.join(root, "auth"));
fs.writeFileSync(path.join(root, "auth", "pre-key-1.json"), "{}");
ok(cleanLegacyAuth(root) === 1 && !fs.existsSync(path.join(root, "auth")), "removes legacy auth dir when a tenant is linked");
const root2 = fs.mkdtempSync(path.join(os.tmpdir(), "jan-"));
fs.mkdirSync(path.join(root2, "auth"));
ok(cleanLegacyAuth(root2) === 0 && fs.existsSync(path.join(root2, "auth")), "keeps legacy auth dir when no tenant is linked");
fs.rmSync(root2, { recursive: true, force: true });
ok(diskUsage(root) && typeof diskUsage(root).pct === "number", "reads disk usage");
ok(runJanitor(root) !== null, "runJanitor runs");
fs.rmSync(root, { recursive: true, force: true });

console.log(fail ? `${fail} FAIL` : "0 FAIL");
process.exit(fail ? 1 : 0);
