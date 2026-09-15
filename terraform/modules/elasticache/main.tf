variable "project_name" { type = string }
variable "environment" { type = string }
variable "subnet_ids" { type = list(string) }
variable "security_group_ids" { type = list(string) }
variable "node_type" { type = string }
variable "num_cache_clusters" {
  type    = number
  default = 2
}
variable "engine_version" {
  type    = string
  default = "7.1"
}
variable "snapshot_retention_limit" {
  description = "Redis snapshot retention days. Free-plan accounts typically allow at most 1."
  type        = number
  default     = 1
}

locals {
  name = "${var.project_name}-${var.environment}"
  # Changing cluster count in-place fails when failover is still on; unique ID forces replace.
  redis_id = substr("${local.name}-redis-${var.num_cache_clusters}n", 0, 40)
}

resource "aws_elasticache_subnet_group" "this" {
  name       = "${local.name}-redis"
  subnet_ids = var.subnet_ids
}

resource "aws_elasticache_parameter_group" "this" {
  name   = "${local.name}-redis7"
  family = "redis7"

  parameter {
    name  = "maxmemory-policy"
    value = "allkeys-lru"
  }
}

resource "aws_elasticache_replication_group" "this" {
  replication_group_id = local.redis_id
  description          = "Workspace Engine Redis (${var.environment})"

  engine               = "redis"
  engine_version       = var.engine_version
  node_type            = var.node_type
  num_cache_clusters   = var.num_cache_clusters
  parameter_group_name = aws_elasticache_parameter_group.this.name
  subnet_group_name    = aws_elasticache_subnet_group.this.name
  security_group_ids   = var.security_group_ids

  port                       = 6379
  automatic_failover_enabled = var.num_cache_clusters > 1
  multi_az_enabled           = var.num_cache_clusters > 1
  at_rest_encryption_enabled = true
  transit_encryption_enabled = true
  apply_immediately          = true

  snapshot_retention_limit = var.snapshot_retention_limit
  snapshot_window          = "01:00-02:00"
  maintenance_window       = "sun:02:00-sun:03:00"

  tags = { Name = "${local.name}-redis" }

  lifecycle {
    create_before_destroy = false
  }
}

output "primary_endpoint" { value = aws_elasticache_replication_group.this.primary_endpoint_address }
output "reader_endpoint" { value = aws_elasticache_replication_group.this.reader_endpoint_address }
output "port" { value = aws_elasticache_replication_group.this.port }
output "redis_url" {
  value     = "rediss://${aws_elasticache_replication_group.this.primary_endpoint_address}:6379"
  sensitive = true
}
output "replication_group_id" { value = aws_elasticache_replication_group.this.id }
