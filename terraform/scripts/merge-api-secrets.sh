#!/usr/bin/env bash
# Merge key/value pairs into the ECS API Secrets Manager JSON without wiping
# existing keys. After merging email (or other) keys, re-register / redeploy
# the API task definition so new JSON keys are mapped into the container.
#
# Usage:
#   ./terraform/scripts/merge-api-secrets.sh prod EMAIL_PROVIDER=ses \
#     SES_FROM_EMAIL=noreply@myworkspace.ng \
#     SES_FROM_NAME=MyWorkspace \
#     SES_CONFIGURATION_SET=workspace-engine-prod-email
#
# Or pipe JSON object of patches:
#   echo '{"EMAIL_PROVIDER":"ses"}' | ./terraform/scripts/merge-api-secrets.sh prod -
set -euo pipefail

ENV_NAME="${1:-}"
shift || true

if [[ -z "${ENV_NAME}" ]]; then
  echo "Usage: $0 <prod|staging> KEY=VALUE [KEY=VALUE...] | -" >&2
  exit 1
fi

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
TF_DIR="${ROOT}/terraform/environments/${ENV_NAME}"
PROFILE="${AWS_PROFILE:-terraform}"
REGION="${AWS_REGION:-us-east-1}"

if [[ ! -d "${TF_DIR}" ]]; then
  echo "Unknown environment: ${ENV_NAME}" >&2
  exit 1
fi

SECRET_ARN="$(
  terraform -chdir="${TF_DIR}" output -raw api_secret_arn 2>/dev/null || true
)"
if [[ -z "${SECRET_ARN}" ]]; then
  SECRET_ARN="workspace-engine-${ENV_NAME}/api/runtime"
fi

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "${TMP_DIR}"' EXIT

CURRENT="${TMP_DIR}/current.json"
PATCH="${TMP_DIR}/patch.json"
MERGED="${TMP_DIR}/merged.json"

aws --profile "${PROFILE}" --region "${REGION}" secretsmanager get-secret-value \
  --secret-id "${SECRET_ARN}" \
  --query SecretString \
  --output text > "${CURRENT}"

if [[ "${1:-}" == "-" ]]; then
  cat > "${PATCH}"
elif [[ $# -gt 0 ]]; then
  python3 - <<'PY' "$@" > "${PATCH}"
import json, sys
out = {}
for arg in sys.argv[1:]:
    if "=" not in arg:
        raise SystemExit(f"Expected KEY=VALUE, got: {arg}")
    k, v = arg.split("=", 1)
    out[k] = v
print(json.dumps(out))
PY
else
  echo "Provide KEY=VALUE pairs or '-' for JSON on stdin." >&2
  exit 1
fi

python3 - <<'PY' "${CURRENT}" "${PATCH}" "${MERGED}"
import json, sys
cur_path, patch_path, out_path = sys.argv[1:4]
with open(cur_path) as f:
    current = json.load(f)
with open(patch_path) as f:
    patch = json.load(f)
if not isinstance(current, dict) or not isinstance(patch, dict):
    raise SystemExit("Both current secret and patch must be JSON objects")
merged = {**current, **patch}
with open(out_path, "w") as f:
    json.dump(merged, f, indent=2, sort_keys=True)
    f.write("\n")
print("Keys added/updated:", ", ".join(sorted(patch.keys())))
print("Total keys:", len(merged))
PY

aws --profile "${PROFILE}" --region "${REGION}" secretsmanager put-secret-value \
  --secret-id "${SECRET_ARN}" \
  --secret-string "file://${MERGED}"

echo "Updated secret ${SECRET_ARN}"
echo "Next: ensure ECS task definition maps any NEW keys, then force a new API deployment."
