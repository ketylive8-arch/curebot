// דף הבית (/, /start), הגרסה באנגלית (/en) ומדיניות הפרטיות (/privacy). ההדגמה כתובה מראש, בלי AI ובלי עלות.
// שפה עיצובית: בהיר ואפרפר, נגיעת תכלת, מסגרות זהב, כותרות גדולות וקצרות, כפתורים בתלת מימד רך, וסמי עם הבעות הפנים.
import { SMI_VIDEO, HOWTO, LOGO, SLOGAN, SLOGAN_EN, LOGO_CSS, SMI_CSS, share, SITE_URL, POP_CSS, POP_HTML, POP_JS, popJs, FACE_CSS, FACE_JS, face, pose } from "./smi.js";
import { PAY_CSS, PAY_JS, planPays, payMethods } from "./pay.js";
import { EXPLAIN_CSS, explainHtml, explainJs } from "./explain.js";
import { PRICE_ILS, MONTH_REPLIES, TRIAL_REPLIES } from "./billing.js";
export { SITE_URL };
const FAQ_HE = [
  ["צריך להבין בטכנולוגיה?", "לא. ממלאים פרטים על העסק ומחברים את הוואטסאפ עם קוד."],
  ["מה סמי יודע לענות?", "מה שכתבתם לו: שירותים, מחירים, שעות וכתובת. מה שהוא לא יודע, הוא מעביר אליכם עם כל הפרטים."],
  ["אני רואה מה סמי ענה?", "כן. השיחות של היומיים האחרונים מופיעות באזור האישי, וכל השיחות נשארות בוואטסאפ שלכם."],
  ["באיזו שפה סמי עונה?", "בעברית. אם לקוח מבקש במפורש שפה אחרת, סמי עובר אליה."],
  ["סמי קובע תורים?", "הוא שולח ללקוחות את הקישור שלכם לקביעת תור. ביומן עצמו הוא לא נוגע."],
  ["אפשר לענות בעצמי?", "כן, בכל רגע, מהוואטסאפ הרגיל שלכם."],
  ["למה צריך אישור, ומה קורה אחריו?", "כדי לוודא שההרשמה היא של עסק אמיתי. האישור מגיע תוך 10 שעות. אחריו תקבלו הודעה בוואטסאפ, תחברו את המספר, וארבעת הימים יתחילו. לפני האישור הם לא נספרים."],
  ["יש הגבלת שימוש?", `בניסיון יש ${TRIAL_REPLIES} תשובות ל-4 ימים, ובחבילה ${MONTH_REPLIES.toLocaleString("he-IL")} תשובות בחודש. ב-80% תקבלו הודעה בוואטסאפ. אם מגיעים לגבול, סמי מפסיק לענות עד שממשיכים, ואין חיוב נוסף.`],
  ["מה קורה אחרי 4 ימים?", "יום לפני הסוף תקבלו הודעה בוואטסאפ עם אפשרויות התשלום. אם לא תשלמו, סמי יפסיק לענות. שום דבר לא יורד לבד."],
  ["זה חיבור רשמי של וואטסאפ?", "לא. החיבור הוא כמכשיר מקושר ולא חיבור רשמי של וואטסאפ, ולכן וואטסאפ יכולה להגביל או לחסום מספר. אם זה קורה: מנתקים את סמי ב״מכשירים מקושרים״, ומבקשים מוואטסאפ בדיקה חוזרת מתוך האפליקציה. כדאי לגבות את השיחות לפני שמתחברים."]
];
const FAQ_EN = [
  ["Do I need to be technical?", "No. You fill in details about your business and connect your WhatsApp by scanning a code or typing one."],
  ["Which language does SMI speak?", "Hebrew. If a customer explicitly asks for another language, SMI switches to it. The sign-up form and your account are in Hebrew for now."],
  ["What can SMI answer?", "Whatever you told it: services, prices, opening hours and address. When it doesn't know, it passes the question to you with all the details."],
  ["Can I see what SMI answered?", "Yes. Chats from the last two days appear in your account, and every chat stays in your own WhatsApp."],
  ["Does SMI book appointments?", "It sends customers your booking link. It doesn't touch the calendar itself."],
  ["Can I answer myself?", "Yes, at any moment, from your regular WhatsApp."],
  ["Why is there an approval step?", "To make sure the sign-up is a real business. Approval takes up to 10 hours. Then you get a WhatsApp message, connect your number, and the four days begin. Time before approval doesn't count."],
  ["Is there a usage limit?", `The trial includes ${TRIAL_REPLIES} answers over 4 days, and the plan includes ${MONTH_REPLIES.toLocaleString("en-US")} answers a month. At 80% you get a WhatsApp message. If you reach the limit, SMI stops answering until you continue. There is no extra charge.`],
  ["What happens after 4 days?", "A day before the end you get a WhatsApp message with the payment options. If you don't pay, SMI stops answering. Nothing is charged automatically."],
  ["Is this an official WhatsApp connection?", "No. SMI connects as a linked device, not through WhatsApp's official business interface, so WhatsApp may limit or block a number. If that happens, remove SMI under Linked devices and request a review inside the app. Back up your chats before you connect."]
];
const HE = {
  lang: "he", dir: "rtl", path: "/", locale: "he_IL", slogan: SLOGAN, faq: FAQ_HE,
  title: "SMI | בוט וואטסאפ לעסקים: סמי עונה ללקוחות שלכם",
  desc: "סמי הוא בוט וואטסאפ בעברית לעסקים קטנים: קליניקות, רופאי שיניים, קוסמטיקאיות ומספרות. עונה ללקוחות יום ולילה ומעביר אליכם מה שחשוב. 4 ימי ניסיון בחינם.",
  nav: [["#work", "איך זה עובד"], ["#film", "סרטון הדרכה"], ["#price", "מחיר"], ["#faq", "שאלות"]], enter: "כניסה<i> ללקוחות</i>", other: ["/en", "en", "English"],
  btn: "לבקש 4 ימי ניסיון בחינם", watch: "לראות איך זה עובד", smi: "סמי, לחצו לעוד משפט", hi: "היי, אני סמי, הבוט שלכם.",
  say: [["focus", "אני עונה גם כשאתם עסוקים."], ["answer", "הלקוחות מקבלים ממני קישור לקביעת תור."], ["remind", "כשצריך אתכם, תקבלו ממני הודעה."], ["done", "אתם לא תוכלו בלעדיי."]],
  pop: [`${SLOGAN}.`, `עוד רגע ${SLOGAN}.`, `אמרתי לכם? ${SLOGAN}.`],
  h1: ["אתם עובדים.", "סמי עונה."],
  lead: "בוט וואטסאפ לבעלי עסקים שעובדים לבד וכל היום בטיפולים: מטפלים, רופאי שיניים וקוסמטיקאיות. סמי עונה ללקוחות גם כשאתם באמצע טיפול.",
  ticks: ["עונה ללקוחות יום ולילה", "מעביר אליכם מה שחשוב", "עובד עם המספר שלכם", "מבטלים בכל רגע"],
  after: "בלי כרטיס אשראי. אנחנו מאשרים כל עסק תוך 10 שעות, ואז מתחילים.",
  promise: ["אתם לא תוכלו בלעדיי", "סמי הוא זה שאי אפשר לחיות בלעדיו בעסק קטן. הוא עונה ללקוחות, מזכיר לבעל העסק, וחוסך המון זמן, כסף וטרדות."],
  demo: ["ככה זה נראה אצל הלקוחות שלכם", "בוחרים סוג עסק ורואים שיחה: הלקוח שואל, סמי עונה, וכשצריך אתכם אתם מקבלים הודעה."],
  does: "מה סמי עושה בשבילכם",
  six: [["listen", "מקשיבה ללקוח", "סמי מחכה שהלקוח יסיים לכתוב, ואז עונה על הכול בתשובה אחת."], ["focus", "מתרכזת בעסק שלכם", "התשובות מבוססות על מה שכתבתם: שירותים, מחירים, שעות וכתובת."], ["answer", "עונה ללקוח", "בשיחה זורמת ובשפה של העסק, גם בלילה וגם בשבת."],
    ["pass", "מעבירה אליכם", "הלקוח רוצה לדבר עם בן אדם? אתם מקבלים הודעה עם המספר ומה שנכתב."], ["remind", "מזכירה לכם", "שאלו משהו שאין עליו תשובה? תקבלו תזכורת לענות, ולהוסיף את התשובה לפעם הבאה."], ["done", "משימה בוצעה", "כל הפניות מחכות באזור האישי: מי כתב, מה שאל ומה נענה."]],
  how: ["שלושה צעדים, וסמי עונה", "הסרטון מראה הכול: נרשמים, מחברים את הוואטסאפ ורואים את סמי עונה. לבד, בקצב שלכם.", "סרטון הדרכה: מתחילים עם סמי בשלושה צעדים"],
  steps: [["מספרים על העסק", "שירותים, מחירים ושעות פתיחה."], ["מאשרים ומחברים", "אנחנו בודקים שזה עסק אמיתי, ותוך 10 שעות שולחים לכם הודעה בוואטסאפ. אז סורקים קוד מהמחשב או מקלידים קוד בטלפון, והימים מתחילים."], ["סמי מתחיל לענות", "רואים את התשובות ומתקנים מה שרוצים."]],
  know: ["חשוב לדעת לפני החיבור", "החיבור הוא כמכשיר מקושר ולא חיבור רשמי של וואטסאפ, ולכן וואטסאפ יכולה להגביל או לחסום מספר. אם זה קורה: מנתקים את סמי ב״מכשירים מקושרים״, ומבקשים מוואטסאפ בדיקה חוזרת מתוך האפליקציה. כדאי לגבות את השיחות לפני שמתחברים."],
  see: ["רואים את השיחות האחרונות ומתערבים בכל רגע", "באזור האישי נשמרות שיחות מ-48 השעות האחרונות. ההיסטוריה המלאה נשארת בוואטסאפ שלכם, ושם גם עונים בעצמכם כשרוצים.", "סמי לא בטוח? הוא קורא לכם.", "הוא לא מנחש. אתם מקבלים הודעה עם המספר, מה הלקוח כתב ומה סמי ענה."],
  shot: ["צילום מסך מהאזור האישי: לקוחה שואלת כמה עולה טיפול פנים וסמי עונה, ואז היא מבקשת לדבר עם דנה וסמי מעביר לה", "צילום מסך מהמערכת, עם פרטים לדוגמה."],
  ping: ["ביקשו לדבר איתך", "מ: 050-0000000", "כתבו: יש לכם תור השבוע? כואבת לי שן"],
  four: ["ארבעה ימים מספיקים כדי לא לחיות בלעדיו", "לא צריך שבועיים כדי לדעת. מהרגע שהוואטסאפ מחובר, סמי עונה, וכבר ביום הראשון רואים מה הוא חסך לכם."],
  fours: [["4 ימים", "מתחילים כשההרשמה מאושרת"], ["במתנה", "בלי כרטיס אשראי"], ["לבד, בקצב שלכם", "נכנסים, ממלאים ומנסים"]],
  sum: `${PRICE_ILS} ₪ <small>לחודש</small>`, tax: "מחיר סופי. לא מוסיפים עליו מע״מ.", gets: ["4 ימי ניסיון בחינם", "סמי עונה ללקוחות יום ולילה", "מחיר אחד, בלי חיובים נוספים", "ביטול בכל רגע"],
  leave: ["רוצים להפסיק? מבטלים לבד.", "לוחצים על ביטול באזור האישי, וסמי מפסיק לענות מיד. על הימים המלאים שנשארו תקבלו החזר."],
  safe: ["הפרטיות של הלקוחות שלכם", [["לא בטוח? זה עובר אליכם", "סמי לא מנחש. הוא מעביר אליכם את הפנייה עם כל הפרטים."], ["מי מעבד", "כדי לנסח תשובה, ההודעה נשלחת לספק בינה מלאכותית: Anthropic, ולעיתים OpenAI."], ["מה באחריותכם", "ליידע את הלקוחות שעונה להם בוט. במרפאה, עדיף לא לבקש מידע רפואי בצ׳אט."], ["יוצאים מתי שרוצים", "מנתקים ב״מכשירים מקושרים״, ומבקשים מחיקה במייל. באזור האישי השיחות נשמרות 48 שעות."]]],
  terms: "תנאים ופרטיות", faqT: "שאלות נפוצות", end: ["תנו לסמי 4 ימים.", "אחרי זה, אתם לא תוכלו בלעדיי."], ask: ["היי, יש לי שאלה על סמי", "יש לכם שאלה? כתבו לנו בוואטסאפ", "תמיכה במייל:"], by: "מוצר של", support: "תמיכה:"
};
const EN = {
  lang: "en", dir: "ltr", path: "/en", locale: "en_US", slogan: SLOGAN_EN, faq: FAQ_EN,
  title: "SMI | WhatsApp bot for small businesses in Israel",
  desc: "SMI is a WhatsApp bot for small businesses in Israel: clinics, dentists, beauticians and hair salons. It answers customers in Hebrew day and night and tells you when you're needed. 4 days free.",
  nav: [["#work", "How it works"], ["#film", "Video guide"], ["#price", "Price"], ["#faq", "Questions"]], enter: "<i>Customer </i>Login", other: ["/", "he", "עברית"],
  btn: "Ask for 4 free days", watch: "See how it works", smi: "SMI, click for another line", hi: "Hi, I'm SMI, your bot.",
  say: [["focus", "I answer even when you're busy."], ["answer", "I send customers your booking link."], ["remind", "When you're needed, I message you."], ["done", `${SLOGAN_EN}.`]],
  pop: [`${SLOGAN_EN}.`, `Soon, ${SLOGAN_EN.toLowerCase()}.`, `Told you. ${SLOGAN_EN}.`],
  h1: ["You work.", "SMI answers."],
  lead: "A WhatsApp bot for business owners in Israel who work alone and spend the day with clients: therapists, dentists and beauticians. SMI answers your customers in Hebrew while your hands are full.",
  ticks: ["Answers customers day and night", "Tells you when you're needed", "Works with your own number", "Cancel at any moment"],
  after: "No credit card. We approve each business within 10 hours, then you start. The sign-up form and your account are in Hebrew.",
  promise: [SLOGAN_EN, "SMI is the one a small business can't live without. It answers customers, reminds the owner, and saves a lot of time, money and hassle."],
  demo: ["What your customers see", "Pick a business and watch a chat: the customer asks, SMI answers, and when you're needed you get a message. Real chats are in Hebrew."],
  does: "What SMI does for you",
  six: [["listen", "Listens", "SMI waits for the customer to finish writing, then answers everything in one reply."], ["focus", "Focuses on your business", "Answers come from what you wrote: services, prices, opening hours and address."], ["answer", "Answers customers", "In a natural conversation that fits your business, at night and on weekends too."],
    ["pass", "Hands over to you", "A customer wants a person? You get a message with the number and what they wrote."], ["remind", "Reminds you", "Someone asked what you haven't covered? You get a reminder to reply, and to add the answer for next time."], ["done", "Gets it done", "Every enquiry waits in your account: who wrote, what they asked and what was answered."]],
  how: ["Three steps, and SMI answers", "The video shows it all: sign up, connect WhatsApp, and watch SMI answer. The video is in Hebrew.", "Video guide in Hebrew: getting started with SMI in three steps"],
  steps: [["Tell us about the business", "Services, prices and opening hours."], ["Get approved and connect", "We check that it's a real business and message you on WhatsApp within 10 hours. Then scan a code from a computer or type one on your phone, and the four days begin."], ["SMI starts answering", "See the answers and correct anything you like."]],
  know: ["Before you connect", "SMI connects as a linked device, not through WhatsApp's official business interface, so WhatsApp may limit or block a number. If that happens, remove SMI under Linked devices and request a review inside the app. Back up your chats before you connect."],
  see: ["See recent chats and step in at any moment", "Your account keeps chats from the last 48 hours. The full history stays in your WhatsApp, where you can always answer yourself.", "Not sure? SMI calls you in.", "It doesn't guess. You get a message with the number, what the customer wrote and what SMI answered."],
  shot: ["Screenshot of the customer account in Hebrew: a customer asks the price of a facial and SMI answers, then she asks for Dana and SMI hands over", "A screenshot of the system in Hebrew, with sample details."],
  ping: ["Someone wants to talk to you", "From: 050-0000000", "Wrote: Any opening this week? My tooth hurts"],
  four: ["Four days are enough to know", "You don't need two weeks. Once WhatsApp is connected, SMI answers, and on the first day you can see what it saved you."],
  fours: [["4 days", "Starting when your sign-up is approved"], ["Free", "No credit card"], ["At your own pace", "Sign in, fill in and try"]],
  sum: `₪${PRICE_ILS} <small>a month</small>`, tax: "Final price in Israeli shekels. No VAT is added.", gets: ["4 free trial days", "SMI answers customers day and night", "One price, no extra charges", "Cancel at any moment"],
  leave: ["Want to stop? Cancel it yourself.", "Press cancel in your account and SMI stops answering right away. You get a refund for the full days that are left."],
  safe: ["Your customers' privacy", [["Not sure? It goes to you", "SMI doesn't guess. It hands the enquiry to you with all the details."], ["Who processes it", "To write an answer, the message is sent to an AI provider: Anthropic, and sometimes OpenAI."], ["Your part", "Tell customers that a bot answers them. In a clinic, it's better not to ask for medical details in chat."], ["Leave when you like", "Disconnect under Linked devices, and ask us by email to delete your data. Your account keeps chats for 48 hours."]]],
  terms: "Terms and privacy (Hebrew)", faqT: "Common questions", end: ["Give SMI 4 days.", `After that, ${SLOGAN_EN.toLowerCase()}.`], ask: ["Hi, I have a question about SMI", "Have a question? Write to us on WhatsApp", "Email support:"], by: "A product by", support: "Support:"
};
// למנועי חיפוש: שם המוצר, המחיר והשאלות, בדיוק כפי שהם מופיעים בדף.
const facts = (L) => JSON.stringify([
  { "@context": "https://schema.org", "@type": "SoftwareApplication", name: "SMI", applicationCategory: "BusinessApplication", operatingSystem: "Web", inLanguage: "he", url: SITE_URL + L.path, image: SITE_URL + "/media/share.jpg", description: L.desc, offers: { "@type": "Offer", price: String(PRICE_ILS), priceCurrency: "ILS" }, publisher: { "@type": "Organization", name: "Segev Marketing" } },
  { "@context": "https://schema.org", "@type": "FAQPage", inLanguage: L.lang, mainEntity: L.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }
]).replace(/</g, "\\u003c");
const shell = (L, nonce, body, page = {}) => `<!doctype html><html lang="${L.lang}" dir="${L.dir}"><head><meta charset="utf-8">
<link rel="manifest" href="/app.webmanifest"><link rel="icon" href="/media/favicon.png"><link rel="apple-touch-icon" href="/media/icon-192.png"><meta name="apple-mobile-web-app-title" content="SMI"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="theme-color" content="#F4F6F8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${page.title || L.title}</title>${share({ locale: L.locale, title: page.title || L.title, text: L.desc, path: page.path || L.path })}
<link rel="canonical" href="${SITE_URL}${page.path || L.path}">${page.path ? "" : `<link rel="alternate" hreflang="he" href="${SITE_URL}/"><link rel="alternate" hreflang="en" href="${SITE_URL}/en"><link rel="alternate" hreflang="x-default" href="${SITE_URL}/en"><script type="application/ld+json" nonce="${nonce}">${facts(L)}</script>`}
<meta name="description" content="${L.desc}">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Google+Sans:wght@400;500;700&display=swap" rel="stylesheet">
<style nonce="${nonce}">
:root{--paper:#F4F6F8;--cta:#74B9CB;--frame:#D9B45B;--ink:#1D2F3A;--soft:#5A6B76;--line:#D9E1E6;--sky:#D3EDF7;--blue:#1F7688;--edge:#17606F}
*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:24px}
body{margin:0;font:400 19px/1.55 "Google Sans",Heebo,Arial,sans-serif;color:var(--ink);background:var(--paper)}
.w{max-width:1120px;margin:0 auto;padding-inline:24px}a{color:var(--blue)}
header{padding:20px 0}header .w{display:flex;justify-content:space-between;align-items:center}
.try{display:inline-flex;align-items:center;gap:18px}.try img{width:88px;height:88px}nav{display:flex;align-items:center;gap:8px 26px}nav a{color:var(--ink);text-decoration:none;font-size:18px;padding:10px 2px}nav a:hover{text-decoration:underline;text-underline-offset:6px}nav .enter{font-weight:500}nav i{font-style:normal}
h1,h2{font-weight:700;letter-spacing:-.035em;line-height:1.02;margin:0;text-wrap:balance}
h1{font-size:clamp(54px,6.6vw,84px)}h1 span{display:block}h2{font-size:clamp(40px,5.4vw,68px)}
.lead{font-size:clamp(20px,2vw,24px);line-height:1.45;color:var(--soft);max-width:24em;margin:24px 0 32px}
.cta{display:inline-block;background:linear-gradient(#D3F1F8,#A3DBEA);color:var(--ink);text-decoration:none;font-weight:500;font-size:21px;line-height:1.2;padding:19px 36px;border-radius:999px;box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 6px 0 var(--cta),0 20px 28px -8px rgba(38,66,84,.4);transition:transform .12s,box-shadow .12s}
.cta:hover{transform:translateY(-2px);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 8px 0 var(--cta),0 24px 32px -8px rgba(38,66,84,.42)}
.cta:active{transform:translateY(5px);box-shadow:0 1px 0 var(--cta)}
.after{display:block;margin-top:22px;color:var(--soft);font-size:17px}
.chip{font:500 17px/1 "Google Sans",Heebo,Arial,sans-serif;color:var(--ink);background:linear-gradient(#fff,#F0F4F6);border:0;border-radius:999px;padding:13px 20px;cursor:pointer;box-shadow:0 0 0 1.5px var(--frame),0 4px 0 #CBD6DD;transition:transform .12s,box-shadow .12s}
.chip[aria-pressed=true]{background:var(--sky);transform:translateY(3px);box-shadow:0 0 0 1.5px var(--frame),0 1px 0 #A9D3E4}
a:focus-visible,button:focus-visible,summary:focus-visible{outline:3px solid var(--blue);outline-offset:4px}
.hero{display:grid;grid-template-columns:1.15fr 1fr;gap:56px;align-items:center;padding-block:8px 96px}
.hello{display:flex;align-items:center;gap:18px;margin-bottom:28px}.hello .smi{width:164px;flex:0 0 164px;filter:drop-shadow(0 14px 14px rgba(38,66,84,.22))}
.hello p{margin:0;background:#fff;border-radius:24px;border-start-start-radius:6px;padding:13px 20px;font-weight:500}
.acts{display:flex;flex-wrap:wrap;gap:20px 14px;align-items:center}.watch{display:inline-flex;align-items:center;gap:10px;font-weight:500;font-size:18px;line-height:1.2;text-decoration:none;color:var(--ink);background:linear-gradient(#fff,#F0F4F6);padding:19px 20px;border-radius:999px;box-shadow:0 0 0 1.5px var(--frame),0 6px 0 #CBD6DD;transition:transform .12s,box-shadow .12s}.watch svg{width:18px;height:20px;fill:var(--blue)}.watch:active{transform:translateY(5px);box-shadow:0 0 0 1.5px var(--frame),0 1px 0 #CBD6DD}
.ticks{list-style:none;margin:30px 0 0;padding:0;display:grid;grid-template-columns:repeat(2,max-content);gap:10px 30px;font-weight:500;font-size:18px}.ticks li{display:flex;align-items:center;gap:10px}.ticks li::before{content:"";flex:0 0 7px;height:13px;margin:0 6px 4px;border:solid var(--blue);border-width:0 3px 3px 0;transform:rotate(45deg)}
.demo{display:grid;grid-template-columns:1fr 1.05fr;gap:56px;align-items:center;padding-block:96px 104px}
.six{background:#fff;padding-block:104px}.six ul{list-style:none;margin:56px 0 0;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:64px 48px}.six li{color:var(--soft)}.six .pose{display:block;width:min(100%,220px);height:auto;margin-bottom:22px}.six b{display:block;color:var(--ink);font-size:27px;letter-spacing:-.02em;line-height:1.2;margin-bottom:8px}
.promise{background:var(--sky);padding-block:72px}.promise p{margin:22px 0 0;font-size:clamp(21px,2.2vw,27px);line-height:1.45;max-width:30em}
.see{background:#fff;padding-block:104px}.see>.w{display:grid;grid-template-columns:1.15fr 1fr;gap:56px;align-items:center}h3{font-size:28px;letter-spacing:-.02em;line-height:1.2;margin:0}.see h3+.lead{margin:12px 0 0}
.cards{display:grid;gap:22px}.ping{border-radius:26px;padding:20px;background:var(--paper);box-shadow:0 0 0 1.5px var(--frame),0 7px 0 #CBD6DD}
.ping{display:flex;gap:14px;background:#fff}.ping img{width:64px;height:64px}.ping span{display:block;font-size:17px;line-height:1.45;color:var(--soft)}
.four{padding-block:104px 0}.four ul{list-style:none;margin:16px 0 0;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:32px;color:var(--soft)}.four li b{display:block;color:var(--ink);font-size:32px;letter-spacing:-.02em;line-height:1.2;margin-bottom:6px}
.start{padding-block:104px}.guide{display:grid;grid-template-columns:1.15fr 1fr;gap:56px;align-items:center}.start ol{list-style:none;margin:44px 0 0;padding:0;counter-reset:n}
.start li{counter-increment:n;color:var(--soft);position:relative;padding-inline-start:88px;padding-bottom:34px;min-height:96px}.start li:last-child{padding-bottom:0}.start li:not(:last-child)::after{content:"";position:absolute;inset-inline-start:30px;top:72px;bottom:-2px;width:4px;border-radius:4px;background:var(--sky)}.start li::before{content:counter(n);position:absolute;inset-inline-start:0;top:0;display:grid;place-items:center;width:64px;height:64px;border-radius:22px;background:linear-gradient(#E6F5FB,#CDEAF5);box-shadow:0 6px 0 #A9CFDE;color:var(--edge);font-weight:700;font-size:30px}
.start b{display:block;color:var(--ink);font-size:26px;font-weight:700;letter-spacing:-.02em;line-height:1.25;margin-bottom:6px}
.price{display:grid;grid-template-columns:1fr 1fr;gap:56px;align-items:center;padding-block:112px}
.price .sum{white-space:nowrap;font-size:clamp(76px,10vw,124px);font-weight:700;letter-spacing:-.05em;line-height:.95}.price .sum small{font-size:.24em;font-weight:500;letter-spacing:-.01em}
.price .tax{color:var(--soft);margin:16px 0 0}.price ul{list-style:none;margin:0 0 30px;padding:0;font-size:23px;font-weight:500}.price .pays{margin-top:34px}.price li{padding:15px 0;border-bottom:1px solid var(--line)}
.leave{background:var(--sky);padding-block:104px}.leave p{font-size:clamp(21px,2.2vw,27px);line-height:1.45;max-width:26em;margin:26px 0 0}
.know{margin-top:56px;padding:24px 28px;border-radius:24px;background:#fff;box-shadow:0 0 0 1.5px var(--frame)}.know p{margin:6px 0 0;color:var(--soft);max-width:44em}
.safe{background:#fff;padding-block:104px}.safe ul{list-style:none;margin:40px 0 28px;padding:0;display:grid;grid-template-columns:repeat(4,1fr);gap:32px;color:var(--soft)}.safe li b{display:block;color:var(--ink);font-size:24px;letter-spacing:-.02em;line-height:1.25;margin-bottom:6px}
.shot{margin:0}.shot img{display:block;width:100%;height:auto;border-radius:26px;box-shadow:0 0 0 1.5px var(--frame),0 7px 0 #CBD6DD}.shot figcaption{margin-top:18px;font-size:16px;color:var(--soft)}
.stick{display:none}
.faq{padding-block:104px;max-width:860px}.trust{display:flex;align-items:center;gap:26px}.trust .pose{width:150px;height:auto}.trust .sf{width:104px;height:104px}.faq .trust{margin-bottom:36px}
details{border-bottom:1px solid var(--line)}summary{cursor:pointer;font-weight:500;font-size:22px;padding:22px 0;list-style:none;display:flex;justify-content:space-between;gap:20px}summary::-webkit-details-marker{display:none}
summary::after{content:"";flex:0 0 12px;height:12px;margin-top:7px;border:solid var(--blue);border-width:0 2.5px 2.5px 0;transform:rotate(45deg);transition:transform .2s}details[open] summary::after{transform:translateY(6px) rotate(225deg)}
details p{margin:0 0 24px;color:var(--soft);max-width:38em}
.end{background:#fff;text-align:center;padding-block:112px}.end .try{margin-top:40px}.end .ask{display:block;margin-top:30px;font-size:18px}
footer{padding:36px 0;color:var(--soft);font-size:16px}footer .w{display:flex;flex-wrap:wrap;gap:12px 28px}footer a{color:inherit}
.text{padding-block:48px 80px}.text h1{font-size:clamp(44px,6vw,72px);margin-bottom:28px}.text li{margin-bottom:12px;max-width:44em}
@media(max-width:860px){.safe{padding-block:80px}.safe ul{grid-template-columns:1fr;gap:24px}.stick:not([hidden]){display:block;position:fixed;inset:auto 0 0;z-index:5;padding:12px 20px calc(18px + env(safe-area-inset-bottom));background:rgba(244,246,248,.94);box-shadow:0 -1px 0 var(--line);text-align:center}.stick .cta{display:block;padding-block:15px}.home .lg{height:54px}.trust{gap:16px}.trust .pose{width:112px}.trust .sf{width:76px;height:76px}nav .in,nav i{display:none}nav{gap:14px}nav a{font-size:17px;white-space:nowrap}.demo,.guide,.see>.w,.four ul{grid-template-columns:1fr}.demo,.six,.see{padding-block:80px}.six ul{grid-template-columns:1fr 1fr;gap:44px 22px;margin-top:40px}.six b{font-size:22px}.six li{font-size:17px}.ticks{grid-template-columns:1fr}.know{margin-top:44px;padding:20px}.four{padding-block:80px 0}.try{gap:12px}.try img{width:72px;height:72px}.try .cta{padding-inline:26px}.hero,.price{grid-template-columns:1fr;gap:52px}.hero{padding-block:12px 80px}.start li{padding-inline-start:80px}.start,.leave,.faq,.end,.price{padding-block:80px}.price{gap:36px}.hello .smi{width:104px;flex-basis:104px}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}.cta,.watch,.chip,summary::after{transition:none}}
${SMI_CSS}${LOGO_CSS}${FACE_CSS}${POP_CSS}${EXPLAIN_CSS}${PAY_CSS}
</style></head><body>
<header><div class="w"><a class="home" href="${L.path}">${LOGO}</a><nav>${page.path ? "" : L.nav.map(([h, t]) => `<a class="in" href="${h}">${t}</a>`).join("")}<a href="${L.other[0]}" lang="${L.other[1]}" hreflang="${L.other[1]}">${L.other[2]}</a><a class="enter" href="/login">${L.enter}</a></nav></div></header>
${body}
<footer><div class="w"><span><b>SMI. ${L.slogan}.</b></span><span>${L.by} <bdi>Segev Marketing</bdi></span><span>${L.support}</span><a href="mailto:segevmkg@gmail.com">segevmkg@gmail.com</a><a href="/privacy">${L.terms}</a><a href="${L.other[0]}" lang="${L.other[1]}" hreflang="${L.other[1]}">${L.other[2]}</a></div></footer>
${POP_HTML}<script nonce="${nonce}">${L.lang === "en" ? popJs(L.pop) : POP_JS}</script>
</body></html>`;

const PLAY = '<svg viewBox="0 0 18 20" aria-hidden="true"><path d="M1 1.8v16.4c0 .8.9 1.3 1.6.9l13.6-8.2c.7-.4.7-1.4 0-1.8L2.6.9C1.9.5 1 1 1 1.8z"/></svg>';
const both = ([h, p]) => `<h2>${h}</h2><p class="lead">${p}</p>`;
const items = (list) => list.map(([b, t]) => `<li><b>${b}</b>${t}</li>`).join("");
export function landing({ nonce, lang = "he" }) {
  const L = lang === "en" ? EN : HE, en = lang === "en";
  const btn = `<a class="cta" href="/join?plan=bot">${L.btn}</a>`, cta = (k) => `<span class="try">${face(k)}${btn}</span>`;
  const film = (html, label) => html.replace(/aria-label="[^"]*"/, `aria-label="${label}"`);
  return shell(L, nonce, `<main>
<section class="w hero"><div>
<div class="hello"><button type="button" class="smi" id="smi" aria-label="${L.smi}">${face("answer")}</button><p id="smisay" aria-live="polite">${L.hi}</p></div>
<h1><span>${L.h1[0]}</span> <span>${L.h1[1]}</span></h1>
<p class="lead">${L.lead}</p>
<div class="acts">${btn}<a class="watch" href="#film">${PLAY}${L.watch}</a></div><span class="after">${L.after}</span>
<ul class="ticks">${L.ticks.map(t => `<li>${t}</li>`).join("")}</ul>
</div>${en ? film(SMI_VIDEO, "Video in Hebrew: meet SMI") : SMI_VIDEO}</section>
<section class="promise"><div class="w"><h2>${L.promise[0]}</h2><p>${L.promise[1]}</p></div></section>
<section class="w demo" id="work"><div>${both(L.demo)}</div><div>${explainHtml(lang)}</div></section>
<section class="six"><div class="w"><h2>${L.does}</h2><ul>${L.six.map(([k, b, t]) => `<li>${pose(k)}<b>${b}</b>${t}</li>`).join("")}</ul></div></section>
<section class="start" id="film"><div class="w"><div class="guide"><div>${both(L.how)}<ol>${items(L.steps)}</ol></div>${film(HOWTO, L.how[2])}</div>
<div class="know"><b>${L.know[0]}</b><p>${L.know[1]}</p></div></div></section>
<section class="see"><div class="w"><div><h2>${L.see[0]}</h2><p class="lead">${L.see[1]}</p><h3>${L.see[2]}</h3><p class="lead">${L.see[3]}</p></div>
<div class="cards"><figure class="shot"><img src="/media/screen.jpg" width="780" height="900" loading="lazy" alt="${L.shot[0]}"><figcaption>${L.shot[1]}</figcaption></figure>
<div class="ping">${face("remind")}<div><b>${L.ping[0]}</b><span>${L.ping[1]}</span><span>${L.ping[2]}</span></div></div></div></div></section>
<section class="w four">${both(L.four)}<ul>${items(L.fours)}</ul></section>
<section class="w price" id="price"><div><h2 class="sum">${L.sum}</h2><p class="tax">${L.tax}</p></div>
<div><ul>${L.gets.map(t => `<li>${t}</li>`).join("")}</ul>${cta("done")}${planPays(payMethods(), en)}</div></section>
<section class="leave"><div class="w"><h2>${L.leave[0]}</h2><p>${L.leave[1]}</p></div></section>
<section class="safe"><div class="w"><div class="trust">${pose("pass")}<h2>${L.safe[0]}</h2></div><ul>${items(L.safe[1])}</ul><a href="/privacy">${L.terms}</a></div></section>
<section class="w faq" id="faq"><div class="trust">${face("pass")}<h2>${L.faqT}</h2></div>
${L.faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</section>
<section class="end"><div class="w"><h2>${L.end[0]}</h2><p class="lead" style="margin-inline:auto">${L.end[1]}</p>${cta("listen")}<a class="ask" href="https://wa.me/972542306016?text=${encodeURIComponent(L.ask[0])}" target="_blank" rel="noopener">${L.ask[1]}</a><p class="ask">${L.ask[2]} <a href="mailto:segevmkg@gmail.com">segevmkg@gmail.com</a></p></div></section>
</main>
<div class="stick" id="stick" hidden>${btn}</div>
<script nonce="${nonce}">
if(location.hash.startsWith("#/"))location.replace("/login"+location.hash); // קישור לאזור הניהול כשעוד לא נכנסו
${FACE_JS}
${explainJs(lang)}
${PAY_JS}
(()=>{const smi=document.getElementById("smi"),say=document.getElementById("smisay"),SAY=${JSON.stringify(L.say)};let n=0;
smi.onclick=()=>{const [k,t]=SAY[n++%SAY.length];say.textContent=t;setFace(smi.firstElementChild,k);smi.classList.remove("hop");void smi.offsetWidth;smi.classList.add("hop");};})();
// מאיפה הגיעו: תגיות הקמפיין עוברות מהדף להרשמה
(()=>{const q=new URLSearchParams(location.search),u=[...q].filter(([k])=>k.startsWith("utm_"));if(u.length)document.querySelectorAll('a[href^="/join"]').forEach(a=>{const h=new URL(a.href);u.forEach(([k,v])=>h.searchParams.set(k,v));a.href=h.pathname+h.search;});
const s=document.getElementById("stick"),seen=new Set(),io=new IntersectionObserver(es=>{es.forEach(e=>e.isIntersecting?seen.add(e.target):seen.delete(e.target));s.hidden=seen.size>0;});document.querySelectorAll("main .cta").forEach(c=>io.observe(c));})();
</script>`);
}

export function privacy({ nonce }) {
  return shell(HE, nonce, `<main class="w text"><h1>תנאים ופרטיות</h1>
<ul>
<li>אנחנו שומרים את פרטי ההרשמה: שם, שם העסק, טלפון, מייל ומה שכתבתם על העסק.</li>
<li>הבוט משתמש בהודעות של הלקוחות כדי לענות. שיחות לא נשמרות בשרת מעבר ל-48 שעות.</li>
<li>כדי לנסח תשובה, ההודעה נשלחת לספק בינה מלאכותית (Anthropic, ולעיתים OpenAI).</li>
<li>קוד הכניסה נשמר מוצפן. חיבור ל-CRM, אם תחברו, נשמר בשרת לצורך העבודה מולו.</li>
<li>כדי לא לענות לאנשי הקשר שלכם, נשמרת בשרת רשימת המספרים השמורים בטלפון. נשמרות גם טביעות של הודעות אוטומטיות, כדי לזהות אותן.</li>
<li>לא מוכרים ולא מעבירים מידע לשיווק.</li>
<li>גבול שימוש הוגן: עד ${TRIAL_REPLIES} תשובות של סמי בתקופת הניסיון, ועד ${MONTH_REPLIES.toLocaleString("he-IL")} בחודש במנוי. מי שמגיע לגבול לא מחויב בתוספת, וסמי מפסיק לענות עד התשלום או עד החודש הבא.</li>
<li>תנאי חיבור: הבוט מתחבר לוואטסאפ כמכשיר מקושר ולא דרך הממשק העסקי הרשמי. וואטסאפ רשאית להגביל מספרים שמשתמשים בחיבור כזה, ולכן לא שולחים דרכו דיוור.</li>
<li>אפשר לנתק את הבוט בכל רגע מ"מכשירים מקושרים" בוואטסאפ, ולבקש מחיקה במייל <a href="mailto:segevmkg@gmail.com">segevmkg@gmail.com</a>.</li>
<li>אף מערכת אינה חסינה מפריצות. אם נדע על אירוע שנוגע למידע שלכם, נעדכן.</li>
</ul></main>`, { title: "SMI · תנאים ופרטיות", path: "/privacy" });
}
