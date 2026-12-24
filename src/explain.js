// האנימציה שמסבירה איך סמי עובד: שיחה שמתנגנת בטלפון, ובסופה הודעה שיוצאת מהטלפון אל בעל העסק.
import { SMI_SVG } from "./smi.js";

export const DEMOS = {
  clinic: { label: "קליניקה", biz: "הקליניקה של דנה", chat: [
    ["היי, כמה עולה טיפול פנים?", "היי, טיפול פנים עולה 280 ₪ ונמשך כשעה."],
    ["אפשר לקבוע לחמישי?", "כן. אפשר לבחור שעה בקישור לקביעת תור."],
    ["אפשר לדבר עם דנה?", "בטח. העברתי לדנה, והיא תחזור אלייך."]], note: "מיכל מבקשת לדבר איתך" },
  hair: { label: "מספרה", biz: "הסטודיו של מיכל", chat: [
    ["אתם פתוחים בשישי?", "כן, בשישי בין 8:00 ל-14:00."],
    ["יש לכם צבע ופן?", "יש. אפשר לבחור שעה בקישור לקביעת תור."],
    ["אפשר לדבר עם מיכל?", "בטח. העברתי למיכל, והיא תחזור אלייך."]], note: "רוני מבקשת לדבר איתך" },
  nails: { label: "ציפורניים", biz: "הציפורניים של שיר", chat: [
    ["איפה אתם נמצאים?", "ברחוב הדוגמה 12. יש חניה ליד."],
    ["כמה עולה לק ג׳ל?", "לק ג׳ל עולה 140 ₪."],
    ["אפשר לשנות את התור?", "העברתי לשיר, והיא תאשר לך שעה חדשה."]], note: "נועה רוצה לשנות תור" }
};

export const EXPLAIN_CSS = `
.show{position:relative;width:min(100%,420px);margin:0 auto}
.kinds{display:flex;justify-content:center;gap:8px;margin-bottom:22px}
.phone{position:relative;border-radius:44px;background:#fff;padding:10px;box-shadow:0 0 0 1px #D5DEE4,0 10px 0 -1px #C3CFD7,0 44px 70px -20px rgba(38,66,84,.35)}
.screen{border-radius:35px;background:#EEF3F6;overflow:hidden;display:flex;flex-direction:column;height:510px}
.top{display:flex;align-items:center;gap:12px;background:#fff;padding:14px 18px;border-bottom:1px solid #E1E8EC}
.top .mini{width:54px;height:54px;flex:0 0 54px}.top .mini svg{display:block;width:100%;border-radius:50%}
.top b{display:block;font-weight:500;font-size:18px;line-height:1.3}.top span{color:var(--soft);font-size:15px}
.chat{flex:1;display:flex;flex-direction:column;justify-content:flex-end;gap:9px;padding:18px 16px 34px;overflow:hidden}
.msg{max-width:82%;padding:10px 15px;border-radius:20px;font-size:17px;line-height:1.4}
.msg.q{align-self:flex-start;background:#fff;border-end-start-radius:6px}
.msg.a{align-self:flex-end;background:var(--sky);border-end-end-radius:6px}
.msg.pop{animation:pop .38s cubic-bezier(.2,1.3,.5,1)}
.msg.type{display:flex;gap:5px;padding:16px 17px}.msg.type i{width:8px;height:8px;border-radius:50%;background:#4F8CA6;animation:dot 1s infinite}.msg.type i:nth-child(2){animation-delay:.15s}.msg.type i:nth-child(3){animation-delay:.3s}
.note{position:absolute;inset-inline:-14px;bottom:-62px;display:flex;align-items:center;gap:14px;background:#fff;border-radius:24px;padding:14px 18px;box-shadow:0 0 0 1px #D5DEE4,0 7px 0 #C9D6DE,0 26px 40px -8px rgba(38,66,84,.38);opacity:0;transform:translateY(-70px) scale(.8);transition:opacity .3s,transform .6s cubic-bezier(.2,1.3,.4,1);visibility:hidden}
.note.on{opacity:1;transform:none;visibility:visible}
.note .mini{width:50px;flex:0 0 50px}.note svg{display:block;width:100%;border-radius:50%}
.note b{display:block;font-weight:500;font-size:18px;line-height:1.3}.note span{color:var(--soft);font-size:15px}
.say{min-height:3.2em;margin:84px 0 4px;text-align:center;font-size:20px;font-weight:500}
.stop{display:block;margin:0 auto;background:none;border:0;padding:10px 14px;font:inherit;font-size:16px;color:var(--soft);text-decoration:underline;text-underline-offset:4px;cursor:pointer}
.mini .eye{animation:smiblink 4.2s infinite}.mini .bob{animation:smibob 3.6s ease-in-out infinite}.mini.talk .mouth{animation:smitalk .28s ease-in-out infinite}
@keyframes pop{from{opacity:0;transform:translateY(12px) scale(.94)}}@keyframes dot{40%{transform:translateY(-5px);opacity:.5}}
@media(max-width:480px){.screen{height:540px}.note{inset-inline:-4px}}
@media(prefers-reduced-motion:reduce){.show *{animation:none!important;transition:none!important}}`;

export const EXPLAIN_HTML = `<div class="show" id="show" role="group" aria-label="הדגמה: כך סמי עונה ללקוחות">
<div class="kinds" role="group" aria-label="סוג העסק">${Object.entries(DEMOS).map(([k, d]) => `<button type="button" class="chip" data-kind="${k}">${d.label}</button>`).join("")}</div>
<div class="phone"><div class="screen"><div class="top"><div class="mini" id="mini" aria-hidden="true">${SMI_SVG}</div><div><b id="biz"></b><span>סמי עונה עכשיו</span></div></div><div class="chat" id="chat"></div></div>
<div class="note" id="note"><div class="mini" aria-hidden="true">${SMI_SVG}</div><div><b id="noteText"></b><span>הודעה אליכם, עכשיו</span></div></div></div>
<p class="say" id="say"></p><button type="button" class="stop" id="stop"></button></div>`;

export const EXPLAIN_JS = `(()=>{const D=${JSON.stringify(DEMOS)},$=i=>document.getElementById(i),chat=$("chat"),note=$("note"),mini=$("mini"),kinds=[...document.querySelectorAll("[data-kind]")];
let k="clinic",run=0,on=true;const wait=ms=>new Promise(r=>setTimeout(r,ms));
const SAY=["לקוחה שואלת בוואטסאפ.","סמי עונה לפי מה שכתבתם על העסק.","כשצריך אתכם, אתם מקבלים הודעה."];
function put(c,t){const m=document.createElement("div");m.className="msg "+c+(on?" pop":"");if(t)m.textContent=t;else m.innerHTML="<i></i><i></i><i></i>";chat.appendChild(m);return m;}
function reset(){chat.textContent="";note.classList.remove("on");mini.classList.remove("talk");$("biz").textContent=D[k].biz;$("noteText").textContent=D[k].note;kinds.forEach(b=>b.setAttribute("aria-pressed",b.dataset.kind===k));$("stop").textContent=on?"לעצור את ההדגמה":"להפעיל את ההדגמה";}
function still(){run++;on=false;reset();D[k].chat.forEach(([q,a])=>{put("q",q);put("a",a);});note.classList.add("on");$("say").textContent=SAY[2];}
async function play(){const me=++run;on=true;while(me===run){reset();
for(const [i,[q,a]] of D[k].chat.entries()){await wait(i?1500:500);if(me!==run)return;$("say").textContent=SAY[0];put("q",q);await wait(900);if(me!==run)return;const t=put("a type");mini.classList.add("talk");$("say").textContent=SAY[1];await wait(1100);if(me!==run)return;t.remove();mini.classList.remove("talk");put("a",a);}
await wait(900);if(me!==run)return;$("say").textContent=SAY[2];note.classList.add("on");await wait(4600);}}
kinds.forEach(b=>b.onclick=()=>{k=b.dataset.kind;on?play():still();});$("stop").onclick=()=>on?still():play();
matchMedia("(prefers-reduced-motion:reduce)").matches?still():play();})();`;
