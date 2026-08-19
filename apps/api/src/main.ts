import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { HttpExceptionFilter, ResponseInterceptor } from '@saas/backend-core';
import { API_PREFIX } from '@saas/constants';
import cookieParser from 'cookie-parser';
import { config as loadEnv } from 'dotenv';
import { existsSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { AppModule } from './app/app.module';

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

const loadedEnvPath = findAndLoadEnv();
if (process.env['NODE_ENV'] !== 'production') {
  Logger.log(
    `[env] ${loadedEnvPath ?? 'No .env file found'} (Mailtrap: ${
      process.env['MAILTRAP_API_TOKEN'] ? 'configured' : 'missing'
    }, OpenAI: ${process.env['OPENAI_API_KEY'] ? 'configured' : 'missing'})`,
  );
}

function isAllowedCorsOrigin(origin: string): boolean {
  const appUrl = process.env['APP_URL'] ?? 'http://localhost:4300';
  const rootDomain = process.env['ROOT_DOMAIN'] ?? 'localhost';

  if (origin === appUrl) {
    return true;
  }

  try {
    const { hostname, protocol } = new URL(origin);
    if (protocol !== 'http:' && protocol !== 'https:') {
      return false;
    }

    if (rootDomain === 'localhost') {
      return (
        hostname === 'localhost' ||
        hostname === '127.0.0.1' ||
        hostname.endsWith('.localhost')
      );
    }

    return hostname === rootDomain || hostname.endsWith(`.${rootDomain}`);
  } catch {
    return false;
  }
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    rawBody: true,
  });

  app.setGlobalPrefix(API_PREFIX);
  app.use(cookieParser());
  app.useStaticAssets(join(process.cwd(), 'uploads'), {
    prefix: `/${API_PREFIX}/uploads/`,
  });
  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || isAllowedCorsOrigin(origin)) {
        callback(null, true);
        return;
      }

      callback(null, false);
    },
    credentials: true,
  });
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new ResponseInterceptor());

  const port = process.env['PORT'] || 3000;
  await app.listen(port);
  Logger.log(
    `Application is running on: http://localhost:${port}/${API_PREFIX}`,
  );
}

bootstrap();
