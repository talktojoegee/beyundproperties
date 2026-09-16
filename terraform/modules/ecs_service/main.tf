variable "project_name" { type = string }
variable "environment" { type = string }
variable "service_name" { type = string }
variable "cluster_id" { type = string }
variable "cluster_name" { type = string }
variable "private_subnet_ids" { type = list(string) }
variable "security_group_ids" { type = list(string) }
variable "target_group_arn" { type = string }
variable "container_image" { type = string }
variable "container_port" { type = number }
variable "cpu" { type = number }
variable "memory" { type = number }
variable "desired_count" { type = number }
variable "min_count" { type = number }
variable "max_count" { type = number }
variable "log_group_name" { type = string }
variable "aws_region" { type = string }
variable "execution_role_arn" { type = string }
variable "task_role_arn" { type = string }
variable "environment_variables" {
  type    = map(string)
  default = {}
}
variable "secrets" {
  description = "Map of env var name => Secrets Manager ARN (or ARN:jsonKey::)"
  type        = map(string)
  default     = {}
}
variable "health_check_path" {
  type    = string
  default = "/"
}
variable "enable_execute_command" {
  type    = bool
  default = true
}
variable "assign_public_ip" {
  type    = bool
  default = false
}
variable "alb_arn_suffix" {
  type    = string
  default = ""
}
variable "target_group_arn_suffix" {
  type    = string
  default = ""
}
variable "enable_alb_request_autoscaling" {
  description = "Create ALB request-count target tracking policy (must be known at plan time)"
  type        = bool
  default     = true
}
variable "scale_target_request_count" {
  description = "Target ALB requests per target per minute for request-count autoscaling"
  type        = number
  default     = 800
}
variable "use_fargate_spot_weight" {
  description = "Optional Fargate Spot weight for non-critical capacity (web can use more Spot)"
  type        = number
  default     = 0
}

locals {
  name = "${var.project_name}-${var.environment}-${var.service_name}"
  env_list = [for k, v in var.environment_variables : { name = k, value = v }]
  # ECS requires secret names and environment names to be unique on a container.
  secret_list = [
    for k, v in var.secrets : { name = k, valueFrom = v }
    if !contains(keys(var.environment_variables), k)
  ]
}

resource "aws_ecs_task_definition" "this" {
  family                   = local.name
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = var.cpu
  memory                   = var.memory
  execution_role_arn       = var.execution_role_arn
  task_role_arn            = var.task_role_arn

  runtime_platform {
    operating_system_family = "LINUX"
    cpu_architecture        = "X86_64"
  }

  container_definitions = jsonencode([
    {
      name      = var.service_name
      image     = var.container_image
      essential = true
      portMappings = [
        {
          containerPort = var.container_port
          hostPort      = var.container_port
          protocol      = "tcp"
        }
      ]
      environment = local.env_list
      secrets     = local.secret_list
      logConfiguration = {
        logDriver = "awslogs"
        options = {
          awslogs-group         = var.log_group_name
          awslogs-region        = var.aws_region
          awslogs-stream-prefix = var.service_name
        }
      }
      healthCheck = {
        command     = ["CMD-SHELL", "wget -qO- http://127.0.0.1:${var.container_port}${var.health_check_path} >/dev/null 2>&1 || exit 1"]
        interval    = 30
        timeout     = 5
        retries     = 3
        startPeriod = 60
      }
    }
  ])

  tags = { Name = local.name }
}

resource "aws_ecs_service" "this" {
  name                               = local.name
  cluster                            = var.cluster_id
  task_definition                    = aws_ecs_task_definition.this.arn
  desired_count                      = var.desired_count
  launch_type                        = var.use_fargate_spot_weight > 0 ? null : "FARGATE"
  platform_version                   = "LATEST"
  enable_execute_command             = var.enable_execute_command
  health_check_grace_period_seconds  = 90
  deployment_minimum_healthy_percent = 100
  deployment_maximum_percent         = 200

  dynamic "capacity_provider_strategy" {
    for_each = var.use_fargate_spot_weight > 0 ? [1] : []
    content {
      capacity_provider = "FARGATE"
      weight            = 1
      base              = var.min_count
    }
  }

  dynamic "capacity_provider_strategy" {
    for_each = var.use_fargate_spot_weight > 0 ? [1] : []
    content {
      capacity_provider = "FARGATE_SPOT"
      weight            = var.use_fargate_spot_weight
    }
  }

  network_configuration {
    subnets          = var.private_subnet_ids
    security_groups  = var.security_group_ids
    assign_public_ip = var.assign_public_ip
  }

  load_balancer {
    target_group_arn = var.target_group_arn
    container_name   = var.service_name
    container_port   = var.container_port
  }

  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }

  lifecycle {
    ignore_changes = [desired_count]
  }

  tags = { Name = local.name }
}

resource "aws_appautoscaling_target" "this" {
  max_capacity       = var.max_count
  min_capacity       = var.min_count
  resource_id        = "service/${var.cluster_name}/${aws_ecs_service.this.name}"
  scalable_dimension = "ecs:service:DesiredCount"
  service_namespace  = "ecs"
}

resource "aws_appautoscaling_policy" "cpu" {
  name               = "${local.name}-cpu"
  policy_type        = "TargetTrackingScaling"
  resource_id        = aws_appautoscaling_target.this.resource_id
  scalable_dimension = aws_appautoscaling_target.this.scalable_dimension
  service_namespace  = aws_appautoscaling_target.this.service_namespace

  target_tracking_scaling_policy_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageCPUUtilization"
    }
    target_value       = 60
    scale_in_cooldown  = 120
    scale_out_cooldown = 60
  }
}

resource "aws_appautoscaling_policy" "memory" {
  name               = "${local.name}-memory"
  policy_type        = "TargetTrackingScaling"
  resource_id        = aws_appautoscaling_target.this.resource_id
  scalable_dimension = aws_appautoscaling_target.this.scalable_dimension
  service_namespace  = aws_appautoscaling_target.this.service_namespace

  target_tracking_scaling_policy_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageMemoryUtilization"
    }
    target_value       = 70
    scale_in_cooldown  = 120
    scale_out_cooldown = 60
  }
}

resource "aws_appautoscaling_policy" "alb_requests" {
  count = var.enable_alb_request_autoscaling ? 1 : 0

  name               = "${local.name}-alb-rps"
  policy_type        = "TargetTrackingScaling"
  resource_id        = aws_appautoscaling_target.this.resource_id
  scalable_dimension = aws_appautoscaling_target.this.scalable_dimension
  service_namespace  = aws_appautoscaling_target.this.service_namespace

  target_tracking_scaling_policy_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ALBRequestCountPerTarget"
      resource_label         = "${var.alb_arn_suffix}/${var.target_group_arn_suffix}"
    }
    target_value       = var.scale_target_request_count
    scale_in_cooldown  = 120
    scale_out_cooldown = 45
  }
}

output "service_name" { value = aws_ecs_service.this.name }
output "service_id" { value = aws_ecs_service.this.id }
output "task_definition_arn" { value = aws_ecs_task_definition.this.arn }
