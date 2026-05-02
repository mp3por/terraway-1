resource "aws_ssm_parameter" "github_access_token" {
  name  = "/foodobox-api-web-2/staging/GITHUB_ACCESS_TOKEN"
  type  = "SecureString"
  value = var.github_access_token

  tags = {
    Environment = "staging"
    Project     = "foodobox-api-web-2"
    ManagedBy   = "terraform"
  }
}

resource "aws_ssm_parameter" "app_url" {
  name  = "/foodobox-api-web-2/staging/NEXT_PUBLIC_APP_URL"
  type  = "String"
  value = var.app_url

  tags = {
    Environment = "staging"
    Project     = "foodobox-api-web-2"
    ManagedBy   = "terraform"
  }
}

resource "aws_ssm_parameter" "supabase_url" {
  name  = "/foodobox-api-web-2/staging/NEXT_PUBLIC_SUPABASE_URL"
  type  = "String"
  value = var.supabase_url

  tags = {
    Environment = "staging"
    Project     = "foodobox-api-web-2"
    ManagedBy   = "terraform"
  }
}

resource "aws_ssm_parameter" "supabase_publishable_key" {
  name  = "/foodobox-api-web-2/staging/NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"
  type  = "SecureString"
  value = var.supabase_publishable_key

  tags = {
    Environment = "staging"
    Project     = "foodobox-api-web-2"
    ManagedBy   = "terraform"
  }
}

resource "aws_ssm_parameter" "supabase_service_role_key" {
  name  = "/foodobox-api-web-2/staging/SUPABASE_SERVICE_ROLE_KEY"
  type  = "SecureString"
  value = var.supabase_service_role_key

  tags = {
    Environment = "staging"
    Project     = "foodobox-api-web-2"
    ManagedBy   = "terraform"
  }
}

resource "aws_ssm_parameter" "cron_secret" {
  name  = "/foodobox-api-web-2/staging/CRON_SECRET"
  type  = "SecureString"
  value = var.cron_secret

  tags = {
    Environment = "staging"
    Project     = "foodobox-api-web-2"
    ManagedBy   = "terraform"
  }
}
