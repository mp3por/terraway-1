# -----------------------------------------------------------------------------
# Data: current AWS account ID (used to scope the policy ARN)
# -----------------------------------------------------------------------------
data "aws_caller_identity" "current" {}

# -----------------------------------------------------------------------------
# IAM User for GitHub Actions CI/CD
# -----------------------------------------------------------------------------
resource "aws_iam_user" "github_actions" {
  name = "foodobox-api-web-2-github-actions"

  tags = {
    Project   = "foodobox-api-web-2"
    Purpose   = "github-actions-ci-cd"
    ManagedBy = "terraform"
  }
}

# -----------------------------------------------------------------------------
# IAM Policy: allow triggering Amplify deployments
# -----------------------------------------------------------------------------
resource "aws_iam_policy" "amplify_deploy" {
  name        = "foodobox-api-web-2-amplify-deploy"
  description = "Allow GitHub Actions to trigger Amplify deployments for foodobox-api-web-2 apps"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "AllowAmplifyStartJob"
        Effect = "Allow"
        Action = [
          "amplify:StartJob",
          "amplify:GetJob",
          "amplify:ListJobs",
        ]
        Resource = "arn:aws:amplify:${var.aws_region}:${data.aws_caller_identity.current.account_id}:apps/*/branches/*/jobs/*"
      }
    ]
  })

  tags = {
    Project   = "foodobox-api-web-2"
    ManagedBy = "terraform"
  }
}

# -----------------------------------------------------------------------------
# Attach policy to user
# -----------------------------------------------------------------------------
resource "aws_iam_user_policy_attachment" "github_actions_amplify" {
  user       = aws_iam_user.github_actions.name
  policy_arn = aws_iam_policy.amplify_deploy.arn
}

# -----------------------------------------------------------------------------
# Access key for GitHub Actions secrets
# -----------------------------------------------------------------------------
resource "aws_iam_access_key" "github_actions" {
  user = aws_iam_user.github_actions.name
}
