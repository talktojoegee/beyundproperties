#!/usr/bin/env node
/**
 * Export platform seed tables from the current DATABASE_URL (usually local).
 * Usage:
 *   node libs/backend/database/prisma/seed/export-platform-seed.mjs
 *   OUT=tmp/prod-seed-export/platform-seed.json node ...
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import pg from 'pg';

const outPath = resolve(
  process.env.OUT || 'tmp/prod-seed-export/platform-seed.json',
);
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error('DATABASE_URL is required');
  process.exit(1);
}

const pool = new pg.Pool({ connectionString });

async function rows(sql) {
  const result = await pool.query(sql);
  return result.rows;
}

function jsonSafe(value) {
  return JSON.parse(
    JSON.stringify(value, (_k, v) => (typeof v === 'bigint' ? v.toString() : v)),
  );
}

const client = await pool.connect();
try {
  const data = {
    exportedAt: new Date().toISOString(),
    source: 'local/dev DATABASE_URL',
    admin_users: await rows(`
      SELECT id, email, password_hash, first_name, last_name, status::text AS status,
             last_login_at, created_at, updated_at
      FROM admin_users
      ORDER BY created_at
    `),
    admin_user_roles: await rows(`
      SELECT id, admin_user_id, role_id, created_at
      FROM admin_user_roles
      ORDER BY created_at
    `),
    permissions: await rows(`
      SELECT id, slug, name, description, module, created_at, updated_at
      FROM permissions
      ORDER BY slug
    `),
    roles: await rows(`
      SELECT id, tenant_id, slug, name, description, is_system, created_at, updated_at, deleted_at
      FROM roles
      WHERE tenant_id IS NULL
      ORDER BY slug
    `),
    role_permissions: await rows(`
      SELECT rp.id, rp.role_id, rp.permission_id, rp.created_at
      FROM role_permissions rp
      JOIN roles r ON r.id = rp.role_id
      WHERE r.tenant_id IS NULL
      ORDER BY rp.created_at
    `),
    industries: await rows(`
      SELECT id, name, sort_order, is_active, created_at, updated_at
      FROM industries
      ORDER BY sort_order, name
    `),
    addons: await rows(`SELECT * FROM addons ORDER BY slug`),
    addon_dependencies: await rows(`SELECT * FROM addon_dependencies ORDER BY addon_id, depends_on_addon_id`),
    email_templates: await rows(`SELECT * FROM email_templates ORDER BY slug`),
    model_registry_entries: await rows(`SELECT * FROM model_registry_entries ORDER BY provider, feature, provider_model_id`),
    ai_credit_settings: await rows(`SELECT * FROM ai_credit_settings`),
    ai_credit_packs: await rows(`SELECT * FROM ai_credit_packs ORDER BY sort_order, name`),
    platform_config: await rows(`SELECT * FROM platform_config`),
    platform_env_variables: await rows(`
      SELECT key, section,
             CASE WHEN is_secret THEN NULL ELSE value END AS value,
             is_secret, updated_at
      FROM platform_env_variables
      ORDER BY section, key
    `),
  };

  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, JSON.stringify(jsonSafe(data), null, 2));
  console.log(`Wrote ${outPath}`);
  console.log(
    JSON.stringify(
      {
        admin_users: data.admin_users.length,
        roles: data.roles.length,
        permissions: data.permissions.length,
        model_registry_entries: data.model_registry_entries.length,
        addons: data.addons.length,
        industries: data.industries.length,
        email_templates: data.email_templates.length,
        ai_credit_packs: data.ai_credit_packs.length,
        platform_config: data.platform_config.length,
        platform_env_variables: data.platform_env_variables.length,
      },
      null,
      2,
    ),
  );
} finally {
  client.release();
  await pool.end();
}
