// אווטארים מוכנים לעסקים. "קיורטי" שמורה לבוט CureMindset של קטי ולא נכללת כאן.
import { SMI_URI } from "./smi.js";
const svg = (inner) => "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' + inner + "</svg>");
const blink = (x) => `<ellipse cx="${x}" cy="46" rx="3" ry="3" fill="#2B2B2B"><animate attributeName="ry" values="3;3;.3;3" keyTimes="0;.93;.96;1" dur="4s" repeatCount="indefinite"/></ellipse>`;
const face = (bg, hair, shirt, extra = "") => svg(
  `<rect width="100" height="100" fill="${bg}"/><path d="M18 100c2-22 15-30 32-30s30 8 32 30z" fill="${shirt}"/>` +
  `<circle cx="50" cy="44" r="25" fill="#F2C9A5"/><path d="M24 44c-3-20 9-30 26-30s29 10 26 30c-6-8-9-14-11-18-8 8-24 12-41 18z" fill="${hair}"/>` +
  blink(41) + blink(59) +
  `<path d="M41 56q9 8 18 0" fill="none" stroke="#9A4F3C" stroke-width="3" stroke-linecap="round"/>` + extra);

export const AVATARS = {
  smi: { label: "סמי", src: SMI_URI }, // הדמות של המוצר, וברירת המחדל של לקוח חדש
  agent: { label: "סוכן AI", src: svg('<rect width="100" height="100" fill="#1F2A44"/><path d="M20 100c2-18 14-25 30-25s28 7 30 25z" fill="#3D5A99"/><path d="M50 18V9" stroke="#8FE3FF" stroke-width="3"/><circle cx="50" cy="8" r="4" fill="#8FE3FF"/><rect x="24" y="20" width="52" height="48" rx="18" fill="#E8EEF9"/><rect x="31" y="32" width="38" height="20" rx="10" fill="#14203A"/><circle cx="42" cy="42" r="4" fill="#8FE3FF"/><circle cx="58" cy="42" r="4" fill="#8FE3FF"/><path d="M42 59q8 5 16 0" fill="none" stroke="#3D5A99" stroke-width="3" stroke-linecap="round"/><rect x="18" y="36" width="7" height="18" rx="3" fill="#8FE3FF"/><rect x="75" y="36" width="7" height="18" rx="3" fill="#8FE3FF"/>') },
  wellness: { label: "ליווי וטיפול", src: face("#E3F1EA", "#6B4330", "#5C9C85") },
  beauty: { label: "יופי וטיפוח", src: face("#FBE8EE", "#8A3B2E", "#C7607E", '<path d="M76 20l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#D4A73C"/>') },
  food: { label: "אוכל ואירוח", src: face("#FFF0DC", "#3A2A20", "#D9772B", '<path d="M31 24c-12-4-8-18 5-15 4-10 24-10 28 0 13-3 17 11 5 15z" fill="#fff" stroke="#D9D2C7" stroke-width="2"/>') },
  service: { label: "שירות ובעלי מקצוע", src: face("#E6EEF6", "#2E2A27", "#2F5F8F", '<path d="M24 32c0-30 52-30 52 0z" fill="#F2B01E"/><rect x="20" y="30" width="60" height="6" rx="3" fill="#D99A0B"/>') },
  shop: { label: "חנות", src: face("#EFEAFB", "#4A3426", "#6E55B5", '<path d="M38 80h24l-2 20H40z" fill="#fff" opacity=".85"/>') }
};

// הצעה לפי סוג העסק ומה שכתוב עליו — מילים ראשונות שמתאימות.
const RULES = [
  ["agent", ["שיווק", "מרקטינג", "marketing", "פיתוח עסקי", "טכנולוג", "תוכנה", "סוכן", "ai", "דיגיטל"]],
  ["beauty", ["יופי", "קוסמט", "מספרה", "ציפורנ", "איפור", "שיער", "ספא"]],
  ["food", ["מסעד", "קפה", "מאפ", "אוכל", "קייטרינג", "צימר", "מלון", "אירוח"]],
  ["wellness", ["אימון", "מאמנ", "טיפול", "מטפל", "יוגה", "קליניק", "בריאות", "תזונ"]],
  ["service", ["שיפוץ", "שיפוצ", "חשמל", "אינסטל", "מוסך", "ניקיון", "הובל", "טכנאי", "קבלן"]],
  ["shop", ["חנות", "בוטיק", "מכירה", "משלוח"]]
];
export function suggestAvatar(profile = {}) {
  const has = (text, w) => w === "ai" ? /(^|[^a-z])ai([^a-z]|$)/.test(text) : text.includes(w);
  for (const field of [[profile.businessType, profile.businessName].join(" "), String(profile.about || "")]) {
    const text = field.toLowerCase();
    for (const [id, words] of RULES) if (words.some(w => has(text, w))) return id;
  }
  return "agent";
}

// אותה לוגיקה בדפדפן, כדי שההצעה תתעדכן בזמן ההקלדה.
export const SUGGEST_CLIENT = "const RULES = " + JSON.stringify(RULES) + ";\nconst suggestFor = " + suggestAvatar.toString() + ";";
