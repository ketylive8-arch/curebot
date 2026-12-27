variable "name" {
  description = "שם קצר לפרויקט (קידומת לכל המשאבים)"
  type        = string
  default     = "wa-bot"
}

variable "region" {
  description = "אזור AWS. il-central-1 = תל אביב (שמירת נתונים בישראל)"
  type        = string
  default     = "il-central-1"
}

variable "vpc_cidr" {
  type    = string
  default = "10.40.0.0/16"
}

variable "domain_name" {
  description = "הדומיין שה-Webhook של Meta יקרא אליו, למשל wa.example.co.il"
  type        = string
}

variable "acm_certificate_arn" {
  description = "תעודת ACM לדומיין (באותו אזור)"
  type        = string
}

variable "container_image" {
  description = "תמונת הקונטיינר של הבוט ב-ECR, עם digest (sha256) ולא תג — מונע החלפה שקטה"
  type        = string
}

variable "message_ttl_hours" {
  description = "כמה שעות נשמרות הודעות ושיחות לפני מחיקה אוטומטית (TTL)"
  type        = number
  default     = 48
}

variable "log_retention_days" {
  description = "שמירת לוגים (הלוגים לא מכילים תוכן הודעות או מספרי טלפון מלאים)"
  type        = number
  default     = 30
}

variable "meta_egress_cidrs" {
  description = "טווחי IP יוצאים מותרים. ברירת מחדל: כל האינטרנט ב-443 בלבד; לצמצום — Network Firewall עם רשימת דומיינים (ראו README)"
  type        = list(string)
  default     = ["0.0.0.0/0"]
}

variable "alarm_email" {
  description = "כתובת לקבלת התראות אבטחה (CloudWatch/SNS)"
  type        = string
  default     = ""
}
