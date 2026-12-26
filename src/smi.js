// סמי (SMI) — הדמות של המוצר מבית SEGEV MARKETING, מתוך הסרטון של קטי. קיורטי נשארת רק לבוט CureMindset.
// סמי חיה ותלת מימדית: גזורה מהסצנה האחרונה בסרטון, בולטת מעיגול תכלת, על רקע שקוף. למי שביקש בטלפון בלי תנועה מוצגת אותה תמונה, עומדת.
export const SMI_STILL = "/media/sami-3d-still.webp", SMI_URI = "/media/sami-3d.webp";
export const SMI_IMG = `<picture><source media="(prefers-reduced-motion:reduce)" srcset="${SMI_STILL}"><img src="${SMI_URI}" alt="" width="264" height="264"></picture>`;
// הבעות הפנים של סמי. face = עיגול קטן, pose = דמות עם המחווה (אצבע, יד פתוחה).
export const FACES = { listen: "מקשיבה", focus: "מתרכזת", answer: "עונה ללקוח", pass: "מעבירה לבעל העסק", remind: "מזכירה לבעל העסק", done: "משימה בוצעה" };
export const face = (k, cls = "") => `<img class="sf ${cls}" src="/media/face-${k}.webp" alt="" width="160" height="160">`;
export const pose = (k) => `<img class="pose" src="/media/pose-${k}.webp" alt="" width="360" height="520" loading="lazy">`;
// setFace(img, "answer"): מחליפה הבעה עם קפיצה קטנה. התמונות נטענות מראש, כדי שלא יהיה הבהוב.
export const FACE_JS = `const setFace=(el,k,kind="face")=>{if(!el||el.dataset.k===k)return;el.dataset.k=k;el.src="/media/"+kind+"-"+k+".webp";el.classList.remove("swap");void el.offsetWidth;el.classList.add("swap");};${JSON.stringify(Object.keys(FACES))}.forEach(k=>{new Image().src="/media/face-"+k+".webp";});`;
export const FACE_CSS = `.sf{display:block;border-radius:50%}.swap{animation:swapf .35s cubic-bezier(.2,1.4,.5,1)}@keyframes swapf{from{transform:scale(.86) rotate(-4deg)}}@media(prefers-reduced-motion:reduce){.swap{animation:none}}`;
export const SLOGAN = "אתם לא תוכלו בלעדיי";
export const SLOGAN_EN = "You won't manage without me";
// הלוגו: SMI בזהב, ומתחתיו תמיד הסלוגן.
export const logo = (slogan, dir) => `<span class="lg" role="img" aria-label="SMI. ${slogan}">${SMI_IMG}<span class="wm"><img src="/media/wordmark.png" alt="" width="448" height="200"><span dir="${dir}">${slogan}</span></span></span>`;
export const LOGO = logo(SLOGAN, "rtl");
export const LOGO_CSS = `picture{display:contents}.lg{display:flex;direction:ltr;align-items:center;gap:3px;height:62px}.lg picture img{height:112%;width:auto;aspect-ratio:1}.vlogo{position:absolute!important;inset:12px 14px auto auto;z-index:1;height:28px;width:auto;padding:7px 14px;box-sizing:content-box;border-radius:14px;background:rgba(255,255,255,.94);pointer-events:none}.film{position:relative}.wm{display:grid;justify-items:start;gap:4px}.wm img{height:32px;width:auto;display:block}.wm span{font-size:13px;line-height:1;font-weight:500;letter-spacing:0;color:#1D2F3A;white-space:nowrap}a:has(>.lg){text-decoration:none}`;
export const SMI_AVATAR = SMI_IMG;
export const HOWTO = '<div class="film"><video controls playsinline preload="none" poster="/media/howto.jpg" src="/media/howto.mp4" aria-label="סרטון הדרכה: מתחילים עם סמי בשלושה צעדים"></video></div>';
export const SMI_VIDEO = '<div class="film"><video controls playsinline preload="none" poster="/media/poster.jpg" src="/media/smi.mp4" aria-label="סרטון: הכירו את סמי"></video><img class="vlogo" src="/media/wordmark.png" alt="" width="448" height="200"></div>';

export const SMI_CSS = `.smi{border:0;background:none;padding:0;cursor:pointer;width:170px;flex:0 0 170px;border-radius:24px}
.smi img{width:100%;height:auto;display:block}
.smi.hop{animation:smihop .5s ease-in-out}
@keyframes smihop{40%{transform:translateY(-7px) rotate(-3deg)}}
.film{position:relative;width:min(100%,360px);margin:0 auto;border-radius:30px;overflow:hidden;background:#fff;box-shadow:0 0 0 8px #fff,0 0 0 9.5px #D9B45B,0 16px 0 #C3CFD7,0 46px 60px -18px rgba(38,66,84,.38)}
.film video{display:block;width:100%;aspect-ratio:9/16;object-fit:cover}
@media(prefers-reduced-motion:reduce){.smi.hop{animation:none}}`;

// מה שמופיע כששולחים קישור בוואטסאפ: שם, משפט ותמונה. וואטסאפ דורש כתובת מלאה לתמונה.
export const SITE_URL = (process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || "https://curebot-whatsapp.onrender.com").replace(/\/$/, "");
export const share = ({ locale, title, text, path }) => `<meta property="og:site_name" content="SMI"><meta property="og:type" content="website"><meta property="og:locale" content="${locale}"><meta property="og:url" content="${SITE_URL}${path}"><meta property="og:title" content="${title}"><meta property="og:description" content="${text}"><meta property="og:image" content="${SITE_URL}/media/share.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">`;
export const SHARE = share({ locale: "he_IL", title: "SMI | סמי עונה ללקוחות שלכם בוואטסאפ", text: `${SLOGAN}. 4 ימי ניסיון בחינם, בלי כרטיס אשראי.`, path: "/" });

// סמי קופצת לרגע מהצד עם הסלוגן, ונעלמת לבד. לא חוסמת לחיצות, ולא מופיעה בזמן שמקלידים או צופים בסרטון.
export const POP_CSS = `.pop{position:fixed;inset-inline-end:14px;bottom:20px;z-index:8;display:flex;align-items:flex-end;gap:8px;pointer-events:none;transform:translateY(calc(100% + 40px));opacity:0;visibility:hidden;transition:transform .7s cubic-bezier(.2,1.4,.4,1),opacity .25s,visibility 0s .7s}
.pop.on{transform:none;opacity:1;visibility:visible;transition-delay:0s}
.pop .popf{width:104px;height:auto;filter:drop-shadow(0 12px 12px rgba(38,66,84,.28));transform-origin:50% 100%}.pop.on .popf{animation:popwave 1.5s ease-in-out .5s 3}
.pop p{margin:0 0 66px;max-width:190px;background:#fff;color:#1D2F3A;font-weight:700;font-size:18px;line-height:1.3;padding:12px 18px;border-radius:22px;border-end-end-radius:6px;box-shadow:0 0 0 1.5px #D9B45B,0 14px 24px -8px rgba(38,66,84,.35)}
body:has(.stick:not([hidden])) .pop{bottom:104px}
@keyframes popwave{25%{transform:rotate(-6deg) translateY(-6px)}75%{transform:rotate(6deg) translateY(-3px)}}
@media(min-width:861px){.pop{bottom:28px!important;inset-inline-end:28px}.pop .popf{width:140px}}
@media(prefers-reduced-motion:reduce){.pop{transition:none}.pop.on .popf{animation:none}}`;
export const POP_HTML = `<div class="pop" id="pop" aria-hidden="true"><p></p><img class="popf" src="/media/pose-answer.webp" alt="" width="360" height="520"></div>`;
export const popJs = (say) => `(()=>{const e=document.getElementById("pop"),say=${JSON.stringify(say)},look=["answer","remind","done"];let n=0;
const busy=()=>document.hidden||/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||"")||[...document.querySelectorAll("video")].some(v=>!v.paused&&!v.muted)||document.body.dataset.pop==="off";
const show=()=>{if(busy()){setTimeout(show,8000);return;}e.firstChild.textContent=say[n];e.lastChild.src="/media/pose-"+look[n++]+".webp";e.classList.add("on");setTimeout(()=>{e.classList.remove("on");if(n<say.length)setTimeout(show,40000);},6500);};
document.addEventListener("focusin",()=>{if(busy())e.classList.remove("on");});setTimeout(show,5000);})();`;
export const POP_JS = popJs([`${SLOGAN}.`, `עוד רגע ${SLOGAN}.`, `אמרתי לכם? ${SLOGAN}.`]);
