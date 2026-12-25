# ============================================================
#  סביבת ענן מוקשחת לבוט WhatsApp Business (Cloud API של Meta)
#  ספק: AWS · אזור ברירת מחדל: il-central-1 (תל אביב) — הנתונים שאנחנו שומרים נשארים בישראל.
#  שים לב: ההודעות עצמן עוברות גם בשרתי Meta (ה-Cloud API מתארח אצלם); האזור כאן חל על
#  מה שהמערכת שלנו שומרת ומעבדת.
# ============================================================
terraform {
  required_version = ">= 1.6"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.70"
    }
  }
  # מצב ה-Terraform עצמו מכיל ARN-ים ושמות — שומרים אותו מוצפן, עם נעילה.
  # backend "s3" {
  #   bucket         = "<state-bucket>"
  #   key            = "whatsapp-bot/terraform.tfstate"
  #   region         = "il-central-1"
  #   encrypt        = true
  #   kms_key_id     = "<state-kms-key-arn>"
  #   dynamodb_table = "<lock-table>"
  # }
}

provider "aws" {
  region = var.region
  default_tags {
    tags = {
      Project            = var.name
      DataClassification = "personal"
      ManagedBy          = "terraform"
    }
  }
}

data "aws_caller_identity" "me" {}
data "aws_partition" "p" {}
data "aws_availability_zones" "az" {
  #checkov:skip=CKV_AWS_394:Only the first two zones are used (slice below); a new zone does not change the subnets
  state = "available"
}

locals {
  account = data.aws_caller_identity.me.account_id
  part    = data.aws_partition.p.partition
  azs     = slice(data.aws_availability_zones.az.names, 0, 2)
  # תפקיד חירום לאדם (MFA חובה) — היחיד שיכול לקרוא סודות מחוץ לבוט. נוצר ב-iam.tf.
  break_glass_arn = "arn:${local.part}:iam::${local.account}:role/${var.name}-break-glass"
}
