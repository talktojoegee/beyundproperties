#!/usr/bin/env tsx
/**
 * End-to-end test: calendar email reminder dispatch.
 * Run: pnpm tsx scripts/e2e-calendar-reminder.test.ts
 */
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient } from '../libs/backend/database/src/generated/prisma/client';

const API = process.env.API_URL?.replace(/\/$/, '') ?? 'http://localhost:3002';
const API_V1 = `${API}/api/v1`;

type Json = Record<string, unknown>;

function unwrap<T>(body: Json): T {
  if (body['success'] === true && body['data'] != null) {
    return body['data'] as T;
  }
  return body as T;
}

async function api<T>(
  path: string,
  init: RequestInit & { tenantSlug?: string } = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Content-Type', 'application/json');
  if (init.tenantSlug) {
    headers.set('x-tenant-slug', init.tenantSlug);
  }

  const res = await fetch(`${API_V1}${path}`, { ...init, headers });
  const body = (await res.json()) as Json;

  if (!res.ok) {
    const err = body['error'] as { message?: string } | undefined;
    throw new Error(
      `${init.method ?? 'GET'} ${path} failed (${res.status}): ${err?.message ?? JSON.stringify(body)}`,
    );
  }

  return unwrap<T>(body);
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  const slug = `calrem${String(Date.now()).slice(-8)}`;
  const email = `${slug}@example.com`;
  const password = 'Password1';

  console.log('1/5 Registering tenant user…');
  const auth = await api<{
    accessToken: string;
    tenant: { slug: string; name: string };
    user: { id: string; email: string };
  }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      email,
      password,
      firstName: 'Calendar',
      lastName: 'E2E',
      tenantName: 'Calendar Reminder E2E',
      tenantSlug: slug,
      industryId: 'real_estate',
      startedAt: Date.now() - 10_000,
      turnstileToken: 'XXXX.DUMMY.TOKEN.XXXX',
    }),
  });

  const token = auth.accessToken;
  const tenantSlug = auth.tenant.slug;

  console.log('2/5 Starting calendar addon trial…');
  await api(`/marketplace/addons/calendar/trial`, {
    method: 'POST',
    tenantSlug,
    headers: { Authorization: `Bearer ${token}` },
  });

  const startAt = new Date(Date.now() + 2 * 60_000);
  const endAt = new Date(startAt.getTime() + 60 * 60_000);

  console.log(
    '3/5 Creating calendar entry (5 min email reminder, starts in 2 min)…',
  );
  const entry = await api<{ id: string; title: string }>('/calendar/entries', {
    method: 'POST',
    tenantSlug,
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      title: 'E2E Calendar Reminder Test',
      description: 'Automated end-to-end reminder verification',
      type: 'event',
      category: 'work',
      startAt: startAt.toISOString(),
      endAt: endAt.toISOString(),
      allDay: false,
      location: 'Board Room',
      reminderMinutesBefore: 5,
    }),
  });

  console.log(`   Entry id: ${entry.id}`);
  console.log(`   Recipient: ${email}`);

  const connectionString = process.env['DATABASE_URL'];
  if (!connectionString) {
    throw new Error('DATABASE_URL is required');
  }

  const pool = new Pool({ connectionString });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

  console.log('4/5 Waiting for reminder scheduler (up to 90s)…');
  let sentAt: Date | null = null;
  const deadline = Date.now() + 90_000;

  while (Date.now() < deadline) {
    const row = await prisma.calendarEntry.findUnique({
      where: { id: entry.id },
      select: { reminderEmailSentAt: true },
    });
    sentAt = row?.reminderEmailSentAt ?? null;
    if (sentAt) {
      break;
    }
    await sleep(5_000);
    process.stdout.write('.');
  }
  console.log('');

  await prisma.$disconnect();
  await pool.end();

  if (!sentAt) {
    console.error(
      'FAIL: reminder_email_sent_at was not set within 90 seconds.',
    );
    process.exit(1);
  }

  console.log('5/5 Reminder dispatched at:', sentAt.toISOString());
  console.log('PASS: Calendar email reminder end-to-end test succeeded.');
  console.log(
    `Check Mailtrap sandbox inbox ${process.env.MAILTRAP_INBOX_ID ?? '(configured)'} for "${email}".`,
  );
}

main().catch((error) => {
  console.error('FAIL:', error instanceof Error ? error.message : error);
  process.exit(1);
});
