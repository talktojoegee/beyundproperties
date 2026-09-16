# Workspace Engine — Terraform (AWS)
#
# Provisions a production-grade stack sized for **5,000+ concurrent users**:
# Route53 + ACM → CloudFront/WAF → ALB → ECS Fargate (api + web)
# RDS Postgres 16 Multi-AZ + RDS Proxy → ElastiCache Redis → S3 media
#
# Quick start (prod):
#   cd terraform/environments/prod
#   cp backend.hcl.example backend.hcl   # edit bucket/table/region
#   cp terraform.tfvars.example terraform.tfvars
#   terraform init -backend-config=backend.hcl
#   terraform plan
#   terraform apply
#
# Or from repo root:
#   make -C terraform init-prod
#   make -C terraform plan-prod

.PHONY: fmt validate init-prod plan-prod apply-prod init-staging plan-staging apply-staging

fmt:
	terraform fmt -recursive .

validate:
	cd environments/prod && terraform init -backend=false -input=false && terraform validate
	cd environments/staging && terraform init -backend=false -input=false && terraform validate

init-prod:
	cd environments/prod && terraform init -backend-config=backend.hcl

plan-prod:
	cd environments/prod && terraform plan -out=tfplan

apply-prod:
	cd environments/prod && terraform apply tfplan

init-staging:
	cd environments/staging && terraform init -backend-config=backend.hcl

plan-staging:
	cd environments/staging && terraform plan -out=tfplan

apply-staging:
	cd environments/staging && terraform apply tfplan
