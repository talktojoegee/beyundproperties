#!/bin/sh
set -e

# Dedicated migrate ECS tasks set RUN_MIGRATIONS=true and should exit after deploy.
# The long-running API service sets RUN_MIGRATIONS=false.
if [ "${RUN_MIGRATIONS:-false}" = "true" ]; then
  echo "Running database migrations..."
  npx prisma migrate deploy
  echo "Migrations finished; exiting."
  exit 0
fi

# One-off seed tasks: RUN_SEEDS=true (see terraform/scripts/run-seeds.sh)
if [ "${RUN_SEEDS:-false}" = "true" ]; then
  echo "Running platform seed bootstrap..."
  node libs/backend/database/prisma/seed/bootstrap-prod.mjs
  echo "Seed finished; exiting."
  exit 0
fi

exec "$@"
