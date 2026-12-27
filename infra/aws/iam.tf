# ── הרשאות מינימליות ──
# שלושה תפקידים, כל אחד יכול רק את מה שהוא צריך, על משאבים מוגדרים (בלי "*" על משאבים, מלבד
# ecr:GetAuthorizationToken שלא תומך בהגבלה). המדיניות עצמה בקבצי JSON בתיקייה policies/.
locals {
  tpl = {
    partition = local.part
    account   = local.account
    region    = var.region
  }
  secret_arns_json = jsonencode([for s in aws_secretsmanager_secret.s : s.arn])
}

# 1) תפקיד ההפעלה (ECS agent): מושך את התמונה, כותב לוגים, מזריק סודות. הקוד לא מקבל אותו.
resource "aws_iam_role" "task_execution" {
  name                 = "${var.name}-task-execution"
  assume_role_policy   = templatefile("${path.module}/policies/trust-ecs-tasks.json", local.tpl)
  max_session_duration = 3600
}

resource "aws_iam_role_policy" "task_execution" {
  name = "least-privilege"
  role = aws_iam_role.task_execution.id
  policy = templatefile("${path.module}/policies/task-execution.json", merge(local.tpl, {
    ecr_repo_arn  = aws_ecr_repository.bot.arn
    log_group_arn = aws_cloudwatch_log_group.app.arn
    secret_arns   = local.secret_arns_json
    kms_key_arn   = aws_kms_key.data.arn
  }))
}

# 2) תפקיד הקוד בזמן ריצה: רק טבלת השיחות, בלי Scan, בלי שינוי טבלה/TTL, ורק מתוך ה-VPC.
resource "aws_iam_role" "task" {
  name                 = "${var.name}-task"
  assume_role_policy   = templatefile("${path.module}/policies/trust-ecs-tasks.json", local.tpl)
  max_session_duration = 3600
}

resource "aws_iam_role_policy" "task" {
  name = "least-privilege"
  role = aws_iam_role.task.id
  policy = templatefile("${path.module}/policies/task-runtime.json", merge(local.tpl, {
    table_arn   = aws_dynamodb_table.conversations.arn
    kms_key_arn = aws_kms_key.data.arn
    vpc_id      = aws_vpc.main.id
  }))
}

# 3) יומן תעבורת הרשת
resource "aws_iam_role" "flow_logs" {
  name = "${var.name}-flow-logs"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "vpc-flow-logs.amazonaws.com" }
      Action    = "sts:AssumeRole"
      Condition = { StringEquals = { "aws:SourceAccount" = local.account } }
    }]
  })
}

resource "aws_iam_role_policy" "flow_logs" {
  name = "write-flow-logs"
  role = aws_iam_role.flow_logs.id
  policy = templatefile("${path.module}/policies/flow-logs.json", {
    flow_log_group_arn = aws_cloudwatch_log_group.flow.arn
  })
}

# 4) תפקיד חירום לאדם: עדכון/רוטציה של סודות בלבד, רק עם MFA טרי (פחות מ-15 דקות), לשעה.
variable "break_glass_user_prefix" {
  description = "קידומת שמות משתמשי IAM שמותר להם להיכנס לתפקיד החירום"
  type        = string
  default     = "admin-"
}

resource "aws_iam_role" "break_glass" {
  name                 = "${var.name}-break-glass"
  max_session_duration = 3600
  assume_role_policy = templatefile("${path.module}/policies/trust-break-glass.json", merge(local.tpl, {
    break_glass_user_prefix = var.break_glass_user_prefix
  }))
}

resource "aws_iam_role_policy" "break_glass" {
  name = "rotate-secrets"
  role = aws_iam_role.break_glass.id
  policy = templatefile("${path.module}/policies/break-glass.json", merge(local.tpl, {
    secret_arns = local.secret_arns_json
    kms_key_arn = aws_kms_key.data.arn
  }))
}

# בדיקה מתמשכת: IAM Access Analyzer מתריע על כל משאב שנפתח מחוץ לחשבון
resource "aws_accessanalyzer_analyzer" "account" {
  analyzer_name = "${var.name}-external-access"
  type          = "ACCOUNT"
}
