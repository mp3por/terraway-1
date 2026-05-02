# -----------------------------------------------------------------------------
# IAM Role for Amplify
# -----------------------------------------------------------------------------
data "aws_iam_policy_document" "amplify_trust" {
  statement {
    effect  = "Allow"
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["amplify.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "amplify" {
  name               = "foodobox-api-web-2-production-amplify-role"
  assume_role_policy = data.aws_iam_policy_document.amplify_trust.json

  tags = {
    Environment = "production"
    Project     = "foodobox-api-web-2"
    ManagedBy   = "terraform"
  }
}

resource "aws_iam_role_policy_attachment" "amplify_admin" {
  role       = aws_iam_role.amplify.name
  policy_arn = "arn:aws:iam::aws:policy/AdministratorAccess-Amplify"
}

# -----------------------------------------------------------------------------
# Scoped SSM read policy for Amplify build
# -----------------------------------------------------------------------------
data "aws_iam_policy_document" "amplify_ssm_read" {
  statement {
    effect = "Allow"
    actions = [
      "ssm:GetParameter",
      "ssm:GetParameters",
    ]
    resources = [
      "arn:aws:ssm:${var.aws_region}:*:parameter/foodobox-api-web-2/production/*",
    ]
  }
}

resource "aws_iam_role_policy" "amplify_ssm_read" {
  name   = "foodobox-api-web-2-production-amplify-ssm-read"
  role   = aws_iam_role.amplify.id
  policy = data.aws_iam_policy_document.amplify_ssm_read.json
}

# -----------------------------------------------------------------------------
# Amplify App
# -----------------------------------------------------------------------------
resource "aws_amplify_app" "this" {
  name       = "foodobox-api-web-2-production"
  repository = var.github_repository
  platform   = "WEB_COMPUTE"

  access_token         = aws_ssm_parameter.github_access_token.value
  iam_service_role_arn = aws_iam_role.amplify.arn

  enable_branch_auto_build = false

  environment_variables = {
    ENV_NAME = "production"
  }

  build_spec = file("${path.module}/../../amplify.yml")

  tags = {
    Environment = "production"
    Project     = "foodobox-api-web-2"
    ManagedBy   = "terraform"
  }
}

# -----------------------------------------------------------------------------
# Amplify Branch
# -----------------------------------------------------------------------------
resource "aws_amplify_branch" "main" {
  app_id      = aws_amplify_app.this.id
  branch_name = "main"

  framework = "Next.js - SSR"
  stage     = "PRODUCTION"

  enable_auto_build = false

  tags = {
    Environment = "production"
    Project     = "foodobox-api-web-2"
    ManagedBy   = "terraform"
  }
}
