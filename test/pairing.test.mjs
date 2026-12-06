// בדיקה: קישור חשבון שהחתימה שלו בפורמט hosted (בלי סימון accountType) — מתקבל אחרי התיקון.
import { proto, Curve, initAuthCreds, configureSuccessfulPairing } from "@whiskeysockets/baileys";
import { hmacSign } from "@whiskeysockets/baileys/lib/Utils/crypto.js";
import { WA_ADV_HOSTED_ACCOUNT_SIG_PREFIX, WA_ADV_ACCOUNT_SIG_PREFIX } from "@whiskeysockets/baileys/lib/Defaults/index.js";
let fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fail++; };
const creds = initAuthCreds();
function stanza(hosted) {
  const acct = Curve.generateKeyPair();
  const deviceDetails = proto.ADVDeviceIdentity.encode({ rawId: 1, timestamp: 1, keyIndex: 1 }).finish();
  const prefix = hosted ? WA_ADV_HOSTED_ACCOUNT_SIG_PREFIX : WA_ADV_ACCOUNT_SIG_PREFIX;
  const accountSignature = Curve.sign(acct.private, Buffer.concat([prefix, deviceDetails, creds.signedIdentityKey.public]));
  const details = proto.ADVSignedDeviceIdentity.encode({ details: deviceDetails, accountSignatureKey: acct.public, accountSignature }).finish();
  const hmac = hmacSign(Buffer.concat([hosted ? WA_ADV_HOSTED_ACCOUNT_SIG_PREFIX : Buffer.alloc(0), details]), Buffer.from(creds.advSecretKey, "base64"));
  const content = proto.ADVSignedDeviceIdentityHMAC.encode({ details, hmac }).finish(); // בלי accountType
  return { tag: "iq", attrs: { id: "1", t: "1" }, content: [{ tag: "pair-success", attrs: {}, content: [
    { tag: "device-identity", attrs: {}, content },
    { tag: "platform", attrs: { name: "smbi" } },
    { tag: "device", attrs: { jid: "972542306016:1@s.whatsapp.net", lid: "123:1@lid" } }] }] };
}
for (const hosted of [false, true]) {
  try { configureSuccessfulPairing(stanza(hosted), creds); ok(true, (hosted ? "hosted" : "regular") + " account links"); }
  catch (e) { ok(false, (hosted ? "hosted" : "regular") + " account links: " + e.message); }
}
// חתימה שגויה באמת — עדיין נדחית
try { const st = stanza(false); creds.advSecretKey = initAuthCreds().advSecretKey; configureSuccessfulPairing(st, creds); ok(false, "wrong key rejected"); }
catch (e) { ok(/Invalid account signature/.test(e.message), "wrong key still rejected"); }
if (fail) process.exit(1); console.log("✅ בדיקות הקישור עברו");
