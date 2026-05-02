variable "aws_region" {
  description = "AWS region to deploy resources"
  type        = string
  default     = "eu-central-1"
}

variable "aws_profile" {
  description = "AWS CLI profile to use for authentication"
  type        = string
  default     = "FB2021_administrator"
}

variable "github_repository" {
  description = "GitHub repository URL (e.g. https://github.com/org/repo)"
  type        = string
}

variable "github_access_token" {
  description = "GitHub personal access token for Amplify to access the repo (stored in SSM as SecureString)"
  type        = string
  sensitive   = true
}

variable "app_url" {
  description = "Public application URL (e.g. https://staging.foodobox.com)"
  type        = string
}

variable "supabase_url" {
  description = "Supabase project URL"
  type        = string
}

variable "supabase_publishable_key" {
  description = "Supabase anon/publishable key"
  type        = string
  sensitive   = true
}

variable "supabase_service_role_key" {
  description = "Supabase service role key (server-only, bypasses RLS)"
  type        = string
  sensitive   = true
}

variable "cron_secret" {
  description = "Secret used to authenticate scheduled cron job requests (e.g. cleanup-anonymous-users)"
  type        = string
  sensitive   = true
}
