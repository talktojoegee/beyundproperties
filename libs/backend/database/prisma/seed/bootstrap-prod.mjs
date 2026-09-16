#!/usr/bin/env node
/**
 * Apply platform seed JSON (or create a default admin) against DATABASE_URL.
 * Used by ECS one-off tasks (private RDS).
 *
 * Env:
 *   DATABASE_URL (required)
 *   SEED_FILE (default: libs/backend/database/prisma/seed/data/platform-seed.json)
 *   PLATFORM_ADMIN_EMAIL / PLATFORM_ADMIN_PASSWORD — ensure/reset admin login
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import bcrypt from 'bcrypt';
import pg from 'pg';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error('DATABASE_URL is required');
  process.exit(1);
}

const seedFile = resolve(
  process.env.SEED_FILE ||
    'libs/backend/database/prisma/seed/data/platform-seed.json',
);

function sslConfig() {
  if (!/sslmode=require|amazonaws\.com/i.test(connectionString)) {
    return undefined;
  }
  const caPath =
    process.env.RDS_CA_BUNDLE_PATH ||
    process.env.NODE_EXTRA_CA_CERTS ||
    '/etc/ssl/certs/rds-global-bundle.pem';
  if (existsSync(caPath)) {
    return { ca: readFileSync(caPath, 'utf8'), rejectUnauthorized: true };
  }
  return { rejectUnauthorized: false };
}

function normalizeValue(value) {
  if (value !== null && typeof value === 'object' && !(value instanceof Date)) {
    return JSON.stringify(value);
  }
  return value;
}

async function upsertRows(client, table, rows, { conflict, updateCols } = {}) {
  if (!rows?.length) return;
  console.log(`  ${table}: ${rows.length}`);
  for (const row of rows) {
    const cols = Object.keys(row);
    const vals = cols.map((c) => normalizeValue(row[c]));
    const placeholders = cols.map((_, i) => `$${i + 1}`).join(',');
    let sql = `INSERT INTO ${table} (${cols.join(',')}) VALUES (${placeholders})`;
    if (conflict) {
      const conflictCols = conflict
        .replace(/[()]/g, '')
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      const colsToUpdate =
        updateCols === 'all'
          ? cols.filter((c) => !conflictCols.includes(c))
          : updateCols || [];
      if (colsToUpdate.length) {
        sql += ` ON CONFLICT ${conflict} DO UPDATE SET ${colsToUpdate
          .map((c) => `${c}=EXCLUDED.${c}`)
          .join(', ')}`;
      } else {
        sql += ` ON CONFLICT ${conflict} DO NOTHING`;
      }
    }
    await client.query(sql, vals);
  }
}

async function applySeed(client, data) {
  await upsertRows(client, 'industries', data.industries, {
    conflict: '(id)',
    updateCols: 'all',
  });

  await upsertRows(client, 'permissions', data.permissions, {
    conflict: '(slug)',
    updateCols: 'all',
  });

  // System roles: insert by id; if slug already exists under another id, ignore
  for (const row of data.roles || []) {
    await client.query(
      `INSERT INTO roles (id, tenant_id, slug, name, description, is_system, created_at, updated_at, deleted_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       ON CONFLICT (id) DO UPDATE SET
         name=EXCLUDED.name,
         description=EXCLUDED.description,
         is_system=EXCLUDED.is_system,
         deleted_at=EXCLUDED.deleted_at,
         updated_at=EXCLUDED.updated_at`,
      [
        row.id,
        row.tenant_id,
        row.slug,
        row.name,
        row.description,
        row.is_system,
        row.created_at,
        row.updated_at,
        row.deleted_at,
      ],
    );
  }

  const permRes = await client.query(`SELECT id, slug FROM permissions`);
  const permBySlug = new Map(permRes.rows.map((r) => [r.slug, r.id]));
  const permIdMap = new Map(
    (data.permissions || []).map((p) => [p.id, permBySlug.get(p.slug) || p.id]),
  );

  const roleRes = await client.query(
    `SELECT id, slug FROM roles WHERE tenant_id IS NULL`,
  );
  const roleBySlug = new Map(roleRes.rows.map((r) => [r.slug, r.id]));
  const roleIdMap = new Map(
    (data.roles || []).map((r) => [r.id, roleBySlug.get(r.slug) || r.id]),
  );

  console.log(`  role_permissions: ${(data.role_permissions || []).length}`);
  for (const row of data.role_permissions || []) {
    const roleId = roleIdMap.get(row.role_id) || row.role_id;
    const permissionId = permIdMap.get(row.permission_id) || row.permission_id;
    await client.query(
      `INSERT INTO role_permissions (role_id, permission_id)
       VALUES ($1,$2)
       ON CONFLICT (role_id, permission_id) DO NOTHING`,
      [roleId, permissionId],
    );
  }

  await upsertRows(client, 'addons', data.addons, {
    conflict: '(slug)',
    updateCols: 'all',
  });

  const addonRes = await client.query(`SELECT id, slug FROM addons`);
  const addonBySlug = new Map(addonRes.rows.map((r) => [r.slug, r.id]));
  const addonIdMap = new Map(
    (data.addons || []).map((a) => [a.id, addonBySlug.get(a.slug) || a.id]),
  );

  console.log(`  addon_dependencies: ${(data.addon_dependencies || []).length}`);
  for (const row of data.addon_dependencies || []) {
    const addonId = addonIdMap.get(row.addon_id) || row.addon_id;
    const dependsOnId =
      addonIdMap.get(row.depends_on_id) || row.depends_on_id;
    await client.query(
      `INSERT INTO addon_dependencies (addon_id, depends_on_id)
       VALUES ($1,$2)
       ON CONFLICT (addon_id, depends_on_id) DO NOTHING`,
      [addonId, dependsOnId],
    );
  }

  await upsertRows(client, 'email_templates', data.email_templates, {
    conflict: '(slug)',
    updateCols: 'all',
  });

  await upsertRows(client, 'model_providers', data.model_providers, {
    conflict: '(id)',
    updateCols: 'all',
  });
  await upsertRows(client, 'model_families', data.model_families, {
    conflict: '(id)',
    updateCols: 'all',
  });
  await upsertRows(client, 'model_features', data.model_features, {
    conflict: '(id)',
    updateCols: 'all',
  });
  await upsertRows(client, 'model_aspect_ratios', data.model_aspect_ratios, {
    conflict: '(id)',
    updateCols: 'all',
  });
  await upsertRows(client, 'model_resolutions', data.model_resolutions, {
    conflict: '(id)',
    updateCols: 'all',
  });

  // Insert registry without self-FK first, then patch fallbacks
  const registry = (data.model_registry_entries || []).map((row) => ({
    ...row,
    fallback_model_id: null,
  }));
  await upsertRows(client, 'model_registry_entries', registry, {
    conflict: '(id)',
    updateCols: 'all',
  });
  for (const row of data.model_registry_entries || []) {
    if (!row.fallback_model_id) continue;
    await client.query(
      `UPDATE model_registry_entries SET fallback_model_id=$2 WHERE id=$1`,
      [row.id, row.fallback_model_id],
    );
  }

  await upsertRows(client, 'ai_credit_settings', data.ai_credit_settings, {
    conflict: '(id)',
    updateCols: 'all',
  });
  await upsertRows(client, 'ai_credit_packs', data.ai_credit_packs, {
    conflict: '(id)',
    updateCols: 'all',
  });

  await upsertRows(client, 'platform_config', data.platform_config, {
    conflict: '(id)',
    updateCols: 'all',
  });

  console.log(
    `  platform_env_variables: ${(data.platform_env_variables || []).length}`,
  );
  for (const row of data.platform_env_variables || []) {
    if (row.is_secret) continue;
    await client.query(
      `INSERT INTO platform_env_variables (key, section, value, is_secret, updated_at)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (key) DO UPDATE SET
         section=EXCLUDED.section,
         value=COALESCE(EXCLUDED.value, platform_env_variables.value),
         updated_at=EXCLUDED.updated_at`,
      [row.key, row.section, row.value, row.is_secret, row.updated_at],
    );
  }

  console.log(`  admin_users: ${(data.admin_users || []).length}`);
  for (const row of data.admin_users || []) {
    await client.query(
      `INSERT INTO admin_users
         (id, email, password_hash, first_name, last_name, status, last_login_at, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6::"AdminUserStatus",$7,$8,$9)
       ON CONFLICT (email) DO UPDATE SET
         password_hash=EXCLUDED.password_hash,
         first_name=EXCLUDED.first_name,
         last_name=EXCLUDED.last_name,
         status=EXCLUDED.status,
         updated_at=EXCLUDED.updated_at`,
      [
        row.id,
        row.email,
        row.password_hash,
        row.first_name,
        row.last_name,
        row.status,
        row.last_login_at,
        row.created_at,
        row.updated_at,
      ],
    );
  }

  const adminRes = await client.query(`SELECT id, email FROM admin_users`);
  const adminByEmail = new Map(adminRes.rows.map((r) => [r.email, r.id]));
  const adminIdMap = new Map(
    (data.admin_users || []).map((a) => [
      a.id,
      adminByEmail.get(a.email) || a.id,
    ]),
  );

  console.log(`  admin_user_roles: ${(data.admin_user_roles || []).length}`);
  for (const row of data.admin_user_roles || []) {
    const adminUserId = adminIdMap.get(row.admin_user_id) || row.admin_user_id;
    const roleId = roleIdMap.get(row.role_id) || row.role_id;
    await client.query(
      `INSERT INTO admin_user_roles (id, admin_user_id, role_id, created_at)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (admin_user_id, role_id) DO NOTHING`,
      [row.id, adminUserId, roleId, row.created_at],
    );
  }
}

async function ensureAdminFromEnv(client) {
  const email = process.env.PLATFORM_ADMIN_EMAIL;
  const password = process.env.PLATFORM_ADMIN_PASSWORD;
  if (!email) return;

  const existing = await client.query(
    `SELECT id FROM admin_users WHERE email=$1`,
    [email],
  );
  let adminId = existing.rows[0]?.id;
  if (!adminId) {
    if (!password) {
      console.log(
        `PLATFORM_ADMIN_EMAIL=${email} missing and no password provided`,
      );
      return;
    }
    const hash = await bcrypt.hash(password, 12);
    const inserted = await client.query(
      `INSERT INTO admin_users (email, password_hash, first_name, last_name, status)
       VALUES ($1,$2,'Platform','Admin','active')
       RETURNING id`,
      [email, hash],
    );
    adminId = inserted.rows[0].id;
    console.log(`Created admin ${email}`);
  } else if (password) {
    const hash = await bcrypt.hash(password, 12);
    await client.query(
      `UPDATE admin_users SET password_hash=$2, updated_at=NOW() WHERE id=$1`,
      [adminId, hash],
    );
    console.log(`Updated password for ${email}`);
  }

  const role = await client.query(
    `SELECT id FROM roles
     WHERE tenant_id IS NULL AND is_system=true AND slug='platform-admin'
     LIMIT 1`,
  );
  if (role.rows[0]?.id) {
    await client.query(
      `INSERT INTO admin_user_roles (id, admin_user_id, role_id)
       SELECT gen_random_uuid(), $1, $2
       WHERE NOT EXISTS (
         SELECT 1 FROM admin_user_roles WHERE admin_user_id=$1 AND role_id=$2
       )`,
      [adminId, role.rows[0].id],
    );
  }
}

const pool = new pg.Pool({ connectionString, ssl: sslConfig() });
const client = await pool.connect();
try {
  await client.query('BEGIN');
  if (existsSync(seedFile)) {
    console.log(`Loading ${seedFile}`);
    const data = JSON.parse(readFileSync(seedFile, 'utf8'));
    await applySeed(client, data);
  } else {
    console.log(`No seed file at ${seedFile}`);
  }
  await ensureAdminFromEnv(client);
  await client.query('COMMIT');

  const counts = await client.query(`
    SELECT 'admin_users' t, count(*)::int c FROM admin_users
    UNION ALL SELECT 'roles', count(*)::int FROM roles WHERE tenant_id IS NULL
    UNION ALL SELECT 'model_registry_entries', count(*)::int FROM model_registry_entries
    UNION ALL SELECT 'addons', count(*)::int FROM addons
    ORDER BY 1`);
  console.log('Done:', Object.fromEntries(counts.rows.map((r) => [r.t, r.c])));
} catch (err) {
  await client.query('ROLLBACK');
  console.error(err);
  process.exit(1);
} finally {
  client.release();
  await pool.end();
}
