// סמי (SMI) — הדמות של המוצר מבית SEGEV MARKETING, מתוך הסרטון של קטי. קיורטי נשארת רק לבוט CureMindset.
// סמי חיה: לופ מתוך הסצנה האחרונה בסרטון. למי שביקש בטלפון בלי תנועה מוצגת אותה תמונה, עומדת.
export const SMI_STILL = "/media/smi.jpg", SMI_URI = "/media/sami-live.webp";
export const SMI_IMG = `<picture><source media="(prefers-reduced-motion:reduce)" srcset="${SMI_STILL}"><img src="${SMI_URI}" alt="" width="264" height="264"></picture>`;
export const LOGO = `<span class="lg" role="img" aria-label="סמי">${SMI_IMG}<img src="/media/wordmark.png" alt="" width="152" height="109"></span>`;
export const LOGO_CSS = `picture{display:contents}.lg{display:flex;direction:ltr;align-items:center;gap:9px;height:62px}.lg img{height:62%;width:auto}.lg picture img{height:100%;aspect-ratio:1;border-radius:50%;border:2px solid #C9A24A}`;
export const SMI_AVATAR = SMI_IMG;
export const HOWTO = '<div class="film"><video controls playsinline preload="none" poster="/media/howto.jpg" src="/media/howto.mp4" aria-label="סרטון הדרכה: מתחילים עם סמי בשלושה צעדים"></video></div>';
export const SMI_VIDEO = '<div class="film"><video controls playsinline preload="none" poster="/media/poster.jpg" src="/media/smi.mp4" aria-label="סרטון: הכירו את סמי"></video></div>';

export const SMI_CSS = `.smi{border:0;background:none;padding:0;cursor:pointer;width:170px;flex:0 0 170px;border-radius:50%}
.smi img{width:100%;height:auto;display:block;border-radius:50%}
.smi.hop{animation:smihop .5s ease-in-out}
@keyframes smihop{40%{transform:translateY(-7px) rotate(-3deg)}}
.film{width:min(100%,360px);margin:0 auto;border-radius:30px;overflow:hidden;background:#fff;box-shadow:0 0 0 8px #fff,0 0 0 9px #D5DEE4,0 16px 0 #C3CFD7,0 46px 60px -18px rgba(38,66,84,.38)}
.film video{display:block;width:100%;aspect-ratio:9/16;object-fit:cover}
@media(prefers-reduced-motion:reduce){.smi.hop{animation:none}}`;
