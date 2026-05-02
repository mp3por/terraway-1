output "amplify_app_id" {
  description = "Amplify app ID"
  value       = aws_amplify_app.this.id
}

output "amplify_app_arn" {
  description = "Amplify app ARN"
  value       = aws_amplify_app.this.arn
}

output "amplify_default_domain" {
  description = "Amplify default domain"
  value       = aws_amplify_app.this.default_domain
}

output "amplify_branch_name" {
  description = "Connected branch name"
  value       = aws_amplify_branch.main.branch_name
}

output "iam_role_arn" {
  description = "IAM role ARN used by Amplify"
  value       = aws_iam_role.amplify.arn
}

output "ssm_github_token_name" {
  description = "SSM parameter name for GitHub access token"
  value       = aws_ssm_parameter.github_access_token.name
}
