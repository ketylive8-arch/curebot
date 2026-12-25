// דף הנחיתה (/start) ומדיניות הפרטיות (/privacy) של SEGEV MARKETING. ההדגמה כתובה מראש, בלי AI ובלי עלות.
// שפה עיצובית: בהיר ואפרפר, נגיעת תכלת, כותרות גדולות וקצרות, כפתורים בתלת מימד רך.
import { SMI_IMG, SMI_AVATAR, SMI_VIDEO, HOWTO, LOGO, LOGO_CSS, SMI_CSS, SHARE, POP_CSS, POP_HTML, POP_JS } from "./smi.js";
import { PAY_CSS, PAY_JS, planPays } from "./pay.js";
import { EXPLAIN_CSS, EXPLAIN_HTML, EXPLAIN_JS } from "./explain.js";
import { PRICE_ILS, MONTH_REPLIES, TRIAL_REPLIES } from "./billing.js";
const FAQ = [
  ["צריך להבין בטכנולוגיה?", "לא. ממלאים פרטים על העסק ומחברים את הוואטסאפ עם קוד."],
  ["מה סמי יודע לענות?", "מה שכתבתם לו: שירותים, מחירים, שעות וכתובת. מה שהוא לא יודע, הוא מעביר אליכם עם כל הפרטים."],
  ["אני רואה מה סמי ענה?", "כן. השיחות של היומיים האחרונים מופיעות באזור האישי, וכל השיחות נשארות בוואטסאפ שלכם."],
  ["סמי קובע תורים?", "הוא שולח ללקוחות את הקישור שלכם לקביעת תור. ביומן עצמו הוא לא נוגע."],
  ["אפשר לענות בעצמי?", "כן, בכל רגע, מהוואטסאפ הרגיל שלכם."],
  ["למה צריך אישור, ומה קורה אחריו?", "כדי לוודא שההרשמה היא של עסק אמיתי. האישור מגיע תוך 10 שעות. אחריו תקבלו הודעה בוואטסאפ, תחברו את המספר, וארבעת הימים יתחילו. לפני האישור הם לא נספרים."],
  ["מה נחשב תשובה?", "כל הודעה שסמי שולח ללקוח. הודעות של הלקוחות, והודעות שאתם שולחים בעצמכם, לא נספרות."],
  ["מה קורה כשהתשובות נגמרות?", `בניסיון יש עד ${TRIAL_REPLIES} תשובות, ובמנוי עד ${MONTH_REPLIES.toLocaleString("he-IL")} בחודש. כשהן נגמרות סמי מפסיק לענות, ואין חיוב נוסף. בניסיון ממשיכים כשמשלמים, ובמנוי כשמתחיל החודש הבא. בינתיים עונים בעצמכם כרגיל.`],
  ["מה קורה אחרי 4 ימים?", "יום לפני הסוף תקבלו הודעה בוואטסאפ עם אפשרויות התשלום. אם לא תשלמו, סמי יפסיק לענות. שום דבר לא יורד לבד."],
  ["זה חיבור רשמי של וואטסאפ?", "לא. החיבור הוא כמכשיר מקושר ולא חיבור רשמי של וואטסאפ, ולכן וואטסאפ יכולה להגביל או לחסום מספר. אם זה קורה: מנתקים את סמי ב״מכשירים מקושרים״, ומבקשים מוואטסאפ בדיקה חוזרת מתוך האפליקציה. כדאי לגבות את השיחות לפני שמתחברים."]
];
const shell = (title, nonce, body) => `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8">
<link rel="manifest" href="/app.webmanifest"><link rel="icon" href="/media/favicon.png"><link rel="apple-touch-icon" href="/media/icon-192.png"><meta name="apple-mobile-web-app-title" content="SMI"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="theme-color" content="#F4F6F8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>${SHARE}
<meta name="description" content="סמי עונה ללקוחות של העסק בוואטסאפ, חוסך זמן, כסף וטרדות. 4 ימי ניסיון בלי כרטיס אשראי.">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Google+Sans:wght@400;500;700&display=swap" rel="stylesheet">
<style nonce="${nonce}">
:root{--paper:#F4F6F8;--cta:#74B9CB;--frame:#D9B45B;--ink:#1D2F3A;--soft:#5A6B76;--line:#D9E1E6;--sky:#D3EDF7;--blue:#1F7688;--edge:#17606F}
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;font:400 19px/1.55 "Google Sans",Heebo,Arial,sans-serif;color:var(--ink);background:var(--paper)}
.w{max-width:1120px;margin:0 auto;padding-inline:24px}a{color:var(--blue)}
header{padding:20px 0}header .w{display:flex;justify-content:space-between;align-items:center}
.try{display:inline-flex;align-items:center;gap:18px}.try img{width:88px;height:88px}.enter{color:var(--ink);text-decoration:none;font-weight:500;padding:10px 4px}
h1,h2{font-weight:700;letter-spacing:-.035em;line-height:1.02;margin:0;text-wrap:balance}
h1{font-size:clamp(54px,6.6vw,84px)}h1 span{display:block}h2{font-size:clamp(40px,5.4vw,68px)}
.lead{font-size:clamp(20px,2vw,24px);line-height:1.45;color:var(--soft);max-width:24em;margin:24px 0 32px}
.cta{display:inline-block;background:linear-gradient(#D3F1F8,#A3DBEA);color:var(--ink);text-decoration:none;font-weight:500;font-size:21px;line-height:1.2;padding:19px 36px;border-radius:999px;box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 6px 0 var(--cta),0 20px 28px -8px rgba(38,66,84,.4);transition:transform .12s,box-shadow .12s}
.cta:hover{transform:translateY(-2px);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 8px 0 var(--cta),0 24px 32px -8px rgba(38,66,84,.42)}
.cta:active{transform:translateY(5px);box-shadow:0 1px 0 var(--cta)}
.after{display:block;margin-top:22px;color:var(--soft);font-size:17px}
.chip{font:500 17px/1 "Google Sans",Heebo,Arial,sans-serif;color:var(--ink);background:linear-gradient(#fff,#F0F4F6);border:0;border-radius:999px;padding:13px 20px;cursor:pointer;box-shadow:0 0 0 1.5px var(--frame),0 4px 0 #CBD6DD;transition:transform .12s,box-shadow .12s}
.chip[aria-pressed=true]{background:var(--sky);transform:translateY(3px);box-shadow:0 0 0 1.5px var(--frame),0 1px 0 #A9D3E4}
a:focus-visible,button:focus-visible,summary:focus-visible{outline:3px solid var(--blue);outline-offset:4px}
.hero{display:grid;grid-template-columns:1.15fr 1fr;gap:56px;align-items:center;padding-block:8px 96px}
.hello{display:flex;align-items:center;gap:18px;margin-bottom:28px}.hello .smi{width:164px;flex:0 0 164px;filter:drop-shadow(0 14px 14px rgba(38,66,84,.22))}
.hello p{margin:0;background:#fff;border-radius:24px;border-start-start-radius:6px;padding:13px 20px;font-weight:500}
.demo{padding-block:80px 104px}
.promise{background:var(--sky);padding-block:72px}.promise p{margin:22px 0 0;font-size:clamp(21px,2.2vw,27px);line-height:1.45;max-width:30em}
.howto{display:grid;grid-template-columns:1.15fr 1fr;gap:56px;align-items:center;padding-block:104px}
.see{background:#fff;padding-block:104px}.see>.w{display:grid;grid-template-columns:1.15fr 1fr;gap:56px;align-items:center}h3{font-size:28px;letter-spacing:-.02em;line-height:1.2;margin:0}.see h3+.lead{margin:12px 0 0}
.cards{display:grid;gap:22px}.ping{border-radius:26px;padding:20px;background:var(--paper);box-shadow:0 0 0 1.5px var(--frame),0 7px 0 #CBD6DD}
.ping{display:flex;gap:14px;background:#fff}.ping img{width:64px;height:64px}.ping span{display:block;font-size:17px;line-height:1.45;color:var(--soft)}
.four{padding-block:104px 0}.four ul{list-style:none;margin:16px 0 0;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:32px;color:var(--soft)}.four li b{display:block;color:var(--ink);font-size:32px;letter-spacing:-.02em;line-height:1.2;margin-bottom:6px}
.start{background:#fff;padding-block:104px}.start ol{list-style:none;margin:56px 0 0;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:48px;counter-reset:n}
.start li{counter-increment:n;color:var(--soft)}.start li::before{content:counter(n);display:grid;place-items:center;width:68px;height:68px;margin-bottom:22px;border-radius:22px;background:linear-gradient(#E6F5FB,#CDEAF5);box-shadow:0 6px 0 #A9CFDE;color:var(--edge);font-weight:700;font-size:30px}
.start b{display:block;color:var(--ink);font-size:26px;font-weight:700;letter-spacing:-.02em;line-height:1.25;margin-bottom:6px}
.price{display:grid;grid-template-columns:1fr 1fr;gap:56px;align-items:center;padding-block:112px}
.price .sum{white-space:nowrap;font-size:clamp(76px,10vw,124px);font-weight:700;letter-spacing:-.05em;line-height:.95}.price .sum small{font-size:.24em;font-weight:500;letter-spacing:-.01em}
.price .tax{color:var(--soft);margin:16px 0 0}.price ul{list-style:none;margin:0 0 30px;padding:0;font-size:23px;font-weight:500}.price .pays{margin-top:34px}.price li{padding:15px 0;border-bottom:1px solid var(--line)}
.leave{background:var(--sky);padding-block:104px}.leave p{font-size:clamp(21px,2.2vw,27px);line-height:1.45;max-width:26em;margin:26px 0 0}
.know{margin-top:56px;padding:24px 28px;border-radius:24px;background:var(--paper);box-shadow:0 0 0 1.5px var(--frame)}.know p{margin:6px 0 0;color:var(--soft);max-width:44em}
.safe{background:#fff;padding-block:104px}.safe ul{list-style:none;margin:40px 0 28px;padding:0;display:grid;grid-template-columns:repeat(4,1fr);gap:32px;color:var(--soft)}.safe li b{display:block;color:var(--ink);font-size:24px;letter-spacing:-.02em;line-height:1.25;margin-bottom:6px}
.shot{margin:0}.shot img{display:block;width:100%;height:auto;border-radius:26px;box-shadow:0 0 0 1.5px var(--frame),0 7px 0 #CBD6DD}.shot figcaption{margin-top:18px;font-size:16px;color:var(--soft)}
.stick{display:none}
.faq{padding-block:104px;max-width:860px}.faq h2{margin-bottom:36px}
details{border-bottom:1px solid var(--line)}summary{cursor:pointer;font-weight:500;font-size:22px;padding:22px 0;list-style:none;display:flex;justify-content:space-between;gap:20px}summary::-webkit-details-marker{display:none}
summary::after{content:"";flex:0 0 12px;height:12px;margin-top:7px;border:solid var(--blue);border-width:0 2.5px 2.5px 0;transform:rotate(45deg);transition:transform .2s}details[open] summary::after{transform:translateY(6px) rotate(225deg)}
details p{margin:0 0 24px;color:var(--soft);max-width:38em}
.end{background:#fff;text-align:center;padding-block:112px}.end .try{margin-top:40px}.end .ask{display:block;margin-top:30px;font-size:18px}
footer{padding:36px 0;color:var(--soft);font-size:16px}footer .w{display:flex;flex-wrap:wrap;gap:12px 28px}footer a{color:inherit}
.text{padding-block:48px 80px}.text h1{font-size:clamp(44px,6vw,72px);margin-bottom:28px}.text li{margin-bottom:12px;max-width:44em}
@media(max-width:860px){.safe{padding-block:80px}.safe ul{grid-template-columns:1fr;gap:24px}.stick:not([hidden]){display:block;position:fixed;inset:auto 0 0;z-index:5;padding:12px 20px calc(18px + env(safe-area-inset-bottom));background:rgba(244,246,248,.94);box-shadow:0 -1px 0 var(--line);text-align:center}.stick .cta{display:block;padding-block:15px}.home .lg{height:54px}.howto,.see>.w,.four ul{grid-template-columns:1fr}.howto,.see{padding-block:80px}.four{padding-block:80px 0}.try{gap:12px}.try img{width:72px;height:72px}.try .cta{padding-inline:26px}.hero,.price{grid-template-columns:1fr;gap:52px}.hero{padding-block:12px 80px}.start ol{grid-template-columns:1fr;gap:40px}.start,.leave,.faq,.end,.price{padding-block:80px}.price{gap:36px}.hello .smi{width:104px;flex-basis:104px}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}.cta,.chip,summary::after{transition:none}}
${SMI_CSS}${LOGO_CSS}${POP_CSS}${EXPLAIN_CSS}${PAY_CSS}
</style></head><body>
<header><div class="w"><a class="home" href="/">${LOGO}</a><a class="enter" href="/login">כניסה ללקוחות</a></div></header>
${body}
<footer><div class="w"><span><b>SMI. אתם לא תוכלו בלעדיי.</b></span><span>מוצר של <bdi>Segev Marketing</bdi></span><span>תמיכה:</span><a href="mailto:segevmkg@gmail.com">segevmkg@gmail.com</a><a href="/privacy">תנאים ופרטיות</a></div></footer>
${POP_HTML}<script nonce="${nonce}">${POP_JS}</script>
</body></html>`;

const BTN = `<a class="cta" href="/join?plan=bot">לבקש 4 ימי ניסיון בחינם</a>`;
const CTA = `<span class="try">${SMI_AVATAR}${BTN}</span>`;
export function landing({ nonce }) {
  return shell("SMI | סמי עונה ללקוחות שלכם בוואטסאפ", nonce, `<main>
<section class="w hero"><div>
<div class="hello"><button type="button" class="smi" id="smi" aria-label="סמי, לחצו לעוד משפט">${SMI_IMG}</button><p id="smisay" aria-live="polite">היי, אני סמי, הבוט שלכם.</p></div>
<h1><span>אתם עובדים.</span> <span>סמי עונה.</span></h1>
<p class="lead">לבעלי עסקים שעובדים לבד וכל היום בטיפולים: מטפלים, רופאי שיניים וקוסמטיקאיות. סמי עונה ללקוחות בוואטסאפ גם כשאתם באמצע טיפול.</p>
${BTN}<span class="after">בלי כרטיס אשראי. אנחנו מאשרים כל עסק תוך 10 שעות, ואז מתחילים.</span>
</div>${SMI_VIDEO}</section>
<section class="promise"><div class="w"><h2>אתם לא תוכלו בלעדיי</h2><p>סמי הוא זה שאי אפשר לחיות בלעדיו בעסק קטן. הוא עונה ללקוחות, מזכיר לבעל העסק, וחוסך המון זמן, כסף וטרדות.</p></div></section>
<section class="w demo">${EXPLAIN_HTML}</section>
<section class="start"><div class="w"><h2>מתחילים בשלושה צעדים</h2>
<ol><li><b>מספרים על העסק</b>שירותים, מחירים ושעות פתיחה.</li><li><b>מאשרים ומחברים</b>אנחנו בודקים שזה עסק אמיתי, ותוך 10 שעות שולחים לכם הודעה בוואטסאפ. אז מזינים קוד בטלפון, והימים מתחילים.</li><li><b>סמי מתחיל לענות</b>רואים את התשובות ומתקנים מה שרוצים.</li></ol>
<div class="know"><b>חשוב לדעת לפני החיבור</b><p>החיבור הוא כמכשיר מקושר ולא חיבור רשמי של וואטסאפ, ולכן וואטסאפ יכולה להגביל או לחסום מספר. אם זה קורה: מנתקים את סמי ב״מכשירים מקושרים״, ומבקשים מוואטסאפ בדיקה חוזרת מתוך האפליקציה. כדאי לגבות את השיחות לפני שמתחברים.</p></div></div></section>
<section class="w howto"><div><h2>רואים איך מתחילים</h2><p class="lead">סרטון קצר: נרשמים, מחברים את הוואטסאפ, ורואים את סמי עונה. הכול לבד, בקצב שלכם.</p>${BTN}</div>${HOWTO}</section>
<section class="see"><div class="w"><div><h2>רואים את השיחות האחרונות ומתערבים בכל רגע</h2><p class="lead">באזור האישי נשמרות שיחות מ-48 השעות האחרונות. ההיסטוריה המלאה נשארת בוואטסאפ שלכם, ושם גם עונים בעצמכם כשרוצים.</p><h3>סמי לא בטוח? הוא קורא לכם.</h3><p class="lead">הוא לא מנחש. אתם מקבלים הודעה עם המספר, מה הלקוח כתב ומה סמי ענה.</p></div>
<div class="cards"><figure class="shot"><img src="/media/screen.jpg" width="780" height="900" loading="lazy" alt="צילום מסך מהאזור האישי: לקוחה שואלת כמה עולה טיפול פנים וסמי עונה, ואז היא מבקשת לדבר עם דנה וסמי מעביר לה"><figcaption>צילום מסך מהמערכת, עם פרטים לדוגמה.</figcaption></figure>
<div class="ping">${SMI_AVATAR}<div><b>ביקשו לדבר איתך</b><span>מ: 050-0000000</span><span>כתבו: יש לכם תור השבוע? כואבת לי שן</span></div></div></div></div></section>
<section class="w four"><h2>ארבעה ימים מספיקים כדי לא לחיות בלעדיו</h2><p class="lead">לא צריך שבועיים כדי לדעת. מהרגע שהוואטסאפ מחובר, סמי עונה, וכבר ביום הראשון רואים מה הוא חסך לכם.</p>
<ul><li><b>4 ימים</b>מתחילים כשההרשמה מאושרת</li><li><b>עד ${TRIAL_REPLIES} תשובות</b>מתנה, בלי כרטיס אשראי</li><li><b>לבד, בקצב שלכם</b>נכנסים, ממלאים ומנסים</li></ul></section>
<section class="w price"><div><h2 class="sum">${PRICE_ILS} ₪ <small>לחודש</small></h2><p class="tax">מחיר סופי. לא מוסיפים עליו מע״מ.</p></div>
<div><ul><li>4 ימי ניסיון בחינם, עד ${TRIAL_REPLIES} תשובות</li><li>עד ${MONTH_REPLIES.toLocaleString("he-IL")} תשובות בחודש</li><li>נגמרו התשובות? אין חיוב נוסף</li><li>ביטול בכל רגע</li></ul>${CTA}${planPays()}</div></section>
<section class="leave"><div class="w"><h2>רוצים להפסיק? מבטלים לבד.</h2><p>לוחצים על ביטול באזור האישי, וסמי מפסיק לענות מיד. על הימים המלאים שנשארו תקבלו החזר.</p></div></section>
<section class="safe"><div class="w"><h2>הפרטיות של הלקוחות שלכם</h2><ul>
<li><b>48 שעות</b>זה הזמן שהשיחות נשמרות אצלנו. אחר כך הן נשארות רק בוואטסאפ שלכם.</li>
<li><b>מי מעבד</b>כדי לנסח תשובה, ההודעה נשלחת לספק בינה מלאכותית: Anthropic, ולעיתים OpenAI.</li>
<li><b>מה באחריותכם</b>ליידע את הלקוחות שעונה להם בוט. במרפאה, עדיף לא לבקש מידע רפואי בצ׳אט.</li>
<li><b>יוצאים מתי שרוצים</b>מנתקים ב״מכשירים מקושרים״, ומבקשים מחיקה במייל.</li></ul><a href="/privacy">תנאים ופרטיות</a></div></section>
<section class="w faq"><h2>שאלות נפוצות</h2>
${FAQ.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</section>
<section class="end"><div class="w"><h2>תנו לסמי 4 ימים.</h2><p class="lead" style="margin-inline:auto">אחרי זה, אתם לא תוכלו בלעדיי.</p>${CTA}<a class="ask" href="https://wa.me/972542306016?text=${encodeURIComponent("היי, יש לי שאלה על סמי")}" target="_blank" rel="noopener">יש לכם שאלה? כתבו לנו בוואטסאפ</a><p class="ask">תמיכה במייל: <a href="mailto:segevmkg@gmail.com">segevmkg@gmail.com</a></p></div></section>
</main>
<div class="stick" id="stick" hidden>${BTN}</div>
<script nonce="${nonce}">
if(location.hash.startsWith("#/"))location.replace("/login"+location.hash); // קישור לאזור הניהול כשעוד לא נכנסו
${EXPLAIN_JS}
${PAY_JS}
(()=>{const smi=document.getElementById("smi"),say=document.getElementById("smisay"),SAY=["אני עונה גם כשאתם עסוקים.","הלקוחות מקבלים ממני קישור לקביעת תור.","כשצריך אתכם, תקבלו ממני הודעה.","אתם לא תוכלו בלעדיי."];let n=0;
smi.onclick=()=>{say.textContent=SAY[n++%SAY.length];smi.classList.remove("hop");void smi.offsetWidth;smi.classList.add("hop");};})();
// מאיפה הגיעו: תגיות הקמפיין עוברות מהדף להרשמה
(()=>{const q=new URLSearchParams(location.search),u=[...q].filter(([k])=>k.startsWith("utm_"));if(u.length)document.querySelectorAll('a[href^="/join"]').forEach(a=>{const h=new URL(a.href);u.forEach(([k,v])=>h.searchParams.set(k,v));a.href=h.pathname+h.search;});
const s=document.getElementById("stick"),seen=new Set(),io=new IntersectionObserver(es=>{es.forEach(e=>e.isIntersecting?seen.add(e.target):seen.delete(e.target));s.hidden=seen.size>0;});document.querySelectorAll("main .cta").forEach(c=>io.observe(c));})();
</script>`);
}

export function privacy({ nonce }) {
  return shell("SMI · פרטיות", nonce, `<main class="w text"><h1>פרטיות</h1>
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
