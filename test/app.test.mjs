// האפליקציה מבחוץ: כתובת אחת, התקנה בטלפון, הפרדה בין לקוחות ומספר כניסה תקין.
import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { spawn } from "node:child_process";
const PORT = "3979", B = `http://127.0.0.1:${PORT}`;
const srv = spawn(process.execPath, ["src/server.js"], { stdio: "ignore", env: { PATH: process.env.PATH, HOME: process.env.HOME, DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), "app-")), PORT, NODE_ENV: "development", ADMIN_CODE: "testcode123" } });
const call = (url, method = "GET", body, cookie = "") => fetch(B + url, { method, redirect: "manual", headers: { cookie, ...(body && { "Content-Type": "application/json" }) }, body: body && JSON.stringify(body) });
try {
  for (let i = 0; i < 60; i++) { try { if ((await call("/health")).ok) break; } catch { /* עוד עולה */ } await new Promise(r => setTimeout(r, 200)); }
  assert.match(await (await call("/")).text(), /<video/, "a visitor sees Sami's page");
  assert.equal((await call("/?key=wrong")).headers.get("location"), "/login");
  const m = await (await call("/app.webmanifest")).json();
  for (const i of m.icons) assert.equal((await call(i.src)).status, 200);
  assert.equal((await fetch(B + "/media/smi.mp4", { headers: { Range: "bytes=0-9" } })).status, 206, "iPhones need range requests to play the video");
  const join = async (phone) => {
    const r = await call("/api/signup", "POST", { business: "עסק", name: "דנה", phone, email: "a@example.com", plan: "bot", businessType: "מספרה", terms: true });
    assert.equal(r.status, 200); return { cookie: r.headers.get("set-cookie").split(";")[0], id: (await r.json()).tenant.id };
  };
  const a = await join("0501111111"), b = await join("0502222222");
  const own = (n) => call("/api/tenants/" + a.id, "PATCH", { ownerNumber: n }, a.cookie).then(r => r.status);
  assert.deepEqual([await own("050-222-2222"), await own(""), await own("12"), await own("0503333333")], [409, 400, 400, 200]);
  const me = (body, id = a.id) => call("/api/tenants/" + id, "PATCH", body, a.cookie);
  assert.deepEqual([(await me({ contact: { name: "", email: "x@example.com" } })).status, (await me({ contact: { name: "רון", email: "no" } })).status, (await me({ name: " " })).status, (await me({ contact: { name: "רון", email: "x@example.com" } }, b.id)).status], [400, 400, 400, 401]);
  const saved = (await (await me({ name: "עסק חדש", contact: { name: "רון", email: "x@example.com", source: "hack", role: "admin" } })).json()).tenant;
  assert.deepEqual([saved.name, saved.contact], ["עסק חדש", { name: "רון", email: "x@example.com" }], "a customer edits only their own details");
  assert.equal((await call("/api/tenants/" + b.id, "GET", null, a.cookie)).status, 401, "a customer cannot read another customer");
  assert.equal((await call("/api/tenants", "GET", null, a.cookie)).status, 401);
  assert.match(await (await call("/", "GET", null, a.cookie)).text(), /id="logout"/, "signed in: the same address opens the area");
  console.log("app.test: ok");
} finally { srv.kill("SIGKILL"); }
process.exit(0);
