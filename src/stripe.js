// Stripe: מנוי חודשי, webhook חתום, ביטול והחזר יחסי. בלי תלויות.
// פעיל רק כשמוגדרים בשרת STRIPE_SECRET_KEY ו-STRIPE_WEBHOOK_SECRET. את המפתחות מזינים ב-Render בלבד.
import crypto from "node:crypto";
import { PRICE_GROSS } from "./billing.js";

export const stripeOn = (env = process.env) => !!(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET);

export function verify(raw, header, secret, now = Date.now()) {
  const parts = String(header || "").split(",").map(x => x.trim().split("="));
  const t = parts.find(p => p[0] === "t")?.[1];
  if (!secret || !t || !(Math.abs(now / 1000 - Number(t)) <= 300)) return false;
  const want = Buffer.from(crypto.createHmac("sha256", secret).update(`${t}.`).update(raw).digest("hex"));
  return parts.some(([k, v]) => { const b = Buffer.from(v || ""); return k === "v1" && b.length === want.length && crypto.timingSafeEqual(b, want); });
}

export async function call(method, path, params, idem) {
  const body = params && new URLSearchParams(params).toString();
  const r = await fetch((process.env.STRIPE_API || "https://api.stripe.com") + "/v1" + path, {
    method, body, signal: AbortSignal.timeout(20000),
    headers: { authorization: "Bearer " + process.env.STRIPE_SECRET_KEY, "stripe-version": "2025-03-31.basil",
      ...(body && { "content-type": "application/x-www-form-urlencoded" }), ...(idem && { "idempotency-key": idem }) }
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error("Stripe: " + (j.error?.message || r.status)), { code: j.error?.code });
  return j;
}

export async function checkoutUrl(t, base) {
  const price = process.env.STRIPE_PRICE_ID
    ? { "line_items[0][price]": process.env.STRIPE_PRICE_ID }
    : { "line_items[0][price_data][currency]": "ils", "line_items[0][price_data][unit_amount]": String(Math.round(PRICE_GROSS * 100)),
        "line_items[0][price_data][recurring][interval]": "month", "line_items[0][price_data][product_data][name]": "SMI · בוט לוואטסאפ" };
  const s = await call("POST", "/checkout/sessions", {
    mode: "subscription", ...price, "line_items[0][quantity]": "1", client_reference_id: t.id,
    "metadata[tenant]": t.id, "subscription_data[metadata][tenant]": t.id,
    ...(t.contact?.email && { customer_email: t.contact.email }),
    success_url: `${base}/?paid=1`, cancel_url: `${base}/`
  });
  return s.url;
}

/** מפסיק את החיוב החוזר. מנוי שכבר לא קיים ב-Stripe נחשב מבוטל. */
export async function stopSubscription(id) {
  try { await call("DELETE", "/subscriptions/" + encodeURIComponent(id)); }
  catch (e) { if (e.code !== "resource_missing") throw e; }
}
export async function refundInvoice(invoice, amount) {
  const pays = await call("GET", `/invoice_payments?invoice=${encodeURIComponent(invoice)}&status=paid`);
  const pi = pays.data?.[0]?.payment?.payment_intent;
  if (!pi) throw new Error("לא נמצא תשלום לחשבונית");
  return call("POST", "/refunds", { payment_intent: typeof pi === "string" ? pi : pi.id, amount: String(Math.round(amount * 100)) }, "refund-" + invoice);
}

/** מתרגם אירוע של Stripe למה שהבוט צריך. null = לא רלוונטי. */
export function parseEvent(ev) {
  const o = ev?.data?.object || {};
  const inv = String(ev?.type).startsWith("invoice.");
  const det = o.parent?.subscription_details || o.subscription_details || {};
  const sub = inv ? det.subscription || o.subscription : o.id;
  const base = { tenant: det.metadata?.tenant || o.metadata?.tenant || "", sub: typeof sub === "object" ? sub?.id : sub };
  if (ev.type === "invoice.paid" && o.amount_paid > 0) {
    const p = o.lines?.data?.[0]?.period || {};
    return { ...base, kind: "paid", invoice: o.id, ok: o.currency === "ils" && o.amount_paid === Math.round(PRICE_GROSS * 100), sum: `${o.amount_paid / 100} ${o.currency}`, start: p.start * 1000, end: p.end * 1000 };
  }
  if (ev.type === "invoice.payment_failed") return { ...base, kind: "failed", url: /^https:\/\//.test(o.hosted_invoice_url || "") ? o.hosted_invoice_url : "" };
  if (ev.type === "customer.subscription.deleted") return { ...base, kind: "ended" };
  return null;
}
