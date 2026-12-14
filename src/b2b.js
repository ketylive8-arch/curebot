// ============================================================
//  פתיחת חשבון במערכת הלידים (segev-mkg-leads) לעסק שאושר:
//  הרשמה (שם, מייל, סיסמה אקראית, שם העסק) + פרופיל (סוג העסק, אילו לידים, אזור, לידים יומיים).
//  הסיסמה נשמרת בחיבור של העסק ומוצגת רק לו — כדי שייכנס לראות את הלידים שלו.
// ============================================================
import crypto from "crypto";
const API = (process.env.B2B_API || "https://segev-mkg-leads.onrender.com").replace(/\/$/, "");
export const B2B_URL = API;

export async function provisionB2B({ name, email, businessName, businessType, sectors, regions, planName, leads }) {
  if (!email) throw new Error("חסר מייל לפתיחת חשבון במערכת הלידים");
  const password = crypto.randomBytes(6).toString("base64url");
  const post = (p, body, token) => fetch(API + p, { method: "POST", headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) }, body: JSON.stringify(body) });
  const r = await post("/api/register", { name, email, password, business_name: businessName });
  const j = await r.json().catch(() => ({}));
  if (!j.token) throw new Error(r.status === 409 ? "המייל כבר רשום במערכת הלידים" : (j.error || `הרשמה נכשלה (${r.status})`));
  const pr = await post("/api/profile", {
    business_name: businessName, business_type: businessType || businessName,
    target_sectors: sectors, regions, goal: `מסלול ${planName}: עד ${leads} לידים בחודש`,
    wants_text: `לקוחות מתחומים: ${sectors.join(", ")}${regions ? `, באזור: ${regions}` : ""}`,
    daily_time: "08:00", daily_enabled: true
  }, j.token);
  if (!pr.ok) { const e = await pr.json().catch(() => ({})); throw new Error(e.error || `שמירת הפרופיל נכשלה (${pr.status})`); }
  return { email, password, userId: j.user?.id || null, at: new Date().toISOString() };
}
