// האנימציה שמסבירה איך סמי עובד: שיחה שמתנגנת בטלפון, ובסופה הודעה שיוצאת מהטלפון אל בעל העסק.
import { face } from "./smi.js";

export const DEMOS = {
  clinic: { label: "קוסמטיקה", biz: "הקליניקה של דנה", chat: [
    ["היי, כמה עולה טיפול פנים?", "היי, טיפול פנים עולה 280 ₪ ונמשך כשעה."],
    ["אפשר לקבוע לחמישי?", "כן. אפשר לבחור שעה בקישור לקביעת תור."],
    ["אפשר לדבר עם דנה?", "בטח. העברתי לדנה, והיא תחזור אלייך."]], note: "מיכל מבקשת לדבר איתך" },
  therapy: { label: "טיפול", biz: "יעל, טיפול רגשי", chat: [
    ["היי, כמה עולה פגישה ראשונה?", "היי, פגישה ראשונה עולה 350 ₪ ונמשכת 50 דקות."],
    ["אפשר גם בזום?", "כן, בקליניקה או בזום. בוחרים שעה בקישור לקביעת תור."],
    ["אפשר לדבר עם יעל לפני?", "בטח. העברתי ליעל, והיא תחזור אלייך."]], note: "נועה מבקשת לדבר איתך" },
  dental: { label: "רופא שיניים", biz: "המרפאה של ד״ר לוי", chat: [
    ["היי, כמה עולה ניקוי שיניים?", "היי, ניקוי אצל שיננית עולה 250 ₪."],
    ["איפה אתם נמצאים?", "ברחוב הדוגמה 12. יש חניה ליד."],
    ["כואבת לי שן, יש תור היום?", "העברתי עכשיו למרפאה, ויחזרו אליך."]], note: "נועם שואל אם יש תור היום" },
  hair: { label: "מספרה", biz: "הסטודיו של מיכל", chat: [
    ["אתם פתוחים בשישי?", "כן, בשישי בין 8:00 ל-14:00."],
    ["יש לכם צבע ופן?", "יש. אפשר לבחור שעה בקישור לקביעת תור."],
    ["אפשר לדבר עם מיכל?", "בטח. העברתי למיכל, והיא תחזור אלייך."]], note: "רוני מבקשת לדבר איתך" }
};

const DEMOS_EN = {
  clinic: { label: "Beautician", biz: "Dana's clinic", chat: [
    ["Hi, how much is a facial?", "Hi, a facial is ₪280 and takes about an hour."],
    ["Can I book Thursday?", "Yes. You can pick a time on the booking link."],
    ["Can I talk to Dana?", "Of course. I've told Dana, and she'll get back to you."]], note: "Michal wants to talk to you" },
  therapy: { label: "Therapist", biz: "Yael, therapist", chat: [
    ["Hi, how much is a first session?", "Hi, a first session is ₪350 and takes 50 minutes."],
    ["Can we do it on Zoom?", "Yes, at the clinic or on Zoom. You can pick a time on the booking link."],
    ["Can I talk to Yael first?", "Of course. I've told Yael, and she'll get back to you."]], note: "Noa wants to talk to you" },
  dental: { label: "Dentist", biz: "Dr. Levi's practice", chat: [
    ["Hi, how much is a cleaning?", "Hi, a cleaning with our hygienist is ₪250."],
    ["Where are you?", "12 Example Street. There is parking nearby."],
    ["My tooth hurts, anything today?", "I've passed this to the practice. They'll get back to you."]], note: "Noam is asking about today" },
  hair: { label: "Hair salon", biz: "Michal's studio", chat: [
    ["Are you open on Friday?", "Yes, Friday from 8:00 to 14:00."],
    ["Do you do colour and blow-dry?", "We do. You can pick a time on the booking link."],
    ["Can I talk to Michal?", "Of course. I've told Michal, and she'll get back to you."]], note: "Roni wants to talk to you" }
};
const WORDS = {
  he: { aria: "הדגמה: כך סמי עונה ללקוחות", kinds: "סוג העסק", now: "סמי עונה עכשיו", sub: "הודעה אליכם, עם המספר ומה שנכתב", say: ["לקוחה שואלת בוואטסאפ.", "סמי עונה לפי מה שכתבתם על העסק.", "כשצריך אתכם, אתם מקבלים הודעה."], stop: "לעצור את ההדגמה", go: "להפעיל את ההדגמה" },
  en: { aria: "Demo: how SMI answers customers", kinds: "Type of business", now: "SMI is answering", sub: "A message to you, with the number and what they wrote", say: ["A customer asks on WhatsApp.", "SMI answers from what you wrote about your business.", "When you're needed, you get a message."], stop: "Stop the demo", go: "Play the demo" }
};

export const EXPLAIN_CSS = `
.show{position:relative;width:min(100%,420px);margin:0 auto}
.kinds{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-bottom:22px}
.phone{position:relative;border-radius:44px;background:#fff;padding:10px;box-shadow:0 0 0 1.5px #D9B45B,0 10px 0 -1px #C3CFD7,0 44px 70px -20px rgba(38,66,84,.35)}
.screen{border-radius:35px;background:#EEF3F6;overflow:hidden;display:flex;flex-direction:column;height:510px}
.top{display:flex;align-items:center;gap:12px;background:#fff;padding:14px 18px;border-bottom:1px solid #E1E8EC}
.top .mini{width:54px;height:54px;flex:0 0 54px}.top .mini img{display:block;width:54px;height:54px}
.top b{display:block;font-weight:500;font-size:18px;line-height:1.3}.top span{color:var(--soft);font-size:15px}
.chat{flex:1;display:flex;flex-direction:column;justify-content:flex-end;gap:9px;padding:18px 16px 34px;overflow:hidden}
.msg{max-width:82%;padding:10px 15px;border-radius:20px;font-size:17px;line-height:1.4}
.msg.q{align-self:flex-start;background:#fff;border-end-start-radius:6px}
.msg.a{align-self:flex-end;background:var(--sky);border-end-end-radius:6px}
.msg.in{animation:msgin .38s cubic-bezier(.2,1.3,.5,1)}
.msg.type{display:flex;gap:5px;padding:16px 17px}.msg.type i{width:8px;height:8px;border-radius:50%;background:#5FAFC2;animation:dot 1s infinite}.msg.type i:nth-child(2){animation-delay:.15s}.msg.type i:nth-child(3){animation-delay:.3s}
.note{position:absolute;inset-inline:-14px;bottom:-62px;display:flex;align-items:center;gap:14px;background:#fff;border-radius:24px;padding:14px 18px;box-shadow:0 0 0 1.5px #D9B45B,0 7px 0 #C9D6DE,0 26px 40px -8px rgba(38,66,84,.38);opacity:0;transform:translateY(-70px) scale(.8);transition:opacity .3s,transform .6s cubic-bezier(.2,1.3,.4,1);visibility:hidden}
.note.on{opacity:1;transform:none;visibility:visible}
.note .mini{width:50px;flex:0 0 50px}.note img{display:block;width:50px;height:50px}
.note b{display:block;font-weight:500;font-size:18px;line-height:1.3}.note span{color:var(--soft);font-size:15px}
.say{min-height:3.2em;margin:84px 0 4px;text-align:center;font-size:20px;font-weight:500}
.stop{display:block;margin:0 auto;background:none;border:0;padding:10px 14px;font:inherit;font-size:16px;color:var(--soft);text-decoration:underline;text-underline-offset:4px;cursor:pointer}
@keyframes msgin{from{opacity:0;transform:translateY(12px) scale(.94)}}@keyframes dot{40%{transform:translateY(-5px);opacity:.5}}
@media(max-width:480px){.screen{height:540px}.note{inset-inline:-4px}}
@media(prefers-reduced-motion:reduce){.show *{animation:none!important;transition:none!important}}`;

export const explainHtml = (lang = "he", D = lang === "en" ? DEMOS_EN : DEMOS, W = WORDS[lang]) => `<div class="show" id="show" role="group" aria-label="${W.aria}">
<div class="kinds" role="group" aria-label="${W.kinds}">${Object.entries(D).map(([k, d]) => `<button type="button" class="chip" data-kind="${k}">${d.label}</button>`).join("")}</div>
<div class="phone"><div class="screen"><div class="top"><div class="mini" aria-hidden="true">${face("listen").replace("<img", '<img id="mini"')}</div><div><b id="biz"></b><span>${W.now}</span></div></div><div class="chat" id="chat"></div></div>
<div class="note" id="note"><div class="mini" aria-hidden="true">${face("remind")}</div><div><b id="noteText"></b><span>${W.sub}</span></div></div></div>
<p class="say" id="say"></p><button type="button" class="stop" id="stop"></button></div>`;

export const explainJs = (lang = "he") => `(()=>{const D=${JSON.stringify(lang === "en" ? DEMOS_EN : DEMOS)},W=${JSON.stringify(WORDS[lang])},$=i=>document.getElementById(i),chat=$("chat"),note=$("note"),mini=$("mini"),kinds=[...document.querySelectorAll("[data-kind]")];
let k="clinic",run=0,on=true;const wait=ms=>new Promise(r=>setTimeout(r,ms));
const SAY=W.say;
function put(c,t){const m=document.createElement("div");m.className="msg "+c+(on?" in":"");if(t)m.textContent=t;else m.innerHTML="<i></i><i></i><i></i>";chat.appendChild(m);return m;}
function reset(){chat.textContent="";note.classList.remove("on");setFace(mini,"listen");$("biz").textContent=D[k].biz;$("noteText").textContent=D[k].note;kinds.forEach(b=>b.setAttribute("aria-pressed",b.dataset.kind===k));$("stop").textContent=on?W.stop:W.go;}
function still(){run++;on=false;reset();D[k].chat.forEach(([q,a])=>{put("q",q);put("a",a);});note.classList.add("on");setFace(mini,"pass");$("say").textContent=SAY[2];}
async function play(){const me=++run;on=true;while(me===run){reset();
for(const [i,[q,a]] of D[k].chat.entries()){await wait(i?1500:500);if(me!==run)return;$("say").textContent=SAY[0];setFace(mini,"listen");put("q",q);await wait(900);if(me!==run)return;const t=put("a type");setFace(mini,"focus");$("say").textContent=SAY[1];await wait(1100);if(me!==run)return;t.remove();setFace(mini,i===D[k].chat.length-1?"pass":"answer");put("a",a);}
await wait(900);if(me!==run)return;$("say").textContent=SAY[2];note.classList.add("on");await wait(4600);}}
kinds.forEach(b=>b.onclick=()=>{k=b.dataset.kind;on?play():still();});$("stop").onclick=()=>on?still():play();
matchMedia("(prefers-reduced-motion:reduce)").matches?still():play();})();`;
