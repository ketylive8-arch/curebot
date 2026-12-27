output "webhook_url" {
  description = "להגדרה ב-Meta (WhatsApp → Configuration → Webhook) — אחרי שה-DNS של הדומיין מצביע ל-ALB"
  value       = "https://${var.domain_name}/webhook"
}

output "alb_dns_name" {
  description = "ליצירת רשומת CNAME/ALIAS לדומיין"
  value       = aws_lb.public.dns_name
}

output "ecr_repository_url" {
  value = aws_ecr_repository.bot.repository_url
}

output "secret_names" {
  description = "להכניס את הערכים ידנית: aws secretsmanager put-secret-value --secret-id <name> --secret-string ..."
  value       = [for s in aws_secretsmanager_secret.s : s.name]
}

output "kms_key_arn" {
  value = aws_kms_key.data.arn
}
