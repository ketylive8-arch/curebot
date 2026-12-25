# רשימת בדיקות אבטחה — בוט WhatsApp Business API על AWS

כל בדיקה כוללת את הפקודה להרצה ואת התוצאה הצפויה. מחליפים `<...>` בערכים מה-`terraform output`.
✅ = נבדק אוטומטית בקוד הזה · 🔧 = להריץ אחרי הפריסה · 🗓 = בדיקה חוזרת.

## לפני פריסה
| # | בדיקה | איך | צפוי |
|---|---|---|---|
| 1 ✅ | Terraform תקין | `terraform fmt -check -recursive && terraform validate` | תקין |
| 2 ✅ | סריקת תצורה | `checkov -d infra/aws --framework terraform` | 146 עוברות. חריגה אחת פתוחה (CKV2_AWS_76) ו-13 חריגות מוצדקות, כל אחת עם הסבר בקוד |
| 3 ✅ | אימות חתימה, הגנת שידור חוזר, לוגים בלי PII | `cd infra/aws/app && npm test` | 6/6 |
| 4 | אין סודות בקוד/ב-Git | `gitleaks detect --source .` | 0 ממצאים |
| 5 | חולשות בתלויות ובתמונה | `npm audit --omit=dev` · סריקת ECR (scan_on_push) | אין High/Critical |
| 6 | התמונה נפרסת לפי digest | `container_image` מסתיים ב-`@sha256:...` | כן |

## הצפנה
| # | בדיקה | איך | צפוי |
|---|---|---|---|
| 7 🔧 | TLS 1.3 בלבד בכניסה | `nmap --script ssl-enum-ciphers -p 443 <domain>` או `testssl.sh <domain>` | רק TLSv1.3 |
| 8 🔧 | TLS 1.2 נדחה | `openssl s_client -connect <domain>:443 -tls1_2` | כישלון בלחיצת יד |
| 9 🔧 | HTTP מופנה | `curl -sI http://<domain>/webhook` | `301` ל-https |
| 10 🔧 | DynamoDB מוצפן ב-CMK | `aws dynamodb describe-table --table-name <name>-conversations --query 'Table.SSEDescription'` | `KMS` + ה-ARN של המפתח |
| 11 🔧 | סודות, לוגים, ECR ו-SNS ב-CMK | `aws secretsmanager describe-secret --secret-id <name>/meta-app-secret --query KmsKeyId` · `aws logs describe-log-groups --log-group-name-prefix /<name>/` | המפתח שלנו |
| 12 🔧 | רוטציית מפתח פעילה | `aws kms get-key-rotation-status --key-id <kms_key_arn>` | `true` |

## סודות והרשאות
| # | בדיקה | איך | צפוי |
|---|---|---|---|
| 13 🔧 | אין משאב פתוח מחוץ לחשבון | IAM Access Analyzer → Findings | 0 פעילים |
| 14 🔧 | תפקיד הקוד לא קורא סודות | `aws iam simulate-principal-policy --policy-source-arn <task-role> --action-names secretsmanager:GetSecretValue` | `implicitDeny` |
| 15 🔧 | תפקיד הקוד לא מוחק/סורק טבלה | אותה פקודה עם `dynamodb:Scan dynamodb:DeleteTable` | `explicitDeny` |
| 16 🔧 | גישה לטבלה מחוץ ל-VPC נחסמת | הרצת `aws dynamodb get-item` עם credentials של תפקיד הקוד מחוץ ל-VPC | `AccessDenied` |
| 17 🔧 | תפקיד החירום דורש MFA | `aws sts assume-role` בלי MFA | `AccessDenied` |
| 18 🗓 | רוטציית טוקנים | WhatsApp access token, App Secret, verify token, מפתח המודל: חדש כל 90 יום (`put-secret-value`) ואז `aws ecs update-service --force-new-deployment` | תאריך עדכון < 90 יום |
| 19 | אין משתמשי IAM עם מפתחות קבועים לפריסה | CI מתחבר עם OIDC (GitHub Actions → IAM role) | אין access keys |

## רשת
| # | בדיקה | איך | צפוי |
|---|---|---|---|
| 20 🔧 | למשימות אין IP ציבורי | `aws ecs describe-tasks ... --query 'tasks[].attachments[].details'` | רק IP פרטי |
| 21 🔧 | רק /webhook ו-/health פתוחים | `curl -s -o /dev/null -w '%{http_code}' https://<domain>/admin` | `403` (WAF) |
| 22 🔧 | הגבלת קצב | 2,500 בקשות ב-5 דקות מאותו IP | חסימה (`403`) |
| 23 🔧 | שירותי AWS דרך PrivateLink | `aws ec2 describe-vpc-endpoints --filters Name=vpc-id,Values=<vpc>` | 6 Interface + 2 Gateway |
| 24 | לצמצום יציאה לאינטרנט (אופציונלי) | AWS Network Firewall עם רשימת דומיינים: `graph.facebook.com`, `lookaside.fbsbx.com` (מדיה), ה-API של המודל | שאר היציאה חסומה |

## Webhook של Meta
| # | בדיקה | איך | צפוי |
|---|---|---|---|
| 25 🔧 | בלי חתימה | `curl -s -o /dev/null -w '%{http_code}' -X POST https://<domain>/webhook -d '{}'` | `401` |
| 26 🔧 | חתימה שגויה | אותו דבר עם `-H 'X-Hub-Signature-256: sha256=00…'` | `401` + `webhook_signature_invalid` בלוג |
| 27 🔧 | חתימה נכונה | חתימת HMAC-SHA256 של הגוף עם ה-App Secret | `200` |
| 28 🔧 | Verify token שגוי | `curl 'https://<domain>/webhook?hub.mode=subscribe&hub.verify_token=x&hub.challenge=1'` | `403` |
| 29 🔧 | התראה על ניסיונות זיוף | 10 חתימות שגויות ב-5 דקות | מייל מ-SNS |

## לוגים בלי PII ומחיקה אוטומטית
| # | בדיקה | איך | צפוי |
|---|---|---|---|
| 30 🔧 | אין מספרי טלפון מלאים בלוג | CloudWatch Logs Insights: `fields @message \| filter @message like /9725\d{8}/` על `/<name>/app` | 0 שורות |
| 31 🔧 | אין תוכן הודעות בלוג | שליחת הודעת בדיקה עם מילה ייחודית, ואז חיפוש המילה ב-Logs Insights | 0 שורות |
| 32 🔧 | TTL פעיל | `aws dynamodb describe-time-to-live --table-name <name>-conversations` | `ENABLED`, `expires_at` |
| 33 🔧 | הודעות נמחקות | רשומת בדיקה עם `expires_at` בעבר → `get-item` אחרי 48 שעות | לא קיימת (והקריאה מסננת אותה מיד) |
| 34 🔧 | שמירת לוגים מוגבלת | `aws logs describe-log-groups --query 'logGroups[].retentionInDays'` | 30 |
| 35 🔧 | מפתח הטבלה הוא hash | בדיקת `pk` ברשומה | אין מספר טלפון גלוי |

## רגולציה (ישראל)
| # | בדיקה | הערה |
|---|---|---|
| 36 | אזור il-central-1 | הנתונים שהמערכת שומרת נשארים בישראל. ההודעות עצמן עוברות גם דרך שרתי Meta. |
| 37 | יומן גישה (Audit) | CloudTrail ברמת החשבון עם שמירה ל-24 חודשים לפחות, ב-S3 מוצפן ונעול (Object Lock) |
| 38 | מסמך הגדרות מאגר ונוהל אבטחה | לפי תקנות הגנת הפרטיות (אבטחת מידע) ותיקון 13 לחוק. **לאמת מול יועץ משפטי** |
| 39 | הסכמה ותבניות | הודעה יזומה רק בתבנית שמטא אישרה, ורק למי שנתן הסכמה (opt-in). "הסר" מכבד מיד |

## חריגות מוצדקות בסריקה (Checkov)
- **פורט 80 פתוח:** משמש רק להפניה ל-HTTPS.
- **סודות בלי רוטציה אוטומטית:** טוקנים של Meta ושל ספק המודל מתחלפים רק אצלם, ולכן רוטציה ידנית (בדיקה 18).
- **לוגים נשמרים 30 יום ולא שנה:** מינימום נתונים. הלוגים לא מכילים מידע אישי. יומן הביקורת (CloudTrail) נשמר 24 חודשים (בדיקה 37).
- **דלי לוגי ה-ALB בהצפנת SSE-S3:** ALB לא תומך ב-KMS ליומני גישה.
- **CKV2_AWS_76 (Log4j ב-ALB):** כלל AWSManagedRulesKnownBadInputsRuleSet מוגדר, ובדיקת Log4j המקבילה ברמת ה-WAF (CKV_AWS_192) עוברת. הממצא נשאר פתוח, וכדאי לבדוק אותו בסריקה הבאה.
