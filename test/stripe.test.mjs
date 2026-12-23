// השרת האמיתי מול Stripe מדומה: תשלום, ביטול, החזר וכל המקרים שבהם כסף עלול ללכת לאיבוד.
import http from "node:http"; import crypto from "node:crypto"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { spawn } from "node:child_process";
import { verify } from "../src/stripe.js";
let fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fail++; };
const SECRET = "whsec_test", DAY = 86400, now = () => Math.floor(Date.now() / 1000);
const calls = []; let failRefund = false, failDelete = false, onDelete = null;
const stripe = http.createServer((q, r) => { let b = ""; q.on("data", d => b += d); q.on("end", async () => {
  calls.push({ m: q.method, p: q.url, b: Object.fromEntries(new URLSearchParams(b)), idem: q.headers["idempotency-key"] });
  const out = (c, j) => { r.writeHead(c, { "content-type": "application/json" }); r.end(JSON.stringify(j)); };
  if (q.method === "DELETE") { if (failDelete) return out(500, { error: { message: "x" } }); if (onDelete) await onDelete(); return out(200, {}); }
  if (q.url.endsWith("/refunds")) return failRefund ? out(400, { error: { message: "x" } }) : out(200, { id: "re_1" });
  if (q.url.includes("/invoice_payments")) return out(200, { data: [{ payment: { type: "payment_intent", payment_intent: "pi_1" } }] });
  out(200, { url: "https://checkout.stripe.com/c/test" });
}); }).listen(0);
await new Promise(r => stripe.once("listening", r));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "smi-")), PORT = 20000 + crypto.randomInt(20000), U = `http://127.0.0.1:${PORT}`;
const srv = spawn(process.execPath, ["src/server.js"], { stdio: "ignore", env: { PATH: process.env.PATH, DATA_DIR: dir, PORT, ADMIN_CODE: "admin-test-code", NODE_ENV: "development", MAX_TENANTS: "20", STRIPE_SECRET_KEY: "sk_test_x", STRIPE_WEBHOOK_SECRET: SECRET, STRIPE_API: `http://127.0.0.1:${stripe.address().port}` } });
try {
  for (let i = 0; i < 60; i++) { try { await fetch(U + "/health"); break; } catch { await new Promise(r => setTimeout(r, 200)); } }
  const req = async (m, p, cookie, body = {}) => { const r = await fetch(U + p, { method: m, headers: { "content-type": "application/json", ...(cookie && { cookie }) }, body: m === "GET" ? undefined : JSON.stringify(body) }); return { s: r.status, b: await r.json(), c: (r.headers.get("set-cookie") || "").split(";")[0] }; };
  const admin = (await req("POST", "/api/login", "", { code: "admin-test-code" })).c;
  const signup = async (phone) => {
    const r = await req("POST", "/api/signup", "", { business: "עסק לדוגמה", name: "דנה", phone, email: "test@example.com", businessType: "קוסמטיקה", plan: "bot", terms: true });
    const id = r.b.tenant.id;
    ok((await req("POST", `/api/billing/${id}/checkout`, r.c)).s === 403, "no checkout before approval");
    await req("POST", `/api/tenants/${id}/approve`, admin); return { id, c: r.c };
  };
  const hook = async (type, object, secret = SECRET) => { const raw = JSON.stringify({ type, data: { object } }), t = now(); return (await fetch(U + "/hooks/stripe", { method: "POST", headers: { "content-type": "application/json", "stripe-signature": `t=${t},v1=${crypto.createHmac("sha256", secret).update(`${t}.${raw}`).digest("hex")}` }, body: raw })).status; };
  const det = (id, sub) => ({ parent: { subscription_details: { subscription: sub, metadata: { tenant: id } } } });
  const paid = (id, sub, inv, ago = 0, amount = 35282) => hook("invoice.paid", { id: inv, currency: "ils", amount_paid: amount, ...det(id, sub), lines: { data: [{ period: { start: now() - ago * DAY + 60, end: now() + (30 - ago) * DAY + 60 } }] } });
  const st = async (u) => (await req("GET", "/api/billing/" + u.id, u.c)).b;

  ok(!verify("x", "t=1,v1=aa", SECRET) && !verify("x", "", SECRET) && !verify("x", "t=abc,v1=aa", SECRET), "bad signature headers rejected");
  const a = await signup("0500000001");
  const co = await req("POST", `/api/billing/${a.id}/checkout`, a.c), sent = calls.at(-1).b;
  ok(co.b.url.startsWith("https://checkout.stripe.com") && sent["line_items[0][price_data][unit_amount]"] === "35282" && sent["line_items[0][price_data][currency]"] === "ils" && sent["subscription_data[metadata][tenant]"] === a.id, "checkout: monthly 352.82 ILS, tied to the business");
  ok(await hook("invoice.paid", {}, "wrong") === 403, "forged webhook rejected");
  await paid(a.id, "sub_a", "in_0", 0, 100); ok((await st(a)).billing.state === "trial", "wrong amount does not activate");
  await paid(a.id, "sub_a", "in_1", 10); let x = await st(a);
  ok(x.billing.state === "active" && x.billing.auto, "payment activates by itself");
  ok(x.refund.amount === 235.21 && x.refund.days === 20, "refund quote after 10 of 30 days");
  ok((await req("POST", `/api/billing/${a.id}/checkout`, a.c)).s === 409, "no second subscription while active");
  ok((await req("POST", `/api/tenants/${a.id}/paid`, admin)).s === 400, "manual mark is blocked on a Stripe subscription");
  await hook("invoice.payment_failed", { hosted_invoice_url: "https://invoice.stripe.com/i/1", ...det(a.id, "sub_a") });
  ok((await st(a)).billing.state === "past_due" && (await req("POST", `/api/billing/${a.id}/checkout`, a.c)).b.url === "https://invoice.stripe.com/i/1", "failed charge: bot stops, customer pays the same invoice");
  await paid(a.id, "sub_a", "in_2", 10); ok((await st(a)).billing.state === "active", "paying the failed invoice reactivates");
  failDelete = true; ok((await req("POST", `/api/billing/${a.id}/cancel`, a.c)).s === 502 && (await st(a)).billing.state === "active", "Stripe down: cancel is not faked"); failDelete = false;
  onDelete = () => hook("customer.subscription.deleted", { id: "sub_a", metadata: { tenant: a.id } });
  const c = await req("POST", `/api/billing/${a.id}/cancel`, a.c), rf = calls.at(-1); onDelete = null;
  ok(c.b.refund.refunded && rf.p.endsWith("/refunds") && rf.b.amount === "23521" && rf.idem === "refund-in_2", "cancel refunds 235.21 even if Stripe's event arrives first");
  x = await st(a); ok(x.billing.state === "canceled" && x.billing.refunded, "customer sees the refund");
  ok((await req("POST", `/api/billing/${a.id}/cancel`, a.c)).s === 400, "no double cancel");
  await paid(a.id, "sub_a", "in_3"); ok((await st(a)).billing.state === "canceled", "late event does not revive a cancelled subscription");
  await paid(a.id, "sub_b", "in_4"); ok((await st(a)).billing.state === "active", "customer can come back");
  await paid(a.id, "sub_c", "in_5"); ok((await st(a)).billing.auto && JSON.parse(fs.readFileSync(path.join(dir, "tenants.json"))).find(t => t.id === a.id).billing.subscriptionId === "sub_b", "second subscription does not replace the first");
  const b = await signup("0500000002");
  ok((await req("POST", `/api/billing/${a.id}/cancel`, b.c)).s === 401 && (await req("POST", `/api/billing/${a.id}/checkout`, b.c)).s === 401, "another customer cannot touch it");
  failRefund = true; await paid(b.id, "sub_x", "in_x", 10);
  ok((await req("POST", `/api/billing/${b.id}/cancel`, b.c)).b.refund.refunded === false && (await st(b)).billing.refund === 235.21, "failed refund stays visible as open");
} catch (e) { console.error(e); fail++; }
srv.kill(); stripe.close(); stripe.closeAllConnections(); fs.rmSync(dir, { recursive: true, force: true });
console.log(fail + " FAIL"); process.exit(fail ? 1 : 0);
