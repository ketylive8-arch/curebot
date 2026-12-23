// לקוח חדש מתחיל עם סמי, יכול להחליף, והבוט של קטי נשאר עם קיורטי.
import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "av-"));
const T = await import("../src/tenants.js");
const c = T.createTenant({ name: "מספרה", ownerNumber: "0501234567", pending: true, about: "מספרה בחיפה" }).tenant;
assert.equal(T.getTenant(c.id).profile.avatar, "smi");
T.updateTenant(c.id, { profile: { avatar: "beauty" } });
assert.equal(T.getTenant(c.id).profile.avatar, "beauty");
const k = T.createTenant({ name: "x", ownerNumber: "0543032349", adminOwned: true, kind: "curemindset" }).tenant;
assert.equal(T.getTenant(k.id).profile.avatar, "");
console.log("avatar.test: ok"); process.exit(0);
