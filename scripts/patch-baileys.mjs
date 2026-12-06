// ============================================================
//  תיקון קטן לספריית Baileys (רץ אוטומטית אחרי npm install):
//  חשבונות עסקיים מסוג "hosted" (למשל מספר שמחובר גם לפלטפורמה עסקית) נכשלו בקישור
//  עם "Invalid account signature", כי הספרייה בודקת את החתימה רק בפורמט אחד.
//  כאן היא בודקת את שני הפורמטים (רגיל ו-hosted), ורושמת ללוג מה הגיע אם שניהם נכשלים.
//  אידמפוטנטי: אם התיקון כבר קיים — לא עושה כלום.
// ============================================================
import fs from "fs";
import path from "path";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
let file;
try {
  file = path.join(path.dirname(require.resolve("@whiskeysockets/baileys/package.json")), "lib/Utils/validate-connection.js");
} catch { console.log("[patch-baileys] Baileys לא נמצא — מדלג"); process.exit(0); }
let s = fs.readFileSync(file, "utf8");
if (s.includes("CUREBOT_PATCH")) { console.log("[patch-baileys] כבר מתוקן"); process.exit(0); }

const hmacOld = `    let hmacPrefix = Buffer.from([]);
    if (accountType !== undefined && accountType === proto.ADVEncryptionType.HOSTED) {
        hmacPrefix = WA_ADV_HOSTED_ACCOUNT_SIG_PREFIX;
    }
    const advSign = hmacSign(Buffer.concat([hmacPrefix, details]), Buffer.from(advSecretKey, 'base64'));
    if (Buffer.compare(hmac, advSign) !== 0) {
        throw new Boom('Invalid account signature');
    }`;
const hmacNew = `    // CUREBOT_PATCH: בודקים את החתימה גם בפורמט רגיל וגם בפורמט hosted
    const _key = Buffer.from(advSecretKey, 'base64');
    const _okPlain = Buffer.compare(hmac, hmacSign(details, _key)) === 0;
    const _okHosted = Buffer.compare(hmac, hmacSign(Buffer.concat([WA_ADV_HOSTED_ACCOUNT_SIG_PREFIX, details]), _key)) === 0;
    if (!_okPlain && !_okHosted) {
        console.log('[pair] חתימת החשבון לא תואמת (accountType=' + accountType + ', אורך=' + (details?.length || 0) + ')');
        throw new Boom('Invalid account signature');
    }
    if (_okHosted && accountType !== proto.ADVEncryptionType.HOSTED) console.log('[pair] חשבון בפורמט hosted (accountType=' + accountType + ') — מאושר');`;
const sigOld = `    if (!Curve.verify(accountSignatureKey, accountMsg, accountSignature)) {
        throw new Boom('Failed to verify account signature');
    }`;
const sigNew = `    if (!Curve.verify(accountSignatureKey, accountMsg, accountSignature)) {
        // CUREBOT_PATCH: ניסיון שני בפורמט השני
        const _alt = Buffer.concat([accountSignaturePrefix === WA_ADV_HOSTED_ACCOUNT_SIG_PREFIX ? WA_ADV_ACCOUNT_SIG_PREFIX : WA_ADV_HOSTED_ACCOUNT_SIG_PREFIX, deviceDetails, signedIdentityKey.public]);
        if (!Curve.verify(accountSignatureKey, _alt, accountSignature)) {
            console.log('[pair] אימות חתימת החשבון נכשל (deviceType=' + deviceIdentity.deviceType + ')');
            throw new Boom('Failed to verify account signature');
        }
    }`;
if (!s.includes(hmacOld) || !s.includes(sigOld)) { console.log("[patch-baileys] הקוד בספרייה השתנה — לא מתקן (בדקו גרסה)"); process.exit(0); }
s = s.replace(hmacOld, hmacNew).replace(sigOld, sigNew);
fs.writeFileSync(file, s);
console.log("[patch-baileys] ✅ תוקן: קישור חשבונות hosted");
