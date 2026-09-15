variable "project_name" { type = string }
variable "environment" { type = string }
variable "media_bucket_id" { type = string }
variable "media_bucket_regional_domain_name" { type = string }
variable "admin_bucket_id" {
  type    = string
  default = ""
}
variable "admin_bucket_regional_domain_name" {
  type    = string
  default = ""
}
variable "alb_domain_name" { type = string }
variable "certificate_arn_us_east_1" { type = string }
variable "media_aliases" {
  type    = list(string)
  default = []
}
variable "web_aliases" {
  type    = list(string)
  default = []
}
variable "admin_aliases" {
  type    = list(string)
  default = []
}
variable "web_origin_domain" {
  description = "Usually the ALB DNS name for Next.js origin"
  type        = string
}
variable "price_class" {
  type    = string
  default = "PriceClass_100"
}
variable "web_acl_arn" {
  type    = string
  default = ""
}

locals {
  name = "${var.project_name}-${var.environment}"
}

resource "aws_cloudfront_origin_access_control" "media" {
  name                              = "${local.name}-media-oac"
  description                       = "OAC for media bucket"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

resource "aws_cloudfront_origin_access_control" "admin" {
  count = length(var.admin_aliases) > 0 ? 1 : 0

  name                              = "${local.name}-admin-oac"
  description                       = "OAC for admin static bucket"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

resource "aws_cloudfront_distribution" "media" {
  enabled             = true
  is_ipv6_enabled     = true
  comment             = "${local.name} media CDN"
  aliases             = var.media_aliases
  price_class         = var.price_class
  default_root_object = ""
  web_acl_id          = var.web_acl_arn != "" ? var.web_acl_arn : null

  origin {
    domain_name              = var.media_bucket_regional_domain_name
    origin_id                = "s3-media"
    origin_access_control_id = aws_cloudfront_origin_access_control.media.id
  }

  default_cache_behavior {
    allowed_methods        = ["GET", "HEAD", "OPTIONS"]
    cached_methods         = ["GET", "HEAD"]
    target_origin_id       = "s3-media"
    viewer_protocol_policy = "redirect-to-https"
    compress               = true

    forwarded_values {
      query_string = true
      cookies { forward = "none" }
    }

    min_ttl     = 0
    default_ttl = 86400
    max_ttl     = 31536000
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    acm_certificate_arn            = length(var.media_aliases) > 0 ? var.certificate_arn_us_east_1 : null
    cloudfront_default_certificate = length(var.media_aliases) == 0
    ssl_support_method             = length(var.media_aliases) > 0 ? "sni-only" : null
    minimum_protocol_version       = "TLSv1.2_2021"
  }

  tags = { Name = "${local.name}-media-cdn" }
}

resource "aws_s3_bucket_policy" "media_oac" {
  bucket = var.media_bucket_id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Sid       = "AllowCloudFrontServicePrincipal"
      Effect    = "Allow"
      Principal = { Service = "cloudfront.amazonaws.com" }
      Action    = "s3:GetObject"
      Resource  = "arn:aws:s3:::${var.media_bucket_id}/*"
      Condition = {
        StringEquals = {
          "AWS:SourceArn" = aws_cloudfront_distribution.media.arn
        }
      }
    }]
  })
}

# Optional: CloudFront in front of ALB for edge caching of the web app
resource "aws_cloudfront_distribution" "web" {
  count = length(var.web_aliases) > 0 ? 1 : 0

  enabled         = true
  is_ipv6_enabled = true
  comment         = "${local.name} web edge"
  aliases         = var.web_aliases
  price_class     = var.price_class
  web_acl_id      = var.web_acl_arn != "" ? var.web_acl_arn : null

  origin {
    domain_name = var.web_origin_domain
    origin_id   = "alb-web"

    custom_origin_config {
      http_port              = 80
      https_port             = 443
      origin_protocol_policy = "https-only"
      origin_ssl_protocols   = ["TLSv1.2"]
    }
  }

  default_cache_behavior {
    allowed_methods        = ["DELETE", "GET", "HEAD", "OPTIONS", "PATCH", "POST", "PUT"]
    cached_methods         = ["GET", "HEAD"]
    target_origin_id       = "alb-web"
    viewer_protocol_policy = "redirect-to-https"
    compress               = true

    forwarded_values {
      query_string = true
      headers      = ["Host", "Authorization", "CloudFront-Forwarded-Proto", "Origin"]
      cookies { forward = "all" }
    }

    min_ttl     = 0
    default_ttl = 0
    max_ttl     = 86400
  }

  restrictions {
    geo_restriction { restriction_type = "none" }
  }

  viewer_certificate {
    acm_certificate_arn      = var.certificate_arn_us_east_1
    ssl_support_method       = "sni-only"
    minimum_protocol_version = "TLSv1.2_2021"
  }

  tags = { Name = "${local.name}-web-cdn" }
}

resource "aws_cloudfront_distribution" "admin" {
  count = length(var.admin_aliases) > 0 ? 1 : 0

  enabled             = true
  is_ipv6_enabled     = true
  comment             = "${local.name} admin static"
  aliases             = var.admin_aliases
  price_class         = var.price_class
  default_root_object = "index.html"
  web_acl_id          = var.web_acl_arn != "" ? var.web_acl_arn : null

  origin {
    domain_name              = var.admin_bucket_regional_domain_name
    origin_id                = "s3-admin"
    origin_access_control_id = aws_cloudfront_origin_access_control.admin[0].id
  }

  default_cache_behavior {
    allowed_methods        = ["GET", "HEAD", "OPTIONS"]
    cached_methods         = ["GET", "HEAD"]
    target_origin_id       = "s3-admin"
    viewer_protocol_policy = "redirect-to-https"
    compress               = true

    forwarded_values {
      query_string = false
      cookies { forward = "none" }
    }
  }

  # SPA deep-link fallback (S3+OAC often surfaces missing keys as 403)
  custom_error_response {
    error_code         = 403
    response_code      = 200
    response_page_path = "/index.html"
  }

  custom_error_response {
    error_code         = 404
    response_code      = 200
    response_page_path = "/index.html"
  }

  restrictions {
    geo_restriction { restriction_type = "none" }
  }

  viewer_certificate {
    acm_certificate_arn      = var.certificate_arn_us_east_1
    ssl_support_method       = "sni-only"
    minimum_protocol_version = "TLSv1.2_2021"
  }

  tags = { Name = "${local.name}-admin-cdn" }
}

resource "aws_s3_bucket_policy" "admin_oac" {
  count  = length(var.admin_aliases) > 0 ? 1 : 0
  bucket = var.admin_bucket_id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Sid       = "AllowCloudFrontServicePrincipalAdmin"
      Effect    = "Allow"
      Principal = { Service = "cloudfront.amazonaws.com" }
      Action    = "s3:GetObject"
      Resource  = "arn:aws:s3:::${var.admin_bucket_id}/*"
      Condition = {
        StringEquals = {
          "AWS:SourceArn" = aws_cloudfront_distribution.admin[0].arn
        }
      }
    }]
  })
}

output "media_distribution_id" { value = aws_cloudfront_distribution.media.id }
output "media_distribution_domain" { value = aws_cloudfront_distribution.media.domain_name }
output "media_distribution_arn" { value = aws_cloudfront_distribution.media.arn }
output "web_distribution_domain" {
  value = try(aws_cloudfront_distribution.web[0].domain_name, null)
}
output "admin_distribution_domain" {
  value = try(aws_cloudfront_distribution.admin[0].domain_name, null)
}
output "admin_distribution_arn" {
  value = try(aws_cloudfront_distribution.admin[0].arn, null)
}
