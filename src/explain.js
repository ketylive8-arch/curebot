// האנימציה שמסבירה איך סמי עובד (בדף הנחיתה): לקוחה שואלת, סמי עונה, ומה שצריך אדם עובר לבעל העסק.
import { SMI_SVG } from "./smi.js";

const STEPS = ["לקוחה שואלת", "סמי עונה מיד", "מה שצריך אתכם, עובר אליכם"];

export const EXPLAIN_CSS = `
.ex{background:linear-gradient(160deg,#1C5874,#0F2A3A);color:#fff;border-radius:32px;padding:32px 28px 28px;grid-column:1/-1;order:1;margin:0 0 10px;box-shadow:0 10px 0 #0A1D29,0 26px 44px rgba(15,42,58,.3)}
.ex h2{margin:0 0 20px;text-align:center;font-size:clamp(26px,4vw,38px);line-height:1.2}
.ex-stage{display:grid;grid-template-columns:1fr 230px 1fr;gap:22px;align-items:center;min-height:270px}
.ex-face{border-radius:50%;border:6px solid var(--gold);box-shadow:0 9px 0 #8E6A18,0 20px 34px rgba(0,0,0,.4);background:#fff;transition:transform .5s cubic-bezier(.3,1.5,.5,1)}
.ex-face svg{display:block;width:100%;height:auto;border-radius:50%}
.ex[data-s="1"] .ex-face{transform:scale(1.07)}
.ex-face .bob{animation:smibob 3.6s ease-in-out infinite}.ex-face .eye{animation:smiblink 4.2s infinite}.ex-face .head{animation:smitilt 7s ease-in-out infinite}
.ex[data-s="0"] .ex-face .arm{animation:smiwave .45s ease-in-out 3}.ex[data-s="1"] .ex-face .mouth{animation:smitalk .28s ease-in-out 8}
.ex-col{display:flex;flex-direction:column;gap:14px}
.ex-b{color:var(--ink);border-radius:20px;padding:14px 18px;font-weight:500;font-size:19px;line-height:1.4;box-shadow:0 6px 0 rgba(0,0,0,.28);opacity:0;transform:translateY(24px) scale(.85);transition:opacity .35s,transform .5s cubic-bezier(.3,1.5,.5,1)}
.ex-b small{display:block;font-size:14px;font-weight:800;color:var(--sea)}
.ex-q{background:#D9F7C9;border-start-start-radius:5px}.ex-a{background:#fff;transition-delay:.7s}.ex-n{background:#FBE7B0;transition-delay:.3s}
.ex-n small{color:#6E5110}
.ex .in{opacity:1;transform:none}
.ex-steps{list-style:none;margin:26px 0 0;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.ex-steps button{width:100%;height:100%;min-height:52px;font-size:17px;font-weight:800;border-radius:16px;color:#fff;background:linear-gradient(#2A6C89,#1D5470);border:0;box-shadow:0 5px 0 #0A1D29}
.ex-steps button[aria-current=step]{background:linear-gradient(#F0CB6B,#D4A73C);color:var(--ink);box-shadow:0 5px 0 #8E6A18}
.ex-stop{display:block;margin:20px auto 0}
@media(max-width:760px){.ex{padding:26px 16px 22px;border-radius:26px}.ex-stage{grid-template-columns:1fr;gap:16px}.ex-face{width:170px;margin:0 auto;order:-1}.hero .phone{order:2}.ex-col{display:contents}.ex-a{order:1}.ex-q[data-from="2"]{order:2}.ex-n{order:3}.ex-steps{gap:8px}.ex-steps button{font-size:15px;padding:7px 6px}}
@media(prefers-reduced-motion:reduce){.ex-face *{animation:none!important}.ex-face,.ex-b{transition:none!important}}`;

export const EXPLAIN_HTML = `<section class="ex" id="ex" data-s="0" aria-label="איך סמי עובד">
<h2>ככה סמי עובד בשבילכם</h2>
<div class="ex-stage">
<div class="ex-col"><div class="ex-b ex-q" data-from="0"><small>הלקוחה, 21:04</small>היי, כמה עולה טיפול פנים?</div><div class="ex-b ex-q" data-from="2"><small>הלקוחה, 21:05</small>אפשר לדבר עם דנה?</div></div>
<div class="ex-face" aria-hidden="true">${SMI_SVG}</div>
<div class="ex-col"><div class="ex-b ex-a" data-from="1"><small>סמי</small>טיפול פנים עולה 280 ₪. לשלוח קישור לקביעת תור?</div><div class="ex-b ex-n" data-from="2"><small>הודעה אליכם</small>לקוחה מבקשת לדבר איתכם</div></div>
</div>
<ol class="ex-steps">${STEPS.map((s, i) => `<li><button type="button" data-i="${i}">${i + 1}. ${s}</button></li>`).join("")}</ol>
<button type="button" class="ex-stop" id="exstop">עצירת האנימציה</button>
</section>`;

export const EXPLAIN_JS = `(()=>{const ex=document.getElementById("ex"),stop=document.getElementById("exstop"),bs=[...ex.querySelectorAll(".ex-steps button")];
let s=0,timer=null;
function go(i){s=i;ex.dataset.s=i;ex.querySelectorAll(".ex-b").forEach(b=>b.classList.toggle("in",+b.dataset.from<=i));bs.forEach((b,j)=>j===i?b.setAttribute("aria-current","step"):b.removeAttribute("aria-current"));}
function play(on){clearInterval(timer);timer=on?setInterval(()=>go((s+1)%3),3200):null;stop.textContent=on?"עצירת האנימציה":"להפעיל את האנימציה";}
bs.forEach((b,i)=>b.onclick=()=>{play(false);go(i);});stop.onclick=()=>play(!timer);
if(matchMedia("(prefers-reduced-motion:reduce)").matches){play(false);go(2);}else{go(0);play(true);}})();`;
