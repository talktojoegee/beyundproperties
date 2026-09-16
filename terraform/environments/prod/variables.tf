variable "aws_region" {
  description = "Primary AWS region for regional resources (ECS, RDS, ALB, etc.)"
  type        = string
  default     = "eu-west-1"
}

variable "project_name" {
  description = "Short project slug used in resource names"
  type        = string
  default     = "workspace-engine"
}

variable "environment" {
  description = "Environment name"
  type        = string
  default     = "prod"
}

variable "root_domain" {
  description = "Apex domain (e.g. saasproperties.com). Used for app/api/admin hostnames and wildcard tenants."
  type        = string
}

variable "create_route53_zone" {
  description = "If true, create a public hosted zone for root_domain. If false, use existing_zone_id."
  type        = bool
  default     = false
}

variable "existing_zone_id" {
  description = "Existing Route53 hosted zone ID when create_route53_zone is false"
  type        = string
  default     = ""
}

variable "app_subdomain" {
  description = "Public web hostname prefix (app.example.com)"
  type        = string
  default     = "app"
}

variable "api_subdomain" {
  description = "Public API hostname prefix (api.example.com)"
  type        = string
  default     = "api"
}

variable "admin_subdomain" {
  description = "Control Centre static hostname (admin.example.com)"
  type        = string
  default     = "admin"
}

variable "vpc_cidr" {
  type    = string
  default = "10.40.0.0/16"
}

variable "az_count" {
  description = "Number of AZs (min 2 for HA; 3 recommended for 5k+ concurrent)"
  type        = number
  default     = 3
}

variable "nat_gateway_strategy" {
  description = "single (cheaper; one shared NAT) or one_per_az (HA egress)"
  type        = string
  default     = "single"

  validation {
    condition     = contains(["single", "one_per_az"], var.nat_gateway_strategy)
    error_message = "nat_gateway_strategy must be single or one_per_az"
  }
}

# ---- ECS sizing (tuned for 5,000+ concurrent users) ----

variable "api_cpu" {
  type    = number
  default = 1024
}

variable "api_memory" {
  type    = number
  default = 2048
}

variable "api_desired_count" {
  description = "Steady-state API tasks. 8×1 vCPU is a solid floor for multi-tenant SaaS at ~5k concurrent."
  type        = number
  default     = 8
}

variable "api_min_count" {
  type    = number
  default = 6
}

variable "api_max_count" {
  description = "Burst capacity for traffic spikes / marketing campaigns"
  type        = number
  default     = 40
}

variable "web_cpu" {
  type    = number
  default = 512
}

variable "web_memory" {
  type    = number
  default = 1024
}

variable "web_desired_count" {
  type    = number
  default = 6
}

variable "web_min_count" {
  type    = number
  default = 4
}

variable "web_max_count" {
  type    = number
  default = 30
}

variable "api_image_tag" {
  type    = string
  default = "latest"
}

variable "web_image_tag" {
  type    = string
  default = "latest"
}

variable "enable_execute_command" {
  description = "ECS Exec into tasks (disable in locked-down prod if preferred)"
  type        = bool
  default     = true
}

# ---- Data plane ----

variable "db_instance_class" {
  description = "RDS instance class. r6g.xlarge (~4 vCPU / 32 GB) suits 5k concurrent with RDS Proxy."
  type        = string
  default     = "db.r6g.xlarge"
}

variable "db_engine_version" {
  type    = string
  default = "16.15"
}

variable "db_name" {
  type    = string
  default = "workspace_engine"
}

variable "db_username" {
  type    = string
  default = "we_admin"
}

variable "db_allocated_storage" {
  type    = number
  default = 200
}

variable "db_max_allocated_storage" {
  type    = number
  default = 1000
}

variable "db_multi_az" {
  type    = bool
  default = true
}

variable "db_backup_retention_days" {
  type    = number
  default = 14
}

variable "redis_node_type" {
  type    = string
  default = "cache.r6g.large"
}

variable "redis_num_cache_clusters" {
  description = "Primary + replicas (Multi-AZ replication group)"
  type        = number
  default     = 2
}

variable "enable_waf" {
  type    = bool
  default = true
}

variable "enable_rds_proxy" {
  description = "RDS Proxy (not available on AWS free-plan accounts). When false, API uses the RDS endpoint directly."
  type        = bool
  default     = false
}

variable "github_org" {
  description = "GitHub org/user for OIDC deploy role (optional)"
  type        = string
  default     = ""
}

variable "github_repo" {
  description = "GitHub repository name for OIDC deploy role (optional)"
  type        = string
  default     = "workspace-engine"
}

variable "alarm_email" {
  description = "Email for CloudWatch alarm SNS topic (optional)"
  type        = string
  default     = ""
}

variable "additional_api_secrets" {
  description = "Extra secret key/value pairs merged into the API Secrets Manager secret (e.g. Stripe, Paystack)."
  type        = map(string)
  default     = {}
  sensitive   = true
}
