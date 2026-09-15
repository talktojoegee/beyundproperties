#!/usr/bin/env bash
# Run platform seed bootstrap as a one-off Fargate task (API image + RUN_SEEDS=true).
# Usage:
#   ./terraform/scripts/run-seeds.sh prod
# Optional:
#   PLATFORM_ADMIN_EMAIL=you@example.com PLATFORM_ADMIN_PASSWORD='...' ./terraform/scripts/run-seeds.sh prod

set -euo pipefail

export PATH="${HOME}/.docker/bin:/usr/local/bin:/opt/homebrew/bin:${PATH}"

ENV="${1:-prod}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
TF_DIR="$ROOT/terraform/environments/$ENV"
PROJECT="$(grep -E '^project_name' "$TF_DIR/terraform.tfvars" 2>/dev/null | cut -d'"' -f2 || true)"
PROJECT="${PROJECT:-workspace-engine}"
PREFIX="${PROJECT}-${ENV}"
REGION="${AWS_REGION:-$(aws configure get region 2>/dev/null || true)}"
REGION="${REGION:-us-east-1}"

tf_out() {
  terraform -chdir="$TF_DIR" output -raw "$1" 2>/dev/null || true
}
tf_out_json() {
  terraform -chdir="$TF_DIR" output -json "$1" 2>/dev/null || true
}

CLUSTER="$(tf_out ecs_cluster_name)"
TASK_DEF="$(tf_out migrate_task_definition_arn)"
SG="$(tf_out ecs_api_security_group_id)"
SUBNETS_JSON="$(tf_out_json private_subnet_ids)"
CLUSTER="${CLUSTER:-${PREFIX}}"

if [[ -z "${TASK_DEF}" || "${TASK_DEF}" == "None" ]]; then
  TASK_DEF="$(aws ecs list-task-definitions --region "$REGION" \
    --family-prefix "${PREFIX}-migrate" --sort DESC --max-items 1 \
    --query 'taskDefinitionArns[0]' --output text)"
fi
if [[ -z "${SG}" || "${SG}" == "None" ]]; then
  SG="$(aws ec2 describe-security-groups --region "$REGION" \
    --filters "Name=group-name,Values=${PREFIX}-ecs-api" \
    --query 'SecurityGroups[0].GroupId' --output text)"
fi
if [[ -n "${SUBNETS_JSON}" ]]; then
  SUBNETS="$(python3 -c 'import sys,json; print(",".join(json.load(sys.stdin)))' <<<"${SUBNETS_JSON}")"
else
  VPC_ID="$(aws ec2 describe-vpcs --region "$REGION" \
    --filters "Name=tag:Name,Values=${PREFIX}-vpc" \
    --query 'Vpcs[0].VpcId' --output text)"
  SUBNETS="$(aws ec2 describe-subnets --region "$REGION" \
    --filters "Name=vpc-id,Values=${VPC_ID}" "Name=tag:Name,Values=${PREFIX}-private-app-*" \
    --query 'join(`,`,Subnets[].SubnetId)' --output text)"
fi

SUBNET_LIST="$(python3 -c 'import sys; print(",".join([s.strip() for s in sys.argv[1].split(",") if s.strip()]))' "${SUBNETS}")"

OVERRIDES="$(python3 <<'PY'
import json, os
env = [
  {"name": "RUN_MIGRATIONS", "value": "false"},
  {"name": "RUN_SEEDS", "value": "true"},
]
if os.environ.get("PLATFORM_ADMIN_EMAIL"):
  env.append({"name": "PLATFORM_ADMIN_EMAIL", "value": os.environ["PLATFORM_ADMIN_EMAIL"]})
if os.environ.get("PLATFORM_ADMIN_PASSWORD"):
  env.append({"name": "PLATFORM_ADMIN_PASSWORD", "value": os.environ["PLATFORM_ADMIN_PASSWORD"]})
print(json.dumps({"containerOverrides": [{"name": "migrate", "environment": env}]}))
PY
)"

echo "==> Seeding platform data on ${CLUSTER}"
echo "    task-definition: ${TASK_DEF}"
TASK_ARN="$(aws ecs run-task \
  --region "$REGION" \
  --cluster "$CLUSTER" \
  --launch-type FARGATE \
  --task-definition "$TASK_DEF" \
  --network-configuration "awsvpcConfiguration={subnets=[${SUBNET_LIST}],securityGroups=[${SG}],assignPublicIp=DISABLED}" \
  --overrides "$OVERRIDES" \
  --query 'tasks[0].taskArn' \
  --output text)"

echo "Task: ${TASK_ARN}"
aws ecs wait tasks-stopped --region "$REGION" --cluster "$CLUSTER" --tasks "$TASK_ARN"
EXIT="$(aws ecs describe-tasks --region "$REGION" --cluster "$CLUSTER" --tasks "$TASK_ARN" \
  --query 'tasks[0].containers[0].exitCode' --output text)"
REASON="$(aws ecs describe-tasks --region "$REGION" --cluster "$CLUSTER" --tasks "$TASK_ARN" \
  --query 'tasks[0].stoppedReason' --output text)"
echo "Exit code: ${EXIT}"
echo "Stopped reason: ${REASON}"
test "$EXIT" = "0"
echo "Seed OK. Try https://admin.myworkspace.ng — default admin@saasproperties.com / admin123 (unless you overrode password)."
