output "github_actions_user_name" {
  description = "IAM user name for GitHub Actions"
  value       = aws_iam_user.github_actions.name
}

output "github_actions_user_arn" {
  description = "IAM user ARN for GitHub Actions"
  value       = aws_iam_user.github_actions.arn
}

output "github_actions_access_key_id" {
  description = "Access key ID for GitHub Actions — set as AWS_ACCESS_KEY_ID repo secret"
  value       = aws_iam_access_key.github_actions.id
}

output "github_actions_secret_access_key" {
  description = "Secret access key for GitHub Actions — set as AWS_SECRET_ACCESS_KEY repo secret"
  value       = aws_iam_access_key.github_actions.secret
  sensitive   = true
}
