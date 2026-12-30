// אמצעי התשלום כאייקונים בתלת מימד. באזור האישי הם פותחים תשלום; ליד התוכניות הם רק מסבירים מתי משלמים,
// כי תשלום לפני הרשמה לא היה משויך לאף לקוח.
import QRCode from "qrcode";
import { CARD_URL, BIT_URL, BIT_PHONE, PAYMENT_URL, PP, CARD } from "./billing.js";

export const payMethods = () => [(CARD_URL || CARD) && "card", (BIT_URL || BIT_PHONE) && "bit", (PP || /paypal/i.test(PAYMENT_URL)) && "paypal"].filter(Boolean);

function qrSvg(text) {
  const { size, data } = QRCode.create(text, { errorCorrectionLevel: "M" }).modules;
  let d = "";
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (data[y * size + x]) d += `M${x + 4} ${y + 4}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size + 8} ${size + 8}" shape-rendering="crispEdges" role="img" aria-label="קוד לתשלום בביט"><path fill="#fff" d="M0 0h${size + 8}v${size + 8}H0z"/><path d="${d}"/></svg>`;
}
export const BIT_QR = BIT_URL ? qrSvg(BIT_URL) : "";

const CARD_ICON = '<svg viewBox="0 0 32 24" width="32" height="24" aria-hidden="true"><rect x="1.2" y="1.2" width="29.6" height="21.6" rx="4" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M1 8.5h30" stroke="currentColor" stroke-width="4"/><path d="M6 17h7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
export const LOGO = { card: CARD_ICON + "<span>אשראי</span>", bit: "<bdi>bit</bdi>", paypal: (PP && !CARD ? `<span class="cm">${CARD_ICON}</span>` : "") + "<bdi>Pay<i>Pal</i></bdi>" }; // כשאין כפתור אשראי, גם בכרטיס משלמים דרך PayPal
const LOGO_EN = { ...LOGO, card: CARD_ICON + "<span>Card</span>" };
const WITH_EN = { card: CARD ? "by card" : "by card, as a monthly standing order,", bit: "with Bit", paypal: "with PayPal" };
const WITH = { card: CARD ? "באשראי" : "באשראי, בהוראת קבע חודשית,", bit: "בביט", paypal: "ב-PayPal" };

export const PAY_CSS = `
.pays{display:flex;flex-wrap:wrap;gap:10px;margin:12px 0 16px}
.pays .pay{appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:7px;height:46px;min-width:92px;padding:0 18px;border:0;border-radius:999px;cursor:pointer;text-decoration:none;font:700 18px/1 "Google Sans",Heebo,Arial,sans-serif;letter-spacing:-.01em;color:#1D2F3A;background:linear-gradient(#fff,#EDF7FA);box-shadow:0 0 0 1.5px #D9B45B,0 4px 0 #D8CCB9,0 10px 14px -6px rgba(38,66,84,.25);transition:transform .12s,box-shadow .12s}
.pays .pay.card{font-size:16px;font-weight:500;letter-spacing:0}.pays .pay.card svg{width:22px;height:17px}
.pays .pay i{font-style:normal}
.pays .pay.bit{color:#006873}
.pays .pay.paypal{color:#003087}.pays .pay.paypal i{color:#006CB3}
.pays .pay:has(.cm){flex:0 0 auto;height:44px;min-width:0;padding:0 16px;font-size:17px;gap:10px}.pays .cm{display:flex;color:#1D2F3A;padding-inline-end:10px;border-inline-end:1px solid #D8CCB9}.pays .cm svg{width:24px;height:18px}
.pays .pay:hover{transform:translateY(-2px)}
.pays .pay:active,.pays .pay[aria-expanded=true]{transform:translateY(3px);background:#D3F1F8;box-shadow:0 0 0 1.5px #D9B45B,0 1px 0 #D8CCB9}
.pays .pay:focus-visible{outline:3px solid #1F7688;outline-offset:3px}
.cancelbox{margin-top:18px;padding:18px;border-radius:18px;background:#EEF4F7;border:1px solid #D3E0E7}.cancelbox h3{margin:0 0 6px;font-size:20px}.cancelbox p{margin:0 0 12px}.cancelbox [hidden]{display:none}.cancelbox .row{display:flex;flex-wrap:wrap;gap:10px}
.paynote{margin:10px 0 0;font-size:16px}
.bitbox{flex-basis:100%;display:flex;flex-wrap:wrap;gap:18px;align-items:center;background:#E8FBFC;border-radius:18px;padding:16px}
.bitbox[hidden]{display:none}.bitbox svg{width:176px;height:176px;border-radius:12px;flex:0 0 176px}.bitbox div{flex:1 1 200px}.bitbox p{margin:0 0 12px}
@media(prefers-reduced-motion:reduce){.pays .pay{transition:none}}`;

// האייקונים שמתחת לכל תוכנית
export const planPays = (methods = payMethods(), en = false) => methods.length ? `<div class="pays" role="group" aria-label="${en ? "Payment methods" : "אמצעי תשלום"}">${methods.map(m => `<button type="button" class="pay ${m}" data-pay="${(en ? WITH_EN : WITH)[m]}" aria-expanded="false" aria-label="${{ card: en ? "Card" : "אשראי", bit: "bit", paypal: "PayPal" }[m]}, ${en ? "payment method" : "אמצעי תשלום"}">${(en ? LOGO_EN : LOGO)[m]}</button>`).join("")}</div><p class="paynote" aria-live="polite">${en ? "You only pay after the 7 trial days." : "משלמים רק אחרי 7 ימי הניסיון."}</p>` : "";
export const PAY_JS = `document.addEventListener("click",e=>{const b=e.target.closest("[data-pay]");if(!b)return;const g=b.parentElement;g.querySelectorAll("[data-pay]").forEach(x=>x.setAttribute("aria-expanded",x===b));g.nextElementSibling.textContent=document.documentElement.lang==="en"?"Sign up, try it for 7 days, then pay "+b.dataset.pay+" from your account. Cancel any time.":"נרשמים, מנסים 7 ימים, ואז משלמים "+b.dataset.pay+" מתוך האזור האישי. מבטלים מתי שרוצים.";});`;
