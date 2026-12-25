// ============================================================
//  שרת HTTPS עם TLS 1.3 בלבד (גם הקטע ALB→קונטיינר מוצפן).
//  התעודה הפנימית נוצרת בעליית הקונטיינר (entrypoint.sh) לתוך /tmp — התיקייה היחידה שאפשר לכתוב אליה.
//  נקודות קצה: GET/POST /webhook, GET /health. כל השאר → 404.
// ============================================================
import https from "node:https";
import fs from "node:fs";
import { handleVerify, handleEvent } from "./webhook.js";
import { log } from "./log.js";

const { META_APP_SECRET, WEBHOOK_VERIFY_TOKEN, PORT = "8443" } = process.env;
if (!META_APP_SECRET || !WEBHOOK_VERIFY_TOKEN) { log("missing_secrets"); process.exit(1); }

async function onMessage(msg) {
  // כאן מתחבר המוח של הבוט (brain.think) ו-saveMessage/history מ-store.js
  log("message_handled", { from: msg.from, type: msg.type });
}

const server = https.createServer({
  key: fs.readFileSync("/tmp/tls.key"),
  cert: fs.readFileSync("/tmp/tls.crt"),
  minVersion: "TLSv1.3",
  maxVersion: "TLSv1.3"
}, (req, res) => {
  const url = new URL(req.url, "https://local");
  res.setHeader("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method === "GET" && url.pathname === "/health") { res.writeHead(200).end("ok"); return; }
  if (url.pathname !== "/webhook") { res.writeHead(404).end(); return; }
  if (req.method === "GET") {
    const r = handleVerify(Object.fromEntries(url.searchParams), WEBHOOK_VERIFY_TOKEN);
    res.writeHead(r.status, { "Content-Type": "text/plain" }).end(r.body);
    return;
  }
  if (req.method !== "POST") { res.writeHead(405).end(); return; }
  const chunks = []; let size = 0;
  req.on("data", (c) => { size += c.length; if (size > 256 * 1024) req.destroy(); else chunks.push(c); });
  req.on("end", () => {
    const r = handleEvent(Buffer.concat(chunks), req.headers, META_APP_SECRET, onMessage);
    res.writeHead(r.status).end();
  });
});
server.headersTimeout = 10_000;
server.requestTimeout = 15_000;
server.listen(Number(PORT), () => log("listening", { port: PORT }));
