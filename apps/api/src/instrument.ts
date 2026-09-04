import { config as loadEnv } from 'dotenv';
import { existsSync } from 'fs';
import { dirname, join, resolve } from 'path';
import * as Sentry from '@sentry/nestjs';

function findAndLoadEnv(): string | null {
  const candidates: string[] = [];

  if (require.main?.filename) {
    candidates.push(resolve(dirname(require.main.filename), '../../../.env'));
  }

  candidates.push(resolve(process.cwd(), '.env'));

  let searchDir = process.cwd();
  for (let depth = 0; depth < 5; depth += 1) {
    candidates.push(join(searchDir, '.env'));
    const parent = dirname(searchDir);
    if (parent === searchDir) {
      break;
    }
    searchDir = parent;
  }

  const seen = new Set<string>();
  for (const envPath of candidates) {
    if (seen.has(envPath) || !existsSync(envPath)) {
      continue;
    }
    seen.add(envPath);
    loadEnv({ path: envPath, override: true });
    return envPath;
  }

  return null;
}

export const loadedEnvPath = findAndLoadEnv();

const dsn = process.env['SENTRY_DSN']?.trim();

if (dsn) {
  Sentry.init({
    dsn,
    environment:
      process.env['SENTRY_ENVIRONMENT']?.trim() ||
      process.env['NODE_ENV'] ||
      'development',
    tracesSampleRate: process.env['NODE_ENV'] === 'production' ? 0.1 : 1,
    sendDefaultPii: false,
    debug: process.env['SENTRY_DEBUG'] === 'true',
    // Webpack CJS bundle: ESM loader hooks break ingest and Nest route wrapping.
    registerEsmLoaderHooks: false,
    skipOpenTelemetrySetup: true,
    initialScope: {
      tags: {
        app: 'api',
      },
    },
  });
  console.log('[sentry] API initialized');
} else {
  console.log('[sentry] API skipped (SENTRY_DSN empty)');
}
