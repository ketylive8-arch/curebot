// סמי (SMI) — הדמות של המוצר מבית SEGEV MARKETING, מתוך הסרטון של קטי. קיורטי נשארת רק לבוט CureMindset.
export const SMI_URI = "/media/smi.jpg";
export const SMI_IMG = `<img src="${SMI_URI}" alt="" width="400" height="400">`;
export const LOGO = '<img class="lg" src="/media/logo.png" alt="סמי" width="401" height="220">';
export const SMI_AVATAR = '<img src="/media/avatar.png" alt="" width="240" height="240">';
export const HOWTO = '<div class="film"><video controls playsinline preload="none" poster="/media/howto.jpg" src="/media/howto.mp4" aria-label="סרטון הדרכה: מתחילים עם סמי בשלושה צעדים"></video></div>';
export const SMI_VIDEO = '<div class="film"><video controls playsinline preload="none" poster="/media/poster.jpg" src="/media/smi.mp4" aria-label="סרטון: הכירו את סמי"></video></div>';

export const SMI_CSS = `.smi{border:0;background:none;padding:0;cursor:pointer;width:170px;flex:0 0 170px;border-radius:50%}
.smi img{width:100%;height:auto;display:block;border-radius:50%}
.smi.hop{animation:smihop .5s ease-in-out}
@keyframes smihop{40%{transform:translateY(-7px) rotate(-3deg)}}
.film{width:min(100%,360px);margin:0 auto;border-radius:30px;overflow:hidden;background:#fff;box-shadow:0 0 0 8px #fff,0 0 0 9px #D5DEE4,0 16px 0 #C3CFD7,0 46px 60px -18px rgba(38,66,84,.38)}
.film video{display:block;width:100%;aspect-ratio:9/16;object-fit:cover}
@media(prefers-reduced-motion:reduce){.smi.hop{animation:none}}`;
