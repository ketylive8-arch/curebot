// ============================================================
//  הפעלה של לוח המשימות בשרת: מופע אחד, תזמון (תזכורות, בוקר, ערב) ועמוד הלוח.
// ============================================================
import path from "path";
import { DATA_DIR } from "./tenants.js";
import { createStore, makeTasks, ilParts, CATS, STATUS, boardToken } from "./tasks.js";

export const T = makeTasks(createStore(path.join(DATA_DIR, "tasks.json")));
const BASE = process.env.PUBLIC_URL || "https://curebot-whatsapp.onrender.com";
export const boardLink = () => `${BASE}/tasks?k=${boardToken()}`;

/** סבב אחד של התזמון. send(text) שולח לקטי. מחזיר מה נשלח (לבדיקות). */
export async function tick(send, now = Date.now(), tasks = T) {
  const sent = [];
  const meta = (tasks.db.meta ||= {});
  for (const t of tasks.list({ open: true })) {
    if (!t.remindAt || t.reminded || t.remindAt > now) continue;
    t.reminded = true;
    if (t.status === "postponed") t.status = "waiting";
    tasks.update(t.id, {}, "תזכורת");
    const msg = `⏰ תזכורת · #${t.id} ${t.title}${t.status === "waiting" ? `\n\n"מאשרת ${t.id}" · "בוצע ${t.id}" · "תדחי ${t.id}"` : `\n\nכשסיימת: "בוצע ${t.id}"`}`;
    await send(msg); sent.push(msg); console.log(`[tasks] תזכורת #${t.id} נשלחה`);
  }
  const p = ilParts(now);
  const mins = p.hour * 60 + p.minute;
  if (p.wd <= 5 && mins >= 7 * 60 + 30 && mins < 10 * 60 && meta.lastMorning !== p.date) {
    meta.lastMorning = p.date; tasks.save();
    const d = tasks.digest("morning");
    if (d) { const msg = `${d}\n\nהלוח המלא: ${boardLink()}`; await send(msg); sent.push(msg); console.log("[tasks] נשלחה הודעת בוקר"); }
  }
  if (p.wd <= 4 && mins >= 19 * 60 && mins < 21 * 60 && meta.lastEvening !== p.date) {
    meta.lastEvening = p.date; tasks.save();
    const d = tasks.digest("evening");
    if (d) { await send(d); sent.push(d); console.log("[tasks] נשלח סיכום ערב"); }
  }
  return sent;
}

export function startTaskScheduler(send) {
  const run = () => tick(send).catch(e => console.error("[tasks] תזמון:", e.message));
  setTimeout(run, 30_000).unref?.();
  setInterval(run, 60_000).unref?.();
}

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/** עמוד הלוח (נפתח מהקישור האישי שבהודעת הבוקר). */
export function boardPage(token, nonce = "", now = Date.now()) {
  const open = T.list({ open: true });
  const done = T.list({ status: "done", since: now - 4 * 86400000 }).slice(0, 30);
  const card = (t) => `<li class="c" data-cat="${t.cat}" data-st="${t.status}">
    <div class="top"><span class="id">#${t.id}</span><span class="st st-${t.status}">${STATUS[t.status]}</span><span class="cat">${CATS[t.cat].label}</span></div>
    <div class="ti">${esc(t.title)}</div>
    ${t.detail ? `<div class="de">${esc(t.detail).slice(0, 600)}</div>` : ""}
    <div class="me">${esc(t.agent)}${t.link ? ` · <a href="${esc(t.link)}" rel="noopener">קישור</a>` : ""}</div>
    ${t.status !== "done" ? `<div class="bt">${t.status === "waiting" ? `<button data-a="approved">מאשרת</button>` : ""}<button data-a="done">בוצע</button><button data-a="postponed" class="g">מחר</button></div>` : ""}
  </li>`;
  const chips = [["all", "הכל"], ["waiting", "מחכה לך"], ...Object.entries(CATS).map(([k, v]) => [k, v.label])];
  return `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>המשימות שלי</title><meta name="theme-color" content="#1240e0"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="המשימות">
<style>
:root{color-scheme:light dark;--bg:light-dark(#f5f7ff,#0b0e1a);--card:light-dark(#fff,#151a2e);--ink:light-dark(#10162b,#e8ecfb);--mute:light-dark(#5a6480,#9aa3c0);--line:light-dark(#dde3f5,#252d4d);--cob:#1240e0;--acc:#d1460f}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,"Segoe UI",Arial,sans-serif}
header{background:var(--cob);color:#fff;padding:calc(env(safe-area-inset-top) + 18px) 16px 14px}h1{margin:0;font-size:24px}header p{margin:4px 0 0;opacity:.85;font-size:14px}
nav{display:flex;gap:8px;overflow-x:auto;padding:12px 16px;position:sticky;top:0;background:var(--bg);z-index:2}
nav button{flex:none;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:99px;padding:8px 14px;font:inherit;font-size:14px;min-height:40px}
nav button.on{background:var(--cob);color:#fff;border-color:var(--cob)}
main{padding:0 16px 40px;max-width:760px;margin:auto}h2{font-size:15px;color:var(--mute);margin:18px 0 8px}
ul{list-style:none;margin:0;padding:0;display:grid;gap:10px}.c{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px}
.top{display:flex;gap:8px;align-items:center;font-size:13px;color:var(--mute);flex-wrap:wrap}.id{font-weight:700}.st{padding:1px 8px;border-radius:99px;background:var(--line);color:var(--ink)}
.st-waiting{background:var(--acc);color:#fff}.st-approved{background:#1d8a4e;color:#fff}.st-stuck{background:#b3261e;color:#fff}.cat{margin-inline-start:auto}
.ti{font-weight:700;margin-top:4px}.de{color:var(--mute);font-size:14px;margin-top:4px;white-space:pre-wrap}.me{font-size:13px;color:var(--mute);margin-top:6px}.me a{color:inherit}
.bt{display:flex;gap:8px;margin-top:10px}.bt button{flex:1;min-height:42px;border-radius:10px;border:0;background:var(--cob);color:#fff;font:inherit;font-weight:600}.bt button.g{background:var(--line);color:var(--ink)}
.empty{color:var(--mute);padding:20px 0}
</style></head><body>
<header><h1>המשימות שלי</h1><p>${open.filter(t => t.status === "waiting").length} מחכות לך · ${open.length} פתוחות · מתעדכן מכל הסוכנים</p></header>
<nav>${chips.map(([k, v], i) => `<button data-f="${k}" class="${i ? "" : "on"}">${v}</button>`).join("")}</nav>
<main><h2>פתוחות</h2><ul id="open">${open.map(card).join("") || `<li class="empty">אין משימות פתוחות</li>`}</ul>
<h2>בוצעו לאחרונה</h2><ul>${done.map(card).join("") || `<li class="empty">עוד אין</li>`}</ul></main>
<script nonce="${nonce}">
{const k=${JSON.stringify(token)};
document.querySelector("nav").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;document.querySelectorAll("nav button").forEach(x=>x.classList.toggle("on",x===b));const f=b.dataset.f;document.querySelectorAll(".c").forEach(c=>{c.hidden=!(f==="all"||c.dataset.cat===f||c.dataset.st===f)})});
document.addEventListener("click",async e=>{const b=e.target.closest(".bt button");if(!b)return;const li=b.closest(".c");const id=li.querySelector(".id").textContent.slice(1);b.disabled=true;
try{const r=await fetch("/tasks/"+id+"?k="+k,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({status:b.dataset.a})});if(!r.ok)throw 0;location.reload()}catch{b.disabled=false;b.textContent="שגיאה, נסי שוב"}});}
</script></body></html>`;
}
