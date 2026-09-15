variable "project_name" { type = string }
variable "environment" { type = string }

locals {
  name = "${var.project_name}-${var.environment}"
}

resource "aws_s3_bucket" "admin" {
  bucket = "${local.name}-admin-${data.aws_caller_identity.current.account_id}"
  tags   = { Name = "${local.name}-admin" }
}

data "aws_caller_identity" "current" {}

resource "aws_s3_bucket_public_access_block" "admin" {
  bucket                  = aws_s3_bucket.admin.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_versioning" "admin" {
  bucket = aws_s3_bucket.admin.id
  versioning_configuration { status = "Enabled" }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "admin" {
  bucket = aws_s3_bucket.admin.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_website_configuration" "admin" {
  bucket = aws_s3_bucket.admin.id
  index_document { suffix = "index.html" }
  error_document { key = "index.html" }
}

output "bucket_id" { value = aws_s3_bucket.admin.id }
output "bucket_arn" { value = aws_s3_bucket.admin.arn }
output "bucket_regional_domain_name" { value = aws_s3_bucket.admin.bucket_regional_domain_name }

output "sync_hint" {
  value = "Use terraform/scripts/deploy-admin.sh prod  # builds Frontend/VueJs/workspace-console → s3://${aws_s3_bucket.admin.id}/"
}
