// אמצעי התשלום כאייקונים בתלת מימד. באזור האישי הם פותחים תשלום; ליד התוכניות הם רק מסבירים מתי משלמים,
// כי תשלום לפני הרשמה לא היה משויך לאף לקוח.
import QRCode from "qrcode";
import { CARD_URL, BIT_URL, BIT_PHONE, PAYMENT_URL } from "./billing.js";

export const payMethods = () => [CARD_URL && "card", (BIT_URL || BIT_PHONE) && "bit", /paypal/i.test(PAYMENT_URL) && "paypal"].filter(Boolean);

function qrSvg(text) {
  const { size, data } = QRCode.create(text, { errorCorrectionLevel: "M" }).modules;
  let d = "";
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (data[y * size + x]) d += `M${x + 4} ${y + 4}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size + 8} ${size + 8}" shape-rendering="crispEdges" role="img" aria-label="קוד לתשלום בביט"><path fill="#fff" d="M0 0h${size + 8}v${size + 8}H0z"/><path d="${d}"/></svg>`;
}
export const BIT_QR = BIT_URL ? qrSvg(BIT_URL) : "";

const CARD_ICON = '<svg viewBox="0 0 32 24" width="32" height="24" aria-hidden="true"><rect x="1.2" y="1.2" width="29.6" height="21.6" rx="4" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M1 8.5h30" stroke="currentColor" stroke-width="4"/><path d="M6 17h7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
export const LOGO = { card: CARD_ICON + "<span>אשראי</span>", bit: "<bdi>bit</bdi>", paypal: "<bdi>Pay<i>Pal</i></bdi>" };
const WITH = { card: "באשראי, בהוראת קבע חודשית,", bit: "בביט", paypal: "ב-PayPal" };

export const PAY_CSS = `
.pays{display:flex;flex-wrap:wrap;gap:12px;margin:14px 0 18px}
.pays .pay{appearance:none;display:flex;align-items:center;justify-content:center;flex:1 1 88px;max-width:128px;height:76px;padding:0;border:0;border-radius:20px;cursor:pointer;text-decoration:none;font:700 30px/1 "Google Sans",Heebo,Arial,sans-serif;letter-spacing:-.02em;transition:transform .12s,box-shadow .12s}
.pays .pay.card{flex-direction:column;gap:7px;font-size:18px;font-weight:500;letter-spacing:0;color:#fff;background:linear-gradient(#4A9CBE,#2B7595);box-shadow:0 7px 0 #1B5169,0 14px 20px rgba(27,81,105,.3)}
.pays .pay.card:active,.pays .pay.card[aria-expanded=true]{transform:translateY(5px);box-shadow:0 2px 0 #1B5169}
.pays .pay i{font-style:normal}
.pays .pay.bit{color:#3DF0FA;background:linear-gradient(#0B5560,#00343A);box-shadow:0 7px 0 #001B1F,0 14px 20px rgba(0,40,46,.35)}
.pays .pay.paypal{color:#003087;font-size:23px;background:linear-gradient(#fff,#DCEBFA);box-shadow:0 7px 0 #8FB4DA,0 14px 20px rgba(0,48,135,.22)}
.pays .pay.paypal i{color:#0070BA}
.pays .pay:hover{transform:translateY(-3px)}
.pays .pay.bit:active,.pays .pay.bit[aria-expanded=true]{transform:translateY(5px);box-shadow:0 2px 0 #001B1F}
.pays .pay.paypal:active,.pays .pay.paypal[aria-expanded=true]{transform:translateY(5px);box-shadow:0 2px 0 #8FB4DA}
.pays .pay:focus-visible{outline:3px solid #2B7595;outline-offset:3px}
.cancelbox{margin-top:18px;padding:18px;border-radius:18px;background:#EEF4F7;border:1px solid #D3E0E7}.cancelbox h3{margin:0 0 6px;font-size:20px}.cancelbox p{margin:0 0 12px}.cancelbox [hidden]{display:none}.cancelbox .row{display:flex;flex-wrap:wrap;gap:10px}
.paynote{margin:10px 0 0;font-size:16px}
.bitbox{flex-basis:100%;display:flex;flex-wrap:wrap;gap:18px;align-items:center;background:#E8FBFC;border-radius:18px;padding:16px}
.bitbox[hidden]{display:none}.bitbox svg{width:176px;height:176px;border-radius:12px;flex:0 0 176px}.bitbox div{flex:1 1 200px}.bitbox p{margin:0 0 12px}
@media(prefers-reduced-motion:reduce){.pays .pay{transition:none}}`;

// האייקונים שמתחת לכל תוכנית
export const planPays = (methods = payMethods()) => methods.length ? `<div class="pays" role="group" aria-label="אמצעי תשלום">${methods.map(m => `<button type="button" class="pay ${m}" data-pay="${WITH[m]}" aria-expanded="false" aria-label="${{ card: "אשראי", bit: "bit", paypal: "PayPal" }[m]}, אמצעי תשלום">${LOGO[m]}</button>`).join("")}</div><p class="paynote" aria-live="polite">משלמים רק אחרי 4 ימי הניסיון.</p>` : "";
export const PAY_JS = `document.addEventListener("click",e=>{const b=e.target.closest("[data-pay]");if(!b)return;const g=b.parentElement;g.querySelectorAll("[data-pay]").forEach(x=>x.setAttribute("aria-expanded",x===b));g.nextElementSibling.textContent="נרשמים, מנסים 4 ימים, ואז משלמים "+b.dataset.pay+" מתוך האזור האישי. מבטלים מתי שרוצים.";});`;
