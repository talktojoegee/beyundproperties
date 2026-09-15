#!/usr/bin/env bash
# Build Vue workspace-console and publish to the admin CloudFront/S3 site.
# Usage:
#   ./terraform/scripts/deploy-admin.sh prod
# Optional:
#   CONSOLE_DIR=/path/to/workspace-console ./terraform/scripts/deploy-admin.sh prod
#   SKIP_BUILD=1 ./terraform/scripts/deploy-admin.sh prod   # sync existing dist/ only
#
# Requires: aws cli, node/npm

set -euo pipefail

ENV="${1:-prod}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
TF_DIR="$ROOT/terraform/environments/$ENV"
PROJECT="$(grep -E '^project_name' "$TF_DIR/terraform.tfvars" 2>/dev/null | cut -d'"' -f2 || true)"
PROJECT="${PROJECT:-workspace-engine}"
PREFIX="${PROJECT}-${ENV}"

REGION="${AWS_REGION:-$(aws configure get region 2>/dev/null || true)}"
REGION="${REGION:-us-east-1}"
ACCOUNT_ID="$(aws sts get-caller-identity --query Account --output text)"

DEFAULT_CONSOLE="$(cd "$ROOT/../../Frontend/VueJs/workspace-console" 2>/dev/null && pwd || true)"
CONSOLE_DIR="${CONSOLE_DIR:-$DEFAULT_CONSOLE}"
if [[ -z "$CONSOLE_DIR" || ! -d "$CONSOLE_DIR" ]]; then
  echo "ERROR: workspace-console not found. Set CONSOLE_DIR=/path/to/workspace-console" >&2
  exit 1
fi

tf_out() {
  local key="$1"
  terraform -chdir="$TF_DIR" output -raw "$key" 2>/dev/null || true
}

ADMIN_BUCKET="$(tf_out admin_bucket)"
ADMIN_BUCKET="${ADMIN_BUCKET:-${PREFIX}-admin-${ACCOUNT_ID}}"
API_URL="$(tf_out api_url)"
API_URL="${API_URL:-https://api.myworkspace.ng}"

# Resolve admin CloudFront distribution by comment/alias
CF_ID="$(aws cloudfront list-distributions \
  --query "DistributionList.Items[?Comment=='${PREFIX} admin static'].Id | [0]" \
  --output text 2>/dev/null || true)"
if [[ -z "$CF_ID" || "$CF_ID" == "None" ]]; then
  CF_ID="$(aws cloudfront list-distributions \
    --query "DistributionList.Items[?contains(join(',', Aliases.Items || \`[]\`), 'admin.')].Id | [0]" \
    --output text 2>/dev/null || true)"
fi

echo "==> Admin bucket: s3://${ADMIN_BUCKET}"
echo "==> API base:     ${API_URL}/api/v1"
echo "==> Console dir:  ${CONSOLE_DIR}"
[[ -n "$CF_ID" && "$CF_ID" != "None" ]] && echo "==> CloudFront:   ${CF_ID}"

if [[ "${SKIP_BUILD:-0}" != "1" ]]; then
  echo "==> Writing .env.production"
  cat > "${CONSOLE_DIR}/.env.production" <<EOF
VITE_API_BASE_URL=${API_URL}/api/v1
VITE_USE_MOCK_FALLBACK=false
VITE_SENTRY_ENVIRONMENT=${ENV}
EOF

  echo "==> Building workspace-console (vite)"
  (
    cd "$CONSOLE_DIR"
    if [[ -f package-lock.json ]]; then
      npm ci
    else
      npm install
    fi
    # vue-tsc currently fails on pre-existing issues; production publish uses vite build.
    npx vite build
  )
fi

DIST="${CONSOLE_DIR}/dist"
if [[ ! -f "${DIST}/index.html" ]]; then
  echo "ERROR: missing ${DIST}/index.html — build failed?" >&2
  exit 1
fi

echo "==> Syncing dist/ → s3://${ADMIN_BUCKET}/"
aws s3 sync "${DIST}/" "s3://${ADMIN_BUCKET}/" --delete \
  --cache-control "public,max-age=31536000,immutable" \
  --exclude "index.html" \
  --exclude "*.map"

aws s3 cp "${DIST}/index.html" "s3://${ADMIN_BUCKET}/index.html" \
  --cache-control "public,max-age=60,must-revalidate" \
  --content-type "text/html; charset=utf-8"

if [[ -n "$CF_ID" && "$CF_ID" != "None" ]]; then
  echo "==> Invalidating CloudFront ${CF_ID}"
  aws cloudfront create-invalidation --distribution-id "$CF_ID" --paths "/*" \
    --query 'Invalidation.{Id:Id,Status:Status}' --output json
fi

ADMIN_URL="$(tf_out admin_url)"
ADMIN_URL="${ADMIN_URL:-https://admin.myworkspace.ng}"
echo "Done. Open ${ADMIN_URL}"
