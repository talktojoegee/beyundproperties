import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'libs/backend/database/prisma/schema.prisma',
  migrations: {
    path: 'libs/backend/database/prisma/migrations',
    seed: 'tsx --tsconfig tsconfig.base.json libs/backend/database/prisma/seed/index.ts',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
