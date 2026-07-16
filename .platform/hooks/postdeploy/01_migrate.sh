#!/bin/sh
set -e

cd /var/app/current

if [ -n "$DATABASE_URL" ]; then
  npm run prisma:deploy
fi
