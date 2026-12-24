// דף הנחיתה (/start) ומדיניות הפרטיות (/privacy) של SEGEV MARKETING. ההדגמה כתובה מראש — בלי AI ובלי עלות.
import { AVATARS } from "./avatars.js";
import { SMI_SVG, SMI_CSS } from "./smi.js";
import { PAY_CSS, PAY_JS, planPays } from "./pay.js";
import { EXPLAIN_CSS, EXPLAIN_HTML, EXPLAIN_JS } from "./explain.js";
// הדמות של כל עסק לדוגמה, ושם ברירת מחדל שהמבקר יכול להחליף.
const LOOK = { clinic: ["wellness", "נועה"], hair: ["beauty", "מאיה"], nails: ["shop", "ליה"] };
const DEMOS = {
  clinic: { label: "קליניקת טיפולים", biz: "הקליניקה של דנה", chats: [
    ["היי, יש תור השבוע?", "היי, בשמחה. לאיזה טיפול? אשלח לך את הקישור לבחירת שעה."],
    ["כמה עולה טיפול פנים?", "טיפול פנים 280 ₪, בערך שעה. רוצה לקבוע?"],
    ["אפשר לדבר עם דנה?", "בטח. העברתי לדנה והיא תחזור אלייך היום."]] },
  hair: { label: "מספרה", biz: "הסטודיו של מיכל", chats: [
    ["עושים צבע ופן לכלה?", "כן, גם ליווי לכלות. מתי האירוע?"],
    ["אתם פתוחים בשישי?", "בשישי 8:00 עד 14:00. לשלוח קישור לקביעת תור?"],
    ["אפשר לדבר עם מיכל?", "בטח. העברתי למיכל והיא תחזור אלייך."]] },
  nails: { label: "ציפורניים", biz: "הציפורניים של שיר", chats: [
    ["יש מקום לג'ל היום?", "אשלח לך את הקישור, שם רואים את השעות הפנויות."],
    ["איפה אתם?", "רחוב הדוגמה 12, קריית מוצקין. יש חניה ליד."],
    ["אפשר לשנות תור?", "בטח. העברתי לשיר והיא תאשר לך שעה חדשה."]] }
};
const FAQ = [
  ["צריך ידע טכני?", "לא. נרשמים, מספרים על העסק ומחברים את הוואטסאפ עם קוד."],
  ["באיזה ערוץ הבוט עונה?", "בוואטסאפ."],
  ["הוא קובע תורים ביומן?", "לא. הוא שולח ללקוחה את קישור קביעת התור שלכם."],
  ["ואם רוצים לדבר עם אדם?", "הבוט מעביר אליכם, ואפשר גם לענות בעצמכם בכל רגע."],
  ["מה קורה אחרי 4 ימים?", "הבוט מפסיק לענות עד לתשלום. אין חיוב אוטומטי בסוף הניסיון."],
  ["איך מבטלים?", "באזור הלקוח, בכל רגע. הבוט מפסיק לענות מיד, והתשלום על הימים המלאים שנותרו מוחזר."]
];
const shell = (title, nonce, body) => `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<link href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;800&display=swap" rel="stylesheet">
<style nonce="${nonce}">
:root{--ink:#0F2A3A;--deep:#174A62;--sea:#17708F;--mist:#EAF5F9;--gold:#D4A73C}
*{box-sizing:border-box}body{margin:0;font:18px/1.6 Heebo,Arial,sans-serif;color:var(--ink);background:#fff}
.w{max-width:1040px;margin:0 auto;padding:0 20px}a{color:var(--sea)}
header{background:var(--deep);color:#fff;border-bottom:4px solid var(--gold);padding:16px 0;font-weight:800;letter-spacing:.04em}
.hero{display:grid;grid-template-columns:1.1fr .9fr;gap:40px;align-items:center;padding-block:56px}
h1{font-size:clamp(34px,5.4vw,58px);line-height:1.1;margin:0 0 18px;font-weight:800}
h2{font-size:28px;margin:56px 0 16px}
.cta{display:inline-block;background:var(--sea);color:#fff;text-decoration:none;font-weight:800;padding:15px 30px;border-radius:999px}
.cta:hover{background:var(--deep)}.cta:focus-visible,button:focus-visible{outline:3px solid var(--gold);outline-offset:3px}
.phone{background:var(--mist);border-radius:34px;padding:18px;min-height:440px;display:flex;flex-direction:column;border:1px solid #CFE5EE}
.tabs,.asks{display:flex;flex-wrap:wrap;gap:8px}
button{font:inherit;font-size:15px;border:1px solid var(--sea);background:#fff;color:var(--deep);border-radius:999px;padding:7px 14px;cursor:pointer}
button[aria-pressed=true]{background:var(--deep);border-color:var(--deep);color:#fff}
.who{font-weight:800;margin:14px 0 4px}
.persona{display:flex;gap:14px;align-items:center;margin-top:16px}
.persona img{width:92px;height:92px;border-radius:50%;border:3px solid var(--gold);box-shadow:0 0 0 6px #CDEBF5;background:#fff;animation:float 4s ease-in-out infinite}
.persona p{margin:0;background:#fff;border-radius:18px;border-start-start-radius:4px;padding:10px 14px;font-weight:500}
@keyframes float{50%{transform:translateY(-6px)}}
.build{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:14px;font-size:15px}
.build input{font:inherit;width:130px;padding:6px 12px;border-radius:999px;border:1px solid var(--sea)}
.faces{display:flex;gap:6px}.faces button{padding:2px;width:44px;height:44px}.faces img{width:100%;height:100%;border-radius:50%;display:block}
.faces button[aria-pressed=true]{background:var(--gold);border-color:var(--gold)}.log{flex:1;display:flex;flex-direction:column;justify-content:flex-end;gap:8px;padding:8px 0;max-height:300px;overflow:auto}
.b{max-width:85%;padding:9px 14px;border-radius:16px;font-size:16px;animation:in .25s ease-out}
.me{background:#D9F7C9;align-self:flex-start}.bot{background:#fff;align-self:flex-end}
@keyframes in{from{opacity:0;transform:translateY(6px)}}@media(prefers-reduced-motion:reduce){.b,.persona img{animation:none!important}}
.pains{display:grid;grid-template-columns:repeat(3,1fr);gap:28px}.pains p{margin:0}.pains b{display:block;font-size:22px;color:var(--sea)}
.free{background:#FFF6E0;border:2px solid #E9C766;border-radius:24px;padding:8px 28px 28px;margin-top:28px}.free h2{margin-top:20px}
.last{text-align:center;background:var(--mist);border-radius:24px;padding:8px 24px 24px;margin-top:56px}.cta.alt{background:#fff;color:var(--deep);border:2px solid var(--sea);margin:6px}
.top{margin-top:40px}ul{padding-inline-start:20px}.steps{counter-reset:s;list-style:none;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:24px}
.steps li{counter-increment:s;border-top:3px solid var(--gold);padding-top:12px}.steps li::before{content:counter(s);display:block;font-weight:800;font-size:30px;color:var(--sea)}
.price{background:var(--deep);color:#fff;border-radius:24px;padding:32px;margin-top:56px;display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;align-items:center}
.price b{font-size:40px}.price .cta{background:var(--gold);color:var(--ink)}
details{border-bottom:1px solid #CFE5EE;padding:14px 0}summary{cursor:pointer;font-weight:500}
footer{margin-top:56px;padding:28px 0;background:var(--mist);font-size:15px}
@media(max-width:760px){.hero{grid-template-columns:1fr;padding-block:32px}.pains{grid-template-columns:1fr}.steps{grid-template-columns:1fr}}
/* כפתורים בתלת מימד: שפה תחתונה כהה, ובלחיצה הכפתור שוקע */
.cta{background:linear-gradient(#2590B4,#17708F);box-shadow:0 6px 0 #0D4A61,0 12px 20px rgba(15,42,58,.25);transition:transform .1s,box-shadow .1s}
.cta:hover{background:linear-gradient(#1F82A3,#146480)}
.cta:active{transform:translateY(5px);box-shadow:0 1px 0 #0D4A61}
.price .cta{background:linear-gradient(#F0CB6B,#D4A73C);box-shadow:0 6px 0 #8E6A18,0 12px 20px rgba(0,0,0,.3)}.price .cta:active{box-shadow:0 1px 0 #8E6A18}
.cta.alt{background:linear-gradient(#fff,#E8F3F8);box-shadow:0 6px 0 #9CC3D3,0 12px 20px rgba(15,42,58,.15)}.cta.alt:active{box-shadow:0 1px 0 #9CC3D3}
button:not(.smi){background:linear-gradient(#fff,#E8F3F8);box-shadow:0 4px 0 #9CC3D3;transition:transform .1s,box-shadow .1s}
button:not(.smi):active{transform:translateY(3px);box-shadow:0 1px 0 #9CC3D3}
button[aria-pressed=true]{background:linear-gradient(#23658A,#174A62);box-shadow:0 4px 0 #0A2A3A}
.faces button[aria-pressed=true]{background:var(--gold);box-shadow:0 4px 0 #8E6A18}
${SMI_CSS}${EXPLAIN_CSS}${PAY_CSS}
</style></head><body>
<header><div class="w"><bdi>SMI · SEGEV MARKETING</bdi></div></header>
${body}
<footer><div class="w"><bdi>SEGEV MARKETING</bdi> · <a href="mailto:segevmkg@gmail.com">segevmkg@gmail.com</a> · <a href="/privacy">תנאים ופרטיות</a> · <a href="/">כניסה ללקוחות</a></div></footer>
</body></html>`;

export function landing({ nonce }) {
  return shell("SMI מבית SEGEV MARKETING · מענה בוואטסאפ", nonce, `<main class="w">
<section class="hero"><div>
<div class="meet"><button type="button" class="smi" id="smi" aria-label="סמי, לחצו כדי שיגיד שלום">${SMI_SVG}</button><p id="smisay" aria-live="polite">היי, אני <bdi>SMI</bdi>, קוראים לי סמי. לחצו עליי.</p></div>
<h1>הידיים תפוסות. הלקוחה כבר קיבלה תשובה.</h1>
<p>העוזרת הדיגיטלית של העסק עונה בוואטסאפ, גם בערב ובסוף השבוע, שולחת קישור לקביעת תור ומעבירה אליכם את מי שצריכה אתכם.</p>
<p><a class="cta" href="/join?plan=bot">לנסות 4 ימים על העסק שלי</a></p>
<p>בלי התחייבות ובלי כרטיס אשראי בהרשמה.</p>
</div>
<div class="phone" aria-label="הדגמה">
<div class="tabs" id="tabs"></div>
<div class="persona"><img id="face" alt="הדמות של העוזרת" width="92" height="92"><p id="hello" aria-live="polite"></p></div>
<div class="build"><label for="nm">איך יקראו לה?</label><input id="nm" maxlength="20" autocomplete="off"><div class="faces" id="faces" role="group" aria-label="בחירת דמות"></div></div>
<div class="who" id="who"></div>
<div class="log" id="log" aria-live="polite"></div><div class="asks" id="asks"></div>
<small>הדגמה עם תשובות ושמות לדוגמה.</small>
</div>
${EXPLAIN_HTML}</section>
<h2>כמה פניות מחכות לכם עכשיו?</h2>
<div class="pains">
<p><b>באמצע טיפול</b>הטלפון מצפצף, ואתם לא יכולים לענות. סמי עונה.</p>
<p><b>בתשע בערב</b>לקוחה שואלת כמה עולה. היא מקבלת תשובה לפי המחירון שלכם.</p>
<p><b>בסוף השבוע</b>מי שרוצה לקבוע מקבלת את קישור קביעת התור.</p>
</div>
<p><a class="cta" href="/join?plan=bot">לנסות 4 ימים על העסק שלי</a></p>
<h2>איך מתחילים</h2>
<ol class="steps"><li>נרשמים ומספרים על העסק.</li><li>אחרי אישור מחברים את הוואטסאפ עם קוד.</li><li>בודקים איך היא עונה, ומתקנים מה שרוצים.</li></ol>
<section class="price"><div><b>299 ₪</b> לחודש<br>בתוספת מע״מ, עד 1,200 תשובות בחודש.<br>קודם 4 ימי ניסיון.${planPays()}</div><a class="cta" href="/join?plan=bot">להתחיל ניסיון</a></section>
<section class="free"><h2>מבטלים לבד, בכל רגע</h2><div class="pains"><p><b>לוחצים "ביטול"</b>באזור הלקוח, בלי שיחות ובלי להסביר.</p><p><b>הבוט עוצר מיד</b>ולא מחייבים אתכם יותר.</p><p><b>מקבלים החזר</b>על הימים המלאים שנותרו, באותה דרך ששילמתם.</p></div></section>
<h2>שאלות</h2>
${FAQ.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}
<section class="last"><h2>ארבעה ימים, על העסק שלכם</h2><p>רואים איך סמי עונה ללקוחות, ואז מחליטים.</p>
<p><a class="cta" href="/join?plan=bot">להתחיל ניסיון</a> <a class="cta alt" href="https://wa.me/972542306016?text=SMI" target="_blank" rel="noopener">קודם לשאול בוואטסאפ</a></p></section>
</main>
<script nonce="${nonce}">
const D=${JSON.stringify(DEMOS)};
const LOOK=${JSON.stringify(LOOK)};
const AV=${JSON.stringify(Object.fromEntries(Object.entries(AVATARS).filter(([k]) => k !== "smi").map(([k, v]) => [k, [v.label, v.src]])))};
let cur="clinic";
function hello(){$("hello").textContent="היי, אני "+($("nm").value.trim()||LOOK[cur][1])+", העוזרת של "+D[cur].biz+".";}
function pick(k){$("face").src=AV[k][1];document.querySelectorAll("#faces button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.k===k));}
const $=(i)=>document.getElementById(i);
function add(c,t){const d=document.createElement("div");d.className="b "+c;d.textContent=t;$("log").appendChild(d);$("log").scrollTop=1e6;}
function show(k){const d=D[k];cur=k;$("nm").value=LOOK[k][1];pick(LOOK[k][0]);hello();$("who").textContent=d.biz;$("log").textContent="";$("asks").textContent="";
document.querySelectorAll("#tabs button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.k===k));
add("me",d.chats[0][0]);add("bot",d.chats[0][1]);
d.chats.slice(1).forEach(([q,a])=>{const b=document.createElement("button");b.type="button";b.textContent=q;b.onclick=()=>{b.remove();add("me",q);setTimeout(()=>add("bot",a),450);};$("asks").appendChild(b);});}
Object.keys(D).forEach(k=>{const b=document.createElement("button");b.type="button";b.dataset.k=k;b.textContent=D[k].label;b.onclick=()=>show(k);$("tabs").appendChild(b);});
Object.keys(AV).forEach(k=>{const b=document.createElement("button");b.type="button";b.dataset.k=k;b.title=AV[k][0];b.setAttribute("aria-label",AV[k][0]);const i=document.createElement("img");i.src=AV[k][1];i.alt="";b.appendChild(i);b.onclick=()=>pick(k);$("faces").appendChild(b);});
$("nm").addEventListener("input",hello);
const SAY=["אני עונה בוואטסאפ גם כשאתם עסוקים.","אני שולח ללקוחה את הקישור לקביעת תור.","מי שצריכה אתכם, אני מעביר אליכם.","רוצים לנסות אותי 4 ימים?"];
let n=0;const smi=$("smi");
function act(){smi.classList.remove("wave","talk");void smi.offsetWidth;smi.classList.add("wave","talk");}
smi.onclick=()=>{$("smisay").textContent=SAY[n++%SAY.length];act();};
addEventListener("pointermove",e=>{const r=smi.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,l=Math.hypot(dx,dy)||1,m=Math.min(7,l/40);smi.querySelectorAll(".pupil").forEach(p=>p.style.transform="translate("+(dx/l*m)+"px,"+(dy/l*m)+"px)");});
setTimeout(act,900);
show("clinic");
${EXPLAIN_JS}
${PAY_JS}
</script>`);
}

export function privacy({ nonce }) {
  return shell("SEGEV MARKETING · פרטיות", nonce, `<main class="w"><h1 class="top">פרטיות</h1>
<ul>
<li>אנחנו שומרים את פרטי ההרשמה: שם, שם העסק, טלפון, מייל ומה שכתבתם על העסק.</li>
<li>הבוט משתמש בהודעות של הלקוחות כדי לענות. שיחות לא נשמרות בשרת מעבר ל-48 שעות.</li>
<li>כדי לנסח תשובה, ההודעה נשלחת לספק בינה מלאכותית (Anthropic, ולעיתים OpenAI).</li>
<li>קוד הכניסה נשמר מוצפן. חיבור ל-CRM, אם תחברו, נשמר בשרת לצורך העבודה מולו.</li>
<li>כדי לא לענות לאנשי הקשר שלכם, נשמרת בשרת רשימת המספרים השמורים בטלפון. נשמרות גם טביעות של הודעות אוטומטיות, כדי לזהות אותן.</li>
<li>לא מוכרים ולא מעבירים מידע לשיווק.</li>
<li>תנאי חיבור: הבוט מתחבר לוואטסאפ כמכשיר מקושר ולא דרך הממשק העסקי הרשמי. וואטסאפ רשאית להגביל מספרים שמשתמשים בחיבור כזה, ולכן לא שולחים דרכו דיוור.</li>
<li>אפשר לנתק את הבוט בכל רגע מ"מכשירים מקושרים" בוואטסאפ, ולבקש מחיקה במייל <a href="mailto:segevmkg@gmail.com">segevmkg@gmail.com</a>.</li>
<li>אף מערכת אינה חסינה מפריצות. אם נדע על אירוע שנוגע למידע שלכם, נעדכן.</li>
</ul></main>`);
}
