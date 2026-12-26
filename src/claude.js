// ============================================================
//  Claude (Anthropic) — המוח הראשי של הבוט כשיש ANTHROPIC_API_KEY.
//  עונה בשפה טבעית, לפי הפרומפט של השיטה (prompt.js) או של העסק (business.js),
//  עם כל היסטוריית השיחה. אם Claude לא זמין — הבוט ממשיך במנוע הטקסטים (brain.js).
//  "מפסק": אחרי כשל מפתח/קרדיט לא מנסים שוב 30 דקות, כדי שכל הודעה לא תחכה לכשל.
// ============================================================
import Anthropic from "@anthropic-ai/sdk";

const KEY = process.env.ANTHROPIC_API_KEY || "";
const MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";
const EFFORT = ["low", "medium", "high", "xhigh", "max"].includes(process.env.CLAUDE_EFFORT) ? process.env.CLAUDE_EFFORT : "medium";

const client = KEY ? new Anthropic({ apiKey: KEY, timeout: 60_000, maxRetries: 1 }) : null;
/** שימוש ועלות משוערת (דולר למיליון טוקנים): קלט, פלט, קריאה מהמטמון, כתיבה למטמון. דגם לא מוכר מחושב לפי היקר. */
const RATES = [[/haiku-5/, [0.1, 0.5, 0.01, 0.125]], [/sonnet-5/, [2, 10, 0.1, 2.5]], [/opus-5-[56]/, [4, 20, 0.2, 5]]];
export const costOf = (u = {}, model = MODEL) => {
  const [i, o, r, w] = (RATES.find(([re]) => re.test(model)) || [0, [5, 25, 0.5, 6.25]])[1];
  return ((u.input_tokens || 0) * i + (u.output_tokens || 0) * o + (u.cache_read_input_tokens || 0) * r + (u.cache_creation_input_tokens || 0) * w) / 1e6;
};
const DAY_USD = Number(process.env.AI_DAY_USD || 10);
export const onCost = { alert: null };
const today = { day: "", usd: 0, n: 0, told: false };
export function countCost(u, now = new Date()) {
  const day = now.toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" }), usd = costOf(u);
  if (today.day !== day) Object.assign(today, { day, usd: 0, n: 0, told: false });
  today.usd += usd; today.n++;
  console.log(`[claude] ${usd.toFixed(4)}$ | קלט ${u?.input_tokens || 0} | מטמון ${u?.cache_read_input_tokens || 0}+${u?.cache_creation_input_tokens || 0} | פלט ${u?.output_tokens || 0} | היום ${today.usd.toFixed(2)}$ ב-${today.n} פניות`);
  if (!today.told && today.usd >= DAY_USD) { today.told = true; Promise.resolve(onCost.alert?.(today.usd, today.n)).catch(() => {}); }
  return usd;
}
const state = { downUntil: 0, reason: KEY ? "" : "no-key" };

export function claudeAvailable() {
  return !!client && state.downUntil <= Date.now();
}
export function claudeState() {
  if (!client) return { ok: false, reason: "no-key" };
  if (state.downUntil > Date.now()) return { ok: false, reason: state.reason || "unavailable" };
  return { ok: true, reason: "", model: MODEL };
}

function trip(err) {
  const status = err?.status;
  const reason = status === 401 || status === 403 ? "bad-key"
    : status === 400 && /credit|billing|balance/i.test(String(err?.message)) ? "no-credit"
    : status === 429 ? "rate-limit" : "error";
  state.reason = reason;
  state.downUntil = Date.now() + (reason === "error" || reason === "rate-limit" ? 2 : 30) * 60 * 1000;
  console.log(`[claude] לא זמין (${reason}${status ? " " + status : ""}) — עונים במנוע הטקסטים`);
}

/** היסטוריה תקינה ל-API: מתחילה ב-user, תפקידים מתחלפים, בלי הודעות ריקות. */
function cleanMessages(messages) {
  const out = [];
  for (const m of messages || []) {
    const content = String(m?.content || "").trim();
    if (!content || (m.role !== "user" && m.role !== "assistant")) continue;
    if (!out.length && m.role !== "user") continue;
    if (out.length && out.at(-1).role === m.role) out.at(-1).content += "\n" + content;
    else out.push({ role: m.role, content });
  }
  return out;
}

/** שולח שיחה ל-Claude ומחזיר את הטקסט. זורק שגיאה אם לא זמין (והבוט עובר למנוע הטקסטים). */
export async function callClaude(systemPrompt, messages) {
  if (!claudeAvailable()) throw new Error("claude-skipped");
  const msgs = cleanMessages(messages);
  if (!msgs.length || msgs.at(-1).role !== "user") throw new Error("claude-bad-history");
  try {
    const res = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      output_config: { effort: EFFORT },
      system: [{ type: "text", text: systemPrompt, cache_control: { type: "ephemeral" } }],
      messages: msgs,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default"
    });
    countCost(res.usage);
    if (res.stop_reason === "refusal") throw Object.assign(new Error("refusal"), { status: 0, refusal: true });
    const text = (res.content || []).filter(b => b.type === "text").map(b => b.text).join("").trim();
    if (!text) throw new Error("empty response");
    return text;
  } catch (err) {
    if (!err.refusal && err.message !== "empty response") trip(err);
    throw err;
  }
}

/** בדיקה בהפעלה: המפתח עובד? (בקשה קטנה אחת) */
export async function diagnoseClaude() {
  if (!client) { console.log("[diag] אין ANTHROPIC_API_KEY — Claude לא פעיל"); return; }
  try {
    await client.messages.create({ model: MODEL, max_tokens: 16, output_config: { effort: "low" }, messages: [{ role: "user", content: "היי" }] });
    state.downUntil = 0;
    console.log(`[diag] ✅ Claude פעיל (${MODEL})`);
  } catch (e) { trip(e); console.log(`[diag] Claude: ${e.status || ""} ${String(e.message).slice(0, 160)}`); }
}
