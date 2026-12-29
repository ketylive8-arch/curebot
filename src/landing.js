// דף הבית (/, /start), הגרסה באנגלית (/en) ומדיניות הפרטיות (/privacy). ההדגמה כתובה מראש, בלי AI ובלי עלות.
// שפה עיצובית: בהיר ואפרפר, נגיעת תכלת, מסגרות זהב, כותרות גדולות וקצרות, כפתורים בתלת מימד רך, וסמי עם הבעות הפנים.
import { SMI_VIDEO, HOWTO, LOGO, SLOGAN, SLOGAN_EN, LOGO_CSS, SMI_CSS, share, SITE_URL, POP_CSS, POP_HTML, POP_JS, popJs, FACE_CSS, FACE_JS, face, pose } from "./smi.js";
import { PAY_CSS, PAY_JS, planPays, payMethods } from "./pay.js";
import { EXPLAIN_CSS, explainHtml, explainJs } from "./explain.js";
import { PRICE_ILS, TRIAL_DAYS, AUTO } from "./billing.js";
import { MAIL_ON } from "./mail.js";
export { SITE_URL };
const MAIL = "segevmkg@gmail.com";
/** האזהרה לפני החיבור: בתנאי השימוש, בהרשמה ובמסך החיבור. בדף הבית יש רק הסבר קצר וקישור לתנאים. */
export const KNOW = "החיבור הוא כמכשיר מקושר ולא חיבור רשמי של וואטסאפ, ולכן וואטסאפ יכולה להגביל או לחסום מספר. אם זה קורה: מנתקים את סמי ב״מכשירים מקושרים״, ומבקשים מוואטסאפ בדיקה חוזרת מתוך האפליקציה. כדאי לגבות את השיחות לפני שמתחברים.";
const FAQ_HE = [
  ["צריך להבין בטכנולוגיה?", "לא. ממלאים פרטים על העסק ומחברים את הוואטסאפ עם קוד."],
  ["מה סמי יודע לענות?", "מה שכתבתם לו: שירותים, מחירים, שעות וכתובת. מה שהוא לא יודע, הוא מעביר אליכם עם כל הפרטים."],
  ["אני רואה מה סמי ענה?", "כן. השיחות של היומיים האחרונים מופיעות באזור האישי, וכל השיחות נשארות בוואטסאפ שלכם."],
  ["באיזו שפה סמי עונה?", "בעברית. אם לקוח מבקש במפורש שפה אחרת, סמי עובר אליה."],
  ["סמי קובע תורים?", "הוא שולח ללקוחות את הקישור שלכם לקביעת תור. ביומן עצמו הוא לא נוגע."],
  ["אפשר לענות בעצמי?", "כן, בכל רגע, מהוואטסאפ הרגיל שלכם."],
  ["למה צריך אישור, ומה קורה אחריו?", "כדי לוודא שההרשמה היא של עסק אמיתי. האישור מגיע תוך 10 שעות. אחריו תקבלו הודעה בוואטסאפ, תחברו את המספר, ורק אז מתחילים 7 הימים. זמן ההמתנה לא נספר."],
  ["יש הגבלת שימוש?", "שימוש הוגן שמתאים לעסק קטן. מתריעים מראש, בלי חיוב נוסף. הפירוט בתנאי השימוש."],
  ["מה קורה אחרי 7 ימים?", "יומיים לפני הסוף תקבלו הודעה בוואטסאפ עם אפשרויות התשלום. אם לא תשלמו, סמי יפסיק לענות. שום דבר לא יורד לבד."],
  ["זה חיבור רשמי של וואטסאפ?", "לא. סמי מתחבר למספר הקיים שלכם כמכשיר מקושר, בדומה לוואטסאפ במחשב. אתם ממשיכים להשתמש בטלפון כרגיל, ומנתקים בכל רגע. כל פרטי החיבור נמצאים בתנאי השימוש."]
];
const FAQ_EN = [
  ["Do I need to be technical?", "No. You fill in details about your business and connect your WhatsApp by scanning a code or typing one."],
  ["Which language does SMI speak?", "Hebrew. If a customer explicitly asks for another language, SMI switches to it. The sign-up form and your account are in Hebrew for now."],
  ["What can SMI answer?", "Whatever you told it: services, prices, opening hours and address. When it doesn't know, it passes the question to you with all the details."],
  ["Can I see what SMI answered?", "Yes. Chats from the last two days appear in your account, and every chat stays in your own WhatsApp."],
  ["Does SMI book appointments?", "It sends customers your booking link. It doesn't touch the calendar itself."],
  ["Can I answer myself?", "Yes, at any moment, from your regular WhatsApp."],
  ["Why is there an approval step?", "To make sure the sign-up is a real business. Approval takes up to 10 hours. Then you get a WhatsApp message, connect your number, and only then do the 7 days begin. Waiting time doesn't count."],
  ["Is there a usage limit?", "Fair use that suits a small business. We warn you in advance, and there is no extra charge. Details are in the terms of use."],
  ["What happens after 7 days?", "Two days before the end you get a WhatsApp message with the payment options. If you don't pay, SMI stops answering. Nothing is charged automatically."],
  ["Is this an official WhatsApp connection?", "No. SMI connects to your existing number as a linked device, much like WhatsApp on a computer. You keep using your phone as usual and can disconnect at any moment. The terms of use have the full connection details."]
];
const HE = {
  lang: "he", dir: "rtl", path: "/", locale: "he_IL", slogan: SLOGAN, faq: FAQ_HE,
  title: "סמי, הבוט לעסקים | עונה ללקוחות שלכם בוואטסאפ",
  desc: "סמי הוא בוט וואטסאפ בעברית לעסקים קטנים: מטפלים, רופאי שיניים וקוסמטיקאיות. עונה ללקוחות יום ולילה ומזכיר לבעל העסק. 7 ימים חינם, ללא התחייבות.",
  nav: [["#work", "איך זה עובד"], ["#film", "סרטון הדרכה"], ["#price", "מחיר"], ["#faq", "שאלות"]], enter: "כניסה<i> ללקוחות</i>", other: ["/en", "en", "English"],
  btn: "מתחילים 7 ימים חינם", buy: "הרשמה ללא התחייבות", watch: "לראות איך זה עובד", smi: "סמי, לחצו לעוד משפט", hi: "היי, אני סמי, הבוט שלכם.",
  say: [["focus", "אני עונה גם כשאתם עסוקים."], ["answer", "הלקוחות מקבלים ממני קישור לקביעת תור."], ["remind", "כשצריך אתכם, תקבלו ממני הודעה."], ["done", "אתם לא תוכלו בלעדיי."]],
  pop: [`${SLOGAN}.`, `עוד רגע ${SLOGAN}.`, `אמרתי לכם? ${SLOGAN}.`],
  h1: ["אתם עובדים.", "סמי עונה."],
  lead: "בוט וואטסאפ לבעלי עסקים שעובדים לבד וכל היום בטיפולים: מטפלים, רופאי שיניים וקוסמטיקאיות. סמי עונה ללקוחות גם כשאתם באמצע טיפול.",
  ticks: ["עונה ללקוחות יום ולילה", "מעביר אליכם מה שחשוב", "עובד עם המספר שלכם", "מבטלים בכל רגע"],
  offer: `${TRIAL_DAYS} ימים חינם, ללא התחייבות`,
  after: "7 הימים נספרים רק מהרגע שהוואטסאפ מחובר, לא מההרשמה. לפני החיבור אנחנו מאשרים כל עסק, עד 10 שעות.",
  first: ["סמי מתחבר למספר הוואטסאפ הקיים שלכם כמכשיר מקושר, ומנתקים אותו בכל רגע.", "איך החיבור עובד"], links: [`${PRICE_ILS} ₪ לחודש אחרי הניסיון`, "שאלה? כתבו לתמיכה"],
  promise: ["אתם לא תוכלו בלעדיי", "סמי הוא זה שאי אפשר לחיות בלעדיו בעסק קטן. הוא עונה ללקוחות, מזכיר לבעל העסק, וחוסך המון זמן, כסף וטרדות."],
  demo: ["ככה זה נראה אצל הלקוחות שלכם", "בוחרים סוג עסק ורואים שיחה: הלקוח שואל, סמי עונה, וכשצריך אתכם אתם מקבלים הודעה."],
  does: "מה סמי עושה בשבילכם",
  six: [["listen", "מקשיב ללקוח", "סמי מחכה שהלקוח יסיים לכתוב, ואז עונה על הכול בתשובה אחת."], ["focus", "מתרכז בעסק שלכם", "התשובות מבוססות על מה שכתבתם: שירותים, מחירים, שעות וכתובת."], ["answer", "עונה ללקוח", "בשיחה זורמת ובשפה של העסק, גם בלילה וגם בשבת."],
    ["pass", "מעביר אליכם", "הלקוח רוצה לדבר עם בן אדם? אתם מקבלים הודעה עם המספר ומה שנכתב."], ["remind", "מזכיר לכם", "שאלו משהו שאין עליו תשובה? תקבלו תזכורת לענות, ולהוסיף את התשובה לפעם הבאה."], ["done", "משימה בוצעה", "כל הפניות מחכות באזור האישי: מי כתב, מה שאל ומה נענה."]],
  how: ["שלושה צעדים, וסמי עונה", "הסרטון מראה הכול: ממלאים טופס של 3 דקות, מחברים את הוואטסאפ ורואים את סמי עונה. לבד, בקצב שלכם.", "סרטון הדרכה: מתחילים עם סמי בשלושה צעדים"],
  steps: [["מספרים על העסק", "שירותים, מחירים ושעות פתיחה."], ["מאשרים ומחברים", "אנחנו בודקים שזה עסק אמיתי, ותוך 10 שעות שולחים לכם הודעה בוואטסאפ. אז סורקים קוד מהמחשב או מקלידים קוד בטלפון, ו-7 הימים מתחילים."], ["סמי מתחיל לענות", "רואים את התשובות ומתקנים מה שרוצים."]],
  know: ["איך החיבור עובד", "סמי מתחבר למספר הקיים שלכם כמכשיר מקושר, בדומה לוואטסאפ במחשב. ממשיכים להשתמש בטלפון כרגיל. רוצים לנתק? בוואטסאפ נכנסים ל״מכשירים מקושרים״ ומנתקים בלחיצה.", "כל פרטי החיבור, בתנאי השימוש"],
  see: ["רואים את השיחות האחרונות ומתערבים בכל רגע", "באזור האישי נשמרות שיחות מ-48 השעות האחרונות. ההיסטוריה המלאה נשארת בוואטסאפ שלכם, ושם גם עונים בעצמכם כשרוצים.", "סמי לא בטוח? הוא קורא לכם.", "הוא לא מנחש. אתם מקבלים הודעה עם המספר, מה הלקוח כתב ומה סמי ענה."],
  shot: ["צילום מסך מהאזור האישי: לקוחה שואלת כמה עולה טיפול פנים וסמי עונה, ואז היא מבקשת לדבר עם דנה וסמי מעביר לה", "צילום מסך מהמערכת, עם פרטים לדוגמה."],
  ping: ["ביקשו לדבר איתך", "מ: 050-0000000", "כתבו: יש לכם תור השבוע? כואבת לי שן"],
  four: ["שבעה ימים מספיקים כדי לא לחיות בלעדיו", "מהרגע שהוואטסאפ מחובר, סמי עונה, וכבר ביום הראשון רואים מה הוא חסך לכם."],
  fours: [["7 ימים", "מתחילים כשהוואטסאפ מחובר"], ["ללא התחייבות", "חינם, ומפסיקים מתי שרוצים"], ["לבד, בקצב שלכם", "נכנסים, ממלאים ומנסים"]],
  sum: `${PRICE_ILS} ₪ <small>לחודש</small>`, tax: "מחיר סופי. לא מוסיפים עליו מע״מ.", gets: [`קודם ${TRIAL_DAYS} ימים חינם, ללא התחייבות`, "מחיר אחד, בלי חיובים נוספים", "ביטול בכל רגע"],
  bill: [["איך משלמים כל חודש?", "באשראי זו הוראת קבע שיורדת לבד. בביט וב-PayPal שום דבר לא יורד לבד: יומיים לפני הסוף תקבלו תזכורת ותשלמו."], ["חשבונית", "מופיעה באזור האישי, תחת ״מנוי ותשלומים״."], ["שאלה על המחיר?", `<a href="mailto:${MAIL}">${MAIL}</a>`]],
  leave: ["רוצים להפסיק? מבטלים לבד.", "לוחצים על ביטול באזור האישי, וסמי מפסיק לענות מיד. על הימים המלאים שנשארו תקבלו החזר.", "ביטול מנוי"],
  safe: ["הפרטיות של הלקוחות שלכם", [["לא בטוח? זה עובר אליכם", "סמי לא מנחש. הוא מעביר אליכם את הפנייה עם כל הפרטים."], ["אתם רואים את השיחות", "באזור האישי מופיעות השיחות מ-48 השעות האחרונות, וכולן נשארות בוואטסאפ שלכם."], ["מי מעבד את ההודעות", "כדי לנסח תשובה, ההודעה נשלחת לספק בינה מלאכותית: Anthropic, ולעיתים OpenAI."], ["מיידעים את הלקוחות", "אתם אחראים לומר ללקוחות שעונה להם בוט."], ["בלי מידע רפואי", "במרפאה, לא מבקשים מידע רפואי בצ׳אט."], ["יוצאים מתי שרוצים", "מנתקים ב״מכשירים מקושרים״, ומוחקים את החשבון בהגדרות."]]],
  terms: "תנאי שימוש", priv: "פרטיות", faqT: "שאלות נפוצות", end: ["תנו לסמי 7 ימים.", "אחרי זה, אתם לא תוכלו בלעדיי."], ask: "יש לכם שאלה? תמיכה במייל:", by: "מוצר של", support: "תמיכה:"
};
const EN = {
  lang: "en", dir: "ltr", path: "/en", locale: "en_US", slogan: SLOGAN_EN, faq: FAQ_EN,
  title: "SMI | WhatsApp bot for small businesses in Israel",
  desc: "SMI is a WhatsApp bot for small businesses in Israel: clinics, dentists, beauticians and hair salons. It answers customers in Hebrew day and night and tells you when you're needed. 7 days free, no commitment.",
  nav: [["#work", "How it works"], ["#film", "Video guide"], ["#price", "Price"], ["#faq", "Questions"]], enter: "<i>Customer </i>Login", other: ["/", "he", "עברית"],
  btn: "Start 7 free days", buy: "Sign up, no commitment", watch: "See how it works", smi: "SMI, click for another line", hi: "Hi, I'm SMI, your bot.",
  say: [["focus", "I answer even when you're busy."], ["answer", "I send customers your booking link."], ["remind", "When you're needed, I message you."], ["done", `${SLOGAN_EN}.`]],
  pop: [`${SLOGAN_EN}.`, `Soon, ${SLOGAN_EN.toLowerCase()}.`, `Told you. ${SLOGAN_EN}.`],
  h1: ["You work.", "SMI answers."],
  lead: "A WhatsApp bot for business owners in Israel who work alone and spend the day with clients: therapists, dentists and beauticians. SMI answers your customers in Hebrew while your hands are full.",
  ticks: ["Answers customers day and night", "Tells you when you're needed", "Works with your own number", "Cancel at any moment"],
  offer: `${TRIAL_DAYS} days free, no commitment`,
  after: "The 7 days count only from the moment WhatsApp is connected, not from sign-up. Before that we approve each business, within 10 hours. The sign-up form and your account are in Hebrew.",
  first: ["SMI connects to your existing WhatsApp number as a linked device, and you can disconnect it at any moment.", "How the connection works"], links: [`₪${PRICE_ILS} a month after the trial`, "Questions? Email support"],
  promise: [SLOGAN_EN, "SMI is the one a small business can't live without. It answers customers, reminds the owner, and saves a lot of time, money and hassle."],
  demo: ["What your customers see", "Pick a business and watch a chat: the customer asks, SMI answers, and when you're needed you get a message. Real chats are in Hebrew."],
  does: "What SMI does for you",
  six: [["listen", "Listens", "SMI waits for the customer to finish writing, then answers everything in one reply."], ["focus", "Focuses on your business", "Answers come from what you wrote: services, prices, opening hours and address."], ["answer", "Answers customers", "In a natural conversation that fits your business, at night and on weekends too."],
    ["pass", "Hands over to you", "A customer wants a person? You get a message with the number and what they wrote."], ["remind", "Reminds you", "Someone asked what you haven't covered? You get a reminder to reply, and to add the answer for next time."], ["done", "Gets it done", "Every enquiry waits in your account: who wrote, what they asked and what was answered."]],
  how: ["Three steps, and SMI answers", "The video shows it all: fill in a 3-minute form, connect WhatsApp, and watch SMI answer. The video is in Hebrew.", "Video guide in Hebrew: getting started with SMI in three steps"],
  steps: [["Tell us about the business", "Services, prices and opening hours."], ["Get approved and connect", "We check that it's a real business and message you on WhatsApp within 10 hours. Then scan a code from a computer or type one on your phone, and the 7 days begin."], ["SMI starts answering", "See the answers and correct anything you like."]],
  know: ["How the connection works", "SMI connects to your existing number as a linked device, much like WhatsApp on a computer. You keep using your phone as usual. To disconnect, open Linked devices in WhatsApp and remove it.", "Full connection details, in the terms (Hebrew)"],
  see: ["See recent chats and step in at any moment", "Your account keeps chats from the last 48 hours. The full history stays in your WhatsApp, where you can always answer yourself.", "Not sure? SMI calls you in.", "It doesn't guess. You get a message with the number, what the customer wrote and what SMI answered."],
  shot: ["Screenshot of the customer account in Hebrew: a customer asks the price of a facial and SMI answers, then she asks for Dana and SMI hands over", "A screenshot of the system in Hebrew, with sample details."],
  ping: ["Someone wants to talk to you", "From: 050-0000000", "Wrote: Any opening this week? My tooth hurts"],
  four: ["Seven days are enough to know", "Once WhatsApp is connected, SMI answers, and on the first day you can see what it saved you."],
  fours: [["7 days", "Starting when WhatsApp is connected"], ["No commitment", "Free, and you stop when you like"], ["At your own pace", "Sign in, fill in and try"]],
  sum: `₪${PRICE_ILS} <small>a month</small>`, tax: "Final price in Israeli shekels. No VAT is added.", gets: [`First ${TRIAL_DAYS} days free, no commitment`, "One price, no extra charges", "Cancel at any moment"],
  bill: [["How do I pay each month?", "A card is charged automatically by standing order. With bit and PayPal nothing is charged by itself: you get a reminder two days before the end, and you pay."], ["Invoice", "It appears in your account, under the payments tab."], ["Question about the price?", `<a href="mailto:${MAIL}">${MAIL}</a>`]],
  leave: ["Want to stop? Cancel it yourself.", "Press cancel in your account and SMI stops answering right away. You get a refund for the full days that are left.", "Cancel subscription"],
  safe: ["Your customers' privacy", [["Not sure? It goes to you", "SMI doesn't guess. It hands the enquiry to you with all the details."], ["You see the chats", "Your account shows chats from the last 48 hours, and all of them stay in your WhatsApp."], ["Who processes messages", "To write an answer, the message is sent to an AI provider: Anthropic, and sometimes OpenAI."], ["Tell your customers", "It's your responsibility to tell customers that a bot answers them."], ["No medical details", "In a clinic, don't ask for medical details in chat."], ["Leave when you like", "Disconnect under Linked devices, and delete your account in the settings."]]],
  terms: "Terms (Hebrew)", priv: "Privacy (Hebrew)", faqT: "Common questions", end: ["Give SMI 7 days.", `After that, ${SLOGAN_EN.toLowerCase()}.`], ask: "Have a question? Email support:", by: "A product by", support: "Support:"
};
// למנועי חיפוש: שם המוצר, המחיר והשאלות, בדיוק כפי שהם מופיעים בדף.
const facts = (L) => JSON.stringify([
  { "@context": "https://schema.org", "@type": "SoftwareApplication", name: "SMI", applicationCategory: "BusinessApplication", operatingSystem: "Web", inLanguage: "he", url: SITE_URL + L.path, image: SITE_URL + "/media/share.jpg", description: L.desc, offers: { "@type": "Offer", price: String(PRICE_ILS), priceCurrency: "ILS" }, publisher: { "@type": "Organization", name: "Segev Marketing" } },
  { "@context": "https://schema.org", "@type": "FAQPage", inLanguage: L.lang, mainEntity: L.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }
]).replace(/</g, "\\u003c");
const shell = (L, nonce, body, page = {}) => `<!doctype html><html lang="${L.lang}" dir="${L.dir}"><head><meta charset="utf-8">
<link rel="manifest" href="/app.webmanifest"><link rel="icon" href="/media/favicon.png"><link rel="apple-touch-icon" href="/media/icon-192.png"><meta name="apple-mobile-web-app-title" content="SMI"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="theme-color" content="#F1EADF"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${page.title || L.title}</title>${share({ locale: L.locale, title: page.title || L.title, text: L.desc, path: page.path || L.path })}
<link rel="canonical" href="${SITE_URL}${page.path || L.path}">${page.path ? "" : `<link rel="alternate" hreflang="he" href="${SITE_URL}/"><link rel="alternate" hreflang="en" href="${SITE_URL}/en"><link rel="alternate" hreflang="x-default" href="${SITE_URL}/en"><script type="application/ld+json" nonce="${nonce}">${facts(L)}</script>`}
<meta name="description" content="${L.desc}">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Google+Sans:wght@400;500;700&display=swap" rel="stylesheet">
<style nonce="${nonce}">
:root{--paper:#F1EADF;--cta:#74B9CB;--frame:#D9B45B;--ink:#1D2F3A;--soft:#5A6B76;--line:#DFD5C5;--sky:#D3EDF7;--blue:#1B6C7C;--edge:#17606F}
*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:24px}
body{margin:0;font:400 19px/1.55 "Google Sans",Heebo,Arial,sans-serif;color:var(--ink);background:var(--paper)}
.w{max-width:1120px;margin:0 auto;padding-inline:24px}a{color:var(--blue)}
header{padding:20px 0}header .w{display:flex;justify-content:space-between;align-items:center}
.try{display:inline-flex;align-items:center;gap:18px}.try img{width:88px;height:88px}nav{display:flex;align-items:center;gap:8px 26px}nav a{color:var(--ink);text-decoration:none;font-size:18px;padding:10px 2px}nav a:hover{text-decoration:underline;text-underline-offset:6px}nav .enter{font-weight:500}nav i{font-style:normal}
h1,h2{font-weight:700;letter-spacing:-.035em;line-height:1.02;margin:0;text-wrap:balance}
h1{font-size:clamp(54px,6.6vw,84px)}h1 span{display:block}h2{font-size:clamp(40px,5.4vw,68px)}
.lead{font-size:clamp(20px,2vw,24px);line-height:1.45;color:var(--soft);max-width:24em;margin:24px 0 32px}
.cta{display:inline-block;background:linear-gradient(#D3F1F8,#A3DBEA);color:var(--ink);text-decoration:none;font-weight:500;font-size:18px;line-height:1.2;padding:14px 28px;border-radius:999px;box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 6px 0 var(--cta),0 20px 28px -8px rgba(38,66,84,.4);transition:transform .12s,box-shadow .12s}
.cta:hover{transform:translateY(-2px);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 8px 0 var(--cta),0 24px 32px -8px rgba(38,66,84,.42)}
.cta:active{transform:translateY(5px);box-shadow:0 1px 0 var(--cta)}
.offer{margin:24px 0 0;font-weight:700;font-size:20px}.after{margin:8px 0 0;color:var(--soft);font-size:17px;max-width:34em}.links{display:flex;flex-wrap:wrap;gap:4px 24px}.links a{padding-block:8px}
.chip{font:500 17px/1 "Google Sans",Heebo,Arial,sans-serif;color:var(--ink);background:linear-gradient(#fff,#F8F4ED);border:0;border-radius:999px;padding:13px 20px;cursor:pointer;box-shadow:0 0 0 1.5px var(--frame),0 4px 0 #D8CCB9;transition:transform .12s,box-shadow .12s}
.chip[aria-pressed=true]{background:var(--sky);transform:translateY(3px);box-shadow:0 0 0 1.5px var(--frame),0 1px 0 #A9D3E4}
a:focus-visible,button:focus-visible,summary:focus-visible{outline:3px solid var(--blue);outline-offset:4px}
.hero{display:grid;grid-template-columns:1.15fr 1fr;gap:56px;align-items:center;padding-block:8px 96px}
.hello{display:flex;align-items:center;gap:18px;margin-bottom:28px}.hello .smi{width:164px;flex:0 0 164px;filter:drop-shadow(0 14px 14px rgba(38,66,84,.22))}
.hello p{margin:0;background:#fff;border-radius:24px;border-start-start-radius:6px;padding:13px 20px;font-weight:500}
.acts{display:flex;flex-wrap:wrap;gap:20px 14px;align-items:center}.watch{display:inline-flex;align-items:center;gap:10px;font-weight:500;font-size:18px;line-height:1.2;text-decoration:none;color:var(--ink);background:linear-gradient(#fff,#F8F4ED);padding:14px 20px;border-radius:999px;box-shadow:0 0 0 1.5px var(--frame),0 6px 0 #D8CCB9;transition:transform .12s,box-shadow .12s}.watch svg{width:18px;height:20px;fill:var(--blue)}.watch:active{transform:translateY(5px);box-shadow:0 0 0 1.5px var(--frame),0 1px 0 #D8CCB9}
.ticks{list-style:none;margin:30px 0 0;padding:0;display:grid;grid-template-columns:repeat(2,max-content);gap:10px 30px;font-weight:500;font-size:18px}.ticks li{display:flex;align-items:center;gap:10px}.ticks li::before{content:"";flex:0 0 7px;height:13px;margin:0 6px 4px;border:solid var(--blue);border-width:0 3px 3px 0;transform:rotate(45deg)}
.demo{display:grid;grid-template-columns:1fr 1.05fr;gap:56px;align-items:center;padding-block:96px 104px}
.six{background:#fff;padding-block:104px}.six ul{list-style:none;margin:56px 0 0;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:64px 48px}.six li{color:var(--soft)}.six .pose{display:block;width:min(100%,220px);height:auto;margin-bottom:22px}.six b{display:block;color:var(--ink);font-size:27px;letter-spacing:-.02em;line-height:1.2;margin-bottom:8px}
.promise{background:var(--sky);padding-block:72px}.promise p{margin:22px 0 0;font-size:clamp(21px,2.2vw,27px);line-height:1.45;max-width:30em}
.see{background:#fff;padding-block:104px}.see>.w{display:grid;grid-template-columns:1.15fr 1fr;gap:56px;align-items:center}h3{font-size:28px;letter-spacing:-.02em;line-height:1.2;margin:0}.see h3+.lead{margin:12px 0 0}
.cards{display:grid;gap:22px}.ping{border-radius:26px;padding:20px;background:var(--paper);box-shadow:0 0 0 1.5px var(--frame),0 7px 0 #D8CCB9}
.ping{display:flex;gap:14px;background:#fff}.ping img{width:64px;height:64px}.ping span{display:block;font-size:17px;line-height:1.45;color:var(--soft)}
.four{padding-block:104px 0}.four ul{list-style:none;margin:16px 0 0;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:32px;color:var(--soft)}.four li b{display:block;color:var(--ink);font-size:32px;letter-spacing:-.02em;line-height:1.2;margin-bottom:6px}
.start{padding-block:104px}.guide{display:grid;grid-template-columns:1.15fr 1fr;gap:56px;align-items:center}.start ol{list-style:none;margin:44px 0 0;padding:0;counter-reset:n}
.start li{counter-increment:n;color:var(--soft);position:relative;padding-inline-start:88px;padding-bottom:34px;min-height:96px}.start li:last-child{padding-bottom:0}.start li:not(:last-child)::after{content:"";position:absolute;inset-inline-start:30px;top:72px;bottom:-2px;width:4px;border-radius:4px;background:var(--sky)}.start li::before{content:counter(n);position:absolute;inset-inline-start:0;top:0;display:grid;place-items:center;width:64px;height:64px;border-radius:22px;background:linear-gradient(#E6F5FB,#CDEAF5);box-shadow:0 6px 0 #A9CFDE;color:var(--edge);font-weight:700;font-size:30px}
.start b{display:block;color:var(--ink);font-size:26px;font-weight:700;letter-spacing:-.02em;line-height:1.25;margin-bottom:6px}
.price{display:grid;grid-template-columns:1fr 1fr;gap:56px;align-items:center;padding-block:112px}
.price .sum{white-space:nowrap;font-size:clamp(76px,10vw,124px);font-weight:700;letter-spacing:-.05em;line-height:.95}.price .sum small{font-size:.24em;font-weight:500;letter-spacing:-.01em}
.price .tax{color:var(--soft);margin:16px 0 0}.price ul{list-style:none;margin:0 0 30px;padding:0;font-size:23px;font-weight:500}.price .pays{margin-top:34px}.price li{padding:15px 0;border-bottom:1px solid var(--line)}.price .bill{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,1fr);gap:32px;margin:0;font-size:17px;font-weight:400;color:var(--soft)}.price .bill li{border:0;padding:0}.bill b{display:block;color:var(--ink);font-size:20px;margin-bottom:4px}.bill a{overflow-wrap:anywhere}
.leave{background:var(--sky);padding-block:104px}.leave p{font-size:clamp(21px,2.2vw,27px);line-height:1.45;max-width:26em;margin:26px 0 0}
.know{margin-top:56px;padding:24px 28px;border-radius:24px;background:#fff;box-shadow:0 0 0 1.5px var(--frame)}.know p{margin:6px 0 0;color:var(--soft);max-width:44em}
.safe{background:#fff;padding-block:104px}.safe ul{list-style:none;margin:40px 0 28px;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:36px 48px;color:var(--soft)}.safe li b{display:block;color:var(--ink);font-size:24px;letter-spacing:-.02em;line-height:1.25;margin-bottom:6px}
.shot{margin:0}.shot img{display:block;width:100%;height:auto;border-radius:26px;box-shadow:0 0 0 1.5px var(--frame),0 7px 0 #D8CCB9}.shot figcaption{margin-top:18px;font-size:16px;color:var(--soft)}
.stick{display:none}
.faq{padding-block:104px;max-width:860px}.trust{display:flex;align-items:center;gap:26px}.trust .pose{width:150px;height:auto}.trust .sf{width:104px;height:104px}.faq .trust{margin-bottom:36px}
details{border-bottom:1px solid var(--line)}summary{cursor:pointer;font-weight:500;font-size:22px;padding:22px 0;list-style:none;display:flex;justify-content:space-between;gap:20px}summary::-webkit-details-marker{display:none}
summary::after{content:"";flex:0 0 12px;height:12px;margin-top:7px;border:solid var(--blue);border-width:0 2.5px 2.5px 0;transform:rotate(45deg);transition:transform .2s}details[open] summary::after{transform:translateY(6px) rotate(225deg)}
details p{margin:0 0 24px;color:var(--soft);max-width:38em}
.end{background:#fff;text-align:center;padding-block:112px}.end .try{margin-top:40px}.end .ask{display:block;margin-top:30px;font-size:18px}
footer{padding:36px 0;color:var(--soft);font-size:16px}footer .w{display:flex;flex-wrap:wrap;gap:12px 28px}footer a{color:inherit}
.text{padding-block:48px 80px}.text h1{font-size:clamp(44px,6vw,72px);margin-bottom:28px}.text li{margin-bottom:12px;max-width:44em}.text h2{font-size:30px;margin:44px 0 14px}
@media(max-width:860px){.safe{padding-block:80px}.safe ul{grid-template-columns:1fr;gap:24px}.price .bill{grid-template-columns:1fr;gap:20px}.stick:not([hidden]){display:block;position:fixed;inset:auto 0 0;z-index:5;padding:9px 20px calc(14px + env(safe-area-inset-bottom));background:rgba(241,234,223,.94);box-shadow:0 -1px 0 var(--line);text-align:center}.stick .cta{padding:12px 26px;font-size:17px}.home .lg{height:54px}.trust{gap:16px}.trust .pose{width:112px}.trust .sf{width:76px;height:76px}nav .in,nav i{display:none}nav{gap:14px}nav a{font-size:17px;white-space:nowrap}.demo,.guide,.see>.w,.four ul{grid-template-columns:1fr}.demo,.six,.see{padding-block:80px}.six ul{grid-template-columns:1fr 1fr;gap:44px 22px;margin-top:40px}.six b{font-size:22px}.six li{font-size:17px}.ticks{grid-template-columns:1fr}.know{margin-top:44px;padding:20px}.four{padding-block:80px 0}.try{gap:12px}.try img{width:72px;height:72px}.hero,.price{grid-template-columns:1fr;gap:52px}.hero{padding-block:12px 80px}.start li{padding-inline-start:80px}.start,.leave,.faq,.end,.price{padding-block:80px}.price{gap:36px}.hello .smi{width:104px;flex-basis:104px}}
.policy .chapters{max-width:860px}.policy .lead{margin:0 0 24px}.policy .acts{color:var(--soft);font-size:17px;margin:0 0 32px}.policy summary{align-items:center;padding:20px 0}.policy summary h2{font-size:26px;line-height:1.25;letter-spacing:-.02em;margin:0}.policy details ul{margin:0 0 28px;padding-inline-start:22px;color:var(--soft)}.policy details b{color:var(--ink)}.policy .know h2{font-size:26px;line-height:1.25;margin:0}.policy blockquote{margin:18px 0 0;padding:18px 20px;border-radius:20px;border-start-start-radius:6px;background:var(--sky);max-width:38em;overflow-wrap:anywhere}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}.cta,.watch,.chip,summary::after{transition:none}}
${SMI_CSS}${LOGO_CSS}${FACE_CSS}${POP_CSS}${EXPLAIN_CSS}${PAY_CSS}
</style></head><body>
<header><div class="w"><a class="home" href="${L.path}">${LOGO}</a><nav>${page.path ? "" : L.nav.map(([h, t]) => `<a class="in" href="${h}">${t}</a>`).join("")}<a href="${L.other[0]}" lang="${L.other[1]}" hreflang="${L.other[1]}">${L.other[2]}</a><a class="enter" href="/login">${L.enter}</a></nav></div></header>
${body}
<footer><div class="w"><span><b>SMI. ${L.slogan}.</b></span><span>${L.by} <bdi>Segev Marketing</bdi></span><span>${L.support}</span><a href="mailto:segevmkg@gmail.com">segevmkg@gmail.com</a><a href="/cancel">${L.leave[2]}</a><a href="/terms">${L.terms}</a><a href="/privacy">${L.priv}</a><a href="${L.other[0]}" lang="${L.other[1]}" hreflang="${L.other[1]}">${L.other[2]}</a></div></footer>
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
<div class="acts">${btn}<a class="watch" href="#film">${PLAY}${L.watch}</a></div><p class="offer">${L.offer}</p><p class="after">${L.after}</p>
<p class="after">${L.first[0]} <a href="#know">${L.first[1]}</a></p><p class="after links"><a href="#price">${L.links[0]}</a><a href="mailto:${MAIL}">${L.links[1]}</a></p>
<ul class="ticks">${L.ticks.map(t => `<li>${t}</li>`).join("")}</ul>
</div>${en ? film(SMI_VIDEO, "Video in Hebrew: meet SMI") : SMI_VIDEO}</section>
<section class="promise"><div class="w"><h2>${L.promise[0]}</h2><p>${L.promise[1]}</p></div></section>
<section class="w demo" id="work"><div>${both(L.demo)}</div><div>${explainHtml(lang)}</div></section>
<section class="six"><div class="w"><h2>${L.does}</h2><ul>${L.six.map(([k, b, t]) => `<li>${pose(k)}<b>${b}</b>${t}</li>`).join("")}</ul></div></section>
<section class="start" id="film"><div class="w"><div class="guide"><div>${both(L.how)}<ol>${items(L.steps)}</ol></div>${film(HOWTO, L.how[2])}</div>
<div class="know" id="know"><b>${L.know[0]}</b><p>${L.know[1]} <a href="/terms#wa">${L.know[2]}</a></p></div></div></section>
<section class="see"><div class="w"><div><h2>${L.see[0]}</h2><p class="lead">${L.see[1]}</p><h3>${L.see[2]}</h3><p class="lead">${L.see[3]}</p></div>
<div class="cards"><figure class="shot"><img src="/media/screen.jpg" width="780" height="900" loading="lazy" alt="${L.shot[0]}"><figcaption>${L.shot[1]}</figcaption></figure>
<div class="ping">${face("remind")}<div><b>${L.ping[0]}</b><span>${L.ping[1]}</span><span>${L.ping[2]}</span></div></div></div></div></section>
<section class="w four">${both(L.four)}<ul>${items(L.fours)}</ul></section>
<section class="w price" id="price"><div><h2 class="sum">${L.sum}</h2><p class="tax">${L.tax}</p></div>
<div><ul>${L.gets.map(t => `<li>${t}</li>`).join("")}</ul><a class="cta" href="/join?plan=bot">${L.buy}</a>${planPays(payMethods(), en)}</div>
<ul class="bill">${items(L.bill)}</ul></section>
<section class="leave"><div class="w"><h2>${L.leave[0]}</h2><p>${L.leave[1]}</p><p><a class="watch" href="/cancel">${L.leave[2]}</a></p></div></section>
<section class="safe"><div class="w"><div class="trust">${pose("pass")}<h2>${L.safe[0]}</h2></div><ul>${items(L.safe[1])}</ul><a href="/privacy">${L.priv}</a></div></section>
<section class="w faq" id="faq"><div class="trust">${face("pass")}<h2>${L.faqT}</h2></div>
${L.faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</section>
<section class="end"><div class="w"><h2>${L.end[0]}</h2><p class="lead" style="margin-inline:auto">${L.end[1]}</p>${cta("listen")}<p class="ask">${L.ask} <a href="mailto:${MAIL}">${MAIL}</a></p></div></section>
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

const mail = `<a href="mailto:${MAIL}">${MAIL}</a>`;
export function terms({ nonce }) {
  const part = ([h, list]) => `<h2${h === "החיבור לוואטסאפ" ? ' id="wa"' : ""}>${h}</h2><ul>${list.map(x => `<li>${x}</li>`).join("")}</ul>`;
  const use = ["השימוש בשירות SMI Bot מבית Segev Marketing נעשה באופן עצמאי על ידי המשתמש, לאחר הרשמה והתחברות למערכת.",
    "ההצטרפות לשירות אינה מחייבת התחייבות לתקופת מינימום, אלא אם צוין אחרת במפורש במסגרת מסלול או הסכם פרטני.",
    "המשתמש רשאי להפסיק את השימוש בשירות בכל עת, בהתאם להנחיות הביטול המפורטות במערכת. הפסקת השימוש אינה גורעת מחיובים שכבר נצברו או מתשלומים שהמשתמש התחייב להם במסגרת רכישה שביצע, למעט ההחזר היחסי שמפורט בסעיף ״ביטול והחזר״.",
    "אחרי ביטול המנוי סמי מפסיק לענות, והאזור האישי נשאר פתוח. את החיבור לוואטסאפ מנתקים ב״מכשירים מקושרים״ בטלפון או בהגדרות באזור האישי.",
    "המשתמש אחראי לבטל את השירות באופן יזום ולוודא שקיבל אישור על השלמת הביטול."];
  return shell(HE, nonce, `<main class="w text"><h1>תנאי שימוש</h1>
<h2>שימוש בשירות, הצטרפות וביטול</h2>${use.map(x => `<p>${x}</p>`).join("")}
${[
  ["מי מפעיל את השירות", ["השירות מופעל על ידי קטי שגב, Segev Marketing, עוסק מספר <bdi>037662392</bdi>. טלפון: <bdi>054-2306016</bdi>.", `השירות הוא SMI Bot מבית <bdi>Segev Marketing</bdi>. תמיכה ופניות: ${mail}.`]],
  ["מה השירות עושה", ["סמי הוא בוט שעונה בשם העסק ללקוחות שכותבים בוואטסאפ, לפי מה שבעל העסק כתב. מה שהוא לא יודע הוא מעביר לבעל העסק.", "סמי הוא מערכת אוטומטית ויכול לטעות. בעל העסק אחראי לתוכן שהזין ולבדוק את התשובות.", "ההקמה והשימוש הם עצמאיים, באזור האישי. התמיכה ניתנת במייל."]],
  ["ניסיון", [`${TRIAL_DAYS} ימים חינם, ללא התחייבות.`, "כל עסק עובר אישור, עד 10 שעות. הימים נספרים מהרגע שהוואטסאפ מתחבר בפעם הראשונה, ולא מההרשמה.", "ימי הניסיון ניתנים פעם אחת לכל מספר וואטסאפ.", "מי שמשלם לפני סוף הניסיון לא מפסיד את הימים שנשארו. בביט וב-PayPal הם מתווספים לחודש ששולם. באשראי החיוב מתחיל ביום התשלום, ואם מבטלים הימים האלה נכנסים להחזר.", "בסוף הניסיון סמי מפסיק לענות. שום דבר לא יורד לבד."]],
  ["מחיר ותשלום", [`${PRICE_ILS} ₪ לחודש, מחיר סופי.`, "באשראי: הוראת קבע חודשית שיורדת לבד עד שמבטלים.", "בביט וב-PayPal: תשלום על 30 יום, שלא מתחדש לבד. יומיים לפני הסוף נשלחת תזכורת.", "על שינוי במחיר נודיע לפחות 30 יום מראש, והוא יחול רק מהתקופה הבאה. מי שלא מסכים יכול לבטל.", "החשבונית מופיעה באזור האישי, תחת ״מנוי ותשלומים״.", `השימוש הוא שימוש הוגן שמתאים לעסק קטן, ויש לו גבול. כשמתקרבים אליו נשלחת הודעה מראש. מי שמגיע אליו לא מחויב בתוספת, וסמי מפסיק לענות עד החודש הבא או עד תשלום על חודש נוסף. לשאלות על היקף השימוש: ${mail}.`]],
  ["ביטול והחזר", ["מבטלים בכל רגע באזור האישי, תחת ״מנוי ותשלומים״, וסמי מפסיק לענות מיד.", "על הימים המלאים שנשארו בתקופה ששולמה מקבלים החזר יחסי.", "אפשר למחוק את החשבון בהגדרות באזור האישי, אחרי שהמנוי בוטל וההחזר הסתיים.", "אין באמור כדי לגרוע מזכויות שהחוק מקנה."]],
  ["החיבור לוואטסאפ", [KNOW, "לא שולחים דרך סמי דיוור או הודעות לא רצויות."]],
  ["באחריות בעל העסק", ["ליידע את הלקוחות שעונה להם בוט.", "לא לבקש מידע רפואי בצ׳אט.", "לחבר רק מספר ששייך לעסק.", "לוודא שמותר לו לקבל ולשמור את פרטי הלקוחות שלו, ולמסור להם כל הודעה או לקבל כל הסכמה שהחוק דורש."]],
  ["שימוש אסור", ["אסור להשתמש בסמי להונאה, להטרדה, לדיוור לא רצוי, להתחזות או לכל פעילות לא חוקית.", "במקרה כזה אפשר לעצור את החשבון מיד, ונודיע לבעל העסק למה."]],
  ["זמינות השירות", ["אנחנו עושים מאמץ שסמי יעבוד ברציפות. ייתכנו תקלות, עדכונים או שינויים אצל וואטסאפ ואצל ספקים אחרים, שיפסיקו את השירות לזמן מה."]],
  ["גבול האחריות", ["ככל שהחוק מתיר, האחריות הכוללת שלנו לנזק שנגרם מהשימוש בשירות לא תעלה על הסכום ששילם הלקוח בשלושת החודשים שלפני האירוע.", "ככל שהחוק מתיר, לא נהיה אחראים לנזק עקיף, כמו אובדן הכנסה או אובדן לקוחות."]],
  ["זכויות במערכת", ["המערכת, העיצוב והדמות של סמי שייכים למפעילת השירות. התוכן שבעל העסק הזין נשאר שלו."]],
  ["שינוי בתנאים והדין שחל", ["על שינוי מהותי בתנאים נודיע לפחות 30 יום מראש. מי שלא מסכים יכול לבטל, ולקבל החזר יחסי.", "על התנאים חל הדין הישראלי."]]
].map(part).join("\n")}
<p><a href="/privacy">מדיניות הפרטיות</a></p></main>`, { title: "סמי, הבוט לעסקים | תנאי שימוש", path: "/terms" });
}
/** כניסת הבדיקה: הסבר קצר וכפתור אחד. הקישור מתנצל רק בלחיצה. */
export function tryPage({ nonce, admin }) {
  return shell(HE, nonce, `<main class="w text"><h1>בדיקת תשלום וביטול</h1><p>חשבון בדיקה של סמי: משלמים 1 ₪ באשראי, רואים שהתשלום עבר, ומבטלים. הקישור נפתח פעם אחת בלבד.</p>${admin ? "<p><b>הדפדפן הזה מחובר לאזור הניהול.</b> הכניסה תחליף אותו בחשבון הבדיקה. עדיף לפתוח את הקישור בטלפון אחר או בחלון פרטי.</p>" : ""}<p class="acts"><button class="cta" id="go" type="button" style="border:0;font-family:inherit;cursor:pointer">כניסה לחשבון הבדיקה</button></p><p id="er" role="alert"></p></main>
<script nonce="${nonce}">const b=document.getElementById("go");b.onclick=async()=>{b.disabled=true;try{const r=await fetch("/api/try",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({key:location.pathname.split("/")[2]})}),j=await r.json();if(!r.ok)throw Error(j.error);location.href=j.to}catch(e){document.getElementById("er").textContent=e.message||"לא הצלחנו להיכנס. נסו שוב.";b.disabled=false}}</script>`, { title: "סמי, הבוט לעסקים | חשבון בדיקה", path: "/try" });
}
export function notFound({ nonce }) {
  return shell(HE, nonce, `<main class="w text"><h1>הדף הזה לא קיים</h1><p>אולי הקישור ישן או נחתך בהעתקה.</p><p class="acts"><a class="cta" href="/join?plan=bot">${HE.btn}</a><a class="watch" href="/">לדף הבית</a><a class="watch" href="/login">כניסה ללקוחות</a></p></main>`, { title: "SMI · הדף לא נמצא", path: "/" });
}
// מדיניות הפרטיות: כל משפט כאן נבדק מול הקוד או מול התיעוד של הספק. כשמשנים שמירה, מחיקה או ספק, מעדכנים גם כאן ואת התאריך.
const PRIVACY_DATE = "28 בדצמבר 2026";
const POLICY = [
  ["מי אנחנו", ["SMI Bot מבית Segev Marketing היא מערכת שעונה ללקוחות של עסקים בוואטסאפ, באמצעות בינה מלאכותית ולפי מידע שבעל העסק הזין.",
    "המדיניות מיועדת לשני קהלים: בעלי עסקים שנרשמים לשירות, ולקוחות שכותבים לעסק שמשתמש בו.",
    "בעל העסק מחליט לחבר את המספר שלו ומה SMI Bot יודע על העסק. אנחנו מפעילים עבורו את המערכת.",
    `פנייה בכל נושא של פרטיות: ${mail}.`]],
  ["איזה מידע אנחנו אוספים", ["<b>בעל העסק:</b> שם, שם העסק, מספר וואטסאפ, מייל, ומה שנכתב על העסק: תחום, שירותים, מחירים, שעות והנחיות. אם הגעתם ממודעה, נשמר גם שם המקור והקמפיין.",
    "<b>החשבון:</b> מצב המנוי, מספר התשובות שנוצלו, אמצעי התשלום שנבחר, היסטוריית חיובים וחשבוניות. פרטי כרטיס האשראי מוזנים אצל חברת הסליקה ולא מגיעים אלינו.",
    "<b>הודעות וואטסאפ:</b> הודעות פרטיות שמגיעות למספר המחובר או נשלחות ממנו. בזמן החיבור וואטסאפ מעבירה גם הודעות מהימים האחרונים. זה כולל שיחות אישיות במספר הזה, לא רק שיחות עם לקוחות, ולכן מומלץ לחבר מספר עסקי.",
    "<b>לקוחות שכותבים לעסק:</b> מספר טלפון, השם שמוצג בוואטסאפ, תוכן ההודעות, והודעות קוליות לצורך תמלול.",
    "<b>אנשי קשר:</b> המזהים והמספרים של מי ששמור בטלפון, בלי השמות. הרשימה משמשת כדי לא לענות אוטומטית לאנשי הקשר, כשההגדרה הזו פעילה.",
    "<b>מידע טכני:</b> כתובת רשת, לצורך הגבלת ניסיונות כניסה, ויומני פעילות. מספרי טלפון מקוצרים ביומנים לשלוש ספרות, ותוכן ההודעות לא נרשם בהם.",
    "<b>מערכת לניהול לקוחות (CRM), אם חיברתם:</b> פרטי החיבור, ובדיקה אם מספר הטלפון של הפונה כבר קיים שם, כולל השם ששמור לו."]],
  ["איך אנחנו משתמשים במידע", ["כדי לענות להודעות, להעביר פניות לבעל העסק ולשלוח תזכורות לפונים.", "כדי לנהל את החשבון, המנוי, התשלומים והתמיכה.", "כדי לאבטח את המערכת, לאתר תקלות ולשפר את התפקוד שלה.", "אנחנו לא מוכרים מידע אישי, ולא מעבירים אותו לאחרים לצורך שיווק שלהם."]],
  ["שימוש בבינה מלאכותית", ["כדי לנסח תשובה, ההודעה, החלק האחרון של השיחה והמידע שהוזן על העסק נשלחים לספק בינה מלאכותית.",
    "<b>Anthropic</b> (Claude) הוא הספק הראשי. <b>OpenAI</b> משמש גיבוי כש-Claude לא זמין, ותמלול של הודעות קוליות.",
    "<b>אימון מודלים:</b> לפי התנאים שמפרסמים שני הספקים לשירות העסקי שבו אנחנו משתמשים, המידע לא משמש לאימון המודלים כברירת מחדל.",
    "<b>שמירה אצל הספקים:</b> לפי מה שהם מפרסמים, הודעות ותשובות נשמרות בדרך כלל עד 30 יום. הן עשויות להישמר יותר כשהחוק דורש, או כשיש חשש להפרה של כללי השימוש. OpenAI מפרסמת שקובצי קול לתמלול לא נשמרים.",
    "בינה מלאכותית יכולה לטעות. אפשר תמיד לבקש בשיחה לדבר עם אדם."]],
  ["עם מי המידע משותף", ["<b>WhatsApp ו-Meta:</b> כל ההודעות עוברות דרך וואטסאפ, לפי מדיניות הפרטיות שלה. החיבור נעשה כמכשיר מקושר ואינו חיבור רשמי של וואטסאפ.",
    "<b>Anthropic ו-OpenAI:</b> ניסוח תשובות ותמלול, כמו שמוסבר בפרק הקודם.",
    "<b>Render:</b> אחסון המערכת. השרת נמצא בפרנקפורט, גרמניה.",
    "<b>CRM שבעל העסק חיבר</b> (HubSpot, Pipedrive, monday, Fireberry או כתובת אחרת שבחר): טלפון, שם, מקור הפנייה, ההודעה הראשונה, שלב הטיפול ולפעמים קטע מהודעה נוספת. מה שנשמר שם כפוף למדיניות של בעל העסק ושל אותה מערכת.",
    `<b>Grow, ביט ו-PayPal:</b> התשלום נעשה אצלם, לפי המדיניות שלהם.${AUTO ? " כשפותחים תשלום ב-Grow נמסרים להם השם, שם העסק, הטלפון והמייל, כדי לזהות את התשלום ולשלוח קבלה." : ""}`,
    ...(MAIL_ON ? ["<b>Resend:</b> שליחת מיילים של השירות, כמו קוד כניסה, תזכורות ואישורי תשלום וביטול. נמסרים להם המייל ותוכן ההודעה."] : []),
    "<b>Google:</b> הגופנים באתר נטענים מ-Google, ולכן כתובת הרשת של הגולש מגיעה אליה. פניות תמיכה נשלחות לתיבת Gmail.",
    "<b>העברה מחוץ לישראל:</b> המידע נשמר בגרמניה, והספקים עשויים לעבד אותו גם במדינות אחרות.",
    "נמסור מידע לרשות מוסמכת אם החוק יחייב אותנו."]],
  ["כמה זמן המידע נשמר", ["<b>שיחות באזור האישי:</b> מוצגות שיחות מ-48 השעות האחרונות.",
    "<b>עותק זמני בשרת:</b> עד 12 הודעות אחרונות מכל שיחה פרטית נשמרות בקובץ ל-4 ימים. הניקוי נעשה כשמגיעה הודעה חדשה, ולכן בחשבון לא פעיל העותק עשוי להישאר עד שמוחקים את החשבון.",
    "<b>בוואטסאפ עצמו:</b> השיחות נשארות בטלפון של העסק ושל הלקוח. אנחנו לא מוחקים אותן.",
    "<b>פרטי החשבון, החיובים והמידע על העסק:</b> עד שהחשבון נמחק.",
    "<b>רשימת אנשי הקשר ומפתחות החיבור לוואטסאפ:</b> עד שמנתקים את המספר או מוחקים את החשבון.",
    "<b>סימון שמספר וואטסאפ כבר השתמש בימי הניסיון:</b> נשמר גם אחרי שהחשבון נמחק, כקוד מעורבל ובלי המספר עצמו, כדי שהניסיון יינתן פעם אחת.",
    "<b>מספרים של פונים שקיבלו תזכורת, ורישום הפניות שעברו ל-CRM:</b> עד שהחשבון נמחק.",
    "<b>קוד כניסה חד-פעמי:</b> 10 דקות. ההתחברות בדפדפן נשמרת עד 30 יום.",
    "<b>גיבויים:</b> ספק האחסון שומר צילום יומי של השרת ל-7 ימים. לכן מידע שנמחק עשוי להישאר בגיבוי עוד שבוע.",
    "<b>יומני פעילות:</b> עד 30 יום אצל ספק האחסון."]],
  ["אבטחת מידע", ["התקשורת עם האתר מוצפנת (HTTPS).", "הדיסק של השרת והגיבויים שלו מוצפנים אצל ספק האחסון.", "כניסה לאזור האישי בקוד חד-פעמי שנשלח לוואטסאפ, עם הגבלה על מספר הניסיונות. קוד גישה קבוע נשמר בצורה שלא מאפשרת לשחזר אותו.",
    "כל עסק רואה רק את החשבון שלו.", "במסך הניהול שלנו מופיעים פרטי ההרשמה, מצב החיבור ומספר השיחות של לקוח, בלי תוכן השיחות שלו. גישה טכנית לשרת יש רק למי שמפעיל את המערכת, לצורך תפעול ותיקון תקלות.",
    "אף מערכת אינה חסינה לגמרי. אם יקרה אירוע שנוגע למידע שלכם, נפעל ונעדכן לפי הדין."]],
  ["הזכויות שלכם", [`אפשר לבקש לעיין במידע שיש לנו עליכם, לתקן אותו, למחוק אותו בהתאם לדין, או לשאול איך השתמשנו בו. כותבים אל ${mail}.`,
    "כדי להגן עליכם, נבקש לוודא שהמידע אכן שלכם לפני שנמסור או נמחק אותו.", "כתבתם לעסק שמשתמש ב-SMI Bot? אפשר לפנות גם ישירות אל העסק, כי השיחה נשמרת אצלו בוואטסאפ.",
    "זכויות העיון והתיקון מעוגנות בחוק הגנת הפרטיות, התשמ״א-1981. אפשר גם לפנות לרשות להגנת הפרטיות."]],
  ["ניתוק השירות", ["בטלפון של העסק: וואטסאפ ← הגדרות ← מכשירים מקושרים ← בוחרים את החיבור ← ניתוק. אפשר לנתק גם מההגדרות באזור האישי.",
    "אחרי הניתוק SMI Bot מפסיק לקבל הודעות חדשות ולענות. מפתחות החיבור ורשימת אנשי הקשר נמחקים מהשרת.",
    "ניתוק לא מוחק את החשבון, את פרטי העסק ואת העותק הזמני של ההודעות. כדי למחוק גם אותם מוחקים את החשבון בהגדרות באזור האישי, או שולחים בקשה במייל.",
    "ביטול המנוי עוצר את התשובות, אבל לא מנתק לבד את וואטסאפ. מי שמבטל צריך גם לנתק, כמו שמוסבר כאן."]],
  ["עדכונים למדיניות", ["כשנעדכן את המדיניות, הנוסח החדש ותאריך העדכון יופיעו בעמוד הזה.", "על שינוי מהותי נודיע לבעלי העסקים בוואטסאפ או במייל.", "שימוש בשירות אחרי העדכון ייעשה לפי הנוסח המעודכן. מי שלא מסכים לו יכול להפסיק את השימוש ולבקש מחיקה."]]
];
export function privacy({ nonce }) {
  return shell(HE, nonce, `<main class="w text policy"><h1>מדיניות פרטיות</h1>
<p class="lead">SMI Bot מבית Segev Marketing</p>
<p class="acts"><a class="watch" href="/terms">תנאי השימוש</a><span>עודכן לאחרונה: ${PRIVACY_DATE}</span></p>
<div class="chapters">${POLICY.map(([h, list], i) => `<details${i ? "" : " open"}><summary><h2>${h}</h2></summary><ul>${list.map(x => `<li>${x}</li>`).join("")}</ul></details>`).join("\n")}</div>
<section class="know" id="customers"><h2>כתבתם לעסק וענה לכם SMI Bot?</h2>
<p>זו ההודעה הקצרה ללקוחות. בעלי עסקים יכולים להעתיק אותה לוואטסאפ, עם שם העסק שלהם.</p>
<blockquote>היי, כאן העוזר הדיגיטלי של [שם העסק]. התשובות כאן נכתבות בבינה מלאכותית, וההודעות שלכם עוברות עיבוד כדי לענות לכם. את המערכת מפעילה Segev Marketing עבור העסק. נא לא לשלוח כאן מידע רפואי או פרטי תשלום. רוצים לדבר עם אדם? פשוט כתבו. מדיניות הפרטיות: ${SITE_URL}/privacy שאלות על פרטיות: segevmkg@gmail.com</blockquote></section></main>`, { title: "סמי, הבוט לעסקים | מדיניות פרטיות", path: "/privacy" });
}
