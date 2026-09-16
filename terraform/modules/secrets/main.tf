variable "project_name" { type = string }
variable "environment" { type = string }
variable "db_username" { type = string }
variable "db_password" {
  type      = string
  sensitive = true
}
variable "db_name" { type = string }
variable "db_proxy_endpoint" { type = string }
variable "redis_url" {
  type      = string
  sensitive = true
}
variable "app_url" { type = string }
variable "api_url" { type = string }
variable "root_domain" { type = string }
variable "aws_region" { type = string }
variable "media_bucket" { type = string }
variable "private_bucket" { type = string }
variable "media_public_base_url" { type = string }
variable "email_provider" {
  type        = string
  default     = "resend"
  description = "Transactional email provider: resend | mailtrap | log"
}
variable "resend_from_email" {
  type    = string
  default = ""
}
variable "resend_from_name" {
  type    = string
  default = "MyWorkspace"
}
variable "additional_api_secrets" {
  type      = map(string)
  default   = {}
  sensitive = true
}

locals {
  name = "${var.project_name}-${var.environment}"

  database_url = format(
    "postgresql://%s:%s@%s:5432/%s?sslmode=require",
    var.db_username,
    urlencode(var.db_password),
    var.db_proxy_endpoint,
    var.db_name,
  )

  email_secrets = merge(
    {
      EMAIL_PROVIDER   = var.email_provider
      RESEND_FROM_NAME = var.resend_from_name
    },
    var.resend_from_email != "" ? { RESEND_FROM_EMAIL = var.resend_from_email } : {},
  )

  api_secret_payload = merge(
    {
      DATABASE_URL                   = local.database_url
      REDIS_URL                      = var.redis_url
      JWT_ACCESS_SECRET              = random_password.jwt_access.result
      JWT_REFRESH_SECRET             = random_password.jwt_refresh.result
      JWT_ACCESS_EXPIRES_IN          = "15m"
      JWT_REFRESH_EXPIRES_IN         = "7d"
      JWT_REMEMBER_ME_EXPIRES_IN     = "30d"
      APP_URL                        = var.app_url
      API_URL                        = var.api_url
      ROOT_DOMAIN                    = var.root_domain
      AWS_REGION                     = var.aws_region
      AWS_S3_BUCKET                  = var.media_bucket
      # Boolean flag for ObjectStorageService (not the private bucket name)
      AWS_S3_PRIVATE_BUCKET          = "true"
      AWS_S3_PUBLIC_BASE_URL         = var.media_public_base_url
      AWS_S3_PRESIGN_EXPIRES_SECONDS = "900"
      # NODE_ENV / PORT / RUN_MIGRATIONS stay as plain ECS env vars only —
      # ECS rejects secret names that collide with environment names.
    },
    local.email_secrets,
    var.additional_api_secrets,
  )
}

resource "random_password" "jwt_access" {
  length  = 48
  special = false
}

resource "random_password" "jwt_refresh" {
  length  = 48
  special = false
}

resource "aws_secretsmanager_secret" "api" {
  name                    = "${local.name}/api/runtime"
  recovery_window_in_days = var.environment == "prod" ? 30 : 0
}

resource "aws_secretsmanager_secret_version" "api" {
  secret_id     = aws_secretsmanager_secret.api.id
  secret_string = jsonencode(local.api_secret_payload)

  # Runtime secret is also patched out-of-band (Paystack, AI keys, etc.).
  # Ignoring secret_string prevents terraform apply from wiping those keys.
  # Seed/bootstrap still creates the initial version from this payload.
  # Use terraform/scripts/merge-api-secrets.sh to add/update keys safely.
  lifecycle {
    ignore_changes = [secret_string]
  }
}

output "api_secret_arn" { value = aws_secretsmanager_secret.api.arn }
output "database_url" {
  value     = local.database_url
  sensitive = true
}

output "api_secret_json_keys" {
  value = {
    for key in keys(local.api_secret_payload) :
    key => "${aws_secretsmanager_secret.api.arn}:${key}::"
  }
}
