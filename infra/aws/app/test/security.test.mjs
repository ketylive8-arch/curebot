import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { verifySignature, handleVerify, handleEvent } from "../webhook.js";
import { scrub } from "../log.js";

const SECRET = "test-app-secret";
const sign = (body) => "sha256=" + crypto.createHmac("sha256", SECRET).update(body).digest("hex");
const payload = (id = "wamid.A1", from = "972501234567") => Buffer.from(JSON.stringify({
  object: "whatsapp_business_account",
  entry: [{ changes: [{ value: { messages: [{ id, from, type: "text", text: { body: "שלום, אני דנה" }, timestamp: "1700000000" }] } }] }]
}));

test("valid Meta signature is accepted", () => {
  const b = payload();
  assert.equal(verifySignature(b, sign(b), SECRET), true);
});

test("missing, malformed, wrong-secret and tampered signatures are rejected", () => {
  const b = payload();
  assert.equal(verifySignature(b, undefined, SECRET), false);
  assert.equal(verifySignature(b, "sha1=abc", SECRET), false);
  assert.equal(verifySignature(b, sign(b), "other-secret"), false);
  const tampered = Buffer.from(b.toString().replace("דנה", "רון"));
  assert.equal(verifySignature(tampered, sign(b), SECRET), false);
});

test("POST with a bad signature → 401 and the handler never runs", () => {
  let called = 0;
  const r = handleEvent(payload(), { "x-hub-signature-256": "sha256=" + "0".repeat(64) }, SECRET, () => called++);
  assert.equal(r.status, 401);
  assert.equal(called, 0);
});

test("valid POST → 200, handler runs once; a replay of the same message id is ignored", async () => {
  const seen = [];
  const b = payload("wamid.REPLAY");
  assert.equal(handleEvent(b, { "x-hub-signature-256": sign(b) }, SECRET, (m) => seen.push(m)).status, 200);
  assert.equal(handleEvent(b, { "x-hub-signature-256": sign(b) }, SECRET, (m) => seen.push(m)).status, 200);
  await new Promise((r) => setImmediate(r));
  assert.equal(seen.length, 1);
});

test("webhook verify: right token echoes challenge, wrong token → 403", () => {
  assert.deepEqual(handleVerify({ "hub.mode": "subscribe", "hub.verify_token": "vt-123", "hub.challenge": "42" }, "vt-123"), { status: 200, body: "42" });
  assert.equal(handleVerify({ "hub.mode": "subscribe", "hub.verify_token": "nope!!", "hub.challenge": "42" }, "vt-123").status, 403);
});

test("logs never contain message text, names, full phone numbers, emails or tokens", () => {
  const out = JSON.stringify(scrub({
    from: "972501234567", text: "הבת שלי עם חרדה", name: "דנה כהן", note: "call me at 050-123-4567 or dana@example.com",
    auth: "EAAG1234567890abcdefghijklmnopqrstuvwxyz"
  }));
  for (const leak of ["הבת שלי", "דנה כהן", "1234567", "dana@example.com", "EAAG1234567890"]) assert.ok(!out.includes(leak), "leaked: " + leak);
  assert.ok(out.includes("…567"));
});
