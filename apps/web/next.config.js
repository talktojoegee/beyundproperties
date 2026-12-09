//@ts-check

const { withSentryConfig } = require('@sentry/nextjs/config');
const path = require('path');

const workspaceRoot = path.join(__dirname, '../..');

function buildImageRemotePatterns() {
  /** @type {import('next/dist/shared/lib/image-config').RemotePattern[]} */
  const patterns = [];
  const seen = new Set();

  const sources = [
    process.env.NEXT_PUBLIC_API_URL,
    process.env.API_URL,
    'http://localhost:3002/api/v1',
    'http://localhost:3000/api/v1',
  ].filter(Boolean);

  for (const source of sources) {
    try {
      const base = String(source).replace(/\/api\/v1\/?$/, '');
      const url = new URL(base);
      const key = `${url.protocol}//${url.host}`;
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      /** @type {'http' | 'https' | undefined} */
      const protocol =
        url.protocol === 'http:'
          ? 'http'
          : url.protocol === 'https:'
            ? 'https'
            : undefined;
      patterns.push({
        protocol,
        hostname: url.hostname,
        ...(url.port ? { port: url.port } : {}),
        pathname: '/**',
      });
    } catch {
      // ignore invalid URLs
    }
  }

  if (patterns.length === 0) {
    patterns.push({
      protocol: 'http',
      hostname: 'localhost',
      port: '3002',
      pathname: '/**',
    });
  }

  return patterns;
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  outputFileTracingRoot: workspaceRoot,
  turbopack: {
    root: workspaceRoot,
  },
  // Next 16.2 restores Turbopack's dev cache and then leaks PostCSS workers
  // until the machine runs out of memory. Keep this off in dev.
  experimental: {
    turbopackFileSystemCacheForDev: false,
  },
  images: {
    remotePatterns: buildImageRemotePatterns(),
  },
  async rewrites() {
    return [
      {
        source: '/properties',
        destination: '/dashboard/properties',
      },
      {
        source: '/properties/:path*',
        destination: '/dashboard/properties/:path*',
      },
    ];
  },
  // Temporary escape hatch for production Docker images while UI type debt is cleaned up.
  // Set NEXT_IGNORE_BUILD_ERRORS=1 in the image build only — keep local `next build` strict by default.
  typescript: {
    ignoreBuildErrors: process.env.NEXT_IGNORE_BUILD_ERRORS === '1',
  },
};

module.exports = withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  widenClientFileUpload: true,
  sourcemaps: {
    disable: !process.env.SENTRY_AUTH_TOKEN,
  },
  webpack: {
    treeshake: {
      removeDebugLogging: true,
    },
  },
});
