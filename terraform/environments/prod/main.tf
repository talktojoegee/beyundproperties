locals {
  name       = "${var.project_name}-${var.environment}"
  app_fqdn   = "${var.app_subdomain}.${var.root_domain}"
  api_fqdn   = "${var.api_subdomain}.${var.root_domain}"
  admin_fqdn = "${var.admin_subdomain}.${var.root_domain}"
  media_fqdn = "cdn.${var.root_domain}"

  # Public marketing/app site lives on the apex; app.* remains as an alias.
  app_url   = "https://${var.root_domain}"
  api_url   = "https://${local.api_fqdn}"
  media_url = "https://${local.media_fqdn}"
}

# ---------------------------------------------------------------------------
# Network & perimeter
# ---------------------------------------------------------------------------

module "network" {
  source = "../../modules/network"

  project_name         = var.project_name
  environment          = var.environment
  vpc_cidr             = var.vpc_cidr
  az_count             = var.az_count
  nat_gateway_strategy = var.nat_gateway_strategy
}

module "security_groups" {
  source = "../../modules/security_groups"

  project_name = var.project_name
  environment  = var.environment
  vpc_id       = module.network.vpc_id
  vpc_cidr     = module.network.vpc_cidr
}

module "acm_dns" {
  source = "../../modules/acm_dns"

  providers = {
    aws.us_east_1 = aws.us_east_1
  }

  project_name     = var.project_name
  environment      = var.environment
  root_domain      = var.root_domain
  create_zone      = var.create_route53_zone
  existing_zone_id = var.existing_zone_id
  wildcard_tenants = true
  certificate_sans = [
    local.app_fqdn,
    local.api_fqdn,
    local.admin_fqdn,
    local.media_fqdn,
  ]
}

module "waf" {
  source = "../../modules/waf"

  providers = {
    aws.us_east_1 = aws.us_east_1
  }

  project_name         = var.project_name
  environment          = var.environment
  enable               = var.enable_waf
  rate_limit_requests  = 3000
}

# ---------------------------------------------------------------------------
# Data plane
# ---------------------------------------------------------------------------

module "rds" {
  source = "../../modules/rds"

  project_name           = var.project_name
  environment            = var.environment
  vpc_id                 = module.network.vpc_id
  data_subnet_ids        = module.network.data_subnet_ids
  security_group_ids     = [module.security_groups.rds_security_group_id]
  db_name                = var.db_name
  db_username            = var.db_username
  db_instance_class      = var.db_instance_class
  db_engine_version      = var.db_engine_version
  allocated_storage      = var.db_allocated_storage
  max_allocated_storage  = var.db_max_allocated_storage
  multi_az               = var.db_multi_az
  backup_retention_days  = var.db_backup_retention_days
  deletion_protection    = true
}

module "elasticache" {
  source = "../../modules/elasticache"

  project_name         = var.project_name
  environment          = var.environment
  subnet_ids           = module.network.data_subnet_ids
  security_group_ids   = [module.security_groups.redis_security_group_id]
  node_type            = var.redis_node_type
  num_cache_clusters   = var.redis_num_cache_clusters
}

module "s3_media" {
  source = "../../modules/s3_media"

  project_name         = var.project_name
  environment          = var.environment
  cors_allowed_origins = [
    local.app_url,
    "https://${local.app_fqdn}",
    "https://*.${var.root_domain}",
  ]
}

module "admin_static" {
  source = "../../modules/admin_static"

  project_name = var.project_name
  environment  = var.environment
}

# DB secret must exist before RDS Proxy
resource "aws_secretsmanager_secret" "db_master" {
  name                    = "${local.name}/db/master"
  recovery_window_in_days = 30
}

resource "aws_secretsmanager_secret_version" "db_master" {
  secret_id = aws_secretsmanager_secret.db_master.id
  secret_string = jsonencode({
    username = module.rds.db_username
    password = module.rds.db_password
    engine   = "postgres"
    host     = module.rds.db_endpoint
    port     = module.rds.db_port
    dbname   = module.rds.db_name
  })
}

module "rds_proxy" {
  count  = var.enable_rds_proxy ? 1 : 0
  source = "../../modules/rds_proxy"

  project_name           = var.project_name
  environment            = var.environment
  vpc_id                 = module.network.vpc_id
  subnet_ids             = module.network.data_subnet_ids
  security_group_ids     = [module.security_groups.rds_proxy_security_group_id]
  db_instance_identifier = module.rds.db_instance_id
  db_username            = module.rds.db_username
  db_password            = module.rds.db_password
  secret_arn             = aws_secretsmanager_secret.db_master.arn
}

module "secrets" {
  source = "../../modules/secrets"

  project_name      = var.project_name
  environment       = var.environment
  db_username       = module.rds.db_username
  db_password       = module.rds.db_password
  db_name           = module.rds.db_name
  db_proxy_endpoint = (
    var.enable_rds_proxy
    ? module.rds_proxy[0].proxy_endpoint
    : module.rds.db_endpoint
  )
  redis_url              = module.elasticache.redis_url
  app_url                = local.app_url
  api_url                = local.api_url
  root_domain            = var.root_domain
  aws_region             = var.aws_region
  media_bucket           = module.s3_media.media_bucket_id
  private_bucket         = module.s3_media.private_bucket_id
  media_public_base_url  = local.media_url
  email_provider         = "resend"
  resend_from_email      = "noreply@${var.root_domain}"
  resend_from_name       = "MyWorkspace"
  additional_api_secrets = var.additional_api_secrets
}

# ---------------------------------------------------------------------------
# Edge / compute
# ---------------------------------------------------------------------------

module "ecr" {
  source = "../../modules/ecr"

  project_name = var.project_name
  environment  = var.environment
}

module "alb" {
  source = "../../modules/alb"

  project_name               = var.project_name
  environment                = var.environment
  vpc_id                     = module.network.vpc_id
  public_subnet_ids          = module.network.public_subnet_ids
  alb_security_group_id      = module.security_groups.alb_security_group_id
  certificate_arn            = module.acm_dns.regional_certificate_arn
  app_hostnames              = [local.app_fqdn, var.root_domain]
  api_hostnames              = [local.api_fqdn]
  tenant_wildcard_hostname   = "*.${var.root_domain}"
  enable_deletion_protection = true
}

module "cloudfront" {
  source = "../../modules/cloudfront"

  project_name                       = var.project_name
  environment                        = var.environment
  media_bucket_id                    = module.s3_media.media_bucket_id
  media_bucket_regional_domain_name  = module.s3_media.media_bucket_regional_domain_name
  admin_bucket_id                    = module.admin_static.bucket_id
  admin_bucket_regional_domain_name  = module.admin_static.bucket_regional_domain_name
  alb_domain_name                    = module.alb.alb_dns_name
  web_origin_domain                  = module.alb.alb_dns_name
  certificate_arn_us_east_1          = module.acm_dns.cloudfront_certificate_arn
  media_aliases                      = [local.media_fqdn]
  web_aliases                        = [var.root_domain, local.app_fqdn]
  admin_aliases                      = [local.admin_fqdn]
  web_acl_arn                        = module.waf.web_acl_arn
}

# DNS aliases (after ALB + CloudFront exist)
resource "aws_route53_record" "api" {
  zone_id = module.acm_dns.zone_id
  name    = local.api_fqdn
  type    = "A"
  alias {
    name                   = module.alb.alb_dns_name
    zone_id                = module.alb.alb_zone_id
    evaluate_target_health = true
  }
}

# Apex → CloudFront (https://myworkspace.ng)
resource "aws_route53_record" "apex" {
  zone_id = module.acm_dns.zone_id
  name    = var.root_domain
  type    = "A"
  alias {
    name                   = module.cloudfront.web_distribution_domain
    zone_id                = "Z2FDTNDATAQYW2"
    evaluate_target_health = false
  }
}

resource "aws_route53_record" "apex_ipv6" {
  zone_id = module.acm_dns.zone_id
  name    = var.root_domain
  type    = "AAAA"
  alias {
    name                   = module.cloudfront.web_distribution_domain
    zone_id                = "Z2FDTNDATAQYW2"
    evaluate_target_health = false
  }
}

resource "aws_route53_record" "app" {
  zone_id = module.acm_dns.zone_id
  name    = local.app_fqdn
  type    = "A"
  alias {
    name                   = module.cloudfront.web_distribution_domain
    zone_id                = "Z2FDTNDATAQYW2"
    evaluate_target_health = false
  }
}

resource "aws_route53_record" "media" {
  zone_id = module.acm_dns.zone_id
  name    = local.media_fqdn
  type    = "A"
  alias {
    name                   = module.cloudfront.media_distribution_domain
    zone_id                = "Z2FDTNDATAQYW2"
    evaluate_target_health = false
  }
}

resource "aws_route53_record" "admin" {
  zone_id = module.acm_dns.zone_id
  name    = local.admin_fqdn
  type    = "A"
  alias {
    name                   = module.cloudfront.admin_distribution_domain
    zone_id                = "Z2FDTNDATAQYW2"
    evaluate_target_health = false
  }
}

resource "aws_route53_record" "wildcard" {
  zone_id = module.acm_dns.zone_id
  name    = "*.${var.root_domain}"
  type    = "A"
  alias {
    name                   = module.alb.alb_dns_name
    zone_id                = module.alb.alb_zone_id
    evaluate_target_health = true
  }
}

module "ecs_cluster" {
  source = "../../modules/ecs_cluster"

  project_name              = var.project_name
  environment               = var.environment
  enable_container_insights = true
}

# IAM for ECS tasks
data "aws_iam_policy_document" "ecs_assume" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["ecs-tasks.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "ecs_execution" {
  name               = "${local.name}-ecs-execution"
  assume_role_policy = data.aws_iam_policy_document.ecs_assume.json
}

resource "aws_iam_role_policy_attachment" "ecs_execution" {
  role       = aws_iam_role.ecs_execution.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

resource "aws_iam_role_policy" "ecs_execution_secrets" {
  name = "${local.name}-ecs-execution-secrets"
  role = aws_iam_role.ecs_execution.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = ["secretsmanager:GetSecretValue"]
      Resource = [module.secrets.api_secret_arn, aws_secretsmanager_secret.db_master.arn]
    }]
  })
}

resource "aws_iam_role" "ecs_task_api" {
  name               = "${local.name}-ecs-task-api"
  assume_role_policy = data.aws_iam_policy_document.ecs_assume.json
}

resource "aws_iam_role_policy" "ecs_task_api" {
  name = "${local.name}-ecs-task-api"
  role = aws_iam_role.ecs_task_api.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "s3:GetObject",
          "s3:PutObject",
          "s3:DeleteObject",
          "s3:ListBucket",
          "s3:AbortMultipartUpload",
          "s3:ListBucketMultipartUploads"
        ]
        Resource = [
          module.s3_media.media_bucket_arn,
          "${module.s3_media.media_bucket_arn}/*",
          module.s3_media.private_bucket_arn,
          "${module.s3_media.private_bucket_arn}/*"
        ]
      },
      {
        Effect = "Allow"
        Action = [
          "ssmmessages:CreateControlChannel",
          "ssmmessages:CreateDataChannel",
          "ssmmessages:OpenControlChannel",
          "ssmmessages:OpenDataChannel"
        ]
        Resource = "*"
      }
    ]
  })
}

resource "aws_iam_role" "ecs_task_web" {
  name               = "${local.name}-ecs-task-web"
  assume_role_policy = data.aws_iam_policy_document.ecs_assume.json
}

locals {
  # Inject individual JSON keys from the API runtime secret into the container
  api_secret_keys = module.secrets.api_secret_json_keys
}

module "ecs_api" {
  source = "../../modules/ecs_service"

  project_name             = var.project_name
  environment              = var.environment
  service_name             = "api"
  cluster_id               = module.ecs_cluster.cluster_id
  cluster_name             = module.ecs_cluster.cluster_name
  private_subnet_ids       = module.network.private_subnet_ids
  security_group_ids       = [module.security_groups.ecs_api_security_group_id]
  target_group_arn         = module.alb.api_target_group_arn
  container_image          = "${module.ecr.api_repository_url}:${var.api_image_tag}"
  container_port           = 3000
  cpu                      = var.api_cpu
  memory                   = var.api_memory
  desired_count            = var.api_desired_count
  min_count                = var.api_min_count
  max_count                = var.api_max_count
  log_group_name           = module.ecs_cluster.log_group_name
  aws_region               = var.aws_region
  execution_role_arn       = aws_iam_role.ecs_execution.arn
  task_role_arn            = aws_iam_role.ecs_task_api.arn
  health_check_path        = "/api/v1/health"
  enable_execute_command   = var.enable_execute_command
  alb_arn_suffix             = module.alb.alb_arn_suffix
  target_group_arn_suffix    = module.alb.api_target_group_arn_suffix
  scale_target_request_count = 700
  secrets                    = local.api_secret_keys
  environment_variables = {
    NODE_ENV       = "production"
    PORT           = "3000"
    RUN_MIGRATIONS = "false"
  }

  depends_on = [module.alb]
}

module "ecs_web" {
  source = "../../modules/ecs_service"

  project_name               = var.project_name
  environment                = var.environment
  service_name               = "web"
  cluster_id                 = module.ecs_cluster.cluster_id
  cluster_name               = module.ecs_cluster.cluster_name
  private_subnet_ids         = module.network.private_subnet_ids
  security_group_ids         = [module.security_groups.ecs_web_security_group_id]
  target_group_arn           = module.alb.web_target_group_arn
  container_image            = "${module.ecr.web_repository_url}:${var.web_image_tag}"
  container_port             = 4200
  cpu                        = var.web_cpu
  memory                     = var.web_memory
  desired_count              = var.web_desired_count
  min_count                  = var.web_min_count
  max_count                  = var.web_max_count
  log_group_name             = module.ecs_cluster.log_group_name
  aws_region                 = var.aws_region
  execution_role_arn         = aws_iam_role.ecs_execution.arn
  task_role_arn              = aws_iam_role.ecs_task_web.arn
  health_check_path          = "/"
  enable_execute_command     = var.enable_execute_command
  use_fargate_spot_weight    = 2
  alb_arn_suffix             = module.alb.alb_arn_suffix
  target_group_arn_suffix    = module.alb.web_target_group_arn_suffix
  scale_target_request_count = 1000
  environment_variables = {
    NODE_ENV = "production"
    PORT     = "4200"
    HOSTNAME = "0.0.0.0"
  }

  depends_on = [module.alb]
}

# One-shot migration task definition (run via scripts/run-migrations.sh or CI)
resource "aws_ecs_task_definition" "migrate" {
  family                   = "${local.name}-migrate"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = 512
  memory                   = 1024
  execution_role_arn       = aws_iam_role.ecs_execution.arn
  task_role_arn            = aws_iam_role.ecs_task_api.arn

  container_definitions = jsonencode([{
    name      = "migrate"
    image     = "${module.ecr.api_repository_url}:${var.api_image_tag}"
    essential = true
    environment = [
      { name = "RUN_MIGRATIONS", value = "true" },
      { name = "NODE_ENV", value = "production" },
      { name = "PORT", value = "3000" }
    ]
    secrets = [
      for k, v in local.api_secret_keys : { name = k, valueFrom = v }
      if !contains(["NODE_ENV", "PORT", "RUN_MIGRATIONS"], k)
    ]
    logConfiguration = {
      logDriver = "awslogs"
      options = {
        awslogs-group         = module.ecs_cluster.log_group_name
        awslogs-region        = var.aws_region
        awslogs-stream-prefix = "migrate"
      }
    }
  }])
}

module "github_oidc" {
  source = "../../modules/github_oidc"

  project_name          = var.project_name
  environment           = var.environment
  github_org            = var.github_org
  github_repo           = var.github_repo
  ecr_api_arn           = module.ecr.api_repository_arn
  ecr_web_arn           = module.ecr.web_repository_arn
  ecs_cluster_arn       = module.ecs_cluster.cluster_arn
  ecs_api_service_name  = module.ecs_api.service_name
  ecs_web_service_name  = module.ecs_web.service_name
  admin_bucket_arn      = module.admin_static.bucket_arn
}

# Optional SNS email for alarms
resource "aws_sns_topic" "alarms" {
  count = var.alarm_email != "" ? 1 : 0
  name  = "${local.name}-alarms"
}

resource "aws_sns_topic_subscription" "alarms_email" {
  count     = var.alarm_email != "" ? 1 : 0
  topic_arn = aws_sns_topic.alarms[0].arn
  protocol  = "email"
  endpoint  = var.alarm_email
}

resource "aws_cloudwatch_metric_alarm" "api_cpu_high" {
  count               = var.alarm_email != "" ? 1 : 0
  alarm_name          = "${local.name}-api-cpu-high"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 3
  metric_name         = "CPUUtilization"
  namespace           = "AWS/ECS"
  period              = 60
  statistic           = "Average"
  threshold           = 85
  alarm_description   = "API ECS CPU > 85% for 3 minutes"
  alarm_actions       = [aws_sns_topic.alarms[0].arn]
  dimensions = {
    ClusterName = module.ecs_cluster.cluster_name
    ServiceName = module.ecs_api.service_name
  }
}

resource "aws_cloudwatch_metric_alarm" "rds_cpu_high" {
  count               = var.alarm_email != "" ? 1 : 0
  alarm_name          = "${local.name}-rds-cpu-high"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 5
  metric_name         = "CPUUtilization"
  namespace           = "AWS/RDS"
  period              = 60
  statistic           = "Average"
  threshold           = 80
  alarm_actions       = [aws_sns_topic.alarms[0].arn]
  dimensions = {
    DBInstanceIdentifier = module.rds.db_instance_id
  }
}
