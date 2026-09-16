#!/usr/bin/env bash
# Build & push API + Web images to the Terraform-managed ECR repos.
# Usage:
#   ./terraform/scripts/push-images.sh prod abc1234
# Requires: aws cli, docker
# Prefers terraform outputs; falls back to AWS naming conventions if plugins are missing.

set -euo pipefail

# Docker Desktop (macOS) often installs the CLI here without linking into /usr/local/bin
export PATH="${HOME}/.docker/bin:/usr/local/bin:/opt/homebrew/bin:${PATH}"
export DOCKER_BUILDKIT=1
export BUILDKIT_PROGRESS="${BUILDKIT_PROGRESS:-plain}"
# Large ECR layers often need a longer client timeout on slow links
export DOCKER_CLIENT_TIMEOUT="${DOCKER_CLIENT_TIMEOUT:-1800}"
if ! command -v docker >/dev/null 2>&1; then
  echo "ERROR: docker CLI not found. Open Docker Desktop, then ensure ~/.docker/bin is on PATH." >&2
  exit 1
fi

# `docker login` / `docker build` hang forever if the daemon is down.
if ! docker info >/dev/null 2>&1; then
  echo "ERROR: Docker daemon is not running. Open Docker Desktop and wait until it is healthy, then retry." >&2
  exit 1
fi

ENV="${1:-prod}"
TAG="${2:-$(git rev-parse --short HEAD)}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
TF_DIR="$ROOT/terraform/environments/$ENV"
PROJECT="$(grep -E '^project_name' "$TF_DIR/terraform.tfvars" 2>/dev/null | cut -d'"' -f2 || true)"
PROJECT="${PROJECT:-workspace-engine}"
PREFIX="${PROJECT}-${ENV}"

REGION="${AWS_REGION:-$(aws configure get region 2>/dev/null || true)}"
REGION="${REGION:-us-east-1}"
ACCOUNT_ID="$(aws sts get-caller-identity --query Account --output text 2>/dev/null || true)"
if [[ -z "${ACCOUNT_ID}" || "${ACCOUNT_ID}" == "None" ]]; then
  echo "ERROR: AWS credentials not working. Run: aws sts get-caller-identity" >&2
  echo "       Use the prod account profile (ECR lives in 135053816267), e.g. AWS_PROFILE=prod" >&2
  exit 1
fi
ECR_BASE="${ACCOUNT_ID}.dkr.ecr.${REGION}.amazonaws.com"
echo "==> AWS account ${ACCOUNT_ID} (${REGION})"
if [[ "${ACCOUNT_ID}" != "135053816267" ]]; then
  echo "WARNING: prod ECR is in account 135053816267, but current credentials are ${ACCOUNT_ID}." >&2
  echo "         Switch profile before deploy, e.g. export AWS_PROFILE=<prod-profile>" >&2
fi

tf_out() {
  local key="$1"
  terraform -chdir="$TF_DIR" output -raw "$key" 2>/dev/null || true
}

API_REPO="$(tf_out ecr_api_repository_url)"
WEB_REPO="$(tf_out ecr_web_repository_url)"
API_URL="$(tf_out api_url)"
CLUSTER="$(tf_out ecs_cluster_name)"
API_SVC="$(tf_out ecs_api_service_name)"
WEB_SVC="$(tf_out ecs_web_service_name)"

API_REPO="${API_REPO:-${ECR_BASE}/${PREFIX}/api}"
WEB_REPO="${WEB_REPO:-${ECR_BASE}/${PREFIX}/web}"

# Prefer explicit env (CI), then terraform output, then tfvars, then known prod default.
# NOTE: terraform.tfvars is gitignored — CI often has no file and no terraform state access.
ROOT_DOMAIN="${NEXT_PUBLIC_ROOT_DOMAIN:-}"
if [[ -z "${ROOT_DOMAIN}" ]]; then
  ROOT_DOMAIN="$(grep -E '^root_domain' "$TF_DIR/terraform.tfvars" 2>/dev/null | cut -d'"' -f2 || true)"
fi
if [[ -z "${ROOT_DOMAIN}" ]]; then
  ROOT_DOMAIN="$(grep -E '^root_domain' "$TF_DIR/terraform.tfvars.example" 2>/dev/null | cut -d'"' -f2 || true)"
fi
if [[ -z "${ROOT_DOMAIN}" && "${ENV}" == "prod" ]]; then
  ROOT_DOMAIN="myworkspace.ng"
fi
ROOT_DOMAIN="${ROOT_DOMAIN:-localhost}"

if [[ -z "${API_URL}" ]]; then
  API_URL="https://api.${ROOT_DOMAIN}"
fi

# Allow CI/ops to force the public API URL baked into the Next.js image.
if [[ -n "${NEXT_PUBLIC_API_URL:-}" ]]; then
  :
elif [[ -n "${PUBLIC_API_URL:-}" ]]; then
  NEXT_PUBLIC_API_URL="${PUBLIC_API_URL}"
else
  NEXT_PUBLIC_API_URL="${API_URL}/api/v1"
fi

CLUSTER="${CLUSTER:-${PREFIX}}"
API_SVC="${API_SVC:-${PREFIX}-api}"
WEB_SVC="${WEB_SVC:-${PREFIX}-web}"

echo "==> Web build env: NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}"
echo "==> Web build env: NEXT_PUBLIC_ROOT_DOMAIN=${ROOT_DOMAIN}"

if [[ "${ENV}" == "prod" ]] && echo "${NEXT_PUBLIC_API_URL}" | grep -Eqi 'localhost|127\.0\.0\.1'; then
  echo "ERROR: refusing to bake a localhost API URL into the prod web image: ${NEXT_PUBLIC_API_URL}" >&2
  echo "       Set NEXT_PUBLIC_API_URL=https://api.myworkspace.ng/api/v1 (tfvars is gitignored in CI)." >&2
  exit 1
fi
if [[ "${ENV}" == "prod" ]] && [[ "${ROOT_DOMAIN}" == "localhost" ]]; then
  echo "ERROR: refusing to bake NEXT_PUBLIC_ROOT_DOMAIN=localhost into the prod web image." >&2
  exit 1
fi

ecr_login() {
  aws ecr get-login-password --region "$REGION" \
    | docker login --username AWS --password-stdin "${ECR_BASE}"
}

push_with_retry() {
  local image="$1"
  local attempt=1
  local max=5
  while true; do
    echo "==> Pushing ${image} (attempt ${attempt}/${max})"
    if docker push "${image}"; then
      return 0
    fi
    if [[ "${attempt}" -ge "${max}" ]]; then
      echo "ERROR: failed to push ${image} after ${max} attempts" >&2
      return 1
    fi
    attempt=$((attempt + 1))
    echo "Push failed (often an ECR/network timeout). Retrying in 15s..."
    sleep 15
    ecr_login >/dev/null
  done
}

echo "==> Logging into ECR ${ECR_BASE}"
if ! ecr_login; then
  echo "ERROR: ECR login failed. Check AWS profile/account and that Docker is running." >&2
  exit 1
fi
echo "==> ECR login succeeded"

SKIP_API="${SKIP_API:-0}"
SKIP_WEB="${SKIP_WEB:-0}"

if [[ "${SKIP_API}" != "1" ]]; then
  echo "==> Building API → ${API_REPO}:${TAG} (linux/amd64 for ECS)"
  docker build --platform=linux/amd64 \
    --provenance=false --sbom=false \
    -f "$ROOT/apps/api/Dockerfile" \
    -t "${API_REPO}:${TAG}" -t "${API_REPO}:latest" "$ROOT"
  push_with_retry "${API_REPO}:${TAG}"
  push_with_retry "${API_REPO}:latest"
else
  echo "==> Skipping API build/push (SKIP_API=1)"
fi

if [[ "${SKIP_WEB}" != "1" ]]; then
  echo "==> Building Web → ${WEB_REPO}:${TAG} (linux/amd64 for ECS)"
  docker build --platform=linux/amd64 \
    --provenance=false --sbom=false \
    -f "$ROOT/apps/web/Dockerfile" \
    --build-arg "NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}" \
    --build-arg "NEXT_PUBLIC_ROOT_DOMAIN=${ROOT_DOMAIN}" \
    -t "${WEB_REPO}:${TAG}" -t "${WEB_REPO}:latest" "$ROOT"
  push_with_retry "${WEB_REPO}:${TAG}"
  push_with_retry "${WEB_REPO}:latest"
else
  echo "==> Skipping Web build/push (SKIP_WEB=1)"
fi

echo "==> Forcing ECS deployments (${CLUSTER})"
aws ecs update-service --region "$REGION" --cluster "$CLUSTER" --service "$API_SVC" --force-new-deployment >/dev/null
aws ecs update-service --region "$REGION" --cluster "$CLUSTER" --service "$WEB_SVC" --force-new-deployment >/dev/null

echo "Done. Images tagged ${TAG}."
echo "Next: ./terraform/scripts/run-migrations.sh ${ENV}"
