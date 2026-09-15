#!/usr/bin/env bash
# Export platform seed tables from local DATABASE_URL → JSON for prod bootstrap.
# Usage:
#   ./terraform/scripts/export-platform-seed.sh
#   OUT=path/to/platform-seed.json ./terraform/scripts/export-platform-seed.sh

set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

if [[ -z "${DATABASE_URL:-}" ]]; then
  DATABASE_URL="$(grep -E '^DATABASE_URL=' .env | cut -d= -f2- || true)"
  export DATABASE_URL
fi
if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "DATABASE_URL is required" >&2
  exit 1
fi

OUT="${OUT:-$ROOT/libs/backend/database/prisma/seed/data/platform-seed.json}"
TMP="$ROOT/tmp/prod-seed-export"
mkdir -p "$TMP" "$(dirname "$OUT")"
export OUT TMP

export_table() {
  local name="$1"
  local sql="$2"
  psql "$DATABASE_URL" -At -v ON_ERROR_STOP=1 \
    -c "SELECT COALESCE(json_agg(row_to_json(t)), '[]'::json) FROM ($sql) t;" \
    > "$TMP/${name}.json"
}

export_table admin_users "SELECT id, email, password_hash, first_name, last_name, status::text AS status, last_login_at, created_at, updated_at FROM admin_users ORDER BY created_at"
export_table admin_user_roles "SELECT id, admin_user_id, role_id, created_at FROM admin_user_roles ORDER BY created_at"
export_table permissions "SELECT id, slug, name, description, module, created_at FROM permissions ORDER BY slug"
export_table roles "SELECT id, tenant_id, slug, name, description, is_system, created_at, updated_at, deleted_at FROM roles WHERE tenant_id IS NULL ORDER BY slug"
export_table role_permissions "SELECT rp.role_id, rp.permission_id FROM role_permissions rp JOIN roles r ON r.id = rp.role_id WHERE r.tenant_id IS NULL"
export_table industries "SELECT id, name, sort_order, is_active, created_at, updated_at FROM industries ORDER BY sort_order, name"
export_table addons "SELECT * FROM addons ORDER BY slug"
export_table addon_dependencies "SELECT * FROM addon_dependencies"
export_table email_templates "SELECT * FROM email_templates ORDER BY slug"
export_table model_providers "SELECT * FROM model_providers"
export_table model_families "SELECT * FROM model_families"
export_table model_features "SELECT * FROM model_features"
export_table model_aspect_ratios "SELECT * FROM model_aspect_ratios"
export_table model_resolutions "SELECT * FROM model_resolutions"
export_table model_registry_entries "SELECT * FROM model_registry_entries"
export_table ai_credit_settings "SELECT * FROM ai_credit_settings"
export_table ai_credit_packs "SELECT * FROM ai_credit_packs ORDER BY name"
export_table platform_config "SELECT * FROM platform_config"
export_table platform_env_variables "SELECT key, section, CASE WHEN is_secret THEN NULL ELSE value END AS value, is_secret, updated_at FROM platform_env_variables ORDER BY section, key"

python3 <<PY
import json, os, datetime
keys = [
  "admin_users","admin_user_roles","permissions","roles","role_permissions",
  "industries","addons","addon_dependencies","email_templates",
  "model_providers","model_families","model_features","model_aspect_ratios",
  "model_resolutions","model_registry_entries",
  "ai_credit_settings","ai_credit_packs","platform_config","platform_env_variables",
]
data = {"exportedAt": datetime.datetime.now(datetime.UTC).isoformat(), "source": "local"}
tmp = os.environ["TMP"]
out = os.environ["OUT"]
for k in keys:
  raw = open(f"{tmp}/{k}.json").read().strip()
  data[k] = json.loads(raw) if raw else []
open(out, "w").write(json.dumps(data, indent=2))
print("Wrote", out, "bytes", os.path.getsize(out))
print({k: len(data[k]) for k in keys})
if data["admin_users"]:
  print("Admin:", data["admin_users"][0]["email"])
PY
