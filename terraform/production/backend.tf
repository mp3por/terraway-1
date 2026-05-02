terraform {
  backend "s3" {
    bucket         = "foodobox-terraform-state"
    key            = "foodobox-api-web-2/production/terraform.tfstate"
    region         = "eu-central-1"
    profile        = "FB2021_administrator"
    use_lockfile   = true
    encrypt        = true
  }
}
