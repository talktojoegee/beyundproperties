#!/usr/bin/env bash
# Reset/create a platform admin without re-running full seeds (safe for prices).
# Usage:
#   PLATFORM_ADMIN_EMAIL=you@example.com PLATFORM_ADMIN_PASSWORD='TempPass123!' \
#     ./terraform/scripts/reset-platform-admin.sh prod
set -euo pipefail

ENV="${1:-prod}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
TF_DIR="$ROOT/terraform/environments/$ENV"
PROJECT="$(grep -E '^project_name' "$TF_DIR/terraform.tfvars" 2>/dev/null | cut -d'"' -f2 || true)"
PROJECT="${PROJECT:-workspace-engine}"
PREFIX="${PROJECT}-${ENV}"
REGION="${AWS_REGION:-us-east-1}"
PROFILE="${AWS_PROFILE:-terraform}"

EMAIL="${PLATFORM_ADMIN_EMAIL:-}"
PASSWORD="${PLATFORM_ADMIN_PASSWORD:-}"
if [[ -z "$EMAIL" || -z "$PASSWORD" ]]; then
  echo "Set PLATFORM_ADMIN_EMAIL and PLATFORM_ADMIN_PASSWORD" >&2
  exit 1
fi

tf_out() { terraform -chdir="$TF_DIR" output -raw "$1" 2>/dev/null || true; }
tf_out_json() { terraform -chdir="$TF_DIR" output -json "$1" 2>/dev/null || true; }

CLUSTER="$(tf_out ecs_cluster_name)"; CLUSTER="${CLUSTER:-${PREFIX}}"
TASK_DEF="$(tf_out migrate_task_definition_arn)"
SG="$(tf_out ecs_api_security_group_id)"
SUBNETS_JSON="$(tf_out_json private_subnet_ids)"

if [[ -z "${TASK_DEF}" || "${TASK_DEF}" == "None" ]]; then
  TASK_DEF="$(aws --profile "$PROFILE" --region "$REGION" ecs list-task-definitions \
    --family-prefix "${PREFIX}-migrate" --sort DESC --max-items 1 \
    --query 'taskDefinitionArns[0]' --output text)"
fi
if [[ -z "${SG}" || "${SG}" == "None" ]]; then
  SG="$(aws --profile "$PROFILE" --region "$REGION" ec2 describe-security-groups \
    --filters "Name=group-name,Values=${PREFIX}-ecs-api" \
    --query 'SecurityGroups[0].GroupId' --output text)"
fi
if [[ -n "${SUBNETS_JSON}" ]]; then
  SUBNETS="$(python3 -c 'import sys,json; print(",".join(json.load(sys.stdin)))' <<<"${SUBNETS_JSON}")"
else
  VPC_ID="$(aws --profile "$PROFILE" --region "$REGION" ec2 describe-vpcs \
    --filters "Name=tag:Name,Values=${PREFIX}-vpc" --query 'Vpcs[0].VpcId' --output text)"
  SUBNETS="$(aws --profile "$PROFILE" --region "$REGION" ec2 describe-subnets \
    --filters "Name=vpc-id,Values=${VPC_ID}" "Name=tag:Name,Values=${PREFIX}-private-app-*" \
    --query 'join(`,`,Subnets[].SubnetId)' --output text)"
fi
SUBNET_LIST="$(python3 -c 'import sys; print(",".join([s.strip() for s in sys.argv[1].split(",") if s.strip()]))' "${SUBNETS}")"

# Inline Node script: upsert admin + ensure platform-admin role. No seed file.
NODE_SCRIPT='const {Client}=require("pg");const bcrypt=require("bcrypt");(async()=>{const email=(process.env.PLATFORM_ADMIN_EMAIL||"").toLowerCase().trim();const password=process.env.PLATFORM_ADMIN_PASSWORD||"";if(!email||!password){console.error("missing email/password");process.exit(1);}const c=new Client({connectionString:process.env.DATABASE_URL,ssl:{rejectUnauthorized:false}});await c.connect();const hash=await bcrypt.hash(password,12);const existing=await c.query("SELECT id FROM admin_users WHERE email=$1",[email]);let id=existing.rows[0]&&existing.rows[0].id;if(!id){const ins=await c.query("INSERT INTO admin_users (email,password_hash,first_name,last_name,status) VALUES ($1,$2,$3,$4,$5) RETURNING id",[email,hash,"Platform","Admin","active"]);id=ins.rows[0].id;console.log("created",email);}else{await c.query("UPDATE admin_users SET password_hash=$2,status=$3,updated_at=NOW() WHERE id=$1",[id,hash,"active"]);console.log("updated",email);}const role=await c.query("SELECT id FROM roles WHERE tenant_id IS NULL AND is_system=true AND slug=$1 LIMIT 1",["platform-admin"]);if(role.rows[0]){await c.query("INSERT INTO admin_user_roles (id,admin_user_id,role_id) SELECT gen_random_uuid(),$1,$2 WHERE NOT EXISTS (SELECT 1 FROM admin_user_roles WHERE admin_user_id=$1 AND role_id=$2)",[id,role.rows[0].id]);console.log("role_ok");}else{console.log("role_missing");}await c.end();})().catch(e=>{console.error(e);process.exit(1);});'

export EMAIL PASSWORD NODE_SCRIPT
EMAIL="$EMAIL"
PASSWORD="$PASSWORD"
NODE_SCRIPT="$NODE_SCRIPT"

OVERRIDES="$(python3 - <<'PY'
import json, os
print(json.dumps({
  "containerOverrides": [{
    "name": "migrate",
    "command": ["node", "-e", os.environ["NODE_SCRIPT"]],
    "environment": [
      {"name": "RUN_MIGRATIONS", "value": "false"},
      {"name": "RUN_SEEDS", "value": "false"},
      {"name": "PLATFORM_ADMIN_EMAIL", "value": os.environ["EMAIL"]},
      {"name": "PLATFORM_ADMIN_PASSWORD", "value": os.environ["PASSWORD"]},
    ],
  }]
}))
PY
)"

echo "==> Resetting platform admin on ${CLUSTER} (no seed / no price changes)"
TASK_ARN="$(AWS_PROFILE="$PROFILE" aws ecs run-task \
  --region "$REGION" \
  --cluster "$CLUSTER" \
  --launch-type FARGATE \
  --task-definition "$TASK_DEF" \
  --network-configuration "awsvpcConfiguration={subnets=[${SUBNET_LIST}],securityGroups=[${SG}],assignPublicIp=DISABLED}" \
  --overrides "$OVERRIDES" \
  --query 'tasks[0].taskArn' \
  --output text)"

echo "Task: ${TASK_ARN}"
AWS_PROFILE="$PROFILE" aws ecs wait tasks-stopped --region "$REGION" --cluster "$CLUSTER" --tasks "$TASK_ARN"
EXIT="$(AWS_PROFILE="$PROFILE" aws ecs describe-tasks --region "$REGION" --cluster "$CLUSTER" --tasks "$TASK_ARN" --query 'tasks[0].containers[0].exitCode' --output text)"
REASON="$(AWS_PROFILE="$PROFILE" aws ecs describe-tasks --region "$REGION" --cluster "$CLUSTER" --tasks "$TASK_ARN" --query 'tasks[0].stoppedReason' --output text)"
echo "Exit code: ${EXIT}"
echo "Stopped reason: ${REASON}"
test "$EXIT" = "0"
echo "OK. Sign in at https://admin.myworkspace.ng with ${EMAIL}"
