// יומנים בלי מידע רגיש: מספרי טלפון מקוצרים לשלוש ספרות אחרונות, ומפתחות, טוקנים ואובייקטים של הצפנה לא נכתבים בכלל.
// נטען ראשון ב-server.js, לפני כל ספרייה שכותבת ליומן.
const SECRET = /\b(?:sk-[\w-]{12,}|pat-[a-z0-9]+-[\w-]{12,}|Bearer\s+[\w.~+/=-]{8,}|eyJ[\w-]{10,}(?:\.[\w-]+)*)/g;
const JID = /\d{5,20}((?::\d+)?@(?:s\.whatsapp\.net|lid|c\.us|hosted|hosted\.lid|g\.us))/g;
const PHONE = /(?<![\d.])(?:\+?972[- ]?|0)(?:5\d|7\d|[2-489])[- ]?\d{3}[- ]?\d{4}(?!\d)/g;
const KEYISH = /(?<![\w+/=-])(?=[\w+/-]*\d)(?=[\w+/-]*[a-z])(?=[\w+/-]*[A-Z])[\w+/-]{40,}={0,2}(?![\w+/-])/g;
const HEXKEY = /\b[a-f0-9]{48,}\b/gi;
const QUERY = /([?&](?:c|k|key|code|token)=)[^&\s"]+/g;
const INTL = /\+\d{9,15}(?!\d)/g;
const tail = (s) => "…" + s.replace(/\D/g, "").slice(-3);
export const mask = (s) => String(s).replace(QUERY, "$1***").replace(SECRET, "***").replace(JID, (m, end) => tail(m.split(/[:@]/)[0]) + end).replace(PHONE, tail).replace(INTL, tail).replace(HEXKEY, "***").replace(KEYISH, "***");

// הדפסות הפנימיות של ספריית ההצפנה (libsignal): חסרות ערך לנו, ומכילות מפתחות.
const NOISE = /^(?:Closing (?:open )?session|Opening session|Removing old closed session|Session (?:already|storage)|SessionEntry|Migrating session|V1 session|Failed to decrypt message|Decrypted message with closed|Closing stale|<Buffer|\s*(?:baseKey|remoteIdentityKey|ephemeralKeyPair|rootKey|chainKey|_chains|currentRatchet|indexInfo|pendingPreKey|registrationId|previousCounter)\b)/i;

/** ארגומנטים בטוחים להדפסה, או null אם אין מה להדפיס. אובייקט לא מודפס אף פעם, רק ההודעה של שגיאה. */
export function clean(args) {
  if (typeof args[0] === "string" && NOISE.test(args[0])) return null;
  const out = [];
  for (const a of args) {
    if (a instanceof Error) out.push(mask(a.stack || a.message));
    else if (a !== null && typeof a === "object") out.push("[אובייקט]");
    else if (typeof a === "function") out.push("[פונקציה]");
    else if (typeof a === "string" || typeof a === "number") out.push(mask(a));
    else out.push(a);
  }
  return out;
}

export function guardConsole(c = console) {
  for (const k of ["log", "info", "warn", "error", "debug", "trace", "dir"]) {
    const real = (k === "dir" ? c.log : c[k]).bind(c);
    c[k] = (...a) => { const safe = clean(a); if (safe) real(...safe); };
  }
}

/** pino (הלוגר של ספריית הוואטסאפ): רק הטקסט וסיבת השגיאה, בלי האובייקט שמצורף. */
export const pinoSafe = (args) => {
  const o = args[0] && typeof args[0] === "object" ? args[0] : null;
  const e = o instanceof Error ? o : o?.err || o?.error;
  const msg = args.find(a => typeof a === "string") || "";
  return [mask([msg, typeof e === "string" ? e : e?.message].filter(Boolean).join(" | ")).slice(0, 400)];
};

if (process.env.LOG_RAW !== "1") guardConsole();
