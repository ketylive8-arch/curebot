# ── מפתח הצפנה ייעודי (Customer Managed Key) לכל מה שמכיל מידע אישי ──
# רוטציה שנתית אוטומטית. מדיניות המפתח מאפשרת שימוש רק לשירותים שלנו, דרך השירות עצמו.
resource "aws_kms_key" "data" {
  description             = "${var.name}: DynamoDB, Secrets Manager, CloudWatch Logs, ECR, SNS"
  enable_key_rotation     = true
  rotation_period_in_days = 365
  deletion_window_in_days = 30
  policy = templatefile("${path.module}/policies/kms-key-policy.json", {
    partition = local.part
    account   = local.account
    region    = var.region
    name      = var.name
  })
}

resource "aws_kms_alias" "data" {
  name          = "alias/${var.name}-data"
  target_key_id = aws_kms_key.data.key_id
}
