# Terraform — Workspace Engine (AWS)

Production-grade infrastructure for the Workspace Engine monorepo, sized to sustain
**5,000+ concurrent users** with headroom for traffic spikes.

```
Internet
   │
   ├─ Route53  (app / api / admin / cdn / *.tenant)
   │
   ├─ CloudFront + WAF (web edge, media CDN, admin static)
   │
   └─ ALB (TLS)
         ├─ ECS Fargate  web  :4200   (autoscaling 4→30)
         └─ ECS Fargate  api  :3000   (autoscaling 6→40)
                │
                ├─ RDS Proxy → RDS Postgres 16 Multi-AZ (db.r6g.xlarge)
                ├─ ElastiCache Redis 7 (Multi-AZ)
                └─ S3 (media + private) via IAM task role
```

## Layout

```
terraform/
├── Makefile
├── README.md
├── scripts/
│   ├── push-images.sh       # Build/push Docker images → ECR + roll ECS
│   └── run-migrations.sh    # One-off Fargate Prisma migrate
├── environments/
│   ├── prod/                # 5k+ concurrent defaults
│   └── staging/             # Smaller / cheaper footprint
└── modules/
    ├── network/             # VPC, 3-tier subnets, NAT
    ├── security_groups/
    ├── acm_dns/             # ACM (regional + us-east-1) + hosted zone
    ├── waf/                 # CloudFront WAF (managed rules + rate limit)
    ├── alb/
    ├── ecr/
    ├── ecs_cluster/
    ├── ecs_service/         # Reusable Fargate service + CPU/mem/ALB autoscaling
    ├── rds/                 # Postgres 16 Multi-AZ + Performance Insights
    ├── rds_proxy/           # Connection pooling for Prisma × many tasks
    ├── elasticache/
    ├── s3_media/
    ├── admin_static/        # S3 for Vue workspace-console (admin.*)
    ├── cloudfront/
    ├── secrets/             # Secrets Manager (JWT, DATABASE_URL, …)
    └── github_oidc/         # GitHub Actions → ECR/ECS deploy role
```

## Capacity model (prod defaults)

| Layer                  | Default                    | Notes                                     |
| ---------------------- | -------------------------- | ----------------------------------------- |
| API tasks              | **6–40** × 1 vCPU / 2 GB   | Scale on CPU, memory, ALB requests/target |
| Web tasks              | **4–30** × 0.5 vCPU / 1 GB | Spot weight allowed for cost              |
| RDS                    | `db.r6g.xlarge` Multi-AZ   | `max_connections≈1000` + **RDS Proxy**    |
| Redis                  | `cache.r6g.large` × 2      | TLS, Multi-AZ failover                    |
| ALB / CloudFront / WAF | Always-on                  | Edge cache + OWASP managed rules          |

**Why RDS Proxy is mandatory at this scale:** each API task opens a Prisma/`pg` pool
(default ~10). Without a proxy, 40 tasks ≈ 400 direct connections and will exhaust RDS
during surges. Proxy multiplexes clients safely.

**Application caveats (not solved by Terraform alone):**

1. Nest `@Cron` jobs run **in-process** on the API — prefer a single “leader” or a future
   worker service before running many replicas with heavy crons.
2. Chat realtime is currently in-memory — add Redis pub/sub before relying on multi-AZ
   fan-out across API tasks.
3. Bake `NEXT_PUBLIC_*` into the **web image** at build time (`push-images.sh` does this).

## Prerequisites

- Terraform **≥ 1.6**
- AWS credentials with rights to create VPC/ECS/RDS/IAM/etc.
- Domain you control (Route53 zone created here, or pass `existing_zone_id`)
- Docker (to build/push images)

## Bootstrap remote state (once)

```bash
aws s3api create-bucket \
  --bucket YOUR-ORG-workspace-engine-tfstate \
  --region eu-west-1 \
  --create-bucket-configuration LocationConstraint=eu-west-1

aws s3api put-bucket-versioning \
  --bucket YOUR-ORG-workspace-engine-tfstate \
  --versioning-configuration Status=Enabled

aws dynamodb create-table \
  --table-name workspace-engine-terraform-locks \
  --attribute-definitions AttributeName=LockID,AttributeType=S \
  --key-schema AttributeName=LockID,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST \
  --region eu-west-1
```

## Apply (prod)

```bash
cd terraform/environments/prod
cp backend.hcl.example backend.hcl          # edit bucket/region
cp terraform.tfvars.example terraform.tfvars # edit domain, GitHub org, …

terraform init -backend-config=backend.hcl
terraform plan -out=tfplan
terraform apply tfplan
```

Or from `terraform/`:

```bash
make init-prod
make plan-prod
make apply-prod
```

After apply, delegate DNS if `create_route53_zone = true`:

```bash
terraform output route53_name_servers
```

## Deploy application

```bash
# 1) Push images & roll ECS services
./terraform/scripts/push-images.sh prod $(git rev-parse --short HEAD)

# 2) Run Prisma migrations (one-off Fargate task)
./terraform/scripts/run-migrations.sh prod

# 3) Publish Vue Control Centre (workspace-console) to admin.*
./terraform/scripts/deploy-admin.sh prod
```

Merge payment / Turnstile / AI keys into the API secret when ready
(**do not replace the whole secret blindly** — merge):

```bash
./terraform/scripts/merge-api-secrets.sh prod \
  PAYSTACK_SECRET_KEY=sk_live_... \
  PAYSTACK_PUBLIC_KEY=pk_live_...
```

Or edit JSON carefully:

```bash
# Example — edit then put JSON back (keep existing keys!)
aws secretsmanager get-secret-value \
  --secret-id $(terraform -chdir=terraform/environments/prod output -raw api_secret_arn) \
  --query SecretString --output text > /tmp/api-secret.json
# …add STRIPE_*, PAYSTACK_*, TURNSTILE_*, …
aws secretsmanager put-secret-value \
  --secret-id $(terraform -chdir=terraform/environments/prod output -raw api_secret_arn) \
  --secret-string file:///tmp/api-secret.json
```

Then ensure any **new** keys are mapped on the ECS task definition and force a
new API deployment so tasks pick up secret versions.

### Transactional email (Resend)

Production uses [Resend](https://resend.com/) (`EMAIL_PROVIDER=resend`).
See **[`docs/resend.md`](../docs/resend.md)** for API key, domain DNS, and
secret merge steps. AWS SES is no longer part of this stack.

## Cost controls

Prod can run **`nat_gateway_strategy = "single"`** (one NAT for all private
subnets) to cut ~$60–90/mo versus one NAT per AZ. See
[`docs/aws-cost-single-nat.md`](../docs/aws-cost-single-nat.md).

## Staging

Same modules, cheaper defaults (`db.t4g.medium`, single NAT, smaller autoscaling).

```bash
cd terraform/environments/staging
cp backend.hcl.example backend.hcl
cp terraform.tfvars.example terraform.tfvars
terraform init -backend-config=backend.hcl
terraform apply
```

## Security highlights

- Private app + data subnets; no public RDS/Redis
- ALB only open 80/443; tasks only accept traffic from ALB
- S3 buckets private; CloudFront OAC for public media/admin
- Secrets Manager for DB + runtime config; ECS task role for S3 (no long-lived AWS keys required). Transactional email via Resend API key in Secrets Manager.
- WAF managed rule groups + per-IP rate limit on CloudFront
- Optional GitHub OIDC deploy role (no static CI keys)

## Related

- Local/compose production stack: [`DEPLOY.md`](../DEPLOY.md)
- Dockerfiles: `apps/api/Dockerfile`, `apps/web/Dockerfile`
