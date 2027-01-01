// בדיקת לוגיקת ההודעות מול חיבור וואטסאפ מדומה: מי מקבל תשובה, מתי הבוט שותק, ושהשליחה עצמה עובדת.
// הרצה: npm test
process.env.DATA_DIR = (await import("os")).tmpdir() + "/curebot-test-" + process.pid; process.env.NUDGE_MS = "300"; process.env.AI_MODE = "texts"; process.env.DEBOUNCE_MS = "0"; process.env.DELAY_FACTOR = "0"; process.env.HANDOFF_WAIT_MS = "600000"; process.env.BULK_GAP_MS = "0";
const fs = await import("fs"); fs.rmSync(process.env.DATA_DIR, { recursive: true, force: true });
const { createTenant, updateTenant } = await import("../src/tenants.js");
const { WaSession } = await import("../src/session.js");
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) process.exitCode = 1; };
const now = () => Math.floor(Date.now() / 1000);

const { tenant } = createTenant({ name: "בדיקה", ownerNumber: "0543032349", adminOwned: true, kind: "curemindset" });
const s = new WaSession(tenant.id);
const sent = [];
s.sock = { user: { id: "972543032349:5@s.whatsapp.net" }, sendMessage: async (to, p) => { sent.push({ to, text: p.text }); }, readMessages: async () => {}, sendPresenceUpdate: async () => {} };
s.state.me = "972543032349";
const DELAY = 4200; // shortDelay max
const inMsg = (num, text, extra = {}) => ({ key: { remoteJid: num + "@s.whatsapp.net", fromMe: false, id: "M" + Math.random() }, messageTimestamp: now(), message: text == null ? undefined : { conversation: text }, ...extra });
const wait = (ms) => new Promise(r => setTimeout(r, ms));

// 1. normal message from a new person → answered
await s.handleMessage(inMsg("972501111111", "היי, אני מרגישה הרבה לחץ לאחרונה"));
ok(sent.length === 1 && sent[0].to === "972501111111@s.whatsapp.net" && sent[0].text.length > 20, "new person gets an answer");

// 2. history sync of my OLD messages must NOT pause chats
const hist = { key: { remoteJid: "972502222222@s.whatsapp.net", fromMe: true, id: "H1" }, messageTimestamp: now() - 86400, message: { conversation: "old" } };
s.isFresh(hist) || null;
// emulate upsert path
for (const m of [hist]) { if (m.key.fromMe) { if ("append" === "notify" && s.isFresh(m)) s.noteManualReply(m); } }
await s.handleMessage(inMsg("972502222222", "שלום, אפשר פרטים?"));
ok(sent.length === 2, "history sync does not silence the bot");

// 3. a LIVE manual reply by me → bot steps out of that chat
const live = { key: { remoteJid: "972503333333@s.whatsapp.net", fromMe: true, id: "L1" }, messageTimestamp: now(), message: { conversation: "אני עונה" } };
if (s.isFresh(live)) s.noteManualReply(live);
await s.handleMessage(inMsg("972503333333", "תודה!"));
ok(sent.length === 2, "after I answer myself, bot stays out of that chat");

// 4. saved contact → not answered (default)
s.savedContacts.add("972504444444@s.whatsapp.net");
await s.handleMessage(inMsg("972504444444", "היי"));
ok(sent.length === 2, "saved contact is skipped (switch on)");
updateTenant(tenant.id, { settings: { onlyNonContacts: false } });
await s.handleMessage(inMsg("972504444444", "היי"));
ok(sent.length === 3, "saved contact answered when switch is off");
updateTenant(tenant.id, { settings: { onlyNonContacts: true } });

// 5. unreadable (undecrypted) message → polite resend request
await s.handleMessage({ key: { remoteJid: "972505555555@s.whatsapp.net", fromMe: false, id: "X1" }, messageTimestamp: now(), messageStubType: 2, messageStubParameters: ["No session"] });
await wait(700);
ok(sent.length === 3, "unreadable message → nothing is sent to the person (no confusing texts)");
ok(s.brain.recentActivity().flagged.some(f => f.kind === "unreadable") && s.view().leads.some(l => l.status === "unreadable"), "unreadable message → shown to the owner instead");

// 6. unreadable, but the readable retry arrives in time → no resend request
await s.handleMessage({ key: { remoteJid: "972506666666@s.whatsapp.net", fromMe: false, id: "X2" }, messageTimestamp: now(), messageStubType: 2 });
await s.handleMessage(inMsg("972506666666", "שאלה על הסדנה"));
await wait(700);
ok(sent.length === 4, "retry arrived → answered normally");

// 7. image without caption → gentle text request
await s.handleMessage({ key: { remoteJid: "972507777777@s.whatsapp.net", fromMe: false, id: "I1" }, messageTimestamp: now(), message: { imageMessage: { mimetype: "image/jpeg" } } });
ok(sent.length === 5 && sent[4].text.includes("במילים"), "photo without words → asks to write");

// 8. edited message text is read
await s.handleMessage({ key: { remoteJid: "972508888888@s.whatsapp.net", fromMe: false, id: "E1" }, messageTimestamp: now(), message: { editedMessage: { message: { conversation: "היי, אשמח לשמוע פרטים" } } } });
ok(sent.length === 6, "edited message is understood");

// 9. bot paused / inactive → silent
updateTenant(tenant.id, { settings: { active: false } });
await s.handleMessage(inMsg("972509999999", "היי"));
ok(sent.length === 6, "auto-reply switch off → silent");
updateTenant(tenant.id, { settings: { active: true } });

// 10. lead from a Facebook/Instagram ad → source recorded
await s.handleMessage({ key: { remoteJid: "972511212121@s.whatsapp.net", fromMe: false, id: "AD1" }, messageTimestamp: now(),
  message: { extendedTextMessage: { text: "היי, ראיתי את המודעה", contextInfo: { externalAdReply: { title: "סדנת חוסן", sourceType: "ad", sourceUrl: "https://www.instagram.com/p/x" } } } } });
const adLead = s.view().leads.find(l => l.from === "972511212121");
ok(adLead && adLead.source.kind === "ad" && adLead.source.label.includes("אינסטגרם") && adLead.status === "answered", "ad lead: source = Instagram ad, answered");

// 11. lead from the website button → source recorded
await s.handleMessage(inMsg("972512323232", "היי קטי! אשמח לקבוע שיחה ראשונית"));
ok(s.view().leads.find(l => l.from === "972512323232")?.source.kind === "site", "website button lead: source = site");

// 13. someone advertising their own business / offering a service → filtered, no reply at all
const before = sent.length;
await s.handleMessage(inMsg("972520000001", "היי! אני מתמחה בבניית אתרים לעסקים 🚀 מבצע מיוחד רק השבוע — 30% הנחה! לפרטים: www.webpro.co.il 050-1234567"));
await s.handleMessage(inMsg("972520000002", "שירותי קידום בגוגל ושיווק דיגיטלי לעסקים, מחיר מיוחד! www.seo.co.il"));
await s.handleMessage(inMsg("972520000003", "ביטוח רכב בהנחה של 20%! לפרטים 052-7654321 www.bit.co.il"));
await s.handleMessage(inMsg("972520000011", "אנחנו מציעים שירות ניקיון לבית במחיר מיוחד"));
ok(sent.length === before, "ads / service offers → filtered, no reply");

// 14. courier, bank, "remove me" and unrelated chit-chat → filtered
await s.handleMessage(inMsg("972520000012", "השליח בדרך, החבילה שלך תגיע היום עד 18:00"));
await s.handleMessage(inMsg("972520000013", "נא לעדכן את פרטי חשבון הבנק שלך בקישור"));
await s.handleMessage(inMsg("972520000014", "להסרה השב הסר"));
await s.handleMessage(inMsg("972520000015", "מה שלומך? ראיתי שהעברת את הדירה, אולי ניפגש בשבוע הבא לקפה ונעשה ברביקיו"));
ok(sent.length === before, "courier / bank / removal / unrelated → filtered");

// 15. numbers starting with +1 (Base44 agents, automations) → never answered
await s.handleMessage(inMsg("15551234567", "היי, אשמח לפרטים על הליווי"));
ok(sent.length === before && /\+1/.test(s.view().leads.find(l => l.from === "15551234567")?.reason || ""), "+1 number → not answered, reason shown");

// 15b. verification codes and automated notices → ignored
await s.handleMessage(inMsg("972520000016", "קוד האימות שלך הוא 482913. אין להעביר אותו לאף אחד"));
await s.handleMessage(inMsg("972520000017", "החבילה שלך בדרך! מספר מעקב RR123456789IL"));
ok(sent.length === before, "verification code / tracking notice → ignored");

// 15c. a message that another bot of THIS system sent (alert / test reply) → never answered
s.markSent("BOTMSG1");
await s.handleMessage({ key: { remoteJid: "972542306016@s.whatsapp.net", fromMe: false, id: "BOTMSG1" }, messageTimestamp: now(), message: { conversation: "🟡 ביקשו לדבר איתך" } });
ok(sent.length === before, "message sent by another bot of the system → not answered (no bot loop)");

// 16. clear spam → ignored, nothing sent
const b2 = sent.length;
await s.handleMessage(inMsg("972520000004", "הצטרפו לקבוצה שלנו 👉 https://chat.whatsapp.com/AbCdEf"));
await s.handleMessage(inMsg("972520000005", "רוצה להרוויח מהבית? הכנסה פסיבית עם קריפטו https://x.co https://y.co"));
ok(sent.length === b2, "spam (group invite / crypto) → ignored");

// 17. real need → answered and led to an intro meeting
await s.handleMessage(inMsg("972520000006", "היי, הבת שלי בת 15 מתמודדת עם חרדה חברתית ולא יוצאת מהבית. אשמח לפרטים על הליווי"));
ok(sent.length === b2 + 1 && /שיחת היכרות/.test(sent.at(-1).text) && !sent.at(-1).text.includes("calendly") && !/^(שמחה לשמוע|איזה יופי)/.test(sent.at(-1).text), "real need → responds to the story, offers an intro call WITHOUT pushing the link");

// 18. a real lead who pasted a link is NOT treated as an ad
await s.handleMessage(inMsg("972520000007", "ראיתי את המודעה שלך באינסטגרם https://instagram.com/p/abc אשמח לפרטים"));
ok(!sent.at(-1).text.includes("פנית בעקבות עניין"), "lead with a link + interest → normal answer, not an ad question");

// 19. loop protection: a chat that keeps firing gets at most 6 answers in 10 minutes, then the bot stops
const b3 = sent.length;
for (let i = 0; i < 8; i++) await s.handleMessage(inMsg("972530000009", "שאלה מספר " + i + " על הטיפול"));
// סופרים רק הודעות לשיחה הזו (תזכורת מתוזמנת של שיחה אחרת בבדיקות יכולה להישלח באמצע)
const floodN = sent.slice(b3).filter(x => String(x.to).startsWith("972530000009")).length;
ok(floodN <= 6, "loop/flood: never more than 6 answers per chat in 10 minutes (" + floodN + ")");
ok(/הגנה מחסימה|חוזרת על עצמה|נלקחה ידנית/.test(s.view().leads.find(l => l.from === "972530000009")?.reason || ""), "loop/flood: bot stops and the reason is shown to owner");

// 20. my emoji reaction (❤️) on a lead's message is NOT a manual reply → bot stays in
const react = { key: { remoteJid: "972540000373@s.whatsapp.net", fromMe: true, id: "R1" }, messageTimestamp: now(), message: { reactionMessage: { text: "❤️" } } };
if (s.isFresh(react)) s.noteManualReply(react);
const b4 = sent.length;
await s.handleMessage(inMsg("972540000373", "היי, רציתי לשאול על הליווי לבת שלי"));
ok(sent.length === b4 + 1, "my emoji reaction does not take the bot out of the chat");

// 21. when I really reply, the bot steps out — and voice notes there get NO automatic reply
const mine = { key: { remoteJid: "972540000374@s.whatsapp.net", fromMe: true, id: "R2" }, messageTimestamp: now(), message: { conversation: "היי, אני אחזור אלייך" } };
if (s.isFresh(mine)) s.noteManualReply(mine);
const b5 = sent.length;
await s.handleMessage({ key: { remoteJid: "972540000374@s.whatsapp.net", fromMe: false, id: "V1" }, messageTimestamp: now(), message: { audioMessage: { seconds: 12 } } });
await s.handleMessage(inMsg("972540000374", "תודה"));
ok(sent.length === b5, "after I really reply: bot silent, including voice notes");

// 22. "bring the bot back" button
s.resumeChat("972540000374@s.whatsapp.net");
await s.handleMessage(inMsg("972540000374", "יש לי עוד שאלה על הסדנה"));
ok(sent.length === b5 + 1, "bring-back button → bot answers again");

// 23. voice notes with no transcription → asks to write ONCE, not on every recording
const b6 = sent.length;
for (const id of ["V2", "V3", "V4"]) await s.handleMessage({ key: { remoteJid: "972540000375@s.whatsapp.net", fromMe: false, id }, messageTimestamp: now(), message: { audioMessage: { seconds: 8 } } });
ok(sent.length === b6 + 1 && sent.at(-1).text.includes("בכתב"), "3 voice notes → one gentle 'please write'");

// 24. a business connection answers its own customers by its profile — and a customer asking about deliveries is a lead
const { tenant: bt } = createTenant({ name: "פיצה טובה", ownerNumber: "0501231234", kind: "business" });
updateTenant(bt.id, { profile: { businessName: "פיצה טובה", about: "פיצרייה בתל אביב", hours: "א-ה 12:00-23:00", faq: [{ q: "יש לכם משלוחים?", a: "כן! משלוחים בכל תל אביב עד 23:00 🍕" }] } });
const bs = new WaSession(bt.id);
const bsent = [];
bs.sock = { user: { id: "972501231111:3@s.whatsapp.net" }, sendMessage: async (to, p) => { bsent.push({ to, text: p.text }); }, readMessages: async () => {}, sendPresenceUpdate: async () => {} };
bs.state.me = "972501231111";
await bs.handleMessage(inMsg("972520000020", "היי, יש לכם משלוחים לרמת אביב?"));
ok(bsent.length === 1 && bsent[0].text.includes("משלוחים בכל תל אביב"), "business: customer asking about delivery → answered from the business FAQ");
await bs.handleMessage(inMsg("972520000021", "שלום אני השליח של וולט, החבילה שלך ממתינה בלובי"));
ok(bsent.length === 1, "business: courier message → ignored");

// 25. watchdog: a number that was connected and dropped for over an hour → one alert; a fresh unscanned one → no alert
const { checkAll } = await import("../src/watchdog.js");
s.everConnected = true; s.state.status = "qr"; s.downSince = Date.now() - 30 * 60000;
ok(checkAll(Date.now(), (id) => (id === tenant.id ? s : null)).length === 0, "watchdog: down 30 minutes → no alert yet");
s.downSince = Date.now() - 61 * 60000;
bs.state.status = "qr"; // never connected
const alerts = checkAll(Date.now(), (id) => (id === tenant.id ? s : id === bt.id ? bs : null));
ok(alerts.length === 1 && alerts[0].id === tenant.id && alerts[0].msg.includes("לסרוק מחדש"), "watchdog: dropped number → one alert with what to do");
ok(checkAll(Date.now() + 24 * 3600 * 1000, (id) => (id === tenant.id ? s : null)).length === 0, "watchdog: never repeats the alert for the same outage");
s.state.status = "connected";
ok(checkAll(Date.now(), (id) => (id === tenant.id ? s : null)).length === 0, "watchdog: back online → no message");

// 26. script: greeting → story → invite to an intro call → lead writes a day/time → confirmation + green alert to the owner
const f0 = sent.length;
await s.handleMessage(inMsg("972560000001", "היי"));
await s.handleMessage(inMsg("972560000001", "אני מרגישה לחץ כל הזמן ולא ישנה טוב"));
ok(/שיחת היכרות/.test(sent.at(-1).text) && !sent.at(-1).text.includes("calendly"), "script: second answer offers a free intro call, no link yet");
await s.handleMessage(inMsg("972560000001", "כן, אשמח לקבוע"));
ok(sent.at(-1).text.includes("calendly"), "script: link is sent only once the person says they want to book");
await s.handleMessage(inMsg("972560000001", "אפשר ביום שלישי בערב"));
const conf = sent.slice(f0).find(x => x.text.startsWith("רשמתי"));
const hotAlert = sent.slice(f0).find(x => x.to === "972543032349@s.whatsapp.net" && x.text.includes("🟢"));
ok(conf && hotAlert && hotAlert.text.includes("0560000001"), "script: day/time → confirmation to the lead + green alert with phone to the owner");
const f1 = sent.length;
await s.handleMessage(inMsg("972560000002", "שאלה מספר 3 על הטיפול שלך"));
ok(sent.length === f1 + 1 && !sent.slice(f1).some(x => x.text.includes("🟢")), "script: a number in a question is not mistaken for a time");

// 27. "I'll think about it" → one gentle reminder a week later (saved on disk), then a day/time from them is a hot lead
s.state.status = "connected";
await s.handleMessage(inMsg("972570000001", "היי"));
await s.handleMessage(inMsg("972570000001", "אני מרגישה תקועה כבר הרבה זמן"));
await s.handleMessage(inMsg("972570000001", "אחשוב על זה, זה יקר לי"));
ok(s.followups.has("972570000001@s.whatsapp.net"), "hesitation → reminder scheduled");
const { loadFollowups } = await import("../src/followup.js");
ok(loadFollowups(tenant.id).has("972570000001@s.whatsapp.net"), "reminder survives a restart (saved on disk)");
// (תזכורות "שעה בלי מענה" של שיחות קודמות בבדיקה לא רלוונטיות כאן)
for (const [k, f] of [...s.followups]) if (f.type === "nudge") s.followups.delete(k);
const r0 = sent.length;
ok(await s.runFollowups(Date.now(), { anyHour: true, gapMs: 0 }) === 0 && sent.length === r0, "reminder is not sent before a week");
ok(await s.runFollowups(Date.now() + 8 * 86400000, { anyHour: true, gapMs: 0 }) === 1 && sent.at(-1).text.includes("מה שלומך") && sent.at(-1).text.includes("calendly"), "after a week → one gentle reminder with the intro-call link");
ok(await s.runFollowups(Date.now() + 9 * 86400000, { anyHour: true, gapMs: 0 }) === 0, "only one reminder, never again");
await s.handleMessage(inMsg("972570000001", "כן, אפשר ביום ראשון ב-11"));
ok(sent.some(x => x.text.includes("🟢") && x.text.includes("0570000001")), "reply to the reminder with a day/time → green alert to the owner");

// 28. reminder is cancelled when the lead writes again, or when I answer them myself
await s.handleMessage(inMsg("972570000002", "היי"));
await s.handleMessage(inMsg("972570000002", "יש לי חרדות בלילה"));
await s.handleMessage(inMsg("972570000002", "אין לי זמן עכשיו"));
ok(s.followups.has("972570000002@s.whatsapp.net"), "second lead: reminder scheduled");
const mine2 = { key: { remoteJid: "972570000002@s.whatsapp.net", fromMe: true, id: "R9" }, messageTimestamp: now(), message: { conversation: "היי, זו קטי, אשמח לדבר" } };
if (s.isFresh(mine2)) s.noteManualReply(mine2);
ok(!s.followups.has("972570000002@s.whatsapp.net"), "I answered myself → reminder cancelled");
const { goodHour } = await import("../src/followup.js");
ok(goodHour(Date.parse("2026-11-24T10:00:00Z")) && !goodHour(Date.parse("2026-11-28T10:00:00Z")) && !goodHour(Date.parse("2026-11-24T21:00:00Z")), "reminders only at reasonable hours (not Shabbat, not at night)");

// 12. skipped lead records the reason
s.savedContacts.add("972513434343@s.whatsapp.net");
await s.handleMessage(inMsg("972513434343", "מה נשמע"));
ok(/איש קשר שמור/.test(s.view().leads.find(l => l.from === "972513434343")?.reason || ""), "skipped lead shows why");
// 30. analysis of …949 (29.11): a short answer the bot didn't understand → no pretending
{
  const { createBrain } = await import("../src/brain.js");
  const br = createBrain(() => ({ kind: "curemindset" }));
  await br.think("x1", "היי, ראיתי את הפרסום שלך ואשמח לשמוע פרטים על הליווי שאת עושה, איך זה עובד ולמי זה מתאים");
  const r2 = await br.think("x1", "בשבילי, אני בת 40 וגרה בחיפה");
  ok(!/מה שאת מתארת/.test(r2.reply), "short unmatched answer → bot does not pretend it understood");
  const q = await br.think("x2", "את עובדת גם בזום או רק פרונטלית?");
  ok(q.human && /קטי תענה לך/.test(q.reply), "question with no known answer → honest handoff to Kety, not a canned pitch");
  const pro = await br.think("x3", "שלום, אני מטפלת רגשית ורציתי להציע שיתוף פעולה");
  ok(pro.human && !/calendly/i.test(pro.reply), "professional / collaboration → handed to Kety, no lead script");
  // …997 (28.11): the same fallback was sent 4 times in a row
  const br2 = createBrain(() => ({ kind: "curemindset" }));
  const outs = [];
  for (const m of ["היי", "אני רוצה לשאול משהו", "בסדר", "אוקיי טוב", "נו", "טוב"]) outs.push((await br2.think("x4", m)).reply);
  const sentReplies = outs.filter(Boolean);
  ok(sentReplies.every((r, i) => i === 0 || r !== sentReplies[i - 1]), "never the same reply twice in a row (" + sentReplies.length + " sent)");
}
// 31. no answer for an hour → ONE gentle offer to book + link; never more; restarted while they talk
{
  for (const [k, f] of [...s.followups]) if (f.type === "nudge") s.followups.delete(k);
  const nk = "972570000031@s.whatsapp.net";
  const to = () => sent.filter(x => x.to === nk);
  await s.handleMessage(inMsg("972570000031", "היי, אשמח לשמוע על הליווי"));
  ok(to().length === 1 && !/calendly/.test(to()[0].text), "first reply: one message, no link");
  ok(s.followups.get(nk)?.type === "nudge", "nudge scheduled for an hour later");
  await s.runFollowups(Date.now() + 2 * 3600 * 1000, { anyHour: true, gapMs: 0 });
  ok(to().length === 2 && /calendly/.test(to()[1].text) && /שיחת היכרות/.test(to()[1].text), "after an hour of silence: one offer to book with the link");
  ok(!/\p{Extended_Pictographic}/u.test(to()[1].text), "nudge has no emojis");
  await s.runFollowups(Date.now() + 5 * 3600 * 1000, { anyHour: true, gapMs: 0 });
  ok(to().length === 2, "never a second nudge");
  await s.handleMessage(inMsg("972570000032", "היי, אשמח לשמוע על הליווי"));
  await s.handleMessage(inMsg("972570000032", "זה בשביל הבת שלי"));
  const pending = s.followups.get("972570000032@s.whatsapp.net");
  ok(pending?.type === "nudge" && pending.dueAt > Date.now() + 50 * 60 * 1000, "each answer restarts the hour (no nudge while they are talking)");
}
process.env.HANDOFF_WAIT_MS = "50";
// 32. lead keeps writing in a chat Kety took over and Kety didn't answer → ONE "passed to Kety / book yourself" + link
{
  const hk = "972570000041@s.whatsapp.net";
  const toH = () => sent.filter(x => x.to === hk);
  const mine1 = { key: { remoteJid: hk, fromMe: true, id: "HM1" }, messageTimestamp: now(), message: { conversation: "היי, אני אחזור אלייך בהמשך היום" } };
  s.noteManualReply(mine1);
  await s.handleMessage(inMsg("972570000041", "אוקיי, אבל רציתי לשאול עוד משהו על הטיפול"));
  await s.handleMessage(inMsg("972570000041", "את שם?"));
  await new Promise(r => setTimeout(r, 120));
  ok(toH().length === 1 && /העברתי את ההודעה לקטי/.test(toH()[0].text) && /calendly/.test(toH()[0].text), "taken-over chat, no answer from Kety → one handoff with the booking link");
  await s.handleMessage(inMsg("972570000041", "הלו?"));
  await new Promise(r => setTimeout(r, 120));
  ok(toH().length === 1, "handoff is sent only once");
  // Kety answers in time → no handoff
  const hk2 = "972570000042@s.whatsapp.net";
  s.noteManualReply({ key: { remoteJid: hk2, fromMe: true, id: "HM2" }, messageTimestamp: now(), message: { conversation: "היי, מה שלומך? נדבר בערב" } });
  await s.handleMessage(inMsg("972570000042", "בסדר, תודה"));
  s.noteManualReply({ key: { remoteJid: hk2, fromMe: true, id: "HM3" }, messageTimestamp: now(), message: { conversation: "מעולה, אז נדבר בשמונה" } });
  await new Promise(r => setTimeout(r, 120));
  ok(sent.filter(x => x.to === hk2).length === 0, "Kety answered herself → no handoff message");
}
// 33. Kety writes to herself ("message yourself") → commands to the bot, incl. sending to several numbers
{
  const self = "972543032349@s.whatsapp.net";
  const fromMe = (text) => ({ key: { remoteJid: self, fromMe: true, id: "S" + Math.random() }, messageTimestamp: now(), message: { conversation: text } });
  const b0 = sent.length;
  await s.handleSelfCommand(fromMe("תזכורת לעצמי: לקנות חלב"));
  ok(sent.length === b0, "a normal note to self is not treated as a command");
  await s.handleSelfCommand(fromMe("שלח ל0501110001, 052-111-0002: היי, הסדנה מתחילה ביום ראשון"));
  await new Promise(r => setTimeout(r, 100));
  const to1 = sent.filter(x => x.to === "972501110001@s.whatsapp.net"), to2 = sent.filter(x => x.to === "972521110002@s.whatsapp.net");
  ok(to1.length === 1 && to2.length === 1 && /הסדנה/.test(to1[0].text), "send to several numbers from the self chat");
  ok(sent.filter(x => x.to === self).some(x => /נשלח ל-2 מתוך 2/.test(x.text)), "Kety gets a summary in her self chat");
  await s.handleSelfCommand(fromMe("שלחי ל0501110003: שלום"));
  ok(sent.some(x => x.to === "972501110003@s.whatsapp.net") && /נשלח ל-0501110003/.test(sent.filter(x => x.to === self).at(-1).text), "single number with 'שלחי' works too");
  const n0 = sent.length;
  await s.handleSelfCommand({ key: { remoteJid: self, fromMe: true, id: [...s.sentIds].at(-1) }, messageTimestamp: now(), message: { conversation: "שלח ל0501110004: לולאה" } });
  ok(sent.length === n0, "the bot's own messages in the self chat are never executed (no loops)");
}
// 33b. Kety: "in my message-to-myself chat, don't answer me" → the self chat is always silent
{
  const self = "972543032349@s.whatsapp.net";
  const b0 = sent.length;
  await s.handleMessage({ key: { remoteJid: self, fromMe: false, id: "SS1" }, messageTimestamp: now(), message: { conversation: "היי, מה קורה" } });
  await new Promise(r => setTimeout(r, 150));
  ok(sent.length === b0, "a message in the owner's self chat never gets a bot reply");
}
// 34. WhatsApp Business auto-reply (greeting / away) right after the lead writes → the bot stays in the chat
{
  const ak = "972570000051@s.whatsapp.net";
  s.lastIn.set(ak, Date.now());
  s.noteManualReply({ key: { remoteJid: ak, fromMe: true, id: "AUTO1" }, messageTimestamp: now(), message: { conversation: "תודה שפנית לשגב מרקטינג! נחזור אלייך בהקדם" } }, Date.now());
  ok(!s.brain.isPaused(ak), "instant auto-reply from the phone does not take the bot out of the chat");
  // the same text later in another chat (even without timing) is recognized from memory
  const ak2 = "972570000052@s.whatsapp.net";
  s.noteManualReply({ key: { remoteJid: ak2, fromMe: true, id: "AUTO2" }, messageTimestamp: now(), message: { conversation: "תודה שפנית לשגב מרקטינג! נחזור אלייך בהקדם" } }, Date.now());
  ok(!s.brain.isPaused(ak2), "a known auto-reply text is recognized in any chat");
  ok(s.loadAutoTexts().has("תודה שפנית לשגב מרקטינג! נחזור אלייך בהקדם"), "auto-reply texts are remembered on disk (survive restarts)");
  const before = sent.filter(x => x.to === ak).length;
  await s.handleMessage(inMsg("972570000051", "רציתי לשאול על סוכן לוואטסאפ לעסק שלי"));
  ok(sent.filter(x => x.to === ak).length === before + 1, "after the auto-reply, the bot keeps answering the lead");
  // בעל/ת העסק רואה את השיחה עצמה, ואחרי 48 שעות היא לא מוצגת
  const mine = () => s.view().leads.find(l => l.from === "972570000051");
  ok(mine()?.talk?.length === 2 && !mine().talk[0].me && mine().talk[1].me && /סוכן לוואטסאפ/.test(mine().talk[0].text), "the owner sees what was asked and what the bot answered");
  const real = Date.now; Date.now = () => real() + 49 * 3600 * 1000;
  ok(!mine(), "a conversation is gone from the owner's view after 48 hours"); Date.now = real;
  // a real personal reply minutes later still takes the bot out
  const ak3 = "972570000053@s.whatsapp.net";
  s.lastIn.set(ak3, Date.now() - 5 * 60 * 1000);
  s.noteManualReply({ key: { remoteJid: ak3, fromMe: true, id: "ME3" }, messageTimestamp: now(), message: { conversation: "היי, כאן קטי, אשמח לדבר איתך מחר" } }, Date.now());
  ok(s.brain.isPaused(ak3), "Kety's own personal reply still takes the bot out of the chat");
}
console.log(process.exitCode ? "❌ נכשל" : "✅ כל הבדיקות עברו"); fs.rmSync(process.env.DATA_DIR, { recursive: true, force: true }); process.exit(process.exitCode || 0);
