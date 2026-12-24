// SMI (נקרא "סמי") — הדמות של המוצר מבית SEGEV MARKETING. קיורטי נשארת רק לבוט CureMindset.
const DEFS = '<defs><radialGradient id="sbg" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="#E9FAFC"/><stop offset="1" stop-color="#9FD6E4"/></radialGradient>' +
  '<radialGradient id="shead" cx=".38" cy=".28" r=".85"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#E4F4F8"/><stop offset="1" stop-color="#B4DAE6"/></radialGradient>' +
  '<linearGradient id="sgold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F8E09A"/><stop offset=".55" stop-color="#D4A73C"/><stop offset="1" stop-color="#A57A1A"/></linearGradient>' +
  '<linearGradient id="ssilver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#EAF6FB"/><stop offset=".55" stop-color="#9CC9DB"/><stop offset="1" stop-color="#5F97AE"/></linearGradient>' +
  '<clipPath id="sround"><circle cx="200" cy="200" r="200"/></clipPath></defs>';

const eye = (x, lid) => `<g class="eye" style="transform-origin:${x}px 190px">${lid}<ellipse cx="${x}" cy="190" rx="21" ry="25" fill="#fff"/>` +
  `<g class="pupil"><circle cx="${x}" cy="193" r="15" fill="#17708F"/><circle cx="${x}" cy="193" r="7.5" fill="#0F2A3A"/><circle cx="${x + 6}" cy="186" r="4.5" fill="#fff"/></g></g>`;

// animated=true: תנועה עם SMIL, לשימוש כתמונה. בדף עצמו התנועה נעשית ב-CSS/JS.
function draw(animated) {
  const blink = animated ? '<animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 0" dur="4s" repeatCount="indefinite"/>' : "";
  const lids = animated ? '<animate attributeName="opacity" values="1;1;0;1" keyTimes="0;.93;.96;1" dur="4s" repeatCount="indefinite"/>' : "";
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">' + DEFS +
    '<g clip-path="url(#sround)"><circle cx="200" cy="200" r="200" fill="url(#sbg)"/>' +
    '<g class="bob">' + blink +
    '<path d="M70 420c6-86 58-122 130-122s124 36 130 122z" fill="#0F2A3A"/>' +
    '<path d="M164 392v-52l36 30 36-30v52" fill="none" stroke="url(#sgold)" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<g class="arm" style="transform-origin:312px 362px"><path d="M306 366q40-6 46-48" fill="none" stroke="#174A62" stroke-width="24" stroke-linecap="round"/><circle cx="353" cy="308" r="19" fill="url(#shead)"/></g>' +
    '<g class="head" style="transform-origin:200px 300px">' +
    '<path d="M200 82V52" stroke="#5F97AE" stroke-width="8" stroke-linecap="round"/><circle class="dot" cx="200" cy="44" r="15" fill="url(#ssilver)"/>' +
    '<rect x="92" y="80" width="216" height="222" rx="100" fill="url(#shead)"/>' +
    '<path d="M122 122c34-48 112-52 152-8-30-8-52-4-70 14 2-12 8-20 18-26-34-4-70 4-100 20z" fill="#2B93B0"/>' +
    '<rect x="72" y="164" width="30" height="68" rx="15" fill="url(#ssilver)"/><rect x="298" y="164" width="30" height="68" rx="15" fill="url(#ssilver)"/>' +
    '<path d="M87 230q4 48 66 50" fill="none" stroke="url(#ssilver)" stroke-width="7" stroke-linecap="round"/><circle cx="160" cy="281" r="9" fill="url(#ssilver)"/>' +
    '<path d="M116 190c0-46 36-64 84-64s84 18 84 64v18c0 46-36 74-84 74s-84-28-84-74z" fill="#FFF3E9"/>' +
    '<g>' + lids + eye(164, "") + eye(236, "") + '</g>' +
    '<ellipse cx="138" cy="230" rx="15" ry="9" fill="#EE8E8E" opacity=".45"/><ellipse cx="262" cy="230" rx="15" ry="9" fill="#EE8E8E" opacity=".45"/>' +
    '<path class="mouth" style="transform-origin:200px 240px" d="M172 236q28 34 56 0z" fill="#B8505A"/></g></g></g></svg>';
}

export const SMI_SVG = draw(false);
export const SMI_URI = "data:image/svg+xml;utf8," + encodeURIComponent(draw(true));

export const SMI_CSS = `.smi svg{width:100%;height:auto;display:block;border-radius:50%}
.smi{border:0;background:none;padding:0;cursor:pointer;width:170px;flex:0 0 170px;border-radius:50%}
.smi .bob{animation:smibob 3.6s ease-in-out infinite}.smi .eye{animation:smiblink 4.2s infinite}
.smi .head{animation:smitilt 7s ease-in-out infinite}.smi .pupil{transition:transform .12s}.smi .dot{animation:smiglow 2s ease-in-out infinite}
.smi.wave .arm{animation:smiwave .45s ease-in-out 3}.smi.talk .mouth{animation:smitalk .28s ease-in-out 8}
@keyframes smibob{50%{transform:translateY(-8px)}}@keyframes smiblink{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.08)}}
@keyframes smitilt{30%{transform:rotate(-3deg)}70%{transform:rotate(3deg)}}@keyframes smiglow{50%{opacity:.55}}
@keyframes smiwave{50%{transform:rotate(-24deg)}}@keyframes smitalk{50%{transform:scaleY(.35)}}
.meet{display:flex;gap:16px;align-items:center;margin-bottom:22px}.meet p{margin:0;background:var(--mist);border-radius:20px;border-start-start-radius:5px;padding:12px 16px;font-weight:500}
@media(max-width:520px){.smi{width:124px;flex-basis:124px}}
@media(prefers-reduced-motion:reduce){.smi *{animation:none!important;transition:none!important}}`;
