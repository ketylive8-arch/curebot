// שאלה בלי תשובה: בעל/ת העסק מקבל/ת הודעה עם כל הפרטים, פעם בשעה לכל שיחה, ורק אצל לקוחות של סמי.
import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
Object.assign(process.env, { DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), "ask-")), AI_MODE: "texts", DEBOUNCE_MS: "10", NUDGE_MS: "999999999" });
const { createTenant } = await import("../src/tenants.js"); const { WaSession } = await import("../src/session.js");
const run = async (adminOwned, owner, lead) => {
  const { tenant } = createTenant({ name: "עסק", ownerNumber: owner, adminOwned, kind: "business" });
  const s = new WaSession(tenant.id), sent = [];
  s.sock = { user: { id: "972509999999:1@s.whatsapp.net" }, readMessages: async () => {}, sendPresenceUpdate: async () => {} };
  s.send = async (to, p) => { sent.push({ to, text: p.text }); };
  s.safeSend = async (to, _j, p) => { sent.push({ to, text: p.text }); };
  s.brain.think = async () => ({ reply: "אבדוק ואחזור אליך.", unanswered: true });
  const ask = async (text) => { s.trackLead(lead + "@s.whatsapp.net", lead, { status: "waiting" }); await s.reply(lead + "@s.whatsapp.net", { sock: s.sock, jid: lead + "@s.whatsapp.net", replyJid: lead + "@s.whatsapp.net", phoneDigits: lead, owner: tenant.ownerNumber, texts: [text], keys: [] }); };
  await ask("יש חניה לנכים?"); await ask("ומעלית?");
  return { s, own: sent.filter(x => x.to === tenant.ownerNumber + "@s.whatsapp.net"), replies: sent.filter(x => x.to.startsWith(lead)) };
};
const c = await run(false, "0501234567", "972521112233");
assert.equal(c.replies.length, 2); assert.equal(c.own.length, 1, "one alert an hour per conversation");
for (const part of ["972521112233", "יש חניה לנכים?", "אבדוק ואחזור אליך."]) assert.ok(c.own[0].text.includes(part), part);
assert.equal(c.s.view().leads[0].talk.length, 4);
const k = await run(true, "0507654321", "972521112244");
assert.equal(k.own.length, 0, "Kety's own bots behave as before");
// איש קשר אחד לא גומר לעסק את כל השימוש ביום אחד
const day = (n) => Array(n).fill(Date.now() - 3600 * 1000), one = "972521112233@s.whatsapp.net";
c.s.tenant.billing = { since: Date.now(), used: 0 };
c.s.dayTimes.set(one, day(29)); assert.equal(c.s.rateReason(one), "");
c.s.dayTimes.set(one, day(30)); assert.match(c.s.rateReason(one), /מחר/); assert.equal(c.s.rateReason("972521119999@s.whatsapp.net"), "", "others still get answers");
k.s.dayTimes.set(one, day(99)); assert.equal(k.s.rateReason(one), "", "Kety's own bots are not limited");
console.log("ask.test: ok"); process.exit(0);
