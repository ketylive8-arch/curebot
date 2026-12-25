# ── שיחות והודעות: DynamoDB מוצפן ב-CMK, עם מחיקה אוטומטית (TTL) ──
# כל רשומה נכתבת עם expires_at = עכשיו + message_ttl_hours. DynamoDB מוחק לבד אחרי שהזמן עבר
# (בדרך כלל תוך יום-יומיים; הקוד גם מסנן רשומות שפג תוקפן בקריאה — ראו app/store.js).
resource "aws_dynamodb_table" "conversations" {
  name         = "${var.name}-conversations"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "pk" # "<tenant>#<hash של מספר הטלפון>" — לא המספר עצמו
  range_key    = "sk" # "msg#<timestamp>" / "state"

  attribute {
    name = "pk"
    type = "S"
  }
  attribute {
    name = "sk"
    type = "S"
  }

  ttl {
    attribute_name = "expires_at"
    enabled        = true
  }

  server_side_encryption {
    enabled     = true
    kms_key_arn = aws_kms_key.data.arn
  }

  point_in_time_recovery {
    enabled = true
  }

  deletion_protection_enabled = true
}

# ── סודות: טוקן של WhatsApp, App Secret של Meta (לאימות חתימה), Verify token, מפתח מודל ──
# Terraform יוצר רק את "המעטפת". את הערכים מכניסים ידנית (aws secretsmanager put-secret-value),
# כך שהם לא נשמרים לעולם בקוד או ב-state.
locals {
  secrets = {
    "whatsapp-access-token" = "System-user access token של WhatsApp Cloud API"
    "meta-app-secret"       = "App Secret של אפליקציית Meta — לאימות X-Hub-Signature-256"
    "webhook-verify-token"  = "מחרוזת אקראית לאימות ה-GET של הרשמת ה-Webhook"
    "model-api-key"         = "מפתח ה-API של מודל השפה"
  }
}

resource "aws_secretsmanager_secret" "s" {
  #checkov:skip=CKV2_AWS_57:These are third-party tokens (Meta, model provider) that only their issuer can rotate; rotated by hand every 90 days, see SECURITY-CHECKLIST.md
  for_each                = local.secrets
  name                    = "${var.name}/${each.key}"
  description             = each.value
  kms_key_id              = aws_kms_key.data.arn
  recovery_window_in_days = 7
}

# רק תפקיד הבוט יכול לקרוא, ורק דרך ה-VPC endpoint
resource "aws_secretsmanager_secret_policy" "s" {
  for_each   = aws_secretsmanager_secret.s
  secret_arn = each.value.arn
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "OnlyBotExecutionRole"
        Effect    = "Deny"
        Principal = "*"
        Action    = "secretsmanager:GetSecretValue"
        Resource  = "*"
        Condition = {
          ArnNotEquals = { "aws:PrincipalArn" = [aws_iam_role.task_execution.arn, local.break_glass_arn] }
        }
      },
      {
        Sid       = "OnlyFromOurVpc"
        Effect    = "Deny"
        Principal = "*"
        Action    = "secretsmanager:GetSecretValue"
        Resource  = "*"
        Condition = {
          StringNotEquals = { "aws:SourceVpc" = aws_vpc.main.id }
          ArnNotEquals    = { "aws:PrincipalArn" = local.break_glass_arn }
        }
      }
    ]
  })
}

# ── לוגים: מוצפנים ב-CMK, שמירה מוגבלת בזמן ──
resource "aws_cloudwatch_log_group" "app" {
  #checkov:skip=CKV_AWS_338:Data minimisation - app logs hold no PII and are kept 30 days; the audit trail (CloudTrail) is kept 24 months, see checklist
  name              = "/${var.name}/app"
  retention_in_days = var.log_retention_days
  kms_key_id        = aws_kms_key.data.arn
}

resource "aws_cloudwatch_log_group" "flow" {
  #checkov:skip=CKV_AWS_338:Rejected-connection metadata only, 30 days by design
  name              = "/${var.name}/vpc-flow"
  retention_in_days = var.log_retention_days
  kms_key_id        = aws_kms_key.data.arn
}

# ── תמונות הקונטיינר: מוצפנות, סריקת חולשות, תגים שאי אפשר לדרוס ──
resource "aws_ecr_repository" "bot" {
  name                 = var.name
  image_tag_mutability = "IMMUTABLE"
  image_scanning_configuration {
    scan_on_push = true
  }
  encryption_configuration {
    encryption_type = "KMS"
    kms_key         = aws_kms_key.data.arn
  }
}
