#!/usr/bin/env bash
# Run Prisma migrations as a one-off Fargate task (API image entrypoint + RUN_MIGRATIONS=true).
# Usage: ./terraform/scripts/run-migrations.sh prod
# Prefers terraform outputs; falls back to AWS CLI lookups if plugins are missing.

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
  local key="$1"
  terraform -chdir="$TF_DIR" output -raw "$key" 2>/dev/null || true
}

tf_out_json() {
  local key="$1"
  terraform -chdir="$TF_DIR" output -json "$key" 2>/dev/null || true
}

CLUSTER="$(tf_out ecs_cluster_name)"
TASK_DEF="$(tf_out migrate_task_definition_arn)"
SG="$(tf_out ecs_api_security_group_id)"
SUBNETS_JSON="$(tf_out_json private_subnet_ids)"

CLUSTER="${CLUSTER:-${PREFIX}}"

if [[ -z "${TASK_DEF}" ]]; then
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
  if [[ -z "${VPC_ID}" || "${VPC_ID}" == "None" ]]; then
    VPC_ID="$(aws ec2 describe-vpcs --region "$REGION" \
      --filters "Name=tag:Name,Values=${PREFIX}" \
      --query 'Vpcs[0].VpcId' --output text)"
  fi
  SUBNETS="$(aws ec2 describe-subnets --region "$REGION" \
    --filters "Name=vpc-id,Values=${VPC_ID}" "Name=tag:Name,Values=${PREFIX}-private-app-*" \
    --query 'join(`,`,Subnets[].SubnetId)' --output text)"
fi

if [[ -z "${TASK_DEF}" || "${TASK_DEF}" == "None" ]]; then
  echo "ERROR: migrate task definition not found (${PREFIX}-migrate)" >&2
  exit 1
fi
if [[ -z "${SG}" || "${SG}" == "None" ]]; then
  echo "ERROR: API security group not found (${PREFIX}-ecs-api)" >&2
  exit 1
fi
if [[ -z "${SUBNETS}" || "${SUBNETS}" == "None" ]]; then
  echo "ERROR: private subnets not found" >&2
  exit 1
fi

# ECS expects subnet IDs as a JSON-ish list without spaces in awsvpcConfiguration
SUBNET_LIST="$(python3 -c 'import sys; print(",".join([s.strip() for s in sys.argv[1].split(",") if s.strip()]))' "${SUBNETS}")"

echo "==> Running migrations on ${CLUSTER}"
echo "    task-definition: ${TASK_DEF}"
TASK_ARN="$(aws ecs run-task \
  --region "$REGION" \
  --cluster "$CLUSTER" \
  --launch-type FARGATE \
  --task-definition "$TASK_DEF" \
  --network-configuration "awsvpcConfiguration={subnets=[${SUBNET_LIST}],securityGroups=[${SG}],assignPublicIp=DISABLED}" \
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
