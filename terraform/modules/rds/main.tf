variable "project_name" { type = string }
variable "environment" { type = string }
variable "vpc_id" { type = string }
variable "data_subnet_ids" { type = list(string) }
variable "security_group_ids" { type = list(string) }
variable "db_name" { type = string }
variable "db_username" { type = string }
variable "db_instance_class" { type = string }
variable "db_engine_version" { type = string }
variable "allocated_storage" { type = number }
variable "max_allocated_storage" { type = number }
variable "multi_az" { type = bool }
variable "backup_retention_days" { type = number }
variable "deletion_protection" {
  type    = bool
  default = true
}
variable "iops" {
  description = "Optional gp3 IOPS. Leave null for AWS defaults (required on small free-plan volumes)."
  type        = number
  default     = null
}
variable "storage_throughput" {
  description = "Optional gp3 throughput MiB/s. Leave null for AWS defaults."
  type        = number
  default     = null
}
variable "performance_insights_enabled" {
  type    = bool
  default = false
}
variable "max_connections" {
  description = "Postgres max_connections. Keep modest on free-plan micros."
  type        = string
  default     = "100"
}

locals {
  name = "${var.project_name}-${var.environment}"
}

resource "random_password" "master" {
  length           = 32
  special          = true
  override_special = "!#$%&*()-_=+[]{}<>:?"
}

resource "aws_db_subnet_group" "this" {
  name       = "${local.name}-db"
  subnet_ids = var.data_subnet_ids
  tags       = { Name = "${local.name}-db-subnets" }
}

resource "aws_db_parameter_group" "this" {
  name   = "${local.name}-pg16"
  family = "postgres16"

  parameter {
    name         = "max_connections"
    value        = var.max_connections
    apply_method = "pending-reboot"
  }

  parameter {
    name         = "shared_preload_libraries"
    value        = "pg_stat_statements"
    apply_method = "pending-reboot"
  }

  parameter {
    name  = "log_min_duration_statement"
    value = "500"
  }

  tags = { Name = "${local.name}-pg16" }
}

resource "aws_db_instance" "this" {
  identifier     = "${local.name}-postgres"
  engine         = "postgres"
  engine_version = var.db_engine_version
  instance_class = var.db_instance_class

  db_name  = var.db_name
  username = var.db_username
  password = random_password.master.result

  allocated_storage     = var.allocated_storage
  max_allocated_storage = var.max_allocated_storage
  storage_type          = "gp3"
  storage_encrypted     = true
  iops                  = var.iops
  storage_throughput    = var.storage_throughput

  multi_az               = var.multi_az
  db_subnet_group_name   = aws_db_subnet_group.this.name
  vpc_security_group_ids = var.security_group_ids
  parameter_group_name   = aws_db_parameter_group.this.name
  publicly_accessible    = false

  backup_retention_period = var.backup_retention_days
  backup_window           = "02:00-03:00"
  maintenance_window      = "Sun:03:00-Sun:04:00"
  copy_tags_to_snapshot   = true
  deletion_protection     = var.deletion_protection
  skip_final_snapshot     = var.environment != "prod"
  final_snapshot_identifier = var.environment == "prod" ? "${local.name}-final" : null

  performance_insights_enabled          = var.performance_insights_enabled
  performance_insights_retention_period = var.performance_insights_enabled ? 7 : null
  enabled_cloudwatch_logs_exports       = ["postgresql", "upgrade"]
  auto_minor_version_upgrade            = true

  tags = { Name = "${local.name}-postgres" }
}

output "db_instance_id" { value = aws_db_instance.this.id }
output "db_instance_arn" { value = aws_db_instance.this.arn }
output "db_endpoint" { value = aws_db_instance.this.address }
output "db_port" { value = aws_db_instance.this.port }
output "db_name" { value = aws_db_instance.this.db_name }
output "db_username" { value = aws_db_instance.this.username }
output "db_password" {
  value     = random_password.master.result
  sensitive = true
}
output "db_resource_id" { value = aws_db_instance.this.resource_id }
