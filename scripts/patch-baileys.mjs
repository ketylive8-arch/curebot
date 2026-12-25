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
fixLinking(path.dirname(path.dirname(file)));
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

// ============================================================
//  קישור מספר חדש (קוד וסריקה): וואטסאפ שינתה את התהליך, וגרסה 7.0.1 לא מכירה את השינוי.
//  אלה התיקונים מהגרסאות הרשמיות החדשות (7.3.0), רק בחלק של הקישור:
//  1. ההודעה הראשונה בקישור עם קוד היא בלי מפתחות, ומדלגים עליה.  2. ה-nonce הוא בית אחד של אפס.
//  3. מחכים לאישור של וואטסאפ לפני שמציגים קוד.  4. וואטסאפ מבקשת להחליף סוד בזמן שהסריקה על המסך.
//  5. חיבור מחדש באמצע קישור נרשם מחדש, ולא מנסה להיכנס עם זהות זמנית.
// ============================================================
function fixLinking(lib) {
  const edits = {
    "Socket/messages-recv.js": [
      [`                const linkCodeCompanionReg = getBinaryNodeChild(node, 'link_code_companion_reg');
`, `                const linkCodeCompanionReg = getBinaryNodeChild(node, 'link_code_companion_reg');
                if (linkCodeCompanionReg?.attrs.stage !== 'primary_hello')
                    break; // CUREBOT_LINK
                console.log('[pair] הקוד הוקלד בטלפון, משלימים את הקישור');
`],
      ["buildAckStanza(node, errorCode, authState.creds.me.id)", "buildAckStanza(node, errorCode, authState.creds.me?.id)"]
    ],
    "Socket/socket.js": [
      [`        if (!creds.me) {
            node = generateRegistrationNode(creds, config);`, `        // CUREBOT_LINK
        if (!creds.me || (creds.pairingCode && !creds.account && !creds.signalIdentities?.length)) {
            node = generateRegistrationNode(creds, config);`],
      [`        authState.creds.pairingCode = pairingCode;
        authState.creds.me = {`, `        const _prev = { me: authState.creds.me, pairingCode: authState.creds.pairingCode };
        authState.creds.pairingCode = pairingCode;
        authState.creds.me = {`],
      [`        ev.emit('creds.update', authState.creds);
        await sendNode({
            tag: 'iq',
            attrs: {
                to: S_WHATSAPP_NET,
                type: 'set',
                id: generateMessageTag(),
                xmlns: 'md'
            },`, `        ev.emit('creds.update', authState.creds);
        await query({
            tag: 'iq',
            attrs: {
                to: S_WHATSAPP_NET,
                type: 'set',
                id: generateMessageTag(),
                xmlns: 'md'
            },`],
      [`                            content: '0'
                        }
                    ]
                }
            ]
        });
        return authState.creds.pairingCode;`, `                            content: Buffer.alloc(1)
                        }
                    ]
                }
            ]
        }).then(r => { if (!r) throw new Error('וואטסאפ לא ענתה, נסו שוב בעוד דקה'); }).catch(err => {
            console.log('[pair] וואטסאפ לא קיבלה את בקשת הקוד: ' + err?.message);
            Object.assign(authState.creds, _prev);
            ev.emit('creds.update', authState.creds);
            throw err;
        });
        return pairingCode;`],
      ["        const advB64 = creds.advSecretKey;\n        let qrMs", `        let qrMs`],
      [`            const ref = refNode.content.toString('utf-8');
            const qr = buildPairingQRData(ref, noiseKeyB64, identityKeyB64, advB64, browser);
            ev.emit('connection.update', { qr });`, `            const ref = refNode.content.toString('utf-8');
            refreshPairingQR = () => ev.emit('connection.update', { qr: buildPairingQRData(ref, noiseKeyB64, identityKeyB64, creds.advSecretKey, browser) });
            refreshPairingQR();`],
      [`    // device paired for the first time
`, `    let refreshPairingQR;
    ws.on('CB:notification,type:companion_reg_refresh', (node) => {
        if (!getBinaryNodeChild(node, 'companion_reg_refresh') && !getBinaryNodeChild(node, 'pair-device-rotate-qr')) return;
        if (creds.me) return;
        creds.advSecretKey = randomBytes(32).toString('base64');
        ev.emit('creds.update', { advSecretKey: creds.advSecretKey });
        refreshPairingQR?.();
    });
    // device paired for the first time
`],
      ["            logger.info({ trace: error.stack }, 'error in pairing');", "            console.log('[pair] הקישור נכשל: ' + error?.message);\n            logger.info({ trace: error.stack }, 'error in pairing');"]
    ]
  };
  const out = {};
  for (const [name, list] of Object.entries(edits)) {
    const f = path.join(lib, name);
    let code = fs.readFileSync(f, "utf8");
    if (code.includes("CUREBOT_LINK")) { console.log("[patch-baileys] הקישור כבר מתוקן: " + name); continue; }
    for (const [from, to] of list) {
      if (code.split(from).length !== 2) { console.log("[patch-baileys] הקוד בספרייה השתנה — תיקון הקישור לא הותקן (בדקו גרסה)"); return; }
      code = code.replace(from, () => to);
    }
    out[f] = code;
  }
  for (const [f, code] of Object.entries(out)) fs.writeFileSync(f, code); // הכול או כלום
  if (Object.keys(out).length) console.log("[patch-baileys] ✅ תוקן: קישור מספר חדש");
}
