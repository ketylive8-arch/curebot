// סמי (SMI) — הדמות של המוצר מבית SEGEV MARKETING, מתוך הסרטון של קטי. קיורטי נשארת רק לבוט CureMindset.
// סמי חיה ותלת מימדית: גזורה מהסצנה האחרונה בסרטון, בולטת מעיגול תכלת, על רקע שקוף. למי שביקש בטלפון בלי תנועה מוצגת אותה תמונה, עומדת.
export const SMI_STILL = "/media/sami-3d-still.webp", SMI_URI = "/media/sami-3d.webp";
export const SMI_IMG = `<picture><source media="(prefers-reduced-motion:reduce)" srcset="${SMI_STILL}"><img src="${SMI_URI}" alt="" width="264" height="264"></picture>`;
export const LOGO = `<span class="lg" role="img" aria-label="סמי">${SMI_IMG}<img src="/media/wordmark.png" alt="" width="152" height="109"></span>`;
export const LOGO_CSS = `picture{display:contents}.lg{display:flex;direction:ltr;align-items:center;gap:9px;height:62px}.lg img{height:62%;width:auto}.lg picture img{height:112%;aspect-ratio:1}`;
export const SMI_AVATAR = SMI_IMG;
export const HOWTO = '<div class="film"><video controls playsinline preload="none" poster="/media/howto.jpg" src="/media/howto.mp4" aria-label="סרטון הדרכה: מתחילים עם סמי בשלושה צעדים"></video></div>';
export const SMI_VIDEO = '<div class="film"><video controls playsinline preload="none" poster="/media/poster.jpg" src="/media/smi.mp4" aria-label="סרטון: הכירו את סמי"></video></div>';

export const SMI_CSS = `.smi{border:0;background:none;padding:0;cursor:pointer;width:170px;flex:0 0 170px;border-radius:24px}
.smi img{width:100%;height:auto;display:block}
.smi.hop{animation:smihop .5s ease-in-out}
@keyframes smihop{40%{transform:translateY(-7px) rotate(-3deg)}}
.film{width:min(100%,360px);margin:0 auto;border-radius:30px;overflow:hidden;background:#fff;box-shadow:0 0 0 8px #fff,0 0 0 9px #D5DEE4,0 16px 0 #C3CFD7,0 46px 60px -18px rgba(38,66,84,.38)}
.film video{display:block;width:100%;aspect-ratio:9/16;object-fit:cover}
@media(prefers-reduced-motion:reduce){.smi.hop{animation:none}}`;

// מה שמופיע כששולחים קישור בוואטסאפ: שם, משפט ותמונה. וואטסאפ דורש כתובת מלאה לתמונה.
const SITE_URL = (process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || "https://curebot-whatsapp.onrender.com").replace(/\/$/, "");
export const SHARE = `<meta property="og:site_name" content="סמי"><meta property="og:type" content="website"><meta property="og:locale" content="he_IL"><meta property="og:title" content="סמי עונה ללקוחות שלכם בוואטסאפ"><meta property="og:description" content="4 ימי ניסיון בחינם, בלי כרטיס אשראי."><meta property="og:image" content="${SITE_URL}/media/share.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">`;
