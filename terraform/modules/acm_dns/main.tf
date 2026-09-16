variable "project_name" { type = string }
variable "environment" { type = string }
variable "root_domain" { type = string }
variable "create_zone" { type = bool }
variable "existing_zone_id" {
  type    = string
  default = ""
}
variable "certificate_sans" {
  type = list(string)
}
variable "wildcard_tenants" {
  type    = bool
  default = true
}

locals {
  name    = "${var.project_name}-${var.environment}"
  zone_id = var.create_zone ? aws_route53_zone.this[0].zone_id : var.existing_zone_id
  sans = compact(concat(
    var.certificate_sans,
    var.wildcard_tenants ? ["*.${var.root_domain}"] : [],
  ))
}

resource "aws_route53_zone" "this" {
  count = var.create_zone ? 1 : 0
  name  = var.root_domain
  tags  = { Name = "${local.name}-zone" }
}

resource "aws_acm_certificate" "regional" {
  domain_name               = var.root_domain
  subject_alternative_names = local.sans
  validation_method         = "DNS"

  lifecycle { create_before_destroy = true }
  tags = { Name = "${local.name}-regional-cert" }
}

resource "aws_acm_certificate" "cloudfront" {
  provider = aws.us_east_1

  domain_name               = var.root_domain
  subject_alternative_names = local.sans
  validation_method         = "DNS"

  lifecycle { create_before_destroy = true }
  tags = { Name = "${local.name}-cloudfront-cert" }
}

resource "aws_route53_record" "cert_validation" {
  for_each = {
    for dvo in aws_acm_certificate.regional.domain_validation_options : dvo.domain_name => {
      name  = dvo.resource_record_name
      type  = dvo.resource_record_type
      value = dvo.resource_record_value
    }
  }

  zone_id         = local.zone_id
  name            = each.value.name
  type            = each.value.type
  ttl             = 60
  records         = [each.value.value]
  allow_overwrite = true
}

resource "aws_acm_certificate_validation" "regional" {
  certificate_arn         = aws_acm_certificate.regional.arn
  validation_record_fqdns = [for r in aws_route53_record.cert_validation : r.fqdn]
}

resource "aws_acm_certificate_validation" "cloudfront" {
  provider = aws.us_east_1

  certificate_arn         = aws_acm_certificate.cloudfront.arn
  validation_record_fqdns = [for r in aws_route53_record.cert_validation : r.fqdn]
}

output "zone_id" { value = local.zone_id }
output "regional_certificate_arn" { value = aws_acm_certificate_validation.regional.certificate_arn }
output "cloudfront_certificate_arn" { value = aws_acm_certificate_validation.cloudfront.certificate_arn }
output "name_servers" {
  value = var.create_zone ? aws_route53_zone.this[0].name_servers : []
}
