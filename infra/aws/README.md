# סביבת ענן מוקשחת לבוט WhatsApp Business API — AWS, il-central-1 (תל אביב)

> **חשוב:** זו תשתית ל-**WhatsApp Cloud API הרשמי של Meta**, שמקבל הודעות דרך Webhook.
> הבוט שרץ היום ב-Render מחובר בסריקת QR (Baileys) ולא משתמש ב-Webhook. כדי לעבור לכאן צריך מספר
> שמחובר ל-WhatsApp Business Platform, ותבניות הודעה שמטא מאשרת להודעות יזומות.

## מה יש כאן
| קובץ | מה |
|---|---|
| `versions.tf`, `variables.tf` | ספק, אזור (ברירת מחדל `il-central-1`), משתנים |
| `kms.tf`, `policies/kms-key-policy.json` | מפתח CMK עם רוטציה שנתית, ושימוש רק דרך השירותים שלנו |
| `network.tf` | VPC, subnets פרטיים בלי IP ציבורי, NAT ב-443 בלבד, PrivateLink ל-Secrets Manager, KMS, Logs, ECR ו-STS, Gateway endpoints ל-DynamoDB ו-S3, Flow Logs |
| `data.tf` | DynamoDB מוצפן ב-CMK עם TTL ו-PITR, 4 סודות ב-Secrets Manager (רק "מעטפות", בלי ערכים), לוגים מוצפנים, ECR מוצפן |
| `compute.tf` | ALB עם **TLS 1.3 בלבד** והפניית HTTP→HTTPS, WAF (רק `/webhook` ו-`/health`, הגבלת קצב, כללים מנוהלים כולל Log4j), ECS Fargate (non-root, read-only, בלי capabilities), יומני גישה, התראות |
| `iam.tf`, `policies/*.json` | 4 תפקידים עם הרשאות מינימליות (פירוט למטה) ו-IAM Access Analyzer |
| `app/` | אימות חתימת Webhook, לוג בלי PII, אחסון עם TTL, שרת HTTPS עם TLS 1.3, Dockerfile, בדיקות |
| `SECURITY-CHECKLIST.md` | 39 בדיקות אבטחה, כל אחת עם פקודה ותוצאה צפויה |

## הרשאות IAM (מינימליות)
| תפקיד | מותר | אסור במפורש |
|---|---|---|
| `task-execution` (סוכן ECS) | למשוך את **התמונה שלנו**, לכתוב ל**קבוצת הלוג שלנו**, לקרוא את **4 הסודות שלנו**, Decrypt רק דרך Secrets Manager ו-ECR | — |
| `task` (הקוד) | Get, Put, Update, Delete ו-Query על **טבלת השיחות בלבד**, KMS רק דרך DynamoDB | Scan, DeleteTable, UpdateTable, שינוי TTL, Export, וכל פעולה מחוץ ל-VPC |
| `flow-logs` | לכתוב לקבוצת לוג אחת | — |
| `break-glass` (אדם) | לעדכן ולקרוא את הסודות, **רק עם MFA טרי**, לשעה | — |

שכבות נוספות: מדיניות על כל סוד שחוסמת כל גורם חוץ מסוכן ה-ECS ותפקיד החירום, וכל גישה מחוץ ל-VPC. מדיניות המפתח חוסמת שימוש בו שלא דרך השירותים שלנו.

## פריסה
```bash
cd infra/aws
terraform init
terraform apply -var domain_name=wa.example.co.il \
  -var acm_certificate_arn=arn:aws:acm:il-central-1:<acct>:certificate/<id> \
  -var container_image=<acct>.dkr.ecr.il-central-1.amazonaws.com/wa-bot@sha256:<digest> \
  -var alarm_email=<you>@example.com

# הכנסת ערכי הסודות (לעולם לא בקוד ולא ב-Terraform):
aws secretsmanager put-secret-value --secret-id wa-bot/meta-app-secret       --secret-string "<App Secret>"
aws secretsmanager put-secret-value --secret-id wa-bot/whatsapp-access-token --secret-string "<System user token>"
aws secretsmanager put-secret-value --secret-id wa-bot/webhook-verify-token  --secret-string "$(openssl rand -hex 32)"
aws secretsmanager put-secret-value --secret-id wa-bot/model-api-key         --secret-string "<API key>"
aws ecs update-service --cluster wa-bot --service wa-bot --force-new-deployment
```
אחרי זה, ב-Meta: WhatsApp ← Configuration ← Webhook. מכניסים את `webhook_url` ואת ה-verify token, ונרשמים לשדה `messages`.

## מה נבדק כאן
- `terraform validate`: תקין (AWS provider 5.80).
- `checkov`: 146 בדיקות עוברות. חריגה אחת פתוחה ו-13 חריגות מוצדקות, ראו את סוף רשימת הבדיקות.
- `npm test` ב-`app/`: 6/6. חתימה תקינה מתקבלת, חתימה חסרה, שגויה או מזויפת נדחית עם 401, שידור חוזר של הודעה מסונן, verify token שגוי נדחה עם 403, ואין PII בלוג.
- **לא נפרס בפועל** לחשבון AWS. כל הבדיקות שמסומנות 🔧 ברשימה רצות רק אחרי פריסה.
