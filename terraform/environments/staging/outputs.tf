output "vpc_id" {
  value = module.network.vpc_id
}

output "private_subnet_ids" {
  value = module.network.private_subnet_ids
}

output "ecs_api_security_group_id" {
  value = module.security_groups.ecs_api_security_group_id
}

output "alb_dns_name" {
  value = module.alb.alb_dns_name
}

output "app_url" {
  value = local.app_url
}

output "api_url" {
  value = local.api_url
}

output "admin_url" {
  value = "https://${local.admin_fqdn}"
}

output "media_cdn_url" {
  value = local.media_url
}

output "ecr_api_repository_url" {
  value = module.ecr.api_repository_url
}

output "ecr_web_repository_url" {
  value = module.ecr.web_repository_url
}

output "ecs_cluster_name" {
  value = module.ecs_cluster.cluster_name
}

output "ecs_api_service_name" {
  value = module.ecs_api.service_name
}

output "ecs_web_service_name" {
  value = module.ecs_web.service_name
}

output "rds_endpoint" {
  value = module.rds.db_endpoint
}

output "rds_proxy_endpoint" {
  value = module.rds_proxy.proxy_endpoint
}

output "redis_primary_endpoint" {
  value = module.elasticache.primary_endpoint
}

output "media_bucket" {
  value = module.s3_media.media_bucket_id
}

output "admin_bucket" {
  value = module.admin_static.bucket_id
}

output "admin_sync_command" {
  value = module.admin_static.sync_hint
}

output "api_secret_arn" {
  value = module.secrets.api_secret_arn
}

output "github_deploy_role_arn" {
  value = module.github_oidc.deploy_role_arn
}

output "route53_name_servers" {
  description = "Delegate your domain to these NS records when create_route53_zone=true"
  value       = module.acm_dns.name_servers
}

output "migrate_task_definition_arn" {
  value = aws_ecs_task_definition.migrate.arn
}

output "scale_summary" {
  description = "Capacity envelope for ~5,000 concurrent users"
  value = {
    api_tasks = "${var.api_min_count}-${var.api_max_count} × ${var.api_cpu} CPU / ${var.api_memory} MiB"
    web_tasks = "${var.web_min_count}-${var.web_max_count} × ${var.web_cpu} CPU / ${var.web_memory} MiB"
    rds       = "${var.db_instance_class} Multi-AZ + RDS Proxy"
    redis     = "${var.redis_node_type} × ${var.redis_num_cache_clusters}"
  }
}
