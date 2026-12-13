// גשר מקטי למפקח: הודעה (כתובה או קולית) שקטי שולחת לבוט בוואטסאפ מועברת למפקח
// של צוות הסוכנים, דרך ה-API של המשימות המתוזמנות ב-Claude. התשובה חוזרת אליה בוואטסאפ
// (המפקח שולח אותה דרך /api/notify). בלי SUPERVISOR_ROUTINE_TOKEN — הגשר כבוי.

const FIRE_URL = (id) => `https://api.anthropic.com/v1/claude_code/routines/${encodeURIComponent(id)}/fire`;

export const supervisorEnabled = () => !!process.env.SUPERVISOR_ROUTINE_TOKEN;

/** מעביר את ההודעה למפקח. מחזיר true אם התקבלה. */
export async function forwardToSupervisor(text, { voice = false } = {}) {
  const token = process.env.SUPERVISOR_ROUTINE_TOKEN;
  const id = process.env.SUPERVISOR_ROUTINE_ID || "trig_01AF5sopzm1BmsBKiSTidYGi";
  if (!token || !String(text || "").trim()) return false;
  const body = {
    text: `הודעה חדשה מקטי בוואטסאפ${voice ? " (הודעה קולית, מתומללת)" : ""}, עכשיו. טפל בה מיד לפי הסעיף 'הודעה חדשה מקטי', וענה לה בוואטסאפ: ${String(text).trim().slice(0, 4000)}`
  };
  try {
    const res = await fetch(FIRE_URL(id), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "anthropic-version": "2023-06-01",
        "anthropic-beta": "experimental-cc-routine-2026-04-01",
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      console.error(`[supervisor] העברה למפקח נכשלה: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
      return false;
    }
    console.log("[supervisor] הודעה מקטי הועברה למפקח");
    return true;
  } catch (e) {
    console.error("[supervisor] העברה למפקח נכשלה:", e.message);
    return false;
  }
}
