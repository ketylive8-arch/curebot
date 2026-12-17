import fs from "fs";
import os from "os";
import path from "path";
import { shouldDelete, cleanAuthDir, runJanitor, diskUsage } from "../src/janitor.js";

let fail = 0;
const ok = (c, m) => { if (c) console.log("PASS", m); else { fail++; console.log("FAIL", m); } };
const D = 86400000;

ok(!shouldDelete("creds.json", 99 * D, 2), "never deletes creds.json");
ok(!shouldDelete("pre-key-11981.json", 99 * D, 2), "never deletes pre-keys");
ok(!shouldDelete("app-state-sync-key-AAA.json", 99 * D, 2), "never deletes app-state keys");
ok(!shouldDelete("lid-mapping-123.json", 99 * D, 2), "never deletes lid mappings");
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
for (const n of ["creds.json", "pre-key-1.json", "sender-key-g@g.us--1-0.json", "session-1.0.json", "lid-mapping-1.json"]) {
  fs.writeFileSync(path.join(auth, n), "{}");
  fs.utimesSync(path.join(auth, n), old, old);
}
fs.writeFileSync(path.join(auth, "session-2.0.json"), "{}"); // fresh
const r = cleanAuthDir(auth, 1);
const left = fs.readdirSync(auth).sort();
ok(r.removed === 2, "removed 2 old rebuildable files");
ok(JSON.stringify(left) === JSON.stringify(["creds.json", "lid-mapping-1.json", "pre-key-1.json", "session-2.0.json"]), "kept essentials and fresh session: " + left.join(","));
ok(r.byType["sender-key"] === 1 && r.byType.session === 1, "counts by type");
ok(diskUsage(root) && typeof diskUsage(root).pct === "number", "reads disk usage");
ok(runJanitor(root) !== null, "runJanitor runs");
fs.rmSync(root, { recursive: true, force: true });

console.log(fail ? `${fail} FAIL` : "0 FAIL");
process.exit(fail ? 1 : 0);
