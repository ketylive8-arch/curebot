// ============================================================
//  הממשק — מינימליסטי בסגנון אפל: לבן, זהב, הרבה אוויר, פעולה אחת בכל מסך.
//  נגישות: עברית RTL, תוויות לכל שדה, מתגים עם role="switch", פוקוס בולט,
//  הודעות מצב ב-aria-live, ניגודיות AA, כבוד ל-"הפחתת תנועה".
// ============================================================
import { KNOW } from "./landing.js";
import { SINGLE_PLAN, TRIAL_DAYS, PRICE_ILS, TEST_PRICE } from "./billing.js";
import { HOWTO, LOGO as SMI_LOGO, LOGO_CSS, SHARE, POP_CSS, POP_HTML, POP_JS, FACE_JS, FACE_CSS } from "./smi.js";
import { PAY_CSS, PAY_JS, LOGO, planPays } from "./pay.js";
import { CURETY } from "./curety.js";
import { AVATARS, SUGGEST_CLIENT } from "./avatars.js";

const SUGGEST_SRC = SUGGEST_CLIENT;
const SUB_CSS = `.facts{margin:16px 0 0;display:grid;gap:0}.facts div{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 18px;padding:12px 0;border-bottom:1px solid var(--hair)}.facts dt{color:var(--muted)}.facts dd{margin:0;font-weight:500}
.sub-h{font-size:20px;margin:28px 0 10px}.hist{list-style:none;margin:0;padding:0}.hist li{display:grid;grid-template-columns:7.2em 1fr auto;gap:4px 14px;align-items:center;padding:12px 0;border-bottom:1px solid var(--hair)}.hist .inv{grid-column:2/-1;font-size:15px}.hist time{color:var(--muted);font-size:15px}
.tip{display:flex;align-items:center;gap:14px;margin:0 0 16px;padding:14px 16px;border-radius:20px;background:#E9F6FB}.tip img{flex:0 0 64px;width:64px;height:64px}.tip p{margin:0;line-height:1.45}.tip .btn{margin-top:8px}
.donebox{display:flex;align-items:center;gap:18px}.donebox img{width:96px;height:auto}
@media(max-width:520px){.hist li{grid-template-columns:1fr auto}.hist time{grid-column:1/-1}.hist .inv{grid-column:1/-1}}`;
export function page({ nonce, tenantHint = "", mode = "" }) {
  return `<!doctype html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#F1EADF">
<link rel="manifest" href="/app.webmanifest"><link rel="icon" href="/media/favicon.png"><link rel="apple-touch-icon" href="/media/icon-192.png"><meta name="apple-mobile-web-app-title" content="סמי"><meta name="apple-mobile-web-app-capable" content="yes">
<title>סמי, הבוט לעסקים | עונה ללקוחות שלכם בוואטסאפ</title>${SHARE}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Google+Sans:wght@400;500;700&family=Heebo:wght@400;500;700&display=swap" rel="stylesheet">
<style>
/* ── שפה עיצובית: קווים נקיים בהשראת אפל, במותג CURE MINDSET ──
   רקע אפור-בהיר, כרטיסים לבנים בלי מסגרות, קווי הפרדה דקים, פונט מערכת (SF באפל, Heebo בשאר),
   הדגשה אחת בלבד — הזהב של המותג. */
:root{
  --bg:#F5F5F7; --card:#FFFFFF; --fill:#F2F2F4; --fill-2:#E8E8ED;
  --ink:#1D1D1F; --ink-2:#424245; --muted:#6E6E73; --hair:rgba(0,0,0,.09);
  --gold:#B8893E; --gold-ink:#7D5B22; --gold-soft:#F6EFE2;
  --green:#1E7B34; --green-soft:#E7F4EA; --red:#C4161C; --red-soft:#FCEBEB;
  --r:18px; --r-sm:12px;
  --font:-apple-system,BlinkMacSystemFont,"SF Pro Text","SF Hebrew","Heebo",system-ui,sans-serif;
  --font-d:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Hebrew","Heebo",system-ui,sans-serif;
}
*{box-sizing:border-box}
[hidden]{display:none!important}
html{-webkit-text-size-adjust:100%;background:var(--bg)}
body{margin:0;background:var(--bg);color:var(--ink);font:400 17px/1.47 var(--font);letter-spacing:-.01em;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
a{color:var(--gold-ink)}
.skip{position:absolute;inset-inline-start:-999px;top:8px;background:var(--ink);color:#fff;padding:10px 16px;border-radius:var(--r-sm);z-index:9}
.skip:focus{inset-inline-start:12px}
header{position:sticky;top:0;z-index:5;background:rgba(245,245,247,.8);backdrop-filter:saturate(180%) blur(20px);-webkit-backdrop-filter:saturate(180%) blur(20px);border-bottom:.5px solid var(--hair)}
.bar{max-width:760px;margin:0 auto;padding:10px 20px;min-height:52px;display:flex;align-items:center;justify-content:space-between;gap:12px}
.mark{font:600 12px/1.2 var(--font);letter-spacing:.28em;color:var(--gold-ink)}
.mark small{display:block;letter-spacing:0;font-weight:400;font-size:12px;color:var(--muted);margin-top:3px}
main{max-width:760px;margin:0 auto;padding:36px 20px 96px}
main:focus{outline:none}
h1{font:700 clamp(30px,5.2vw,40px)/1.1 var(--font-d);letter-spacing:-.025em;margin:0 0 10px}
h2{font:600 19px/1.3 var(--font-d);letter-spacing:-.015em;margin:0 0 14px}
p.lead{color:var(--muted);font-size:19px;line-height:1.42;margin:0 0 28px;max-width:52ch;border:0;padding:0}
.card{background:var(--card);border-radius:var(--r);padding:24px;box-shadow:0 1px 1px rgba(0,0,0,.02)}
.section{margin-top:20px}
.btn{appearance:none;border:0;border-radius:980px;min-height:44px;padding:0 20px;font:500 16px/1 var(--font);letter-spacing:-.01em;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;text-decoration:none;transition:background .2s,opacity .2s,transform .1s}
.btn:active{transform:scale(.97)}
.btn-primary{background:var(--ink);color:#fff}
.btn-primary:hover{background:#000}
.btn-gold{background:#8F6B2B;color:#fff} /* זהב כהה מעט — ניגודיות AA לטקסט לבן */
.btn-gold:hover{background:var(--gold-ink)}
.btn-ghost{background:rgba(0,0,0,.055);color:var(--ink)}
.btn-ghost:hover{background:rgba(0,0,0,.09)}
.btn-danger{background:var(--red-soft);color:var(--red)}
.btn-danger:hover{background:#F8DCDC}
.btn-link{background:none;color:var(--gold-ink);padding:0;min-height:44px;font-weight:400}
.btn-link:hover{text-decoration:underline}
.btn[disabled]{opacity:.45;cursor:default}
:focus-visible{outline:3px solid rgba(184,137,62,.55);outline-offset:2px;border-radius:var(--r-sm)}
label{display:block;font-size:15px;font-weight:500;margin:0 0 6px;color:var(--ink-2)}
.hint{display:block;color:var(--muted);font-size:13px;font-weight:400;margin-top:3px}
input:not([type=checkbox]):not([type=radio]),select{width:100%;min-height:48px;border:1px solid transparent;background:var(--fill);border-radius:var(--r-sm);padding:0 14px;font:inherit;color:var(--ink);transition:background .15s,border-color .15s,box-shadow .15s}
input::placeholder,textarea::placeholder{color:#A1A1A6}
select,select:focus{appearance:none;-webkit-appearance:none;background-image:linear-gradient(45deg,transparent 50%,#86868B 50%),linear-gradient(135deg,#86868B 50%,transparent 50%);background-position:16px 50%,22px 50%;background-size:6px 6px;background-repeat:no-repeat}
input:focus,select:focus{border-color:var(--gold);background:#fff;outline:none;box-shadow:0 0 0 4px var(--gold-soft)}
.code-input{text-align:center;letter-spacing:.4em;font-size:24px!important;font-weight:500}
.field{margin-bottom:18px}
.row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.center{text-align:center}
.login{max-width:400px;margin:8vh auto 0}
.err{color:var(--red);min-height:22px;font-size:14px;margin-top:8px}
.pill{white-space:nowrap;display:inline-flex;align-items:center;gap:7px;font-size:13px;font-weight:500;padding:5px 12px;border-radius:980px;background:var(--fill);color:var(--muted)}
.pill i{width:7px;height:7px;border-radius:50%;background:currentColor;display:inline-block}
.pill.ok{background:var(--green-soft);color:var(--green)}
.pill.wait{background:var(--gold-soft);color:var(--gold-ink)}
.pill.bad{background:var(--red-soft);color:var(--red)}
/* רשימת חיבורים — כמו רשימה מקובצת ב-iOS: כרטיס אחד, שורות עם קו דק */
.list{display:grid;gap:0;background:var(--card);border-radius:var(--r);overflow:hidden}
.list > .card{border-radius:0}
.conn{width:100%;text-align:start;background:var(--card);border:0;border-top:.5px solid var(--hair);padding:18px 20px;display:flex;align-items:center;justify-content:space-between;gap:16px;cursor:pointer;font:inherit;color:inherit;transition:background .15s}
.conn:first-child{border-top:0}
.conn:hover{background:#FAFAFB}
.conn b{display:block;font-weight:600;font-size:17px}
.conn span.sub{color:var(--muted);font-size:14px}
.conn::after{content:"‹";color:#C7C7CC;font-size:22px;line-height:1;margin-inline-start:4px}
.hero{display:grid;grid-template-columns:auto 1fr;gap:28px;align-items:center}
@media(max-width:640px){.hero{grid-template-columns:1fr;text-align:center}.hero .steps{text-align:start}}
.qr{width:248px;height:248px;border-radius:16px;background:#fff;display:block;margin:0 auto;box-shadow:0 0 0 1px var(--hair)}
.steps{margin:0;padding:0;list-style:none;counter-reset:s}
.steps li{counter-increment:s;display:flex;gap:12px;align-items:flex-start;padding:8px 0}
.steps li::before{content:counter(s);flex:none;width:26px;height:26px;border-radius:50%;background:var(--gold-soft);color:var(--gold-ink);font-weight:600;display:flex;align-items:center;justify-content:center;font-size:14px}
.big-ok{width:64px;height:64px;border-radius:50%;background:var(--green-soft);color:var(--green);display:flex;align-items:center;justify-content:center;font-size:30px;margin:0 auto}
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
@media(max-width:640px){.stats{grid-template-columns:repeat(2,1fr)}}
.stat{background:var(--card);border-radius:var(--r);padding:16px 14px;text-align:center}
.stat b{display:block;font:600 30px/1.1 var(--font-d);letter-spacing:-.03em}
.stat span{color:var(--muted);font-size:13px}
.setting{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:14px 0;border-top:.5px solid var(--hair)}
.setting:first-of-type{border-top:0;padding-top:0}
.setting .t{font-weight:500}
/* מתג בסגנון iOS: כבוי אפור, דלוק בזהב המותג */
.switch{flex:none;width:51px;height:31px;border-radius:980px;border:0;background:#E9E9EA;position:relative;cursor:pointer;transition:background .25s}
.switch::after{content:"";position:absolute;top:2px;inset-inline-start:2px;width:27px;height:27px;border-radius:50%;background:#fff;box-shadow:0 3px 8px rgba(0,0,0,.15),0 1px 1px rgba(0,0,0,.16);transition:inset-inline-start .25s}
.switch[aria-checked=true]{background:var(--gold)}
.switch[aria-checked=true]::after{inset-inline-start:22px}
.secret{background:var(--gold-soft);border-radius:var(--r-sm);padding:18px;margin-top:14px}
.secret code{display:block;font:500 14px/1.5 ui-monospace,SFMono-Regular,monospace;word-break:break-all;direction:ltr;text-align:left;background:#fff;border-radius:10px;padding:10px 12px;margin:6px 0 10px}
.secret .codebig{font-size:clamp(22px,7.5vw,30px);letter-spacing:.18em;text-align:center;white-space:nowrap;overflow-x:auto}
.flag{padding:12px 0;border-top:.5px solid var(--hair);font-size:15px}
.flag:first-child{border-top:0;padding-top:0}
.muted{color:var(--muted)}
.back{display:inline-flex;margin-bottom:10px}
textarea{width:100%;border:1px solid transparent;background:var(--fill);border-radius:var(--r-sm);padding:12px 14px;font:inherit;color:var(--ink);resize:vertical}
textarea:focus{border-color:var(--gold);background:#fff;outline:none;box-shadow:0 0 0 4px var(--gold-soft)}
.check,.opt{display:flex;gap:12px;align-items:flex-start;font-weight:400;cursor:pointer;margin:0 0 16px}
.check input,.opt input{width:20px;height:20px;margin-top:3px;accent-color:var(--gold);flex:none}
.kind{border:0;padding:0;margin:0 0 8px}
.opt{background:var(--fill);border:1.5px solid transparent;border-radius:14px;padding:14px 16px;margin-bottom:8px;transition:background .15s,border-color .15s}
.opt:has(input:checked){border-color:var(--gold);background:var(--gold-soft)}
.opt:has(input:checked) .hint{color:#5f5f64}
#genMsg,.gen .muted{color:#5f5f64} /* טקסט משני על רקע זהב בהיר — ניגודיות AA */
.plans{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;border:0;padding:0;margin:0 0 18px}
.plans legend{font-size:15px;font-weight:500;color:var(--ink-2);margin-bottom:8px;padding:0}
.plan{display:block;position:relative;background:var(--fill);border:1.5px solid transparent;border-radius:14px;padding:16px;cursor:pointer;margin:0;transition:background .15s,border-color .15s}
.plan input{position:absolute;inset-inline-end:14px;top:16px;width:20px;height:20px;accent-color:var(--gold);margin:0}
.plan:has(input:checked){border-color:var(--gold);background:var(--gold-soft)}
.plan:has(input:focus-visible){outline:2px solid var(--gold-ink);outline-offset:2px}
.plan b{display:block;font-size:17px;font-weight:600;color:var(--ink)}
.plan .price{display:block;font-size:24px;font-weight:600;color:var(--ink);margin:4px 0 2px}
.plan .price small{font-size:13px;font-weight:400;color:#5f5f64}
.plan ul{margin:8px 0 0;padding-inline-start:18px;font-size:14px;font-weight:400;color:var(--ink-2)}
.plan li{margin:2px 0}
.trial{grid-column:1/-1;background:var(--green-soft);color:var(--green);border-radius:var(--r-sm);padding:10px 14px;font-size:14px;font-weight:500}
.faq{display:grid;gap:8px;padding:14px;background:var(--fill);border-radius:14px;margin-bottom:8px}
.genbox{background:var(--gold-soft);border-radius:14px;padding:16px;margin:0 0 14px}
textarea.todo{border-color:var(--gold);background:#FFFBF2}
.faq .btn-link{justify-self:start;min-height:32px;color:var(--red)}
.seclist{list-style:none;margin:0 0 24px;padding:0}.seclist li{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 0;border-bottom:.5px solid var(--hair)}
.tester{margin-top:24px;padding-top:20px;border-top:.5px solid var(--hair)}
.tlog{display:flex;flex-direction:column;gap:6px;max-height:340px;overflow-y:auto;margin-bottom:12px;padding:4px 0}
.tlog:empty{display:none}
/* בועות בסגנון הודעות: שלי בזהב, הבוט באפור */
.bub{max-width:80%;padding:9px 14px;border-radius:20px;white-space:pre-wrap;font-size:16px;line-height:1.4}
.bub.me{align-self:flex-start;background:var(--gold);color:#fff;border-end-start-radius:6px}
.bub.bot{align-self:flex-end;background:#E9E9EB;color:var(--ink);border-end-end-radius:6px}
.bub small{display:block;margin-top:6px;color:var(--gold-ink);font-size:12px}
.lead{padding:12px 0;border-top:.5px solid var(--hair)}
.lead:first-child{border-top:0;padding-top:0}
.lead-top{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:2px}
.lead-text{margin-top:4px;font-size:15px;color:var(--ink-2)}
/* בורר מקטעים (Segmented control) */
.tabs{display:flex;gap:2px;background:#EEEEF0;border-radius:10px;padding:2px;margin:0 0 20px}
.tabs button{flex:1;border:0;background:transparent;border-radius:8px;min-height:36px;font:500 14px/1 var(--font);color:var(--ink-2);cursor:pointer;padding:0 10px;transition:background .2s}
.tabs button[aria-selected=true]{background:#fff;color:var(--ink);box-shadow:0 3px 8px rgba(0,0,0,.12),0 3px 1px rgba(0,0,0,.04)}
.spin{width:26px;height:26px;border-radius:50%;border:2.5px solid var(--fill-2);border-top-color:var(--gold);animation:sp .9s linear infinite;margin:0 auto}
@keyframes sp{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
input#avfile{width:1px;min-height:0;padding:0;border:0}

/* ══ עיצוב 2: "מרכזיה" — כל מספר הוא קו, ורואים מיד אם הוא דולק ══ */
:root{
  --bg:#F3F9FC; --card:#FFFFFF; --fill:#F1F8FB; --fill-2:#DDEFF6;
  --ink:#142B38; --ink-2:#2C4756; --muted:#516976; --hair:#D3E6EE;
  --brand:#17708F; --brand-2:#105A74; --brand-soft:#E2F4FA; --bar:#174A62;
  --gold:#17708F; --gold-ink:#105A74; --gold-soft:#E2F4FA;
  --amber:#8A5A00; --amber-soft:#FCF0D6;
  --r:14px; --r-sm:10px;
  --font:"Assistant","Heebo",system-ui,sans-serif;
  --font-d:"Rubik","Heebo",system-ui,sans-serif;
}
body{letter-spacing:0;font-size:17px}
header{background:var(--bar);border:0;border-bottom:4px solid #D4A73C;backdrop-filter:none;-webkit-backdrop-filter:none;color:#fff}
.bar{max-width:1080px;min-height:60px}
.mark{letter-spacing:.04em;color:#fff;font:600 16px/1.2 var(--font-d)}
.mark small{color:#F1D48A;font:500 13px/1.3 var(--font)}
header .btn-ghost{background:rgba(255,255,255,.12);color:#fff}
header .btn-ghost:hover{background:rgba(255,255,255,.2)}
main{max-width:1080px;padding-top:28px}
h1{font-weight:600;font-size:clamp(26px,4vw,34px);letter-spacing:0}
h2{font-weight:600;font-size:18px;letter-spacing:0}
p.lead{font-size:17px}
.card{box-shadow:none;border:1px solid var(--hair)}
.btn{border-radius:10px;font-weight:600;letter-spacing:0}
.btn-primary,.btn-gold{background:var(--brand);color:#fff}
.btn-primary:hover,.btn-gold:hover{background:var(--brand-2)}
.btn-ghost{background:var(--card);border:1px solid var(--hair)}
.btn-ghost:hover{background:var(--fill)}
:focus-visible{outline:3px solid #C99A2E}
input:not([type=checkbox]):not([type=radio]),select,textarea{background:#fff;border:1px solid #C2DCE7}
input:focus,select:focus,textarea:focus{border-color:var(--brand);box-shadow:0 0 0 3px var(--brand-soft)}
.pill.wait{background:var(--amber-soft);color:var(--amber)}
.bub.me{background:var(--brand)}
/* מסך ראשי */
.top{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap;margin-bottom:20px}
.top h1,.top p{margin:0}
.summary{display:flex;background:var(--card);border:1px solid var(--hair);border-radius:var(--r);margin-bottom:16px}
.summary div{flex:1;padding:14px 18px;border-inline-start:1px solid var(--hair)}
.summary div:first-child{border-inline-start:0}
.summary b{display:block;font:600 28px/1.15 var(--font-d)}
.summary span{color:var(--muted);font-size:14px}
.list{background:none;border-radius:0;gap:10px;overflow:visible}
.list > .card{border-radius:var(--r)}
.conn{border:1px solid var(--hair);border-radius:var(--r);border-inline-start:6px solid #B3CFDB;display:grid;grid-template-columns:1fr 210px 16px;padding:16px 20px}
.conn:first-child{border-top:1px solid var(--hair)}
.conn:hover{background:var(--fill)}
.conn .pill{justify-self:start}
.conn.ok{border-inline-start-color:#1E9E57}
.conn.wait{border-inline-start-color:#D49A1E}
.conn.bad{border-inline-start-color:#C4161C}
@media(max-width:640px){.conn{grid-template-columns:1fr 16px;gap:8px}.conn .pill{grid-column:1;grid-row:2}.summary div{padding:12px}}
/* מסך חיבור: ניווט צד במקום גלילה אינסופית */
.shell{display:grid;grid-template-columns:200px minmax(0,1fr);gap:24px;align-items:start;margin-top:20px}
.side{display:flex;flex-direction:column;gap:4px;position:sticky;top:76px}
.side button{border:0;background:transparent;text-align:start;min-height:46px;padding:0 14px;border-radius:10px;font:600 16px/1.2 var(--font);color:var(--ink-2);cursor:pointer}
.side button:hover{background:var(--fill-2)}
.side button[aria-selected=true]{background:var(--bar);color:#fff}
.view > .card:first-child,.view > .section:first-child{margin-top:0}
.conn-head{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.conn-head h1{margin:0}
@media(max-width:760px){
  .shell{grid-template-columns:minmax(0,1fr);gap:14px}
  .side{display:grid;grid-template-columns:1fr 1fr;gap:6px;position:static}
  .side button{text-align:center;background:var(--card);border:1px solid var(--hair);font-size:15px}
}
.tester{background:var(--fill);border:0;border-radius:var(--r);padding:16px}
.tlog:empty{display:none}
/* הרשמה בשלבים */
select{appearance:none;-webkit-appearance:none;background:#fff linear-gradient(45deg,transparent 50%,#1B6F8E 50%) 16px 50%/7px 7px no-repeat;background-image:linear-gradient(45deg,transparent 50%,#1B6F8E 50%),linear-gradient(-45deg,transparent 50%,#1B6F8E 50%)!important;background-position:16px 50%,23px 50%!important;background-size:7px 7px!important;background-repeat:no-repeat!important;padding-left:40px}
.summary.four b{font-size:26px}
.board,.biz-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:16px;align-items:start}
.board{margin-top:24px}
.biz{background:var(--card);border:1px solid var(--hair);border-radius:var(--r);padding:18px;display:grid;gap:12px}
.cmark{display:none;font-size:24px;letter-spacing:.02em}[data-area=clinic] .cmark{display:block}[data-area=clinic] .mark .lg,[data-area=clinic] .help,[data-area=clinic] #howto{display:none}
.doors{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:20px;max-width:820px;margin:28px auto}
.card.door{display:flex;align-items:center;gap:18px;text-decoration:none;color:var(--ink);box-shadow:0 0 0 1.5px #D9B45B,0 7px 0 #D3C6B1,0 20px 26px -12px rgba(38,66,84,.3)}.card.door:active{transform:translateY(5px);box-shadow:0 0 0 1.5px #D9B45B,0 2px 0 #D3C6B1}
.door img{width:104px;height:104px;border-radius:50%;object-fit:cover;flex:none}.door b{display:block;font-size:24px;line-height:1.25}.door b+span{color:var(--muted);font-size:16px}
.biz-top{display:flex;gap:14px;align-items:center}.biz-top b{display:block;font-size:18px}.biz-top span.muted{font-size:14px}
.pic{flex:0 0 72px;height:72px;border-radius:50%;background:#E6F6FB center 20%/cover no-repeat}
.biz .nums{margin:0}.biz .btn{flex:1}
.todo{margin-bottom:20px}.todo ul{list-style:none;margin:0;padding:0;display:grid;gap:12px}.todo li{display:flex;justify-content:space-between;align-items:center;gap:12px}
@media(max-width:620px){.summary.four{flex-wrap:wrap}.summary.four div{flex:1 0 50%;box-sizing:border-box;border-inline-start:0}}
#where{font-size:15px;font-weight:600}
.prog{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:8px;margin:0 0 20px;padding:0;list-style:none}
.prog li{border-top:4px solid var(--fill-2);padding-top:6px;font-size:14px;font-weight:600;color:var(--muted)}
.prog li.on{border-color:var(--brand);color:var(--ink)}
.stepnav{display:flex;gap:10px;margin-top:8px}
.stepnav .btn{flex:1}
/* קיורטי */
.curety{display:flex;align-items:center;gap:14px;margin:16px 0 18px}
.curety .face{flex:0 0 92px;height:92px;border-radius:50%;background:#E6F6FB center 20%/cover no-repeat;border:3px solid #D4A73C;box-shadow:0 0 0 6px #CDEBF5;animation:curety 5s ease-in-out infinite}
.curety p{margin:0;background:#E6F6FB;border:1px solid #BFE3EF;border-radius:20px;border-start-start-radius:6px;padding:12px 16px;line-height:1.45}
.curety b{display:block;color:#8A6512}
@keyframes curety{50%{transform:translateY(-4px) scale(1.025)}}
@media(prefers-reduced-motion:reduce){.curety .face{animation:none}}
.avs{display:flex;flex-wrap:wrap;gap:12px;margin:8px 0}
.av{border:2px solid transparent;background:none;border-radius:14px;padding:6px;cursor:pointer;text-align:center;font:inherit;font-size:13px;color:inherit;width:92px}
.av span{display:block;width:64px;height:64px;margin:0 auto 4px;border-radius:50%;background:center 20%/cover no-repeat}
.av[aria-pressed="true"]{border-color:#D4A73C;background:#E6F6FB}
/* כפתורים בתלת מימד: שפה תחתונה כהה, ובלחיצה הכפתור שוקע */
.btn:not(.btn-link){--edge:#9CC3D3;border:0;border-radius:14px;min-height:48px;margin-bottom:5px;box-shadow:0 5px 0 var(--edge),0 9px 14px rgba(15,42,58,.14);transition:transform .1s,box-shadow .1s}
.btn:not(.btn-link):active{transform:translateY(4px);box-shadow:0 1px 0 var(--edge)}
.btn-primary:not(.btn-link),.btn-gold:not(.btn-link){--edge:#0D4A61;background:linear-gradient(#2283A5,#17708F)}
.btn-primary:not(.btn-link):hover,.btn-gold:not(.btn-link):hover{background:linear-gradient(#1C7695,#125F7B)}
.btn-ghost:not(.btn-link){background:linear-gradient(#fff,#EAF4F9)}
.btn-ghost:not(.btn-link):hover{background:linear-gradient(#fff,#DCEDF5)}
.btn-danger:not(.btn-link){--edge:#DDA3A3}
header .btn-ghost:not(.btn-link){--edge:#0C2E40;background:linear-gradient(#3B738D,#2A5F78);color:#fff}
header .btn-ghost:not(.btn-link):hover{background:linear-gradient(#447F9B,#2F6883)}
.side button{background:linear-gradient(#fff,#EAF4F9);border:0;box-shadow:0 4px 0 #B5D3DF;margin-bottom:5px;transition:transform .1s,box-shadow .1s}
.side button:active{transform:translateY(3px);box-shadow:0 1px 0 #B5D3DF}
.side button[aria-selected=true]{background:linear-gradient(#23658A,#174A62);box-shadow:0 4px 0 #0A2A3A}
${PAY_CSS}
.curety .face.live{flex-basis:160px;height:160px;filter:drop-shadow(0 14px 14px rgba(38,66,84,.22))}
.curety:has(.live) p{font-size:19px}
@media(max-width:520px){.curety .face.live{flex-basis:128px;height:128px}}

/* ══ עיצוב 3: אותו עיצוב בהיר כמו בדף הנחיתה ══ */
:root{
  --bg:#F1EADF; --card:#FFFFFF; --fill:#F1EADF; --fill-2:#E7DDCD;
  --ink:#1D2F3A; --ink-2:#34495A; --muted:#5A6B76; --hair:#DFD5C5;
  --frame:#D9B45B; --brand:#1B6C7C; --brand-2:#17606F; --brand-soft:#E4F6FA; --bar:#F1EADF;
  --gold:#1B6C7C; --gold-ink:#17606F; --gold-soft:#E4F6FA;
  --r:24px; --r-sm:14px;
  --font:"Google Sans","Heebo",Arial,sans-serif; --font-d:"Google Sans","Heebo",Arial,sans-serif;
}
header{border-bottom:0;color:var(--ink)}
.mark{color:var(--ink);font-weight:700;font-size:18px;letter-spacing:-.01em}
.mark small{color:var(--muted);font-weight:400}
h1{font-weight:700;font-size:clamp(32px,5vw,46px);letter-spacing:-.035em;line-height:1.08}
h2{font-weight:700;font-size:22px;letter-spacing:-.02em}
.summary b,.stat b{font-weight:700;letter-spacing:-.03em}
.card,.biz,.summary,.conn,.stat{border-color:transparent;box-shadow:0 0 0 1.5px var(--frame)}
.conn.ok{border-inline-start-color:#1E9E57}.conn.wait{border-inline-start-color:#D49A1E}.conn.bad{border-inline-start-color:#C4161C}
input:not([type=checkbox]):not([type=radio]),select,textarea{border-color:#B8893E}
:focus-visible{outline:3px solid #1F7688;outline-offset:3px}
.btn:not(.btn-link){--edge:#D8CCB9;border-radius:999px;font-weight:500;padding-inline:24px;box-shadow:0 0 0 1.5px var(--frame),0 5px 0 var(--edge),0 14px 18px -8px rgba(38,66,84,.28)}
.btn:not(.btn-link):active{box-shadow:0 1px 0 var(--edge)}
.btn-primary:not(.btn-link),.btn-gold:not(.btn-link){--edge:#74B9CB;color:#1D2F3A;background:linear-gradient(#D3F1F8,#A3DBEA);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 5px 0 var(--edge),0 16px 22px -8px rgba(38,66,84,.4)}
.btn-primary:not(.btn-link):hover,.btn-gold:not(.btn-link):hover{background:linear-gradient(#C4EBF4,#92D1E2)}
.btn-ghost:not(.btn-link),header .btn-ghost:not(.btn-link){--edge:#D8CCB9;background:linear-gradient(#fff,#F8F4ED);color:var(--ink)}
.btn-ghost:not(.btn-link):hover,header .btn-ghost:not(.btn-link):hover{background:linear-gradient(#fff,#F1E9DC)}
.btn-danger:not(.btn-link){--edge:#DDA3A3}
.side button{border-radius:999px;font-weight:500;background:linear-gradient(#fff,#F8F4ED);box-shadow:0 0 0 1.5px var(--frame),0 4px 0 #D8CCB9}
.side button[aria-selected=true]{background:#D3EDF7;color:var(--ink);transform:translateY(3px);box-shadow:0 0 0 1.5px var(--frame),0 1px 0 #A9D3E4}
.curety .face{border:0;box-shadow:0 5px 0 #C3D6DF,0 16px 22px -8px rgba(38,66,84,.35)}
.curety p{background:#fff;border:0;border-radius:24px;border-start-start-radius:6px;padding:14px 20px}
.curety b{color:var(--ink)}
.bub.me{background:#CDEEF6;color:var(--ink)}
.av[aria-pressed="true"]{border-color:var(--brand);background:var(--brand-soft)}
.mark{display:flex;align-items:center;gap:12px;font-size:22px}${LOGO_CSS}${POP_CSS}${FACE_CSS}${SUB_CSS}.mark .lg{height:58px}
.talk{margin-top:8px}.talk summary{cursor:pointer;font-weight:600;color:var(--gold-ink);padding:10px 0;min-height:44px}.talk>div{width:fit-content;max-width:86%;padding:9px 14px;border-radius:18px;margin:0 0 8px;background:var(--fill);overflow-wrap:anywhere;white-space:pre-wrap}.talk>.a{background:var(--brand-soft);margin-inline-start:auto}
/* הרשמה וכניסה: סמי חיה מתוך הסרטון, ומלווה כל שלב */
#howto summary{cursor:pointer;font-size:18px;min-height:44px;display:list-item;align-content:center}.film{width:min(100%,320px);margin:18px auto 0;border-radius:24px;overflow:hidden}.film video{display:block;width:100%;aspect-ratio:9/16}
.join{max-width:560px;margin:0 auto}.join h1{margin-top:8px}.join.two .meet{margin-top:34px}
.join{margin-top:0!important}.join .lead{margin-block:6px 16px;font-size:17px}.join h1{font-size:clamp(30px,4vw,40px)}.join .guide{margin-bottom:12px}.join .guide img{width:60px;height:60px;flex-basis:60px}.join .guide p{padding:9px 16px}.join .prog{margin-bottom:8px}.join #jleft{margin-bottom:12px!important}.join .card{margin-top:0;padding-top:18px}
.warn{margin:0 0 16px;padding:10px 16px;border-radius:16px;box-shadow:0 0 0 1.5px var(--frame);font-size:16px}.warn summary{cursor:pointer;min-height:24px}.warn p{margin:10px 0 0}
.meet{position:relative;height:310px;border-radius:32px;overflow:hidden;background:#D3EDF7;box-shadow:0 0 0 6px #fff,0 0 0 7.5px var(--frame),0 14px 0 #C3D6DF,0 36px 44px -16px rgba(38,66,84,.35)}
.meet video{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 8%}
.meet.full{height:auto}.meet.full video{height:auto;aspect-ratio:9/16;object-position:center}.meet.full .btn{display:none}
.meet .btn{position:absolute;inset-inline-start:16px;bottom:12px}
.wait1{display:grid;justify-items:center;gap:16px;padding:64px 0;font-weight:500}.help{display:flex;align-items:center;justify-content:center;gap:12px;margin:24px 16px;font-size:16px}
.guide{display:flex;align-items:center;gap:14px;margin:0 0 20px}
.guide img{flex:0 0 88px;width:88px;height:88px}
/* סמי מגיעה כבר גזורה עם העיגול שלה, אז בלי מסגרת ובלי חיתוך */
[style*="sami-3d"]{border:0!important;border-radius:0!important;box-shadow:none!important;background-color:transparent!important;background-position:center!important;background-size:contain!important}
.guide p{margin:0;background:var(--brand-soft);border-radius:22px;border-start-start-radius:6px;padding:12px 18px;font-weight:500}
.login:not(.join){margin-top:28px}.login .guide{justify-content:center}.login:not(.join)>.guide p{background:#fff}
@media(min-width:900px){.join.two{max-width:1000px;display:grid;grid-template-columns:320px 1fr;gap:20px 56px;align-items:start}.join.two .meet{height:auto;margin-top:0;grid-area:1/1/9;position:sticky;top:96px}.join.two .meet video{aspect-ratio:9/16;height:auto}.join.two>:not(.meet){grid-column:2}.join h1{margin-top:0}}
/* מובייל: לשוניות בשורות שלמות, כותרת שלא נשברת */
@media(max-width:620px){.side{display:flex!important;flex-flow:row wrap;gap:10px}.side button{flex:1 1 28%;min-height:52px;padding-inline:8px;font-size:15px;white-space:normal}header .bar{gap:8px;padding-inline:14px}.mark{gap:8px}.pays{gap:8px}.pays .pay{flex:1 1 0;min-width:0;padding:0 8px}#where{display:none}}
</style>
</head>
<body>
<a class="skip" href="#main">דילוג לתוכן</a>
<header><div class="bar">
  <div class="mark">${SMI_LOGO}<b class="cmark">CURE MINDSET</b><div><small id="where">בוטים לוואטסאפ לעסקים</small></div></div>
  <button class="btn btn-ghost" id="logout" hidden>יציאה</button>
</div></header>
<main id="main" tabindex="-1"><div class="wait1" role="status"><img src="/media/face-focus.webp" alt="" width="120" height="120">סמי בודק, עוד רגע</div></main>
<p class="help"><img src="/media/face-listen.webp" alt="" width="48" height="48">תמיכה במייל: <a href="mailto:segevmkg@gmail.com">segevmkg@gmail.com</a></p>
<div class="sr" aria-live="polite" id="live"></div>
${POP_HTML}

<script nonce="${nonce}">${POP_JS}</script>
<script nonce="${nonce}">
(() => {
const TENANT_HINT = ${JSON.stringify(tenantHint)};
const MODE = ${JSON.stringify(mode === "join" ? "join" : "")};
const main = document.getElementById("main");
const live = document.getElementById("live");
const logoutBtn = document.getElementById("logout");
let me = null, timer = null;

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const say = (t) => { live.textContent = ""; setTimeout(() => live.textContent = t, 30); };
const phone = (d) => d ? "0" + String(d).replace(/^972/, "") : "";

async function api(path, opts = {}) {
  const method = opts.method || "GET";
  const write = method !== "GET";
  // כל פעולה שמשנה משהו נשלחת כ-JSON (הגנת CSRF בצד השרת).
  const r = await fetch(path, { method, headers: write ? { "Content-Type": "application/json" } : {}, body: write ? JSON.stringify(opts.body || {}) : undefined, credentials: "same-origin" });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.error || "משהו השתבש"), { status: r.status, data });
  return data;
}

const STATUS = {
  connected:    ["ok",   "מחובר ועונה"],
  paused:       ["bad",  "מחובר, אבל לא עונה"],
  wrong:        ["bad",  "חובר מספר לא נכון"],
  qr:           ["wait", "הוואטסאפ לא מחובר"],
  starting:     ["wait", "מתחבר…"],
  disconnected: ["bad",  "מנותק — מתחבר מחדש"],
  stopped:      ["bad",  "כבוי"]
};
const where = (t) => { document.body.dataset.area = t === "הקליניקה שלי" ? "clinic" : ""; document.getElementById("where").textContent = t; };
const pill = (s) => { const [c, t] = STATUS[s] || ["", s || "—"]; return '<span class="pill ' + c + '"><i aria-hidden="true"></i>' + t + "</span>"; };

function stop() { if (timer) { clearInterval(timer); timer = null; } }
function focusMain() { main.focus({ preventScroll: true }); window.scrollTo(0, 0); }

// ── כניסה ──
function renderLogin(msg = "", tel = "", hello = "טוב לראות אתכם שוב. ידעתי שאתם לא תוכלו בלעדיי.") {
  stop(); logoutBtn.hidden = true; where("בוטים לוואטסאפ לעסקים");
  main.innerHTML =
    '<div class="login center">' + guide(hello) +
      "<h1>כניסה</h1>" +
      '<p class="lead" id="lead" style="margin-inline:auto"></p>' +
      '<form id="lf" class="card" novalidate>' +
        '<div class="field" id="telBox"><label for="tel">מספר הוואטסאפ שלכם</label><input id="tel" type="tel" inputmode="tel" autocomplete="tel" placeholder="050-0000000" value="' + esc(tel) + '"></div>' +
        '<div class="field" id="codeBox"><label for="code" id="codeLbl">הקוד</label><input id="code" class="code-input" autocomplete="one-time-code"></div>' +
        '<button class="btn btn-primary" style="width:100%" type="submit"></button>' +
        '<div class="err" id="err" role="alert">' + esc(msg) + "</div>" +
        '<button class="btn btn-link" type="button" id="swap"></button>' +
        '<button class="btn btn-link" type="button" id="byMail" hidden>לשלוח את הקוד למייל</button>' +
      "</form>" +
      '<p class="muted" style="margin-top:20px">עוד לא נרשמתם? <a href="/join?plan=bot">להרשמה</a></p>' +
    "</div>";
  const el = (i) => document.getElementById(i), btn = el("lf").querySelector("[type=submit]"), code = el("code"), telIn = el("tel");
  let mode = "", via = "whatsapp", canMail = false, pending = ""; // tel: מבקשים קוד · sent: הקוד נשלח לוואטסאפ · own: קוד קבוע
  const go = (m) => {
    mode = m; el("telBox").hidden = m !== "tel"; el("codeBox").hidden = m === "tel";
    el("lead").textContent = { tel: "כותבים את המספר שאיתו נרשמתם, ונשלח אליו קוד כניסה בוואטסאפ.", sent: (via === "mail" ? "שלחנו קוד בן 6 ספרות למייל שנרשמתם איתו." : "שלחנו קוד בן 6 ספרות לוואטסאפ של " + telIn.value + ".") + " הוא תקף ל-10 דקות.", own: "כותבים את קוד הגישה שקיבלתם בהרשמה.", phone: "קוד הגישה נכון. עכשיו כותבים את הקוד בן 6 הספרות ששלחנו לוואטסאפ שלך.", pin: "הקוד מהוואטסאפ נכון. עכשיו כותבים את הקוד האישי שבחרת." }[m];
    el("codeLbl").textContent = m === "phone" ? "הקוד מהוואטסאפ" : m === "pin" ? "הקוד האישי" : "הקוד";
    btn.textContent = m === "tel" ? "שלחו לי קוד בוואטסאפ" : "כניסה";
    el("swap").textContent = m === "tel" ? "כבר יש לי קוד" : m === "sent" ? "לא הגיע? לשלוח שוב" : m === "phone" || m === "pin" ? "להתחיל מחדש" : "אין לי קוד, שלחו לי בוואטסאפ";
    code.type = m === "own" || m === "pin" ? "password" : "text"; code.inputMode = m === "sent" || m === "phone" ? "numeric" : ""; code.value = "";
    el("byMail").hidden = m !== "sent" || via === "mail" || !canMail;
    (m === "tel" ? telIn : code).focus();
  };
  const two = location.hash.match(/^#2=([a-f0-9]{48})$/); // קישור ישן של המנהלת: נשאר רק הקוד מהוואטסאפ
  if (two) { pending = two[1]; history.replaceState(null, "", "/login"); }
  go(two ? "phone" : TENANT_HINT && !tel ? "own" : "tel");
  el("swap").onclick = () => { el("err").textContent = ""; go(mode === "tel" ? "own" : "tel"); };
  const ask = async (by) => { const r = await api("/api/code", { method: "POST", body: { phone: telIn.value, via: by } }); via = r.via; canMail = !!r.mail; go("sent"); say(via === "mail" ? "הקוד נשלח למייל" : "הקוד נשלח לוואטסאפ"); };
  el("byMail").onclick = async () => { el("err").textContent = ""; el("byMail").disabled = true; try { await ask("mail"); } catch (er) { el("err").textContent = er.message; } finally { el("byMail").disabled = false; } };
  el("lf").onsubmit = async (e) => {
    e.preventDefault();
    btn.disabled = true; el("err").textContent = "";
    try {
      if (mode === "tel") await ask();
      else { const r = await api("/api/login", { method: "POST", body: pending && (mode === "phone" || mode === "pin") ? { code: code.value, pending } : mode === "sent" ? { code: code.value, phone: telIn.value } : { code: code.value, tenantId: TENANT_HINT } }); if (r.step) { pending = r.pending; go(r.step); return; } history.replaceState(null, "", "/" + location.hash); await boot(); }
    } catch (er) { el("err").textContent = er.message; (mode === "tel" ? telIn : code).select(); }
    finally { btn.disabled = false; }
  };
}

const GOALS = ["לקבוע תור או פגישה", "למכור או לקבל הזמנה", "לקבל פרטים של הלקוח ולהעביר אליי", "לענות על שאלות בלבד"];
const TONES = ["חם ואישי", "קצר וענייני", "רשמי ומקצועי"];
const pick = (i, list, cur) => '<select id="' + i + '">' + [...new Set([...list, ...(cur ? [cur] : [])])].map(x => '<option' + (x === cur ? " selected" : "") + ">" + esc(x) + "</option>").join("") + "</select>";
// ── הרשמה: קישור אחד לכל עסק ──
// כשיש מסלול אחד אין מה לבחור, ולכן אין שלב בחירה: שלושה שלבים, כמו שהדף מבטיח.
const STEP_NAMES = ["העסק", "מסלול", "מה אתם מציעים", "איך לענות"], ORDER = ${JSON.stringify(SINGLE_PLAN ? [0, 2, 3] : [0, 1, 2, 3])}, KNOW = ${JSON.stringify(KNOW)};
function renderJoin() {
  stop(); logoutBtn.hidden = true; document.body.dataset.pop = "off";
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches, forBot = PLAN_Q === "bot";
  main.innerHTML =
    '<div class="login join two">' +
      '<h1 class="center">' + (forBot ? "${TRIAL_DAYS} ימים חינם עם סמי" : "לקוחות חדשים לעסק שלך, כל יום") + "</h1>" +
      '<p class="lead center" style="margin-inline:auto">' + (forBot ? "ללא התחייבות. אחר כך ${PRICE_ILS} ₪ לחודש, רק אם תבחרו להמשיך." : 'בוחרים מסלול, מגדירים אילו לקוחות אתם מחפשים, ואחרי אישור המערכת מאתרת בשבילכם לידים כל יום. במסלולים המתקדמים גם הבוט עונה בוואטסאפ, 24 שעות ביממה.') + "</p>" +
      '<form id="jf" class="card" novalidate>' + guide("", "jsay", "listen") +
        '' + '<ol class="prog" id="prog">' + ORDER.map(n => "<li>" + STEP_NAMES[n] + "</li>").join("") + '</ol><p class="hint" id="jleft" style="margin:0 0 18px"></p>' +
        '<div data-step="0">' +
        '<details class="warn"><summary><b>חשוב לדעת:</b> החיבור אינו רשמי, ולכן וואטסאפ יכולה להגביל או לחסום מספר. <u>מה עושים אם זה קורה</u></summary><p>' + KNOW + "</p></details>" +
        '<div class="field"><label for="jb">שם העסק</label><input id="jb" type="text" autocomplete="organization" maxlength="60" required></div>' +
        '<div class="field"><label for="jn">השם שלך</label><input id="jn" type="text" autocomplete="name" maxlength="60" required></div>' +
        '<div class="field"><label for="jp">מספר הוואטסאפ של העסק<span class="hint">סמי יענה במספר הזה. לשם נשלח גם את קוד הכניסה ואת הודעת האישור.</span></label><input id="jp" type="tel" inputmode="tel" autocomplete="tel" placeholder="050-0000000" required></div>' +
        '<div class="field"><label for="je">מייל<span class="hint">אליו נפתח לכם את מערכת הלידים.</span></label><input id="je" type="email" autocomplete="email" maxlength="120" required></div>' +
        '<label class="check"><input type="checkbox" id="jt"> <span>קראתי ואני מאשר/ת את <a href="/terms" target="_blank" rel="noopener">תנאי השימוש</a> ואת <a href="/privacy" target="_blank" rel="noopener">מדיניות הפרטיות</a></span></label>' +
        "</div>" +
        '<div data-step="1">' +
        '<fieldset class="plans" id="plans"><legend>בחרו מסלול</legend><div class="muted">טוען מסלולים…</div></fieldset>' +
        "</div>" +
        '<div data-step="2">' +
        '<p class="hint" style="margin:0 0 14px">לא צריך לכתוב תשובות. ספרו על העסק, וסמי מנהל את השיחה בעצמו. אפשר לשנות הכול אחר כך באזור האישי.</p>' +
        '<div class="field"><label for="jy">התחום של העסק<span class="hint">למשל: משרד פרסום, קוסמטיקה, מספרה.</span></label><input id="jy" type="text" maxlength="80" required></div>' +
        '<div class="field"><label for="jv">המוצרים והשירותים שלכם<span class="hint">כל אחד בשורה, ועם מחיר אם יש.</span></label><textarea id="jv" rows="5" maxlength="4000" placeholder="טיפול פנים, שעה, 280 ₪&#10;ייעוץ ראשוני, חינם"></textarea></div>' +
        '<div class="field"><label for="ju">מי הלקוחות שלכם? (לא חובה)<span class="hint">למשל: בעלי עסקים קטנים, נשים בגיל 30 עד 50, הורים לילדים קטנים.</span></label><input id="ju" type="text" maxlength="300"></div>' +
        '<div class="field"><label for="ja">מה מיוחד בעסק? (לא חובה)<span class="hint">משפט או שניים, כמו שהייתם מספרים ללקוח חדש.</span></label><textarea id="ja" rows="3" maxlength="1500"></textarea></div>' +
        '<div class="field"><label for="js">מאיזה תחומים אתם רוצים לקוחות?<span class="hint">אפשר כמה, מופרדים בפסיק. למשל: אופנה, מסעדות, קוסמטיקה.</span></label><input id="js" type="text" maxlength="300" required></div>' +
        '<div class="field"><label for="jr">באיזה אזור? (לא חובה)<span class="hint">למשל: חיפה והקריות, מרכז, כל הארץ.</span></label><input id="jr" type="text" maxlength="120"></div>' +
        "</div>" +
        '<div data-step="3">' +
        '<div class="field"><label for="jg">מה המטרה של השיחה?</label>' + pick("jg", GOALS, GOALS[0]) + "</div>" +
        '<div class="field"><label for="jl">קישור לקביעת תור או להזמנה (לא חובה)<span class="hint">סמי ישלח אותו כשלקוח רוצה לקבוע או להזמין.</span></label><input id="jl" type="url" maxlength="300" dir="ltr"></div>' +
        '<div class="field"><label for="jo">באיזה סגנון לענות?</label>' + pick("jo", TONES, TONES[0]) + "</div>" +
        '<div class="field"><label for="jx">מה אסור לסמי להגיד? (לא חובה)<span class="hint">למשל: לא להבטיח הנחות, לא לתת מחיר לפני שיחה.</span></label><textarea id="jx" rows="2" maxlength="1200"></textarea></div>' +
        '<div class="field"><label for="jh">שעות פעילות (לא חובה)</label><input id="jh" type="text" maxlength="80" placeholder="א׳-ה׳ 9:00-18:00"></div>' +
        '<div class="sr" aria-hidden="true"><label for="jw">אתר</label><input id="jw" type="text" tabindex="-1" autocomplete="off"></div>' +
        "</div>" +
        '<div class="stepnav"><button class="btn btn-ghost" type="button" id="jback">חזרה</button><button class="btn btn-primary" type="button" id="jnext">המשך</button><button class="btn btn-primary" type="submit" id="jsend">הרשמה</button></div>' +
        '<div class="err" id="jerr" role="alert"></div>' +
      "</form>" +
      '<div class="meet" id="meet"><video id="mv" playsinline muted' + (calm ? "" : " autoplay") + ' poster="/media/poster.jpg" src="/media/smi.mp4" aria-label="סרטון: הכירו את סמי"></video><img class="vlogo" src="/media/wordmark.png" alt="" width="448" height="200"><button class="btn btn-primary" type="button" id="mplay">לשמוע את סמי</button></div>' +
      '<p class="muted center" style="margin-top:20px">כבר רשומים? <a href="/login">כניסה</a></p>' +
    "</div>";
  const f = document.getElementById("jf");
  let step = 0;
  const NEED = [["jb", "jn", "jp", "je"], [], ["jy", "jv", "js"], []];
  const botOnly = () => ORDER.length === 3 || (f.querySelector("input[name=plan]:checked") || {}).value === "bot";
  const leadUi = () => {
    const bot = botOnly();
    ["js", "jr"].forEach(i => document.getElementById(i).closest(".field").hidden = bot);
    NEED[2] = bot ? ["jy", "jv"] : ["jy", "jv", "js"];
  };
  const GUIDE = ["היי, אני סמי. ספרו לי מי אתם.", "שבעה ימים בחינם, ואתם לא תוכלו בלעדיי.", "מה אתם מציעים? מזה אני עונה ללקוחות.", "ואיך תרצו שאענה?"];
  const mv = document.getElementById("mv");
  mv.muted = true; if (!calm) mv.play().catch(() => {});
  document.getElementById("mplay").onclick = () => { document.getElementById("meet").classList.add("full"); mv.controls = true; mv.muted = false; mv.currentTime = 0; mv.play().catch(() => {}); mv.focus(); };
  const showStep = (n) => {
    step = n;
    const at = ORDER.indexOf(n), last = at === ORDER.length - 1;
    document.getElementById("jleft").textContent = "שלב " + (at + 1) + " מתוך " + ORDER.length + (at ? "" : ", בערך 3 דקות") + ". אחר כך: אישור עד 10 שעות וחיבור הוואטסאפ.";
    document.getElementById("jsay").textContent = GUIDE[n];
    if (n && matchMedia("(max-width:899px)").matches) { mv.pause(); ["#meet", "h1", ".lead"].forEach(s => main.querySelector(s).hidden = true); }
    f.querySelectorAll("[data-step]").forEach(d => d.hidden = +d.dataset.step !== n);
    document.querySelectorAll("#prog li").forEach((li, i) => { li.className = i <= at ? "on" : ""; if (i === at) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current"); });
    document.getElementById("jback").hidden = n === 0;
    document.getElementById("jnext").hidden = last;
    document.getElementById("jsend").hidden = !last;
    document.getElementById("jerr").textContent = "";
  };
  const next = () => {
    const err = document.getElementById("jerr");
    const empty = NEED[step].map(i => document.getElementById(i)).find(el => !el.value.trim());
    if (empty) { err.textContent = "חסר: " + empty.labels[0].firstChild.textContent; empty.focus(); return; }
    if (step === 0 && !document.getElementById("jt").checked) { err.textContent = "צריך לאשר את התנאים כדי להמשיך"; document.getElementById("jt").focus(); return; }
    if (step === 1 && !f.querySelector("input[name=plan]:checked")) { err.textContent = "בחרו מסלול"; return; }
    showStep(ORDER[ORDER.indexOf(step) + 1]); window.scrollTo(0, 0);
    const first = f.querySelector('[data-step="' + step + '"] :is(input,select)'); if (first) first.focus();
  };
  f.addEventListener("change", () => { document.getElementById("jerr").textContent = ""; leadUi(); });
  document.getElementById("jnext").onclick = next;
  document.getElementById("jback").onclick = () => showStep(ORDER[ORDER.indexOf(step) - 1]);
  showStep(0);
  const pre = PLAN_Q;
  api("/api/plans").then(r => {
    document.getElementById("plans").innerHTML = '<legend>בחרו מסלול</legend>' +
      (r.trial ? '<div class="trial">תקופת ניסיון: כרגע ההצטרפות ללא תשלום.</div>' : "") +
      r.plans.map(p => '<div><label class="plan"><input type="radio" name="plan" value="' + esc(p.id) + '"' + (p.id === pre || r.plans.length === 1 ? " checked" : "") + '>' +
        "<b>" + esc(p.name) + '</b><span class="price">' + p.price.toLocaleString("he-IL") + ' ₪ <small>לחודש, מחיר סופי</small></span>' +
        "<ul>" + p.features.map(x => "<li>" + esc(x) + "</li>").join("") + "</ul></label>" + PLAN_PAYS + "</div>").join("");
    leadUi();
    if (botOnly()) {
      document.querySelector("#jf").closest(".login").querySelector("h1").textContent = "${TRIAL_DAYS} ימים חינם עם סמי";
      document.querySelector("#jf").closest(".login").querySelector(".lead").textContent = "ללא התחייבות. אחר כך ${PRICE_ILS} ₪ לחודש, רק אם תבחרו להמשיך.";
      document.getElementById("je").closest(".field").querySelector(".hint").textContent = "רק למקרה שלא נצליח להשיג אתכם בוואטסאפ, ולתשובות תמיכה.";
    }
  }).catch(() => { document.getElementById("plans").innerHTML = '<legend>בחרו מסלול</legend><div class="err">לא הצלחנו לטעון את המסלולים. רעננו את הדף.</div>'; });
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (step < 3) return next();
    const btn = f.querySelector("button[type=submit]"), err = document.getElementById("jerr");
    btn.disabled = true; err.textContent = "";
    try {
      const v = (id) => document.getElementById(id).value;
      const plan = ORDER.length === 3 ? "bot" : (f.querySelector("input[name=plan]:checked") || {}).value || "";
      const r = await api("/api/signup", { method: "POST", body: { business: v("jb"), name: v("jn"), phone: v("jp"), email: v("je"), plan, businessType: v("jy"), sectors: v("js"), regions: v("jr"), about: v("ja"), profile: { services: v("jv"), audience: v("ju"), goal: v("jg"), tone: v("jo"), avoid: v("jx"), hours: v("jh"), bookingLink: v("jl") }, website: v("jw"), utm: Object.fromEntries([...new URLSearchParams(location.search)].filter(([k]) => k.indexOf("utm_") === 0)), terms: document.getElementById("jt").checked } });
      main.innerHTML = '<div class="login join"><div class="card">' + guide("נעים להכיר!", "", "done") +
        "<h1>נרשמת בהצלחה</h1>" +
        (r.tenant.plan?.id === "bot"
          ? '<p style="margin:0 0 6px"><b>מה קורה עכשיו?</b></p><ol style="margin:0;padding-inline-start:22px"><li>אנחנו בודקים שזה עסק אמיתי, מאשרים תוך 10 שעות ושולחים לכם הודעה בוואטסאפ.</li><li>נכנסים לאזור האישי ומחברים את הוואטסאפ.</li><li>סמי מתחיל לענות, ורק מהרגע הזה נספרים ${TRIAL_DAYS} הימים חינם.</li></ol><p style="margin:14px 0 0"><b>צריכים עזרה?</b> כתבו לנו: <a href="mailto:segevmkg@gmail.com">segevmkg@gmail.com</a></p><p style="margin:14px 0 0"><b>איך נכנסים בפעם הבאה?</b> עם מספר הוואטסאפ שלכם. הקוד נשלח אליכם בכל כניסה, אז אין מה לזכור.</p>'
          : '<p style="margin:0">בחרתם במסלול <b>' + esc(r.tenant.plan?.name || "") + '</b>. החשבון ממתין לאישור. ברגע שיאושר, נפתחת לכם מערכת הלידים והיא מתחילה לאתר לקוחות כל בוקר. אפשר גם לחבר את הוואטסאפ, והבוט יענה בו.</p>' +
            secretBlock({ ...r, tenant: { name: "פרטי הכניסה שלך" } }).replace("שלחי את הקישור למי שיחבר את הוואטסאפ שלו.", "שמרו את הקישור ואת הקוד, איתם נכנסים בפעם הבאה.")) +
        '<div class="row" style="margin-top:16px"><button class="btn btn-primary" id="go">לאזור האישי שלי</button></div>' +
        "</div></div>";
      wireCopy(main);
      document.getElementById("go").onclick = () => { history.replaceState(null, "", "/"); boot(); };
      say("נרשמת בהצלחה. החשבון ממתין לאישור");
      focusMain();
    } catch (er) {
      // כבר יש חשבון למספר הזה: לא שגיאה, אלא כניסה. שולחים קוד ועוברים ישר להזנה שלו.
      if (er.data?.registered) { renderLogin("", document.getElementById("jp").value, "טוב לראות אתכם שוב. כבר יש לכם חשבון, אז נכנסים עם קוד."); document.getElementById("lf").requestSubmit(); return; }
      err.textContent = er.message;
    }
    finally { btn.disabled = false; }
  };
}

// ── מנהלת: שני עולמות נפרדים, סמי והקליניקה. בוחרים אחרי הכניסה, ואף מסך לא מערבב ביניהם. ──
const isClinic = (t) => isCurety(t, t.profile || {});
async function renderChoose() {
  const { tenants } = await api("/api/tenants"), clinic = tenants.filter(isClinic);
  if (!clinic.length) return renderHome();
  where("בחירת אזור"); stop(); logoutBtn.hidden = false; MOOD = ""; LOOK = null;
  const door = (href, src, title, text) => '<a class="card door" href="' + esc(href) + '"><img src="' + esc(src) + '" alt="" width="120" height="120"><span><b>' + esc(title) + "</b><span>" + esc(text) + "</span></span></a>";
  main.innerHTML = '<h1 class="center">לאן נכנסים?</h1><div class="doors">' +
    door("#/sami", SMI_SRC, "ניהול סמי", "העסקים, ההרשמות והתשלומים") +
    clinic.map(t => door("#/c/" + t.id, CURETY_SRC, clinic.length > 1 ? t.name : "הקליניקה שלי", "הבוט של CURE MINDSET. " + (t.status?.status === "connected" ? "מחובר לוואטסאפ" : "לא מחובר לוואטסאפ"))).join("") + "</div>";
  focusMain();
}

// ── מנהלת: העסקים של סמי ──
async function renderHome() {
  where("ניהול סמי"); stop(); logoutBtn.hidden = false; MOOD = ""; LOOK = null;
  let hasClinic = false;
  // פרטי כל חיבור. בחיבור של לקוח השרת מחזיר רק מצב ומספרים, בלי תוכן שיחות.
  const load = async () => {
    const { tenants } = await api("/api/tenants");
    hasClinic = tenants.some(isClinic);
    return Promise.all(tenants.filter(t => !isClinic(t)).map(async (t) => { try { return { ...(await api("/api/tenants/" + encodeURIComponent(t.id))) }; } catch { return { tenant: t, status: t.status || {}, private: true }; } }));
  };
  let all = await load();
  const live1 = (d) => d.tenant.approved !== false;
  const mine = all.filter(d => live1(d) && !d.private);
  main.innerHTML =
    (hasClinic ? '<a class="btn btn-link back" href="#/">→ מעבר לקליניקה</a>' : "") +
    curety("") +
    '<div class="summary four" id="bNums"></div>' +
    '<div id="bTodo"></div>' +
    '<h2>העסקים</h2><div class="biz-grid" id="list"></div>' +
    '<div class="board">' +
      '<section class="card"><h2>פניות אחרונות</h2><div id="bLeads"></div></section>' +
      (mine.length ? '<section class="card"><h2>לדבר עם סמי</h2><p class="muted" style="margin:0 0 12px;font-size:15px">כותבים כמו לקוח ורואים מה הוא עונה. לא נשלח בוואטסאפ.</p>' +
        (mine.length > 1 ? '<div class="field"><label for="bWho">בשם איזה עסק</label><select id="bWho">' + mine.map(d => '<option value="' + esc(d.tenant.id) + '">' + esc(d.tenant.name) + "</option>").join("") + "</select></div>" : "") +
        '<div id="bLog" class="tlog" aria-live="polite"></div><form id="bForm" class="row" novalidate><label class="sr" for="bIn">הודעה</label><input id="bIn" type="text" placeholder="למשל: כמה זה עולה?" style="flex:1;min-width:160px"><button class="btn btn-primary" type="submit">שליחה</button></form></section>' : "") +
      '<section class="card"><h2>קישור לפרסום</h2><p class="muted" style="margin:0 0 14px;font-size:15px">מוביל לדף של סמי. כשעסק נרשם, רואים מאיפה הוא הגיע.</p><div class="row" style="margin-bottom:28px"><label class="sr" for="utmSrc">איפה מפרסמים</label><select id="utmSrc" style="flex:1;min-width:150px"><option value="whatsapp">וואטסאפ</option><option value="facebook">פייסבוק</option><option value="instagram">אינסטגרם</option><option value="google">גוגל</option><option value="email">מייל</option></select><button class="btn btn-primary" id="utmBtn" data-copy="">העתקת הקישור</button></div><h2>לצרף עסק חדש</h2><p class="muted" style="margin:0 0 14px;font-size:15px">שולחים לעסק את הקישור. הוא נרשם לבד, ואת מאשרת כאן.</p><div class="row"><button class="btn btn-primary" data-copy="' + esc(location.origin + "/sami") + '">העתקת קישור ההרשמה</button><button class="btn btn-ghost" id="add">הוספה ידנית</button></div>' +
        '<h2 style="margin-top:28px">בדיקת תשלום וביטול</h2><p class="muted" style="margin:0 0 14px;font-size:15px">קישור שנפתח פעם אחת, בתוקף ל-24 שעות: משלמים ${TEST_PRICE} ₪ ומבטלים. פותחים בטלפון אחר או בחלון פרטי.</p><div class="row"><button class="btn btn-ghost" id="mkTest">יצירת קישור בדיקה</button></div><div id="testOut" aria-live="polite"></div><h2 style="margin-top:28px">תשלומים אוטומטיים</h2><div id="growBox"></div></section>' +
      '<section class="card" id="secBox"></section>' +
    "</div>" + '<div id="addBox" style="margin-top:20px"></div>';
  const el = (i) => document.getElementById(i);
  const date = (n) => new Date(n).toLocaleDateString("he-IL");
  const money = (t) => { const b = t.billing;
    if (t.test) return b?.canceled ? "בדיקה, בוטל" : b?.paidUntil ? "בדיקה, שולם" : "בדיקת תשלום";
    if (t.adminOwned) return "העסק שלך";
    if (!b) return "בלי מנוי";
    if (b.canceled) return "המנוי בוטל";
    if (b.pastDue) return "החיוב החודשי נכשל";
    if (b.paidUntil) return (b.paidUntil > Date.now() ? "שולם עד " : "התשלום הסתיים ב-") + date(b.paidUntil);
    return b.since ? "ניסיון מ-" + date(b.since) : "אושר, עוד לא חיבר וואטסאפ"; };
  const pays = (d) => { const b = d.tenant.billing; return !!b && !d.tenant.test && !b.canceled && !b.pastDue && b.paidUntil > Date.now(); };
  function draw() {
    const on = all.filter(d => live1(d) && !d.tenant.test), wait = all.filter(d => !live1(d));
    const ok = on.filter(d => d.status.status === "connected").length, paying = all.filter(pays);
    el("cur").textContent = wait.length ? "יש עסק שמחכה לאישור שלך." : ok < on.length ? "יש עסק שהוואטסאפ שלו לא מחובר." : "הכול מחובר ואני עונה לפניות.";
    mood(wait.length || ok < on.length ? "remind" : "done");
    el("bNums").innerHTML = [[ok + " מתוך " + on.length, "מחוברים"], [on.reduce((n, d) => n + (d.status.handled || 0), 0), "הודעות נענו מאז ההפעלה"], [paying.length, "מנויים משלמים"], [paying.reduce((n, d) => n + (d.tenant.plan?.price || 0), 0).toLocaleString("he-IL") + " ₪", "הכנסה חודשית"]]
      .map(([n, l]) => "<div><b>" + n + "</b><span>" + l + "</span></div>").join("");
    const todo = [];
    const push = (d, text, label) => todo.push('<li><span><b>' + esc(d.tenant.name) + "</b> " + text + '</span><button class="btn btn-primary" data-go="' + esc(d.tenant.id) + '/pay">' + label + "</button></li>");
    wait.forEach(d => todo.push('<li><span><b>' + esc(d.tenant.name) + "</b> נרשם ומחכה לאישור שלך</span>" + '<button class="btn btn-primary" data-go="' + esc(d.tenant.id) + '">לאישור</button></li>'));
    all.filter(live1).forEach(d => { const b = d.tenant.billing;
      if (b?.claimedAt && !b.canceled) push(d, "דיווח ששילם. צריך לבדוק ולאשר", "לתשלום");
      if (b?.todo) push(d, "שינה אמצעי תשלום, ויש מה לטפל", "לטיפול");
      if (b?.canceled && ((b.canceled.refund && !b.canceled.refunded) || (b.canceled.card && !b.canceled.refunded))) push(d, "ביטל, וצריך לטפל בהחזר", "לטיפול");
      if (d.status.status !== "connected" && !b?.canceled && !d.tenant.test) todo.push('<li><span><b>' + esc(d.tenant.name) + "</b> לא מחובר לוואטסאפ</span>" + '<button class="btn btn-primary" data-go="' + esc(d.tenant.id) + '">לחיבור</button></li>'); });
    el("bTodo").innerHTML = todo.length ? '<section class="card todo"><h2>מחכה לך</h2><ul>' + todo.join("") + "</ul></section>" : "";
    el("list").innerHTML = all.length ? all.map(d => { const t = d.tenant, s = d.status, look = lookOf(t, t.profile || { kind: "business" });
      return '<article class="biz"><div class="biz-top"><span class="pic" data-pic="' + esc(t.id) + '"></span><div><b>' + esc(t.name) + '</b><span class="muted">' + esc(look.name) + " · " + esc(phone(s.me || t.ownerNumber)) + "</span></div></div>" +
        '<div class="row" style="justify-content:space-between">' + (t.test ? '<span class="pill wait"><i aria-hidden="true"></i>חשבון בדיקה</span>' : live1(d) ? pill(s.status) : '<span class="pill wait"><i aria-hidden="true"></i>ממתין לאישור</span>') + '<span class="muted" style="font-size:14px">' + esc(money(t)) + "</span></div>" +
        '<p class="nums"><b>' + (s.handled || 0) + "</b> הודעות נענו, <b>" + (s.activeChats || 0) + "</b> שיחות פעילות</p>" +
        '<div class="row"><button class="btn btn-ghost" data-go="' + esc(t.id) + '/bot">' + "פרטי העסק" + '</button><button class="btn btn-ghost" data-go="' + esc(t.id) + '">פתיחה</button></div></article>'; }).join("") : '<div class="card muted">עוד אין עסקים.</div>';
    all.forEach(d => { const p = main.querySelector('[data-pic="' + d.tenant.id + '"]'); if (p) p.style.backgroundImage = 'url("' + lookOf(d.tenant, d.tenant.profile || { kind: "business" }).src + '")'; });
    const leads = all.filter(d => !d.private).flatMap(d => (d.status.leads || []).map(l => ({ ...l, biz: d.tenant.name }))).sort((a, b) => b.lastAt - a.lastAt).slice(0, 6);
    const ST = { answered: ["ok", "נענה"], skipped: ["bad", "לא נענה"], unreadable: ["wait", "לא נקרא"], waiting: ["wait", "בטיפול"] };
    el("bLeads").innerHTML = leads.length ? leads.map(l => '<div class="lead"><div class="lead-top"><b>' + esc(phone(l.from) || l.from) + '</b><span class="pill ' + (ST[l.status] || [""])[0] + '"><i aria-hidden="true"></i>' + (ST[l.status] || ["", ""])[1] + '</span></div><div class="muted" style="font-size:14px">' + esc(l.biz) + ", " + new Date(l.lastAt).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" }) + "</div>" + (l.preview ? '<div class="lead-text">' + esc(l.preview) + "</div>" : "") + "</div>").join("")
      : '<p class="muted" style="margin:0">כשמישהו יכתוב לאחד המספרים שלך, זה יופיע כאן.</p>';
    main.querySelectorAll("[data-go]").forEach(b => b.onclick = () => { location.hash = "#/c/" + b.dataset.go; });
  }
  draw();
  const setUtm = () => { el("utmBtn").dataset.copy = location.origin + "/?utm_source=" + el("utmSrc").value + "&utm_medium=share&utm_campaign=sami"; el("utmBtn").textContent = "העתקת הקישור"; };
  setUtm(); el("utmSrc").onchange = setUtm;
  api("/api/grow").then(g => { const o = el("growBox"), on = [["כרטיס אשראי (SUMIT)", g.sumit], ["כרטיס אשראי (Grow)", { on: g.on && !g.sumit.on && g.paypal.on, ok: true, sandbox: g.sandbox }], ["PayPal", g.paypal]].filter(x => x[1].on), hook = '<p class="muted" style="margin:0 0 14px;font-size:15px">הכתובת הזו סודית. מוסרים אותה רק לתמיכה של Grow.</p><button class="btn btn-ghost" data-copy="' + esc(g.hook) + '">העתקת הכתובת ל-Grow</button>'; if (on.length) { o.innerHTML = on.map(([n, p]) => '<p style="margin:0 0 10px"><span class="pill ' + (!p.ok ? "bad" : p.sandbox ? "wait" : "ok") + '"><i aria-hidden="true"></i>' + n + ": " + (!p.ok ? p.error || "מתחבר" : p.sandbox ? "מחובר לניסיון בלבד" : "מחובר, הכל קורה לבד") + "</span></p>").join("") + (g.on && !g.sumit.on ? hook : ""); wireCopy(o); return; } o.innerHTML = '<p style="margin:0 0 12px"><span class="pill ' + (g.on ? "ok" : "wait") + '"><i aria-hidden="true"></i>' + (!g.on ? "עוד לא מחובר" : g.sandbox ? "מחובר לניסיון בלבד" : "מחובר, הכל קורה לבד") + '</span></p>' + hook; wireCopy(o); }).catch(() => {});
  const drawSec = async () => {
    const o = el("secBox"); let s; try { s = await api("/api/admin/security"); } catch { return; }
    if (!o.isConnected) return;
    const line = (good, name, yes, no) => '<li><span>' + name + '</span><span class="pill ' + (good ? "ok" : "wait") + '"><i aria-hidden="true"></i>' + (good ? yes : no) + "</span></li>";
    o.innerHTML = '<h2>אבטחה ומצב המערכת</h2><ul class="seclist">' + line(s.pin, "כניסה עם שני קודים", "פעיל", "צריך לבחור קוד אישי") + line(s.whatsapp, "וואטסאפ של המערכת", "מחובר", "לא מחובר") + line(s.grow, "תשלומים אוטומטיים", "מחובר", "עוד לא") + line(s.mail, "גיבוי במייל", "מחובר", "עוד לא") + "</ul>" +
      '<form id="pinF" novalidate><h3>' + (s.pin ? "החלפת הקוד האישי" : "בחירת קוד אישי") + '</h3><p class="muted" style="margin:0 0 12px;font-size:15px">בכל כניסה תכתבי את הקוד מהוואטסאפ וגם את הקוד הזה. לפחות 6 תווים, ולא קוד שיש לך במקום אחר.</p>' +
        (s.pin ? '<div class="field"><label for="pinOld">הקוד הקודם</label><input id="pinOld" type="password" autocomplete="current-password" maxlength="60"></div>' : "") +
        '<div class="field"><label for="pinNew">קוד אישי חדש</label><input id="pinNew" type="password" autocomplete="new-password" maxlength="60"></div><div class="field"><label for="pinTwo">שוב, לוודא שאין טעות</label><input id="pinTwo" type="password" autocomplete="new-password" maxlength="60"></div>' +
        '<button class="btn btn-primary" type="submit">שמירת הקוד</button><div class="err" id="pinErr" role="alert"></div></form>' +
      '<h3 style="margin-top:28px">כניסות אחרונות לניהול</h3>' + (s.logins.length ? '<ul class="seclist">' + s.logins.slice(0, 5).map(x => "<li><span>" + esc(x.device) + '<br><small class="muted">' + esc(x.way) + '</small></span><span class="muted">' + new Date(x.at).toLocaleString("he-IL", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" }) + "</span></li>").join("") + "</ul>" : '<p class="muted">הכניסות הבאות יופיעו כאן.</p>') +
      '<button class="btn btn-ghost" type="button" id="outAll">ניתוק כל המכשירים</button><p class="muted" style="margin:10px 0 0;font-size:15px">המכשיר הזה נשאר מחובר.</p>';
    el("pinF").onsubmit = async (e) => {
      e.preventDefault(); const b = el("pinF").querySelector("[type=submit]"); el("pinErr").textContent = "";
      if (el("pinNew").value !== el("pinTwo").value) { el("pinErr").textContent = "שני הקודים לא זהים"; return; }
      b.disabled = true;
      try { await api("/api/admin/pin", { method: "POST", body: { code: el("pinNew").value, old: el("pinOld")?.value } }); say("הקוד האישי נשמר"); await drawSec(); }
      catch (er) { el("pinErr").textContent = er.message; b.disabled = false; }
    };
    el("outAll").onclick = async () => { el("outAll").disabled = true; try { await api("/api/admin/logout-all", { method: "POST", body: {} }); say("כל המכשירים האחרים נותקו"); } catch (er) { say(er.message); } el("outAll").disabled = false; };
  };
  drawSec();
  el("mkTest").onclick = async () => {
    el("mkTest").disabled = true;
    try { const r = await api("/api/tests", { method: "POST", body: {} }), o = el("testOut"); o.innerHTML = '<div class="secret"><code>' + esc(r.link) + '</code><button class="btn btn-primary" data-copy="' + esc(r.link) + '">העתקת הקישור</button></div>'; wireCopy(o); }
    catch (er) { say(er.message); }
    el("mkTest").disabled = false;
  };
  el("add").onclick = () => { renderAdd(); el("addBox").scrollIntoView({ block: "center" }); };
  wireCopy(main);
  if (mine.length) {
    let fresh = true; const log = el("bLog"), who = el("bWho");
    const say2 = (c, x) => { const d = document.createElement("div"); d.className = "bub " + c; d.textContent = x; log.appendChild(d); log.scrollTop = log.scrollHeight; };
    if (who) who.onchange = () => { log.innerHTML = ""; fresh = true; };
    el("bForm").onsubmit = async (e) => {
      e.preventDefault();
      const text = el("bIn").value.trim(), btn = el("bForm").querySelector("button"); if (!text || btn.disabled) return;
      say2("me", text); el("bIn").value = ""; btn.disabled = true;
      try { const r = await api("/api/tenants/" + encodeURIComponent(who ? who.value : mine[0].tenant.id) + "/preview", { method: "POST", body: { text, reset: fresh } }); fresh = false; say2("bot", r.reply); }
      catch (er) { say2("bot", er.message); }
      finally { btn.disabled = false; }
    };
  }
  timer = setInterval(async () => { if (document.hidden || main.contains(document.activeElement) && document.activeElement.closest("#list,#bTodo")) return; try { const n = await load(); if (el("bNums")) { all = n; draw(); } } catch (er) { if (er.status === 401) boot(); } }, 15000);
  focusMain();
}

function curety(text) {
  return '<div class="curety"><div class="face live" role="img" aria-label="סמי" style="background-image:url(' + SMI_SRC + ')"></div><p><b class="bname">סמי</b><span id="cur">' + text + "</span></p></div>";
}
const AVATARS = ${JSON.stringify(AVATARS)};
const CURETY_SRC = "${CURETY}";
const guide = (text, id = "", look = "answer") => '<div class="guide"><img src="/media/face-' + look + '.webp" alt="" width="88" height="88"><p' + (id ? ' id="' + id + '" aria-live="polite"' : "") + ">" + text + "</p></div>";
const HOWTO = ${JSON.stringify(HOWTO)};
const PLAN_Q = location.pathname === "/sami" ? "bot" : new URLSearchParams(location.search).get("plan"); // /sami הוא הקישור הקצר ששולחים ללקוחות
const SMI_SRC = AVATARS.smi.src; // הבעת "עונה ללקוח" מלוח ההבעות
const PAY_LOGO = ${JSON.stringify(LOGO)};
const PLAN_PAYS = ${JSON.stringify(planPays())};
${PAY_JS}
${SUGGEST_SRC}
// קיורטי היא רק הבוט של קטי: חיבור שלה, בשיטת CureMindset. עסק אחר מקבל אווטאר משלו.
const isCurety = (t, p) => !!t.adminOwned && p.kind === "curemindset";
function lookOf(t, p) {
  const own = isCurety(t, p);
  const a = p.avatar || (own ? "curety" : suggestFor(p));
  const src = a.indexOf("data:") === 0 ? a : a === "curety" && own ? CURETY_SRC : (AVATARS[a] || AVATARS[suggestFor(p)]).src;
  return { src: src, name: p.botName || (own ? "קיורטי" : a === "smi" ? "סמי" : "העוזרת שלך") };
}
// הבעת הפנים של סמי לפי מה שקורה עכשיו. ריק = עונה ללקוח.
let MOOD = "", LOOK = null;
function mood(k) { MOOD = k; if (LOOK) dress(LOOK); else { const f = document.querySelector(".curety .face"); if (f) f.style.backgroundImage = 'url("' + (k ? "/media/face-" + k + ".webp" : SMI_SRC) + '")'; } }
${FACE_JS}
function dress(look) {
  const face = document.querySelector(".curety .face");
  if (!face) return;
  const live = look.src === SMI_SRC; const src = live && MOOD ? "/media/face-" + MOOD + ".webp" : look.src;
  LOOK = look;
  face.classList.toggle("live", live);
  face.style.backgroundImage = 'url("' + src + '")';
  face.setAttribute("aria-label", look.name);
  document.querySelector(".curety .bname").textContent = look.name;
}

function renderAdd() {
  const box = document.getElementById("addBox");
  box.innerHTML =
    '<form id="af" class="card section" novalidate>' +
      "<h2>חיבור חדש</h2>" +
      '<div class="field"><label for="nm">שם החיבור</label><input id="nm" type="text" placeholder="למשל: הקליניקה בחיפה" required></div>' +
      '<div class="field"><label for="ph">הטלפון של מי שמחבר/ת<span class="hint">לשם יישלחו ההתראות שלו/ה (מצוקה, בקשה לדבר עם אדם). הוא/היא יכולים לשנות את זה בעצמם.</span></label><input id="ph" type="tel" inputmode="tel" placeholder="050-0000000"></div>' +
      '<label class="check"><input type="checkbox" id="mine"> <span>זה חיבור שלי<span class="hint">רק בחיבור שלך את רואה את תוכן הפניות. בחיבור של מישהו אחר — רק אם הוא פעיל וכמה נענו.</span></span></label>' +
      '<div class="row"><button class="btn btn-primary" type="submit">יצירה</button><button class="btn btn-ghost" type="button" id="cx">ביטול</button></div>' +
      '<div class="err" id="aerr" role="alert"></div>' +
    "</form>";
  document.getElementById("nm").focus();
  document.getElementById("cx").onclick = () => box.innerHTML = "";
  document.getElementById("af").onsubmit = async (e) => {
    e.preventDefault();
    try {
      const r = await api("/api/tenants", { method: "POST", body: { name: document.getElementById("nm").value, ownerNumber: document.getElementById("ph").value, mine: document.getElementById("mine").checked } });
      box.innerHTML = '<div class="card section">' + secretBlock(r) +
        '<div class="row" style="margin-top:16px"><button class="btn btn-primary" id="open">פתיחת החיבור</button></div></div>';
      document.getElementById("open").onclick = () => { location.hash = "#/c/" + r.tenant.id; };
      wireCopy(box); say("החיבור נוצר");
    } catch (er) { document.getElementById("aerr").textContent = er.message; }
  };
}

function secretBlock(r) {
  return "<h2>" + esc(r.tenant?.name || "החיבור") + " מוכן</h2>" +
    '<p class="muted" style="margin:0">שלחי את הקישור למי שיחבר את הוואטסאפ שלו. <b>הקוד מוצג פעם אחת בלבד</b> — כדאי לשמור אותו.</p>' +
    '<div class="secret">' +
      "<div>קישור כניסה ישיר</div><code>" + esc(r.directLink) + "</code>" +
      '<button class="btn btn-ghost" data-copy="' + esc(r.directLink) + '">העתקת הקישור</button>' +
      '<div style="margin-top:16px">קוד גישה</div><code class="codebig">' + esc(r.code) + "</code>" +
      '<div class="muted" style="font-size:14px">או כניסה ידנית: ' + esc(r.link) + " + הקוד</div>" +
    "</div>";
}
function wireCopy(root) {
  root.querySelectorAll("[data-copy]").forEach(b => b.onclick = async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = "הועתק ✓"; say("הועתק"); } catch { b.textContent = "סמני והעתיקי ידנית"; }
  });
}

// ── מסך חיבור ──
async function renderConn(id) {
  stop(); logoutBtn.hidden = false; MOOD = ""; LOOK = null;
  const isAdmin = me.role === "admin";
  where(isAdmin ? "ניהול סמי" : "האזור האישי");
  const VIEWS = [["home", "מצב ופניות"], ["bot", "מה סמי יודע על העסק"], ["crm", "חיבור ל-CRM"], ["pay", "מנוי ותשלומים"], ["set", "הגדרות"]];
  main.innerHTML =
    (isAdmin ? '<a class="btn btn-link back" id="back" href="#/sami">→ חזרה לניהול סמי</a>' : "") +
    '<div class="conn-head"><h1 id="nm"></h1><div id="st"></div></div>' +
    curety("רגע, החיבור בבדיקה.") +
    '<div class="shell">' +
      '<nav class="side" role="tablist" aria-label="חלקי החיבור">' +
        VIEWS.map(([k, label]) => '<button role="tab" id="v-' + k + '" aria-controls="view-' + k + '" data-view="' + k + '">' + label + "</button>").join("") +
      "</nav><div>" +
      '<div class="view" id="view-home" role="tabpanel" aria-labelledby="v-home">' +
        '<div id="stopNote"></div><section class="card" id="hero" aria-live="polite"></section>' +
        '<details class="card section" id="howto"><summary><b>סרטון קצר: מתחילים עם סמי</b></summary>' + HOWTO + "</details>" +
        '<section class="section"><div class="stats" id="stats"></div></section>' +
        '<section class="card section" id="flagsBox"><h2>דורש את תשומת לבך</h2><div id="flags"></div></section>' +
        '<section class="card section" id="leadsBox"><h2>השיחות של סמי</h2><p class="muted" style="margin:0 0 12px;font-size:15px">מי כתב, מה שאל ומה סמי ענה.</p><div id="leads"></div></section>' +
      "</div>" +
      '<div class="view" id="view-bot" role="tabpanel" aria-labelledby="v-bot">' +
        '<section class="card"><h2>פרטי העסק</h2><div id="biz"></div></section>' +
      "</div>" +
      '<div class="view" id="view-crm" role="tabpanel" aria-labelledby="v-crm">' +
        '<section class="card" id="hubBox"><h2>HubSpot</h2><div id="hub"></div></section>' +
        '<section class="card section" id="crmBox"><h2>מערכת CRM אחרת</h2><div id="crm"></div></section>' +
      "</div>" +
      '<div class="view" id="view-pay" role="tabpanel" aria-labelledby="v-pay"></div>' +
      '<div class="view" id="view-set" role="tabpanel" aria-labelledby="v-set">' +
        (isAdmin ? "" : '<section class="card" id="meBox"><h2>הפרטים שלי</h2><div id="meForm"></div></section>') +
        '<section class="card' + (isAdmin ? "" : " section") + '"><h2>הגדרות</h2><div id="sets"></div></section>' +
        '<section class="card section" id="planBox" hidden><h2>המסלול ומערכת הלידים</h2><div id="planInfo"></div></section>' +
        '<section class="card section"><h2>ניהול</h2><div class="row" id="mgmt"></div><div id="mgmtOut"></div></section>' +
        '<section class="card section" id="privacy"></section>' +
      "</div>" +
    "</div></div>";
  const showView = (k) => {
    for (const [name] of VIEWS) {
      const on = name === k, tab = document.getElementById("v-" + name);
      tab.setAttribute("aria-selected", String(on)); tab.tabIndex = on ? 0 : -1;
      document.getElementById("view-" + name).hidden = !on;
    }
  };
  VIEWS.forEach(([k]) => { document.getElementById("v-" + k).onclick = () => showView(k); });
  main.querySelector(".side").onkeydown = (e) => {
    const step = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const tabs = [...main.querySelectorAll(".side button:not([hidden])")];
    const next = tabs[(tabs.indexOf(document.activeElement) + step + tabs.length) % tabs.length];
    next.focus(); next.click();
  };
  document.getElementById("v-pay").hidden = true; // נפתחת רק כשיש מנוי של סמי
  const wanted = location.hash.split("/")[3];
  showView(VIEWS.some(([k]) => k === wanted) ? wanted : "home");
  let lastStatus = null, first = true;
  const openTalks = new Set();
  // בטלפון אי אפשר לסרוק את המסך של עצמו — לכן בטלפון נפתחים על "חיבור עם קוד".
  const onPhone = matchMedia("(max-width: 640px)").matches;
  let heroTab = onPhone ? "code" : "scan", payState = "";

  async function refresh() {
    let d;
    try { d = await api("/api/tenants/" + encodeURIComponent(id)); }
    catch (er) { if (er.status === 401) return boot(); return; }
    const t = d.tenant, s = d.status || {};
    if (first && isAdmin && isClinic(t)) { where("הקליניקה שלי"); const k = document.getElementById("back"); k.href = "#/"; k.textContent = "→ מעבר לניהול סמי"; document.getElementById("v-bot").textContent = "מה הבוט יודע"; const h = document.getElementById("leadsBox"); h.querySelector("h2").textContent = "השיחות של הבוט"; h.querySelector("p").textContent = "מי כתב, מה שאל ומה הבוט ענה."; }
    if (first) dress(lookOf(t, t.profile || { kind: "business" }));
    document.getElementById("nm").textContent = t.name;
    const pending = t.approved === false;
    if (payState && s.status === "connected") s.status = "paused"; // המנוי נעצר: הוואטסאפ מחובר, וסמי לא עונה
    document.getElementById("st").innerHTML = (pending ? '<span class="pill wait"><i aria-hidden="true"></i>ממתין לאישור</span>' : pill(s.status)) + (s.me ? ' <span class="muted" style="margin-inline-start:10px">' + esc(phone(s.me)) + "</span>" : "");
    // במצב סריקה לא מציירים מחדש (כדי לא למחוק מה שמקלידים) — רק מחליפים את תמונת ה-QR.
    const img = document.querySelector("#hero img.qr");
    if (t.test) { document.getElementById("st").innerHTML = '<span class="pill wait"><i aria-hidden="true"></i>חשבון בדיקה</span>'; if (lastStatus !== "test") { document.getElementById("hero").innerHTML = '<h2>חשבון בדיקה</h2><p style="margin:0">בודקים כאן תשלום וביטול, בלשונית ״מנוי ותשלומים״. אין צורך לחבר וואטסאפ.</p>'; document.getElementById("cur").textContent = "כאן בודקים תשלום של 1 ₪ וביטול."; } s.status = lastStatus = "test"; }
    else if (pending) { if (lastStatus !== "pending") renderPending(t); s.status = "pending"; }
    else if (s.status === "qr" && lastStatus === "qr" && img && s.qrDataUrl) img.src = s.qrDataUrl;
    else if (s.status !== lastStatus) renderHero(s);
    if (s.status !== lastStatus && !first) say((STATUS[s.status] || [, s.status])[1]);
    if (s.status === "qr") showCode(s);
    lastStatus = s.status;
    const tiles = d.private
      ? [[s.handled || 0, "הודעות שנענו"], [s.activeChats || 0, "שיחות פעילות"]]
      : [[s.handled || 0, "הודעות שנענו"], [s.activeChats || 0, "שיחות פעילות"], [s.hot || 0, "ביקשו לדבר איתך"], [s.unanswered || 0, "שאלות בלי תשובה"]];
    document.getElementById("stats").innerHTML = tiles.map(([n, l]) => '<div class="stat"><b>' + n + "</b><span>" + l + "</span></div>").join("");
    document.getElementById("flagsBox").hidden = !!d.private;
    document.getElementById("v-crm").hidden = !!d.private;
    const ICON = { alert: "🔴", hot: "🟢", human: "🟡", unanswered: "❔", unreadable: "🔒" };
    const NOTE = { alert: "מצוקה — כדאי לחזור אישית", hot: "רוצה לקבוע שיחת היכרות — לחזור לאשר", human: "ביקשו לדבר עם אדם", unanswered: "לא הייתה תשובה בטקסטים — כדאי להוסיף שאלה", unreadable: "הבוט לא הצליח לקרוא את ההודעה" };
    document.getElementById("leadsBox").hidden = !!d.private;
    if (!d.private) {
      const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "עכשיו" : m < 60 ? "לפני " + m + " דק׳" : m < 1440 ? "לפני " + Math.round(m / 60) + " שע׳" : "לפני יום"; };
      const ST = { answered: ["ok", "הבוט ענה"], skipped: ["bad", "לא נענה"], unreadable: ["wait", "לא נקרא — לבדוק בוואטסאפ"], waiting: ["wait", "בטיפול"] };
      document.getElementById("leads").innerHTML = (s.leads || []).length
        ? s.leads.map(l => { const [c, lab] = ST[l.status] || ["", ""];
            return '<div class="lead"><div class="lead-top"><b>' + esc(phone(l.from) || l.from) + "</b>" + '<span class="pill ' + c + '"><i aria-hidden="true"></i>' + lab + "</span></div>" +
              '<div class="muted" style="font-size:14px">📍 ' + esc(l.source?.label || "לא ידוע") + " · " + ago(l.lastAt) + (l.count > 1 ? " · " + l.count + " הודעות" : "") + "</div>" +
              (l.crm === "existing" ? '<div class="muted" style="font-size:14px">📇 כבר קיים/ת ב-CRM</div>' : "") +
              (l.talk && l.talk.length ? '<details class="talk" data-key="' + esc(l.key) + '"' + (openTalks.has(l.key) ? " open" : "") + '><summary>לראות את השיחה</summary>' + l.talk.map(m => '<div class="' + (m.me ? "a" : "q") + '"><span class="sr">' + (m.me ? "סמי: " : "לקוח/ה: ") + "</span>" + esc(m.text) + "</div>").join("") + "</details>" : l.preview ? '<div class="lead-text">' + esc(l.preview) + "</div>" : "") +
              (l.status === "skipped" && l.reason ? '<div class="muted" style="font-size:14px">למה: ' + esc(l.reason) + "</div>" : "") +
              (l.status === "skipped" && /נלקחה ידנית|עצר בה/.test(l.reason || "") ? '<button class="btn btn-ghost resume" data-key="' + esc(l.key) + '" style="min-height:40px;margin-top:8px">החזרת הבוט לשיחה</button>' : "") + "</div>"; }).join("")
        : '<p class="muted" style="margin:0">עוד אין פניות מאז ההפעלה האחרונה של הבוט.</p>';
      document.querySelectorAll("#leads .talk").forEach(x => x.ontoggle = () => { if (x.isConnected) openTalks[x.open ? "add" : "delete"](x.dataset.key); });
      document.querySelectorAll("#leads .resume").forEach(b => b.onclick = async () => {
        b.disabled = true;
        try { await api("/api/tenants/" + encodeURIComponent(id) + "/resume", { method: "POST", body: { key: b.dataset.key } }); b.textContent = "הבוט חזר לשיחה ✓"; say("הבוט חזר לשיחה"); }
        catch (er) { b.disabled = false; say(er.message); }
      });
    }
    if (!d.private) document.getElementById("flags").innerHTML = (s.flagged || []).length
      ? s.flagged.slice(0, 12).map(f => '<div class="flag">' + (ICON[f.kind] || "🟡") + " <b>" + esc(phone(f.from) || f.from) + '</b> <span class="muted" style="font-size:14px">· ' + (NOTE[f.kind] || "") + '</span><div>' + esc(f.text) + "</div></div>").join("")
      : '<p class="muted" style="margin:0">אין כרגע פניות שדורשות אותך.</p>';
    if (first) {
      document.getElementById("privacy").innerHTML = d.private
        ? '<h2>🔒 פרטיות</h2><p style="margin:0">זה חיבור של מישהו אחר. את רואה רק אם הוא מחובר וכמה הודעות נענו — <b>לא את תוכן השיחות ולא מי פנה</b>. התראות נשלחות רק לטלפון שלו/ה.</p>'
        : (me.role === "tenant"
          ? '<h2>🔒 פרטיות</h2><p style="margin:0">השיחות פתוחות רק לך. כאן מופיעות השיחות האחרונות, וההיסטוריה המלאה נמצאת בוואטסאפ שלך. מנהלת המערכת רואה רק אם החיבור פעיל וכמה הודעות נענו. <a href="/privacy">פרטיות</a></p>'
          : '<h2>🔒 פרטיות</h2><p style="margin:0">הפניות של העסק מופיעות רק בחשבון הזה. כאן רואים את 48 השעות האחרונות, ועותק זמני של ההודעות האחרונות נשמר בשרת עד 4 ימים. <a href="/privacy">מדיניות הפרטיות</a></p>');
      renderPlan(t, d.leads);
      renderBiz(t); if (!isAdmin) renderMe(t); renderSettings(t, d.ai, d.private); renderHub(t, d.private); renderCrm(t, d.private); renderMgmt(t); first = false; focusMain();
    }
  }

  let payTimer = 0, payLooks = 0;
  async function renderSubscription(t) {
    const el = document.getElementById("planInfo"), url = "/api/billing/" + encodeURIComponent(id);
    document.querySelector("#planBox h2").textContent = isAdmin ? "המנוי של הלקוח" : "המנוי שלך";
    if (t.approved === false) { el.innerHTML = '<p class="muted" style="margin:0">${TRIAL_DAYS} הימים חינם מתחילים כשהוואטסאפ מחובר, אחרי אישור החשבון.</p>'; return; }
    let r; try { r = await api(url); } catch (e) { el.textContent = e.message; return; }
    const b = r.billing;
    if (!b) { el.textContent = ""; document.getElementById("v-pay").hidden = true; return; }
    const day = (n) => new Date(n).toLocaleDateString("he-IL"), nis = (n) => (Number.isInteger(n) ? n : n.toFixed(2)) + "\u00a0₪";
    const date = day(b.until), NAME = { card: "כרטיס אשראי", bit: "ביט", paypal: "PayPal" };
    const text = { ready: r.test ? "חשבון בדיקה, מחכה לתשלום של " + nis(r.gross) : "${TRIAL_DAYS} הימים חינם יתחילו כשתחברו את הוואטסאפ", trial: "תקופת ניסיון עד " + date, active: r.test ? "התשלום התקבל, ואפשר לבטל" : "מנוי פעיל עד " + date, trial_over: "תקופת הניסיון הסתיימה והבוט לא עונה כרגע", expired: "המנוי הסתיים והבוט לא עונה כרגע", cap: "הגעתם לגבול השימוש והבוט לא עונה כרגע", past_due: "החיוב החודשי לא עבר והבוט לא עונה כרגע", canceled: r.test ? "הבדיקה בוטלה ב-" + date : "המנוי בוטל ב-" + date + " והבוט לא עונה" }[b.state];
    // הבוט עצר: אומרים את זה גם במסך הראשון, ופותחים ישר את התשלומים
    const wasOpen = !payState; payState = b.open ? "" : b.state;
    if (wasOpen !== !payState) setTimeout(refresh);
    document.getElementById("stopNote").innerHTML = b.open ? "" : '<div class="card tip" style="margin-bottom:16px"><img src="/media/face-remind.webp" alt="" width="64" height="64"><div><p><b>' + esc(text) + '.</b></p><button class="btn btn-primary" type="button" id="toPay">למנוי ולתשלום</button></div></div>';
    if (!b.open) { mood("remind"); document.getElementById("toPay").onclick = () => showView("pay"); if (!isAdmin && wasOpen && !wanted && b.state !== "canceled") showView("pay"); }
    else if (!wasOpen) mood("");
    const auto = b.auto && b.state !== "canceled" && b.state !== "past_due";
    const self = !!r.self, viaPP = r.method === "paypal", want = r.swapTo || r.method; // self: SUMIT או PayPal מחוברים, הכל דרכם ומתחדש לבד
    const cardWaits = !r.test && (r.swap || (b.state === "active" && !b.auto && (self ? r.want || (r.method === "card" && r.grow.card) : r.method === "card"))); // בחרו אשראי ועוד לא שילמו שם
    const payable = !(r.test && b.state === "canceled") && !(b.state === "active" || (b.auto && b.state === "cap")) || cardWaits;
    const facts = [["סטטוס", b.state === "ready" ? "מחכה לחיבור הוואטסאפ" : b.state === "trial" ? "ניסיון חינם" : b.state === "active" ? "פעיל" : b.state === "canceled" ? "בוטל" : "לא פעיל"]];
    if (r.test) facts[0][1] = { ready: "מחכה לתשלום", active: "שולם", canceled: "בוטל" }[b.state] || "הסתיים";
    else if (b.state !== "canceled") {
      facts.push(["החיוב הבא", b.state === "past_due" ? r.gross + " ₪, עכשיו" : auto ? date + ", " + r.gross + " ₪, יורד לבד" + (viaPP ? "" : " מהכרטיס") : b.state === "ready" ? "אחרי ${TRIAL_DAYS} הימים חינם, " + r.gross + " ₪, רק אם תבחרו להמשיך" : b.state === "trial" ? date + ", " + r.gross + " ₪, רק אם תבחרו להמשיך" : b.state === "active" ? date + ", " + r.gross + " ₪, לא יורד לבד" : r.gross + " ₪, כשתבחרו להמשיך"]);
      facts.push(["אמצעי תשלום", r.method ? NAME[r.method] + (auto ? viaPP ? ", מתחדש כל חודש" : ", הוראת קבע חודשית" : cardWaits ? ", מחכה לתשלום הראשון" : "") : "עוד לא נבחר"]);
    }
    if (isAdmin && t.agreed) facts.push(["אישרו את תנאי השימוש", new Date(t.agreed.at).toLocaleDateString("he-IL")]);
    const grow = r.grow || {}, has = { card: grow.card || r.cardUrl, bit: grow.bit || r.bitUrl || r.bit, paypal: grow.paypal || /paypal/i.test(r.payUrl || "") && r.payUrl };
    const only = self && cardWaits && has[want] ? [want] : !self && cardWaits ? ["card"] : ["card", "bit", "paypal"];
    const byHand = !self && !cardWaits && ((has.card && !grow.card) || (has.bit && !grow.bit) || r.payUrl) || (!self && cardWaits && !grow.card); // יש כאן דרך תשלום שצריך לדווח עליה
    const payLink = (m) => !has[m] || !only.includes(m) ? "" : grow[m]
      ? '<button type="button" class="pay ' + m + '" data-grow="' + m + '" aria-label="' + (m === "bit" ? "bit, תשלום" : (m === "paypal" ? grow.card ? "PayPal" : "כרטיס אשראי או PayPal" : "אשראי") + (r.test ? ", תשלום בדיקה של " + r.gross + " ₪" : ", מתחדש כל חודש")) + '">' + PAY_LOGO[m] + "</button>" : m === "bit"
      ? '<button type="button" class="pay bit" data-via="bit" id="bitBtn" aria-expanded="false" aria-controls="bitBox" aria-label="bit, תשלום">' + PAY_LOGO.bit + "</button>"
      : '<a class="pay ' + m + '" data-via="' + m + '" href="' + esc(has[m]) + '" target="_blank" rel="noopener" aria-label="' + (r.test ? "אשראי, תשלום חד-פעמי של " + r.gross + " ₪" : m === "card" ? "אשראי, הוראת קבע חודשית" : "PayPal, תשלום") + '">' + PAY_LOGO[m] + "</a>";
    const hands = [has.bit && !grow.bit && "בביט", has.paypal && "ב-PayPal"].filter(Boolean).join(" ו"), once = cardWaits || r.test;
    const claim = '<button class="btn btn-ghost" type="button" id="claimBtn">' + (r.claimed ? "דיווחתם ששילמתם ✓" : "שילמתי") + "</button>";
    const payText = (r.waiting && !isAdmin ? '<p><b>אם שילמתם, זה יתעדכן כאן לבד תוך רגע.</b></p>' : "") +
      (grow.card || self ? (once ? "" : self ? "<p>מתחדש כל חודש.</p>" : "<p>באשראי מתחדש כל חודש.</p>") +
        (byHand && hands ? "<p>שילמתם " + hands + '? כותבים בהערה את שם העסק ולוחצים "שילמתי".</p>' + claim : "")
      : "<p>" + (once ? "" : has.card ? "באשראי מתחדש כל חודש. " : "") + (r.test ? "" : "בהערה כותבים את שם העסק. ") + 'אחרי התשלום לוחצים "שילמתי".</p>' + claim);
    const payBox = !payable ? "" : has.card || has.bit || has.paypal || r.payUrl
      ? '<h3 class="sub-h">' + (r.swap && !self ? "תשלום עם הכרטיס החדש" : r.test ? "תשלום בדיקה: " + r.gross + " ₪, פעם אחת" : "לתשלום: " + r.gross + " ₪ לחודש") + "</h3>" +
        (r.swap ? "<p>" + (self ? "החיוב הקודם נעצר" : "הכרטיס הישן מוסר") + ", ועל הימים ששילמתם תקבלו החזר.</p>" : cardWaits ? "<p>החיוב מתחיל היום, ועל הימים ששילמתם תקבלו החזר.</p>" : "") +
        '<div class="pays">' + payLink("card") + payLink("bit") + payLink("paypal") + (r.payUrl && !has.paypal && !cardWaits ? '<a class="btn btn-primary" href="' + esc(r.payUrl) + '" target="_blank" rel="noopener">לתשלום</a>' : "") + "</div>" +
        (has.bit && !grow.bit && !cardWaits ? '<div class="bitbox" id="bitBox" hidden>' + (r.bitUrl ? r.bitQr + "<div><p>מהטלפון לוחצים על הכפתור, ומהמחשב סורקים את הקוד. בביט רושמים <b>" + r.gross + ' ₪</b>.</p><a class="btn btn-primary" href="' + esc(r.bitUrl) + '" target="_blank" rel="noopener">לפתיחת ביט</a></div>' : "<div>מעבירים למספר <b><bdi>" + esc(r.bit.slice(0, 3) + "-" + r.bit.slice(3)) + "</bdi></b></div>") + "</div>" : "") +
        payText +
        (r.swap ? ' <button class="btn btn-ghost" type="button" data-method="keep">' + (viaPP ? "להישאר עם PayPal" : "להישאר עם הכרטיס הקיים") + "</button>" : "")
      : '<p class="muted">לתשלום כתבו אל segevmkg@gmail.com</p>';
    // הוספה, החלפה והסרה. מוצג רק מה שבאמת עובד כרגע.
    const others = self ? ["card", "paypal"].filter(m => has[m] && !(m === "paypal" && auto && viaPP)) : Object.keys(NAME).filter(m => has[m] && !(m === r.method && m !== "card"));
    const methodBox = isAdmin || r.test || b.state === "canceled" || (self && payable) ? "" : '<h3 class="sub-h">אמצעי תשלום</h3>' +
      "<p>" + (auto ? (viaPP ? "PayPal" : "כרטיס אשראי") + ", מתחדש כל חודש." : r.method ? "נבחר: " + NAME[r.method] + "." : "עוד לא בחרתם איך לשלם.") + "</p>" +
      '<div class="row">' + (!others.length ? "" : '<button class="btn btn-ghost" type="button" id="mChange" aria-expanded="false" aria-controls="mPick">' + (r.method ? "החלפה" : "הוספת אמצעי תשלום") + "</button>") + (r.method ? '<button class="btn btn-ghost" type="button" id="mRemove">הסרה</button>' : "") + "</div>" +
      '<div id="mPick" hidden><p style="margin:14px 0 0">במה תרצו לשלם?</p><div class="pays">' + others.map(m => '<button type="button" class="pay ' + m + '" data-method="' + m + '" aria-label="' + NAME[m] + '">' + (m === "card" && r.method === "card" ? "<span>כרטיס אחר</span>" : PAY_LOGO[m]) + "</button>").join("") + "</div>" +
        "</div>" +
      '<div id="mAsk" class="cancelbox" hidden><p><b>להסיר את אמצעי התשלום?</b> ' + (auto ? "לא תחויבו יותר, וסמי ימשיך לענות עד " + date + "." : "הימים ששילמתם עליהם נשארים.") + '</p><div class="row"><button class="btn btn-danger" type="button" data-method="">כן, להסיר</button><button class="btn btn-ghost" type="button" id="mNo">להשאיר</button></div></div>';
    const VIA = (x) => x.via ? NAME[x.via] : "";
    const line = (x) => ({ paid: ["תשלום" + (x.via ? ", " + VIA(x) : ""), x.amount], renew: ["חיוב חודשי, " + (VIA(x) || NAME.card), x.amount], failed: ["חיוב שלא עבר, " + (VIA(x) || NAME.card), 0], cancel: ["ביטול המנוי", 0], refund: ["החזר", -x.amount], method: [x.via ? "אמצעי תשלום חדש: " + VIA(x) : "אמצעי התשלום הוסר", 0] }[x.type] || [x.type, 0]);
    const inv = (x) => (x.invoice ? /^https:/.test(x.invoice) ? '<a href="' + esc(x.invoice) + '" target="_blank" rel="noopener">לחשבונית</a>' : "חשבונית " + esc(x.invoice) : "") + (isAdmin && ["paid", "renew", "refund"].includes(x.type) ? ' <button class="btn btn-link" type="button" data-inv="' + x.id + '">' + (x.invoice ? "שינוי" : "צירוף חשבונית") + "</button>" : "");
    const hist = '<h3 class="sub-h">היסטוריית חיובים וחשבוניות</h3>' + (r.history.length ? '<ul class="hist">' + r.history.map(x => { const [l, n] = line(x), i = inv(x); return "<li><time>" + day(x.at) + "</time><span>" + l + "</span><b>" + (n ? '<bdi dir="ltr">' + (n < 0 ? "-" : "") + nis(Math.abs(n)) + "</bdi>" : "") + "</b>" + (i ? '<span class="inv">' + i + "</span>" : "") + "</li>"; }).join("") + "</ul>" : '<p class="muted" style="margin:0">עוד לא היו חיובים.</p>') +
      (isAdmin || !r.history.some(x => x.type === "paid" || x.type === "renew") ? "" : '<p class="muted" style="margin:10px 0 0;font-size:15px">חסרה חשבונית? כתבו אל <a href="mailto:segevmkg@gmail.com">segevmkg@gmail.com</a></p>');
    el.innerHTML = '<p style="margin:0 0 6px"><span class="pill ' + (b.open ? "ok" : "bad") + '"><i aria-hidden="true"></i>' + esc(text) + "</span></p>" +
      (isAdmin ? '<p style="margin:0 0 10px">' + b.used.toLocaleString("he-IL") + (b.state === "canceled" ? "" : " מתוך " + b.limit.toLocaleString("he-IL")) + " תשובות</p>" : b.state === "canceled" ? "" : '<p style="margin:0 0 10px">סמי ענה ' + b.used.toLocaleString("he-IL") + " תשובות." + (b.open && b.used >= b.limit * 0.8 ? " אתם מתקרבים לגבול השימוש ההוגן." : "") + "</p>") +
      '<dl class="facts">' + facts.map(([k, v]) => "<div><dt>" + k + "</dt><dd>" + esc(v) + "</dd></div>").join("") + "</dl>" +
      (b.state === "canceled" && (b.refund || b.card) ? "<p>" + (b.refund ? (b.refunded ? "ההחזר בוצע" : "החזר בטיפול") + ": <b>" + b.refund.toFixed(2) + "\u00a0₪</b>, באותה דרך שבה שילמתם. " : "") + (b.card ? b.refunded ? "החיוב החודשי נעצר." : "אנחנו עוצרים את החיוב החודשי." : "") + "</p>" + (isAdmin && !b.refunded && !r.hand ? '<p class="muted">מטופל לבד, אין מה לעשות.</p>' : isAdmin && !b.refunded ? '<p><button class="btn btn-gold" type="button" id="refBtn">טופל' + (b.card ? ": החיוב החודשי נעצר ב-" + (r.firm || "Grow") + (b.refund ? " והכסף הוחזר" : "") : ": הכסף הוחזר") + '</button></p>' : "") : "") +
      (r.todo ? isAdmin ? '<div class="cancelbox"><h3>לטיפול שלך</h3><p>' + esc(r.todo.text) + '.</p>' + (r.hand ? '<button class="btn btn-gold" type="button" id="todoBtn">טופל</button>' : "") + '</div>' : "<p>" + (r.todo.stop === "all" ? "אנחנו עוצרים את החיוב החודשי. " : "") + (r.todo.refund ? "החזר בטיפול: <b>" + nis(r.todo.refund) + "</b>." : "") + "</p>" : "") +
      payBox + methodBox + (payable || r.method ? '<p class="muted" style="margin:14px 0 0;font-size:15px">כל הפרטים על תשלום, החזר וביטול ב<a href="/terms" target="_blank" rel="noopener">תנאי השימוש</a>.</p>' : "") + hist +
      (b.state === "canceled" ? "" : '<div class="cancelbox"><h3>ביטול בכל רגע</h3><p>' + (r.test && r.refund.amount ? "אם תבטלו, הכסף יוחזר לכם במלואו." : r.refund.amount ? "אם תבטלו היום יוחזרו לכם <b>" + r.refund.amount.toFixed(2) + "\u00a0₪</b> על " + r.refund.days + " הימים שנותרו." : r.claimed ? "אם כבר שילמתם ותבטלו, נבדוק ונחזיר את התשלום." : b.paid ? "אין ימים מלאים להחזר, ולא יהיו חיובים נוספים." : "לא שילמתם, אז אין חיוב.") + (b.auto && r.refund.amount ? " לא יהיו חיובים נוספים." : "") + '</p><button class="btn btn-ghost" type="button" id="cancelBtn">ביטול המנוי</button><div id="cancelAsk" hidden><p><b>לבטל עכשיו?</b> ' + (r.test ? "" : "הבוט יפסיק לענות ללקוחות מיד.") + '</p><div class="row"><button class="btn btn-danger" type="button" id="cancelYes">כן, לבטל</button><button class="btn btn-ghost" type="button" id="cancelNo">להשאיר פעיל</button></div></div></div>') +
      (!isAdmin || self ? "" : '<div style="margin-top:16px;display:flex;flex-wrap:wrap;gap:10px">' + (auto ? (r.swap ? '<button class="btn btn-gold" type="button" data-paid="card">הכרטיס החדש חויב</button>' : "") + '<button class="btn btn-ghost" type="button" id="failBtn">החיוב באשראי נכשל</button>' :
        r.test ? (["active", "canceled"].includes(b.state) ? "" : '<button class="btn btn-gold" type="button" data-paid="card">התשלום התקבל ב-Grow</button>') : '<button class="btn btn-gold" type="button" data-paid="card">שילמו באשראי: מתחדש כל חודש</button><button class="btn btn-gold" type="button" data-paid="bit">שילמו בביט: 30 יום</button><button class="btn btn-gold" type="button" data-paid="paypal">שילמו ב-PayPal: 30 יום</button>') + "</div>");
    const cb = document.getElementById("cancelBtn");
    if (cb) {
      const ask = document.getElementById("cancelAsk"), yes = document.getElementById("cancelYes");
      const flip = (on) => { ask.hidden = !on; cb.hidden = on; (on ? document.getElementById("cancelNo") : cb).focus(); };
      cb.onclick = () => flip(true);
      document.getElementById("cancelNo").onclick = () => flip(false);
      yes.onclick = async () => {
        yes.disabled = true;
        try { await api(url + "/cancel", { method: "POST", body: {} }); say("המנוי בוטל"); renderSubscription(t); }
        catch (e) { say(e.message); yes.disabled = false; }
      };
    }
    const mc = document.getElementById("mChange"), mr = document.getElementById("mRemove");
    if (mc || mr) {
      const pick = document.getElementById("mPick"), ask = document.getElementById("mAsk");
      if (mc) mc.onclick = () => { pick.hidden = !pick.hidden; ask.hidden = true; mc.setAttribute("aria-expanded", !pick.hidden); };
      if (mr) mr.onclick = () => { ask.hidden = false; pick.hidden = true; if (mc) mc.setAttribute("aria-expanded", false); document.getElementById("mNo").focus(); };
      document.getElementById("mNo").onclick = () => { ask.hidden = true; (mr || mc).focus(); };
    }
    el.querySelectorAll("[data-method]").forEach(x => x.onclick = async () => {
      const m = x.dataset.method;
      x.disabled = true;
      try { await api(url + "/method", { method: "POST", body: { method: m } }); say(m === "" ? "אמצעי התשלום הוסר" : m === "keep" ? "לא שינינו כלום" : m === "card" ? "עכשיו משלמים עם הכרטיס" : self ? "עכשיו מאשרים ב-PayPal" : "נשמר: " + NAME[m]); await renderSubscription(t); const f = document.getElementById("mChange") || document.getElementById("mRemove"); if (f) f.focus(); }
      catch (e) { say(e.message); x.disabled = false; }
    });
    const bb = document.getElementById("bitBtn");
    if (bb) bb.onclick = () => { const x = document.getElementById("bitBox"); x.hidden = !x.hidden; bb.setAttribute("aria-expanded", !x.hidden); };
    // תשלום אוטומטי: השרת פותח דף אישי, וחוזרים ממנו לכאן
    el.querySelectorAll("[data-grow]").forEach(x => { if (isAdmin) { x.disabled = true; return; } x.onclick = async () => {
      x.disabled = true; say("פותחים את דף התשלום…");
      try { location.href = (await api(url + "/pay", { method: "POST", body: { via: x.dataset.grow } })).url; }
      catch (e) { say(e.message); x.disabled = false; }
    }; });
    clearTimeout(payTimer);
    if (r.waiting && !isAdmin && payLooks++ < 40) payTimer = setTimeout(() => { if (el.isConnected && !document.hidden) renderSubscription(t); }, 6000);
    let via = "";
    el.querySelectorAll("[data-via]").forEach(x => x.addEventListener("click", () => { via = x.dataset.via; }));
    const cl = document.getElementById("claimBtn");
    if (cl) cl.onclick = async () => {
      cl.disabled = true;
      try { await api(url + "/claim", { method: "POST", body: { via } }); cl.textContent = "דיווחתם ששילמתם ✓"; say(b.open ? "קיבלנו. נבדוק את התשלום ונעדכן כאן." : "קיבלנו. הבוט יופעל אחרי בדיקת התשלום."); }
      catch (e) { say(e.message); cl.disabled = false; }
    };
    const admin = (btn, ask, path, body, done) => { if (btn) btn.onclick = async () => {
      if (!confirm(ask)) return;
      btn.disabled = true;
      try { const x = await api("/api/tenants/" + encodeURIComponent(id) + path, { method: "POST", body }); say(done); renderSubscription(x.tenant); }
      catch (e) { say(e.message); btn.disabled = false; }
    }; };
    const byId = (x) => document.getElementById(x);
    el.querySelectorAll("[data-paid]").forEach(x => admin(x, "לאשר שהתשלום נכנס?", "/paid", { via: x.dataset.paid }, "המנוי הופעל"));
    admin(byId("refBtn"), b.card ? "לאשר שהחיוב החודשי נעצר ב-" + (r.firm || "Grow") + (b.refund ? " ושהכסף הוחזר" : "") + "?" : "לאשר שהכסף הוחזר ללקוח?", "/refunded", {}, "סומן שטופל");
    admin(byId("todoBtn"), "לאשר שזה טופל?", "/todo-done", {}, "סומן שטופל");
    admin(byId("failBtn"), "החיוב לא עבר? הבוט יפסיק לענות עד שהלקוח ישלם.", "/card-failed", {}, "סומן שהחיוב נכשל");
    el.querySelectorAll("[data-inv]").forEach(x => x.onclick = async () => {
      const v = prompt("מדביקים קישור לחשבונית, או מספר חשבונית:");
      if (v === null) return;
      try { const y = await api("/api/tenants/" + encodeURIComponent(id) + "/invoice", { method: "POST", body: { row: x.dataset.inv, invoice: v } }); say("החשבונית נשמרה"); renderSubscription(y.tenant); }
      catch (e) { say(e.message); }
    });
  }

  function renderPlan(t, leads) {
    const box = document.getElementById("planBox");
    if (!t.plan) { box.hidden = true; return; }
    box.hidden = false;
    if (t.plan.id === "bot") { document.getElementById("view-pay").append(box); document.getElementById("v-pay").hidden = false; return renderSubscription(t); }
    const tg = t.target || {};
    let h = '<p style="margin:0 0 6px">מסלול <b>' + esc(t.plan.name) + "</b> · עד " + t.plan.leads.toLocaleString("he-IL") + " לידים בחודש" + (t.plan.trial ? ' · <span class="pill ok"><i aria-hidden="true"></i>תקופת ניסיון, ללא תשלום</span>' : "") + "</p>" +
      (tg.sectors?.length ? '<p style="margin:0 0 12px">לידים מתחומים: ' + esc(tg.sectors.join(", ")) + (tg.regions ? " · אזור: " + esc(tg.regions) : "") + "</p>" : "");
    if (t.approved === false) h += '<p class="muted" style="margin:0">מערכת הלידים תיפתח מיד אחרי אישור החשבון.</p>';
    else if (leads) h += '<div class="secret"><div>מערכת הלידים שלך מוכנה. המערכת מאתרת לידים חדשים כל בוקר ב-8.</div>' +
      '<div style="margin-top:10px">כתובת</div><code>' + esc(leads.url) + "</code>" +
      '<div style="margin-top:10px">מייל</div><code>' + esc(leads.email) + "</code>" +
      '<div style="margin-top:10px">סיסמה</div><code>' + esc(leads.password) + "</code>" +
      '<div class="row" style="margin-top:12px"><a class="btn btn-gold" href="' + esc(leads.url) + '" target="_blank" rel="noopener">כניסה למערכת הלידים</a><button class="btn btn-ghost" data-copy="' + esc(leads.password) + '">העתקת הסיסמה</button></div></div>';
    else if (t.b2b?.ok) h += '<p style="margin:0"><span class="pill ok"><i aria-hidden="true"></i>מערכת הלידים נפתחה</span></p>';
    else if (t.b2b?.error) h += '<p style="margin:0 0 10px"><span class="pill bad"><i aria-hidden="true"></i>פתיחת מערכת הלידים נכשלה</span> <span class="muted">' + esc(t.b2b.error) + "</span></p>" +
      (isAdmin ? '<button class="btn btn-ghost" id="b2bRetry">לנסות שוב</button><div class="err" id="b2bErr" role="alert"></div>' : '<p class="muted" style="margin:0">אנחנו מטפלים בזה.</p>');
    else h += '<p class="muted" style="margin:0">מערכת הלידים בהקמה.</p>';
    document.getElementById("planInfo").innerHTML = h;
    wireCopy(box);
    const rb = document.getElementById("b2bRetry");
    if (rb) rb.onclick = async () => {
      rb.disabled = true;
      try { const r = await api("/api/tenants/" + encodeURIComponent(id) + "/leads-account", { method: "POST", body: {} }); renderPlan(r.tenant, null); say(r.tenant.b2b?.ok ? "מערכת הלידים נפתחה" : "עדיין נכשל"); }
      catch (er) { document.getElementById("b2bErr").textContent = er.message; rb.disabled = false; }
    };
  }

  function renderPending(t) {
    const hero = document.getElementById("hero");
    const c = t.contact || {};
    mood(isAdmin ? "remind" : "listen");
    document.getElementById("cur").textContent = isAdmin ? "העסק הזה מחכה לאישור שלך." : "עוד לא אישרו את החשבון. בינתיים אפשר ללמד אותי על העסק.";
    hero.innerHTML = isAdmin
      ? "<h2>עסק חדש ממתין לאישור שלך</h2>" +
        '<p style="margin:0 0 6px">' + esc(t.name) + (c.name ? " · " + esc(c.name) : "") + " · " + esc(phone(t.ownerNumber)) + (c.email ? " · " + esc(c.email) : "") + "</p>" +
        (t.plan ? '<p style="margin:0 0 6px">מסלול <b>' + esc(t.plan.name) + "</b>" + (t.plan.leads ? " · " + t.plan.leads.toLocaleString("he-IL") + " לידים בחודש" : "") + " · " + t.plan.price.toLocaleString("he-IL") + " ₪ (כרגע בניסיון, 0 ₪)</p>" : "") +
        (c.source ? '<p style="margin:0 0 6px">הגיעו מ: <b>' + esc(c.source) + "</b></p>" : "") +
        (t.agreed ? '<p style="margin:0 0 6px">אישרו את תנאי השימוש: <b>' + new Date(t.agreed.at).toLocaleString("he-IL", { day: "numeric", month: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }) + "</b>, נוסח " + esc(t.agreed.version) + "</p>" : "") +
        (t.target ? '<p style="margin:0 0 6px">רוצים לקוחות מ: ' + esc((t.target.sectors || []).join(", ")) + (t.target.regions ? " · אזור: " + esc(t.target.regions) : "") + "</p>" : "") +
        '<p class="muted" style="margin:0 0 16px">' + (t.plan?.id === "bot" ? "באישור הלקוח מקבל הודעה בוואטסאפ שאפשר להתחבר." : "באישור נפתח להם אוטומטית חשבון במערכת הלידים (איתור יומי ב-8 בבוקר), והם יוכלו לחבר את הוואטסאפ.") + '</p>' +
        '<div class="row"><button class="btn btn-primary" id="approve">אישור החשבון</button><button class="btn btn-danger" id="reject">דחייה ומחיקה</button></div><div class="err" id="aperr" role="alert"></div>'
      : '<div class="center"><div class="spin" aria-hidden="true"></div><h2 style="margin:16px 0 4px">החשבון ממתין לאישור</h2>' +
        '<p class="muted" style="margin:0">האישור מגיע תוך 10 שעות, ואז יופיע כאן החיבור לוואטסאפ. בינתיים אפשר למלא בלשונית ״מה סמי יודע על העסק״ את המוצרים, המחירים וההנחיות.</p></div>';
    if (!isAdmin) return;
    hero.style.margin = "16px 0"; main.querySelector(".conn-head").after(hero); // האישור ראשון במסך, בלי לגלול
    document.getElementById("approve").onclick = async (e) => {
      e.target.disabled = true;
      try { await api("/api/tenants/" + encodeURIComponent(id) + "/approve", { method: "POST", body: {} }); await renderConn(id); say("החשבון אושר");
        main.querySelector(".conn-head").insertAdjacentHTML("afterend", '<div class="card donebox" id="okd" style="margin:16px 0"><img src="/media/pose-done.webp" alt="" width="360" height="520"><div><b>החשבון אושר ✓</b><p class="muted" style="margin:4px 0 0">עכשיו העסק נכנס לאזור שלו עם מספר הטלפון ומחבר את הוואטסאפ.</p></div></div>'); }
      catch (er) { document.getElementById("aperr").textContent = er.message; e.target.disabled = false; }
    };
    document.getElementById("reject").onclick = async () => {
      if (!confirm("לדחות את ההרשמה ולמחוק את החשבון?")) return;
      try { await api("/api/tenants/" + encodeURIComponent(id), { method: "DELETE" }); location.hash = "#/sami"; }
      catch (er) { document.getElementById("aperr").textContent = er.message; }
    };
  }

  function renderHero(s) {
    const hero = document.getElementById("hero");
    mood(payState ? "remind" : s.status === "connected" ? "" : s.status === "qr" ? "remind" : "focus");
    document.getElementById("cur").textContent = s.status === "wrong" ? "חובר כאן מספר של עסק אחר, אז אני לא עונה." : s.status === "paused" ? "הוואטסאפ מחובר, אבל אני לא עונה עד שהמנוי יחודש." : s.status === "connected" ? "הכול מחובר ואני עונה לפניות. " + (isAdmin ? "" : "אתם לא תוכלו בלעדיי.") : s.status === "qr" ? "כדי שאתחיל לענות, צריך לחבר את הוואטסאפ." : "החיבור עולה, עוד רגע.";
    if (s.status === "qr" && s.qrDataUrl) {
      const film = document.getElementById("howto"); // עוד לא מחובר: סרטון ההדרכה פתוח מראש
      if (!film.dataset.seen) { film.dataset.seen = "1"; film.open = true; film.querySelector("b").textContent = "איך מחברים? סרטון קצר"; }
      hero.innerHTML =
        "<h2>נשאר צעד אחד: לחבר את הוואטסאפ</h2>" +
        '<p style="margin:0 0 12px">החשבון מאושר. סמי יתחיל לענות רק אחרי שמחברים את המספר של העסק. עושים את זה פעם אחת, עם הטלפון של העסק ביד.</p>' +
        '<p class="hint" style="margin:0 0 14px"><b>לפני שמחברים:</b> החיבור הוא כמכשיר מקושר ולא חיבור רשמי של וואטסאפ, ולכן וואטסאפ יכולה להגביל או לחסום מספר. אם זה קורה: מנתקים את סמי ב״מכשירים מקושרים״, ומבקשים מוואטסאפ בדיקה חוזרת מתוך האפליקציה. כדאי לגבות את השיחות לפני שמתחברים.</p>' +
        '<div class="tabs" role="tablist" aria-label="דרך החיבור">' +
          '<button role="tab" id="t-scan" aria-controls="p-scan">סריקה ממחשב (מומלץ)</button>' +
          '<button role="tab" id="t-code" aria-controls="p-code">קוד, כשיש רק טלפון</button>' +
        "</div>" +
        '<div id="p-code" role="tabpanel" aria-labelledby="t-code">' +
          '<div class="tip"><img src="/media/face-answer.webp" alt="" width="64" height="64"><div><p><b>יש לידכם מחשב, טאבלט או עוד טלפון?</b> סריקה קלה יותר, ולא צריך להקליד קוד.</p><button class="btn btn-ghost" type="button" id="toScan">לחיבור בסריקה</button></div></div>' +
          '<ol class="steps">' +
          "<li><span>כתבו כאן את מספר הוואטסאפ שרוצים לחבר, ולחצו <b>קבלת קוד</b>. ממשיכים בטלפון של אותו מספר.</span></li>" +
          "<li><span>בוואטסאפ: <b>הגדרות</b> ← <b>מכשירים מקושרים</b> ← <b>קישור מכשיר</b>.</span></li>" +
          "<li><span>למטה במסך הסריקה: <b>״קישור באמצעות מספר טלפון במקום זאת״</b> — והקלידו את הקוד.</span></li></ol>" +
          '<form id="pf" class="row" style="margin-top:12px" novalidate><label class="sr" for="pph">מספר הוואטסאפ לחיבור</label>' +
          '<input id="pph" type="tel" inputmode="tel" autocomplete="off" placeholder="054-0000000" value="' + esc(s.owner ? phone(s.owner) : "") + '" style="flex:1;min-width:190px">' +
          '<button class="btn btn-primary" type="submit">קבלת קוד</button></form>' +
          '<div class="err" id="perr" role="alert"></div><div id="pcode" aria-live="polite"></div>' +
        "</div>" +
        '<div id="p-scan" role="tabpanel" aria-labelledby="t-scan"><div class="hero">' +
          '<img class="qr" src="' + s.qrDataUrl + '" alt="קוד QR לחיבור וואטסאפ — סרקו אותו מהטלפון">' +
          '<div><ol class="steps">' +
          "<li><span>פתחו את הדף הזה במחשב, בטאבלט או בטלפון אחר: <b><bdi>" + esc(location.host) + "/login</bdi></b>. נכנסים שם עם אותו מספר טלפון.</span></li>" +
          "<li><span>בטלפון של העסק, בוואטסאפ: <b>הגדרות</b> ← <b>מכשירים מקושרים</b> ← <b>קישור מכשיר</b>.</span></li>" +
          "<li><span>כוונו את הטלפון לקוד שעל המסך. זהו — הסוכן מתחיל לענות.</span></li></ol>" +
          '<p class="muted" style="font-size:14px;margin:8px 0 0">הקוד מתחדש לבד כל כמה שניות.</p></div></div></div>';
      const tabs = { code: ["t-code", "p-code"], scan: ["t-scan", "p-scan"] };
      const show = (k) => {
        heroTab = k;
        for (const [name, [tb, pn]] of Object.entries(tabs)) {
          const on = name === k;
          document.getElementById(tb).setAttribute("aria-selected", String(on));
          document.getElementById(tb).tabIndex = on ? 0 : -1;
          document.getElementById(pn).hidden = !on;
        }
      };
      document.getElementById("t-code").onclick = () => show("code");
      document.getElementById("t-scan").onclick = document.getElementById("toScan").onclick = () => show("scan");
      hero.querySelector(".tabs").onkeydown = (e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") { const k = heroTab === "code" ? "scan" : "code"; show(k); document.getElementById(tabs[k][0]).focus(); }
      };
      show(heroTab);
      showCode(s);
      document.getElementById("pf").onsubmit = async (e) => {
        e.preventDefault();
        const btn = e.target.querySelector("button"), err = document.getElementById("perr");
        btn.disabled = true; err.textContent = "";
        try {
          const r = await api("/api/tenants/" + encodeURIComponent(id) + "/pair", { method: "POST", body: { phone: document.getElementById("pph").value } });
          const pc = document.getElementById("pcode"); pc.dataset.code = r.code; pc.innerHTML = codeBox(r.code, document.getElementById("pph").value); document.getElementById("perr").textContent = ""; say("הקוד מוכן: " + r.code.split("").join(" "));
        } catch (er) { err.textContent = er.message; }
        finally { btn.disabled = false; }
      };
    } else if (s.status === "wrong") {
      hero.innerHTML = '<h2 style="margin:0 0 8px">חובר כאן מספר לא נכון</h2>' +
        '<p style="margin:0 0 12px">החשבון הזה שייך למספר <b><bdi>' + esc(phone(s.owner)) + "</bdi></b>, אבל חובר אליו הוואטסאפ של <b><bdi>" + esc(phone(s.me)) + "</bdi></b>. סמי לא עונה כאן עד שמחליפים.</p>" +
        '<p class="muted" style="margin:0 0 14px">לוחצים על הכפתור, ואז מחברים עם הטלפון של <bdi>' + esc(phone(s.owner)) + '</bdi>. השיחות של המספר השני יימחקו מהחשבון הזה. בטלפון עצמו לא נמחק כלום.</p>' +
        '<button class="btn btn-primary" type="button" id="fixnum">ניתוק וחיבור המספר הנכון</button><div class="err" id="fixerr" role="alert"></div>';
      document.getElementById("fixnum").onclick = async (e) => {
        e.target.disabled = true;
        try { await api("/api/tenants/" + encodeURIComponent(id) + "/disconnect", { method: "POST", body: {} }); lastStatus = null; say("נותק. עכשיו מחברים את המספר הנכון"); refresh(); }
        catch (er) { document.getElementById("fixerr").textContent = er.message; e.target.disabled = false; }
      };
    } else if (s.status === "paused") {
      hero.innerHTML = '<h2 style="margin:0 0 4px">הוואטסאפ מחובר, וסמי מחכה</h2><p class="muted" style="margin:0">המספר ' + esc(phone(s.me)) + " נשאר מחובר. סמי יחזור לענות כשהמנוי יחודש, ולא צריך לחבר מחדש.</p>";
    } else if (s.status === "connected") {
      hero.innerHTML = '<div class="center"><div class="big-ok" aria-hidden="true">✓</div><h2 style="margin:16px 0 4px">מחובר ועונה</h2>' +
        '<p class="muted" style="margin:0">הסוכן עונה עכשיו לפניות שמגיעות ל-' + esc(phone(s.me)) + ".</p></div>";
    } else {
      hero.innerHTML = '<div class="center"><div class="spin" aria-hidden="true"></div><p class="muted" style="margin:16px 0 0">' + esc(s.lastEvent || "מתחבר…") + "</p></div>";
    }
  }

  function renderBiz(t) {
    const box = document.getElementById("biz");
    const p = JSON.parse(JSON.stringify(t.profile || { kind: "business", faq: [] }));
    p.faq = p.faq || [];
    const f = (key, label, hint, ph, type = "text") =>
      '<div class="field"><label for="b-' + key + '">' + label + (hint ? '<span class="hint">' + hint + "</span>" : "") + "</label>" +
      (type === "area"
        ? '<textarea id="b-' + key + '" rows="3" placeholder="' + esc(ph) + '">' + esc(p[key] || "") + "</textarea>"
        : '<input id="b-' + key + '" type="' + type + '" placeholder="' + esc(ph) + '" value="' + esc(p[key] || "") + '">') + "</div>";
    const H = (x) => '<h3 style="font-size:20px;margin:28px 0 12px">' + x + "</h3>";
    // "בשיטת CureMindset" היא התוכן של קטי, ומוצגת רק בחיבור שלה. לקוח מגדיר רק את העסק שלו.
    const cure = !!t.adminOwned || p.kind === "curemindset";
    const kindNow = () => box.querySelector("input[name=kind]:checked")?.value || "business";
    box.innerHTML =
      (!cure ? '<p class="hint" style="margin:0 0 14px">לא צריך לכתוב תשובות. ספרו על העסק במילים שלכם, וסמי מנהל שיחה חופשית וכותב כל הודעה בעצמו. מה שלא כתוב כאן הוא לא ממציא, אלא מעביר אליכם.</p>' : '<fieldset class="kind"><legend class="sr">איך הבוט עונה</legend>' +
        '<label class="opt"><input type="radio" name="kind" value="curemindset"' + (p.kind === "curemindset" ? " checked" : "") + '><span><b>בשיטת CureMindset</b><span class="hint">התשובות הרגשיות של קטי, עם הזמנה לשיחה עם קטי.</span></span></label>' +
        '<label class="opt"><input type="radio" name="kind" value="business"' + (p.kind !== "curemindset" ? " checked" : "") + '><span><b>לפי העסק שלי</b><span class="hint">הבוט עונה רק לפי מה שכתוב כאן. מה שלא כתוב — הוא לא ממציא, אלא מעביר אלייך.</span></span></label>' +
      "</fieldset>") +
      '<div class="field"><label for="b-botName">שם העוזרת / הסוכן<span class="hint">מוצג בלוח הבקרה שלך.</span></label><input id="b-botName" type="text" maxlength="30" value="' + esc(p.botName || "") + '"></div>' +
      '<div class="field"><span>האווטאר שלך<span class="hint">אפשר לבחור דמות אחרת או להעלות תמונה.</span></span><div class="avs" id="avs"></div>' +
        '<label class="btn btn-ghost" for="avfile">העלאת תמונה</label><input id="avfile" type="file" accept="image/png,image/jpeg,image/webp" class="sr"><span class="muted" id="avmsg" role="status"></span></div>' +
      '<div id="bizFields">' +
        H("מה אתם מציעים") +
        f("businessName", "שם העסק", "", "למשל: סטודיו נועה ליוגה") +
        f("businessType", "התחום", "", "למשל: סטודיו ליוגה, קוסמטיקה, עריכת דין") +
        f("services", "מוצרים, שירותים ומחירים", "כל אחד בשורה. מכאן סמי עונה על ״מה יש לכם״ ו״כמה עולה״.", "טיפול פנים, שעה, 280 ₪", "area") +
        f("about", "על העסק במשפט או שניים", "המשפט הראשון מופיע בהודעת הפתיחה.", "שיעורי יוגה לנשים בחיפה, בקבוצות קטנות.", "area") +
        f("audience", "מי הלקוחות שלכם", "", "למשל: בעלי עסקים קטנים") +
        H("איך סמי עונה") +
        '<div class="field"><label for="b-goal">מה המטרה של השיחה</label>' + pick("b-goal", ["", ...GOALS], p.goal || "") + "</div>" +
        '<div class="field"><label for="b-tone">סגנון הכתיבה</label>' + pick("b-tone", ["", ...TONES], p.tone || "") + "</div>" +
        f("avoid", "מה אסור לסמי להגיד", "", "למשל: לא להבטיח הנחות", "area") +
        f("salesNotes", "הנחיות נוספות לשיחה", "מה להדגיש, מה לשאול ולאן להוביל. סמי כותב כל הודעה בעצמו.", "למשל: לשאול קודם מה הלקוח צריך, ואז להציע שיחת התאמה.", "area") +
        H("פרטים שימושיים") +
        f("hours", "שעות פעילות", "", "א׳-ה׳ 8:00-21:00") +
        f("address", "כתובת", "", "הנביאים 12, חיפה") +
        f("bookingLink", "קישור לקביעת תור או להזמנה", "", "calendly.com/…", "url") +
        f("website", "אתר", "", "www…", "url") +
        '<details id="extra" style="margin-top:24px"><summary style="cursor:pointer;font-weight:600;padding:12px 0">תוספות לסמי (לא חובה)</summary>' +
        '<p class="muted" style="margin:0 0 12px;font-size:15px">רק אם יש מידע שחשוב שסמי ידע. הוא לא מעתיק את מה שכתוב כאן, אלא משתמש בו ועונה במילים שלו.</p>' +
        f("greeting", "איך להציג את העסק בפתיחה", "", "כאן הסטודיו של נועה") +
        f("handoffText", "מי חוזר ללקוח שמבקש לדבר עם אדם, ומתי", "", "נועה חוזרת באותו יום") +
        '<h3 style="font-size:17px;margin:24px 0 6px">מידע לשאלות נפוצות</h3>' +
        '<div class="genbox"><button class="btn btn-gold" type="button" id="genBtn">ליצור שאלות ותשובות מהפרטים שכתבתי</button>' +
        '<p class="muted" id="genMsg" role="status" style="margin:8px 0 0;font-size:14px">לפי מה שכתבתם למעלה. אחר כך רק עוברים, מתקנים ושומרים.</p></div>' +
        '<div id="faqList"></div><button class="btn btn-ghost" type="button" id="faqAdd">＋ שאלה ותשובה</button></details>' +
      "</div>" +
      '<div class="row" style="margin-top:22px"><button class="btn btn-primary" id="bizSave">שמירה</button><span class="muted" id="bizMsg" role="status"></span></div>' +
      '<div class="tester"><h3 style="font-size:17px;margin:0 0 6px">לבדוק מה הבוט יענה</h3>' +
        '<p class="muted" style="margin:0 0 12px;font-size:15px">כותבים הודעה כמו לקוח. זה לא נשלח בוואטסאפ, ובודק את מה שכתוב כרגע, גם לפני שמירה.</p>' +
        '<div id="tlog" class="tlog" aria-live="polite"></div>' +
        '<form id="tf" class="row" novalidate><label class="sr" for="tin">הודעת בדיקה</label><input id="tin" type="text" placeholder="למשל: כמה עולה שיעור ניסיון?" style="flex:1;min-width:200px">' +
        '<button class="btn btn-gold" type="submit">שליחה</button><button class="btn btn-ghost" type="button" id="tnew">שיחה חדשה</button></form></div>';

    const fields = ["botName", "businessName", "businessType", "services", "about", "audience", "goal", "tone", "avoid", "hours", "address", "bookingLink", "website", "greeting", "handoffText", "salesNotes"];
    const showFields = () => { document.getElementById("bizFields").hidden = kindNow() === "curemindset"; };
    box.querySelectorAll("input[name=kind]").forEach(r => r.onchange = showFields);
    showFields();

    const current = () => ({ ...p, kind: kindNow(),
      botName: document.getElementById("b-botName").value.trim(),
      businessType: document.getElementById("b-businessType").value, businessName: document.getElementById("b-businessName").value,
      about: document.getElementById("b-about").value });
    function drawAvatars() {
      const cur = current(), own = isCurety(t, cur);
      const list = Object.keys(AVATARS).map(k => [k, AVATARS[k].label, AVATARS[k].src]);
      if (own) list.unshift(["curety", "קיורטי", CURETY_SRC]);
      if ((p.avatar || "").indexOf("data:") === 0) list.push([p.avatar, "התמונה שלי", p.avatar]);
      const chosen = p.avatar || (own ? "curety" : suggestFor(cur));
      const wrap = document.getElementById("avs");
      wrap.innerHTML = list.map((a, i) => '<button type="button" class="av" data-i="' + i + '" aria-pressed="' + (a[0] === chosen) + '"><span></span>' + esc(a[1]) + "</button>").join("");
      wrap.querySelectorAll(".av").forEach(b => {
        const a = list[+b.dataset.i];
        b.querySelector("span").style.backgroundImage = 'url("' + a[2] + '")';
        b.onclick = () => { p.avatar = a[0]; drawAvatars(); };
      });
      dress(lookOf(t, cur));
    }
    ["b-botName", "b-businessType", "b-businessName", "b-about"].forEach(k => document.getElementById(k).addEventListener("change", drawAvatars));
    box.querySelectorAll("input[name=kind]").forEach(r => r.addEventListener("change", drawAvatars));
    document.getElementById("avfile").onchange = (e) => {
      const file = e.target.files[0], msg = document.getElementById("avmsg");
      if (!file) return;
      const img = new Image(), reader = new FileReader();
      img.onload = () => {
        const c = document.createElement("canvas"); c.width = c.height = 320;
        const side = Math.min(img.width, img.height);
        c.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 320, 320);
        p.avatar = c.toDataURL("image/jpeg", 0.8); drawAvatars(); msg.textContent = "שומר את התמונה…";
        api("/api/tenants/" + encodeURIComponent(id), { method: "PATCH", body: { profile: { avatar: p.avatar } } })
          .then(r => { if (r.tenant.profile.avatar !== p.avatar) throw new Error("התמונה לא נשמרה. נסו תמונה אחרת."); t.profile = r.tenant.profile; msg.textContent = "התמונה נשמרה ✓"; say("התמונה נשמרה"); })
          .catch(er => { msg.textContent = er.message; });
      };
      img.onerror = () => { msg.textContent = "לא הצלחתי לקרוא את התמונה."; };
      reader.onload = () => { img.src = reader.result; };
      reader.readAsDataURL(file);
    };
    drawAvatars();

    function drawFaq() {
      const list = document.getElementById("faqList");
      list.innerHTML = p.faq.map((q, i) =>
        '<div class="faq"><label class="sr" for="fq' + i + '">שאלה ' + (i + 1) + '</label><input id="fq' + i + '" data-i="' + i + '" data-k="q" placeholder="שאלה" value="' + esc(q.q) + '">' +
        '<label class="sr" for="fa' + i + '">תשובה ' + (i + 1) + '</label><textarea id="fa' + i + '" data-i="' + i + '" data-k="a" rows="2" placeholder="תשובה"' + (/\\[להשלים/.test(q.a) ? ' class="todo" aria-describedby="todoNote"' : "") + ">" + esc(q.a) + "</textarea>" +
        '<button class="btn btn-link" type="button" data-del="' + i + '" aria-label="מחיקת שאלה ' + (i + 1) + '">מחיקה</button></div>').join("");
      list.querySelectorAll("[data-k]").forEach(el => el.oninput = () => { p.faq[+el.dataset.i][el.dataset.k] = el.value; });
      list.querySelectorAll("[data-del]").forEach(b => b.onclick = () => { p.faq.splice(+b.dataset.del, 1); drawFaq(); });
    }
    drawFaq();
    document.getElementById("genBtn").onclick = async (e) => {
      const btn = e.currentTarget, msg = document.getElementById("genMsg");
      btn.disabled = true; msg.textContent = "יוצרת טיוטה…";
      try {
        const r = await api("/api/tenants/" + encodeURIComponent(id) + "/generate", { method: "POST", body: { profile: draft() } });
        const have = new Set(p.faq.map(x => x.q.trim()));
        const added = r.faq.filter(x => !have.has(x.q.trim()));
        p.faq.push(...added);
        if (!document.getElementById("b-greeting").value.trim() && r.greeting) document.getElementById("b-greeting").value = r.greeting;
        if (!document.getElementById("b-handoffText").value.trim() && r.handoffText) document.getElementById("b-handoffText").value = r.handoffText;
        drawFaq();
        const todo = p.faq.filter(x => /\\[להשלים/.test(x.a)).length;
        msg.textContent = (r.source === "ai" ? "✨ ה-AI כתב " : "✨ הוכנו ") + added.length + " שאלות ותשובות." +
          (todo ? " השלימי את מה שמסומן [להשלים] — הבוט לא ישלח תשובה כזו עד שתושלם." : "") + " אל תשכחי ללחוץ שמירה.";
        say(msg.textContent);
      } catch (er) { msg.textContent = er.message; }
      finally { btn.disabled = false; }
    };
    document.getElementById("faqAdd").onclick = () => { p.faq.push({ q: "", a: "" }); drawFaq(); document.getElementById("fq" + (p.faq.length - 1)).focus(); };

    const draft = () => {
      const out = { ...p, kind: kindNow() };
      for (const k of fields) out[k] = document.getElementById("b-" + k).value;
      out.faq = p.faq.filter(x => x.q.trim() && x.a.trim());
      return out;
    };
    document.getElementById("bizSave").onclick = async () => {
      const msg = document.getElementById("bizMsg");
      try { const r = await api("/api/tenants/" + encodeURIComponent(id), { method: "PATCH", body: { profile: draft() } }); t.profile = r.tenant.profile; msg.textContent = "נשמר ✓"; say("נשמר"); }
      catch (er) { msg.textContent = er.message; }
    };

    let fresh = true;
    const tlog = document.getElementById("tlog");
    const bubble = (who, text, tag) => {
      const d = document.createElement("div"); d.className = "bub " + who; d.textContent = text;
      if (tag) { const s2 = document.createElement("small"); s2.textContent = tag; d.appendChild(s2); }
      tlog.appendChild(d); tlog.scrollTop = tlog.scrollHeight;
    };
    document.getElementById("tnew").onclick = () => { tlog.innerHTML = ""; fresh = true; document.getElementById("tin").focus(); };
    document.getElementById("tf").onsubmit = async (e) => {
      e.preventDefault();
      const inp = document.getElementById("tin"), text = inp.value.trim();
      if (!text) return;
      bubble("me", text); inp.value = "";
      try {
        const r = await api("/api/tenants/" + encodeURIComponent(id) + "/preview", { method: "POST", body: { text, profile: draft(), reset: fresh } });
        fresh = false;
        bubble("bot", r.reply, r.unanswered ? "לא נמצאה תשובה — יועבר אלייך" : r.human ? "מועבר אלייך" : r.alert ? "התראת מצוקה" : "");
      } catch (er) { bubble("bot", er.message); }
    };
  }

  // הקוד שעל המסך הוא תמיד הקוד התקף כרגע, גם אם ביקשו אותו ממסך אחר.
  function showCode(s) {
    const box = document.getElementById("pcode"), err = document.getElementById("perr");
    if (!box || document.querySelector("#pf button")?.disabled) return;
    if ((box.dataset.code || "") !== (s.pairingCode || "")) { box.dataset.code = s.pairingCode || ""; box.innerHTML = s.pairingCode ? codeBox(s.pairingCode, s.pairTo) : ""; }
    if (err && s.pairNote) err.textContent = s.pairNote;
  }
  function codeBox(code, num) {
    return '<div class="secret center" style="margin-top:14px"><div>הקוד להקלדה בוואטסאפ</div>' +
      '<code class="codebig" style="direction:ltr">' + esc(code) + "</code>" +
      '' + (num ? '<p style="margin:0 0 8px"><b>מקלידים רק בוואטסאפ של <bdi>' + esc(phone(String(num).replace(/\\D/g, "").replace(/^0/, "972"))) + "</bdi></b>. בוואטסאפ של מספר אחר החיבור ייכשל.</p>" : "") + '<div class="muted" style="font-size:14px">מקלידים משמאל לימין, בדיוק כמו כאן. הקוד מתאים לניסיון אחד ולכמה דקות. לניסיון נוסף לוחצים שוב "קבלת קוד".</div></div>';
  }

  // הפרטים שהלקוח מסר בהרשמה: רואה, מתקן ושומר.
  function renderMe(t) {
    const c = t.contact || {}, box = document.getElementById("meForm");
    const f = (k, label, v, max, type, auto) => '<div class="field"><label for="' + k + '">' + label + '</label><input id="' + k + '" type="' + type + '" autocomplete="' + auto + '" maxlength="' + max + '" value="' + esc(v || "") + '"></div>';
    box.innerHTML = '<form id="mf" novalidate>' + f("meBiz", "שם העסק", t.name, 60, "text", "organization") + f("meName", "השם שלך", c.name, 60, "text", "name") + f("meMail", "מייל", c.email, 120, "email", "email") +
      '<p style="margin:0 0 4px">מספר הוואטסאפ: <b><bdi id="meTel">' + esc(phone(t.ownerNumber)) + '</bdi></b></p><p class="muted" style="margin:0 0 16px;font-size:14px">לשם נשלח קוד הכניסה. משנים אותו בהגדרות, למטה.</p>' +
      '<button class="btn btn-primary" type="submit">שמירת הפרטים</button><div class="err" id="meErr" role="alert"></div></form>' +
      (t.billing && !t.test ? '<details id="leave" style="margin-top:20px"><summary>מחיקת החשבון</summary><p>הפרטים, מה שכתבתם לסמי וההיסטוריה נמחקים, והוואטסאפ מתנתק מסמי. אי אפשר לשחזר. השיחות בטלפון שלכם נשארות.</p><p class="muted">שמרו קודם את הקבלות שלכם.</p><div class="field"><label for="leaveWord">כדי לאשר כותבים: מחיקה</label><input id="leaveWord" type="text" autocomplete="off" maxlength="20"></div><button class="btn btn-ghost" type="button" id="leaveBtn">מחיקת החשבון</button><div class="err" id="leaveErr" role="alert"></div></details>' : "");
    const el = (i) => document.getElementById(i), btn = box.querySelector("button");
    if (el("leaveBtn")) el("leaveBtn").onclick = async () => {
      el("leaveBtn").disabled = true; el("leaveErr").textContent = "";
      try { await api("/api/tenants/" + encodeURIComponent(id) + "/leave", { method: "POST", body: { confirm: el("leaveWord").value } }); clearInterval(timer); location.href = "/"; }
      catch (er) { el("leaveErr").textContent = er.message; el("leaveBtn").disabled = false; }
    };
    el("mf").oninput = () => { btn.textContent = "שמירת הפרטים"; el("meErr").textContent = ""; };
    el("mf").onsubmit = async (e) => {
      e.preventDefault(); btn.disabled = true; el("meErr").textContent = "";
      const name = el("meBiz").value.trim(), renamed = name !== t.name;
      try {
        // שם העסק הוא גם השם שסמי מציג ללקוחות, ולכן הוא משתנה בשני המקומות.
        const r = await api("/api/tenants/" + encodeURIComponent(id), { method: "PATCH", body: { name, contact: { name: el("meName").value, email: el("meMail").value }, ...(renamed && { profile: { businessName: name } }) } });
        t = r.tenant; el("nm").textContent = t.name; if (renamed) el("b-businessName").value = name;
        btn.textContent = "נשמר ✓"; say("הפרטים נשמרו");
      } catch (er) { el("meErr").textContent = er.message; }
      finally { btn.disabled = false; }
    };
  }

  function renderSettings(t, ai, isPrivate) {
    const sets = document.getElementById("sets");
    const sw = (key, title, sub, on) => '<div class="setting"><div><div class="t" id="l-' + key + '">' + title + '</div><div class="muted" style="font-size:14px">' + sub + "</div></div>" +
      '<button class="switch" role="switch" aria-checked="' + (on ? "true" : "false") + '" aria-labelledby="l-' + key + '" data-key="' + key + '"></button></div>';
    sets.innerHTML =
      sw("active", "המענה האוטומטי פעיל", "כשכבוי — הסוכן לא עונה לאף אחד.", t.settings?.active !== false) +
      sw("onlyNonContacts", "לענות רק לפניות חדשות", "לא עונה לאנשי קשר ששמורים בטלפון (משפחה, חברים, לקוחות קיימים).", t.settings?.onlyNonContacts !== false) +
      (isPrivate ? "" :
      '<div class="setting" style="display:block"><label for="own">מספר לקבלת התראות<span class="hint">התראות מצוקה ובקשות לדבר עם אדם נשלחות לכאן, וגם קוד הכניסה לאזור האישי.</span></label>' +
      '<div class="row"><input id="own" type="tel" inputmode="tel" style="flex:1;min-width:200px" value="' + esc(phone(t.ownerNumber)) + '"><button class="btn btn-ghost" id="saveOwn">שמירה</button></div></div>') +
      '<div class="setting"><div><div class="t">מצב התשובות</div><div class="muted" style="font-size:14px">' +
      (ai?.mode === "claude" ? "Claude פעיל — תשובות טבעיות, כמו שיחה עם אדם." : ai?.mode === "openai" ? "OpenAI פעיל — תשובות זורמות." : t.profile?.kind === "curemindset" ? "טקסטים בשיטת CureMindset — חינמי, בלי מפתח. יעבור לבד ל-OpenAI כשיהיה קרדיט." : "תשובות לפי הטקסטים שכתבתם על העסק.") + "</div></div></div>";
    sets.querySelectorAll(".switch").forEach(b => b.onclick = async () => {
      const on = b.getAttribute("aria-checked") !== "true";
      b.setAttribute("aria-checked", String(on));
      try { await api("/api/tenants/" + encodeURIComponent(id), { method: "PATCH", body: { settings: { [b.dataset.key]: on } } }); say("נשמר"); }
      catch (er) { b.setAttribute("aria-checked", String(!on)); say(er.message); }
    });
    if (!isPrivate) document.getElementById("saveOwn").onclick = async (e) => {
      try { await api("/api/tenants/" + encodeURIComponent(id), { method: "PATCH", body: { ownerNumber: document.getElementById("own").value } }); const n = document.getElementById("meTel"); if (n) n.textContent = document.getElementById("own").value; e.target.textContent = "נשמר ✓"; say("נשמר"); }
      catch (er) { say(er.message); }
    };
  }

  function renderHub(t, isPrivate) {
    const box = document.getElementById("hubBox"), h = document.getElementById("hub");
    if (isPrivate) { box.hidden = true; return; }
    const hs = t.hubspot || {};
    const steps = '<ol style="margin:8px 0 12px;padding-inline-start:20px;line-height:1.7">' +
      '<li>פותחים חשבון חינמי ב-<a href="https://www.hubspot.com/products/crm" target="_blank" rel="noopener">HubSpot</a> (או נכנסים לחשבון קיים).</li>' +
      '<li>בהגדרות (⚙️) ← <b>Integrations</b> ← <b>Private Apps</b> ← <b>Create a private app</b>, שם: SMI.</li>' +
      '<li>בלשונית <b>Scopes</b> מסמנים: <code>crm.objects.contacts.read</code> ו-<code>crm.objects.contacts.write</code> ← <b>Create app</b>.</li>' +
      '<li>מעתיקים את ה-<b>Access token</b> ומדביקים כאן.</li></ol>';
    h.innerHTML = hs.connected
      ? '<p style="margin:0 0 8px">✅ <b>מחובר ל-HubSpot.</b> כל פנייה אמיתית נכנסת כאיש קשר (Lead) עם הטלפון והשם, ושלב הליד מתעדכן: חדש ← הוזמן לשיחה ← מתלבט ← רוצה לקבוע / לא מעוניין.</p>' +
        (hs.error ? '<p class="err" style="margin:0 0 8px">⚠️ ' + esc(hs.error) + "</p>" : "") +
        '<button class="btn btn-ghost" id="hubOff">ניתוק HubSpot</button>'
      : '<p style="margin:0">חברי את HubSpot וכל ליד מהוואטסאפ ייכנס לשם לבד — עם הטלפון, השם, מאיפה הגיע ובאיזה שלב הוא.</p>' + steps +
        '<label for="hubTok">Access token</label><div class="row"><input id="hubTok" type="password" autocomplete="off" spellcheck="false" style="flex:1;min-width:220px;direction:ltr" placeholder="pat-eu1-…">' +
        '<button class="btn btn-gold" id="hubOn">חיבור ובדיקה</button></div><div id="hubMsg" role="status" class="muted" style="margin-top:6px"></div>';
    const url = "/api/tenants/" + encodeURIComponent(id) + "/hubspot";
    if (hs.connected) {
      document.getElementById("hubOff").onclick = async () => {
        if (!confirm("לנתק את HubSpot? הלידים שכבר נכנסו יישארו שם.")) return;
        try { const r = await api(url, { method: "DELETE", body: {} }); say("HubSpot נותק"); renderHub(r.tenant, false); } catch (er) { say(er.message); }
      };
    } else {
      document.getElementById("hubOn").onclick = async (e) => {
        const msg = document.getElementById("hubMsg");
        e.target.disabled = true; msg.textContent = "בודקת את החיבור…";
        try { const r = await api(url, { method: "POST", body: { token: document.getElementById("hubTok").value } }); say("HubSpot מחובר ✓"); renderHub(r.tenant, false); }
        catch (er) { msg.textContent = er.message; msg.className = "err"; say(er.message); }
        finally { e.target.disabled = false; }
      };
    }
  }

  // ── CRM נוסף: Pipedrive / monday / Fireberry / Webhook (Make, Zapier, n8n — לכל מערכת אחרת) ──
  const CRM_UI = {
    pipedrive: { label: "Pipedrive", fields: [["token", "API token", "password", "…"]],
      steps: "ב-Pipedrive: לוחצים על התמונה שלך ← <b>Personal preferences</b> ← לשונית <b>API</b> ← מעתיקים את ה-<b>API token</b>." },
    monday: { label: "monday.com", fields: [["token", "API token", "password", "eyJ…"], ["boardId", "מספר הלוח (Board ID)", "text", "1234567890"]],
      steps: "ב-monday: התמונה שלך ← <b>Developers</b> ← <b>My access tokens</b> ← <b>Show</b> ← מעתיקים. מספר הלוח הוא המספר בכתובת הלוח אחרי <code>/boards/</code>. אם יש בלוח עמודת <b>טלפון</b>, הבוט ימלא אותה ויחפש לפיה כפילויות." },
    fireberry: { label: "Fireberry (Powerlink)", fields: [["token", "API token (tokenid)", "password", "…"]],
      steps: "ב-Fireberry: ⚙️ הגדרות ← <b>Integration</b> ← <b>API Forms / Token</b> ← מעתיקים את ה-<b>Token ID</b>. כל ליד נכנס כ<b>לקוח (Account)</b> עם הטלפון." },
    webhook: { label: "כל מערכת אחרת — Webhook (Make / Zapier / n8n)", fields: [["url", "כתובת ה-Webhook", "url", "https://hook.eu1.make.com/…"], ["secret", "סיסמת חתימה (לא חובה)", "password", ""]],
      steps: "יוצרים ב-Make / Zapier / n8n תרחיש שמתחיל ב-<b>Webhook</b>, מעתיקים את הכתובת לכאן, ומחברים ממנו ל-CRM שלך (Salesforce, Zoho, Google Sheets ועוד). כל ליד נשלח עם: טלפון, שם, מקור, הודעה ראשונה ושלב. בבדיקה נשלחת הודעת test אחת." }
  };
  function renderCrm(t, isPrivate) {
    const box = document.getElementById("crmBox"), c = document.getElementById("crm");
    if (isPrivate) { box.hidden = true; return; }
    const cr = t.crm || {};
    const url = "/api/tenants/" + encodeURIComponent(id) + "/crm";
    if (cr.connected) {
      const lab = (CRM_UI[cr.provider] || {}).label || cr.provider;
      c.innerHTML = '<p style="margin:0 0 8px">✅ <b>מחובר ל-' + esc(lab) + "</b>" + (cr.account ? " · " + esc(cr.account) : "") + ".</p>" +
        '<p class="muted" style="margin:0 0 8px">לפני שליד נכנס, הבוט בודק לפי הטלפון אם הוא כבר קיים אצלך (אז רק מוסיף הערה, בלי כפילות). כל פונה אמיתי חדש נכנס עם הטלפון, השם, המקור וההודעה הראשונה, וכל שינוי שלב נרשם.' +
        (cr.provider === "monday" && !cr.phoneCol ? " <b>שימי לב:</b> בלוח אין עמודת טלפון — הטלפון נכתב בשם הפריט, ובדיקת כפילויות נעשית רק מכאן." : "") + "</p>" +
        (cr.error ? '<p class="err" style="margin:0 0 8px">⚠️ ' + esc(cr.error) + "</p>" : "") +
        '<button class="btn btn-ghost" id="crmOff">ניתוק</button>';
      document.getElementById("crmOff").onclick = async () => {
        if (!confirm("לנתק את ה-CRM? הלידים שכבר נכנסו יישארו שם.")) return;
        try { const r = await api(url, { method: "DELETE", body: {} }); say("ה-CRM נותק"); renderCrm(r.tenant, false); } catch (er) { say(er.message); }
      };
      return;
    }
    c.innerHTML = '<p style="margin:0 0 10px">חברי את מערכת ה-CRM שלך, וכל ליד אמיתי מהוואטסאפ ייכנס אליה לבד. ספאם, פרסומות ושליחים לא נכנסים.</p>' +
      '<label for="crmProv">איזו מערכת?</label><select id="crmProv" style="margin-bottom:12px">' +
      Object.entries(CRM_UI).map(([k, v]) => '<option value="' + k + '">' + esc(v.label) + "</option>").join("") + "</select>" +
      '<div id="crmForm"></div>';
    const draw = () => {
      const k = document.getElementById("crmProv").value, def = CRM_UI[k];
      document.getElementById("crmForm").innerHTML = '<p class="muted" style="margin:0 0 12px;line-height:1.7">' + def.steps + "</p>" +
        def.fields.map(([f, lab, type, ph]) => '<div class="field"><label for="crm_' + f + '">' + esc(lab) + '</label><input id="crm_' + f + '" type="' + type + '" autocomplete="off" spellcheck="false" style="direction:ltr" placeholder="' + esc(ph) + '"></div>').join("") +
        '<button class="btn btn-gold" id="crmOn">חיבור ובדיקה</button><div id="crmMsg" role="status" class="muted" style="margin-top:6px"></div>';
      document.getElementById("crmOn").onclick = async (e) => {
        const msg = document.getElementById("crmMsg"), body = { provider: k };
        def.fields.forEach(([f]) => { body[f] = document.getElementById("crm_" + f).value; });
        e.target.disabled = true; msg.className = "muted"; msg.textContent = "בודקת שאפשר לקרוא מה-" + def.label + "…";
        try { const r = await api(url, { method: "POST", body }); say(def.label + " מחובר ✓"); renderCrm(r.tenant, false); }
        catch (er) { msg.textContent = er.message; msg.className = "err"; say(er.message); }
        finally { e.target.disabled = false; }
      };
    };
    document.getElementById("crmProv").onchange = draw;
    draw();
  }

  function renderMgmt(t) {
    const m = document.getElementById("mgmt"), out = document.getElementById("mgmtOut");
    m.innerHTML = '<button class="btn btn-ghost" id="dc">ניתוק וחיבור מחדש</button>' +
      (isAdmin ? '<button class="btn btn-ghost" id="rc">קוד גישה חדש</button><button class="btn btn-danger" id="rm">מחיקת החיבור</button>' : "");
    document.getElementById("dc").onclick = async () => {
      if (!confirm("לנתק את הוואטסאפ מהסוכן וליצור קוד QR חדש?")) return;
      try { await api("/api/tenants/" + encodeURIComponent(id) + "/disconnect", { method: "POST", body: {} }); lastStatus = null; say("נותק. קוד QR חדש בדרך"); refresh(); }
      catch (er) { say(er.message); }
    };
    document.getElementById("dc").hidden = !!t.test;
    if (!isAdmin) return;
    document.getElementById("rc").onclick = async () => {
      if (!confirm("ליצור קוד גישה חדש? הקוד הקודם יפסיק לעבוד.")) return;
      try { const r = await api("/api/tenants/" + encodeURIComponent(id) + "/reset-code", { method: "POST", body: {} }); out.innerHTML = secretBlock({ ...r, tenant: t }); wireCopy(out); say("נוצר קוד חדש"); }
      catch (er) { say(er.message); }
    };
    document.getElementById("rm").onclick = async () => {
      if (!confirm("למחוק את החיבור לגמרי? הסוכן יפסיק לענות במספר הזה.")) return;
      try { await api("/api/tenants/" + encodeURIComponent(id), { method: "DELETE" }); location.hash = "#/sami"; }
      catch (er) { say(er.message); }
    };
  }

  await refresh();
  timer = setInterval(refresh, 4000);
}

async function route() {
  // קישור האישור שנשלח למנהלת. אם הדפדפן מחובר כלקוח, מבקשים כניסה של מנהלת במקום להראות מסך בלי כפתור אישור.
  if (location.hash === "#/cancel") history.replaceState(null, "", me.role === "tenant" ? "/#/c/" + me.t + "/pay" : "/");
  const ok = location.hash.match(/^#\\/ok\\/([\\w-]+)/);
  if (ok && me.role === "tenant") return renderLogin("", "", "כדי לאשר עסק חדש, נכנסים עם המספר של המנהלת.");
  const m = ok || location.hash.match(/^#\\/c\\/([\\w-]+)/);
  try {
    if (me.role === "tenant") return renderConn(me.t);
    if (m) return renderConn(m[1]);
    if (location.hash === "#/sami") return await renderHome();
    return await renderChoose();
  } catch (er) { if (er.status === 401) return boot(); main.innerHTML = '<div class="card err">' + esc(er.message) + "</div>"; }
}

async function boot() {
  try { me = await api("/api/me"); } catch { me = null; }
  // קישור ההרשמה נראה גם למנהלת בדיוק כמו שהעסק החדש רואה אותו, ולא כאזור הניהול שלה.
  if (me && me.role === "admin" && ["/join", "/sami"].includes(location.pathname)) return renderJoin();
  if (!me || !me.role) return MODE === "join" ? renderJoin() : renderLogin();
  document.body.dataset.pop = me.role === "admin" ? "off" : ""; // סמי קופצת ללקוחות, לא למנהלת
  route();
}

logoutBtn.onclick = async () => { try { await api("/api/logout", { method: "POST", body: {} }); location.href = "/"; } catch { logoutBtn.textContent = "לא יצאתם. לנסות שוב"; say("היציאה לא הצליחה. נסו שוב."); } };
window.addEventListener("hashchange", () => me && route());
boot();
})();
</script>
</body></html>`;
}
