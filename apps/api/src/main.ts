import './instrument';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { HttpExceptionFilter, ResponseInterceptor } from '@saas/backend-core';
import { API_PREFIX } from '@saas/constants';
import cookieParser from 'cookie-parser';
import { join } from 'path';
import { AppModule } from './app/app.module';
import { loadedEnvPath } from './instrument';

function tryEnableCompression(app: NestExpressApplication) {
  try {
    // Optional dependency — install `compression` for gzip in production.
     
    const compression = require('compression') as typeof import('compression');
    app.use(compression());
  } catch {
    Logger.warn(
      'compression package not installed; API responses will not be gzipped',
    );
  }
}

if (process.env['NODE_ENV'] !== 'production') {
  const emailProvider =
    process.env['EMAIL_PROVIDER'] ||
    (process.env['RESEND_API_KEY']
      ? 'resend'
      : process.env['MAILTRAP_API_TOKEN']
        ? 'mailtrap'
        : 'log');
  Logger.log(
    `[env] ${loadedEnvPath ?? 'No .env file found'} (Email: ${emailProvider}, OpenAI: ${
      process.env['OPENAI_API_KEY'] ? 'configured' : 'missing'
    })`,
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

  app.set('trust proxy', 1);
  app.setGlobalPrefix(API_PREFIX);
  tryEnableCompression(app);
  app.useBodyParser('json', { limit: '4mb' });
  app.useBodyParser('urlencoded', { limit: '4mb', extended: true });
  app.use(cookieParser());
  if (process.env['NODE_ENV'] !== 'production') {
    app.useStaticAssets(join(process.cwd(), 'uploads'), {
      prefix: `/${API_PREFIX}/uploads/`,
    });
  }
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
  app.enableShutdownHooks();

  const port = process.env['PORT'] || 3000;
  await app.listen(port);
  Logger.log(
    `Application is running on: http://localhost:${port}/${API_PREFIX}`,
  );
}

bootstrap();
