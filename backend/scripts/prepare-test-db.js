/* eslint-disable no-console -- this is a CLI helper, its output is the point */
// Applies the migrations to the database configured in .env.test before the
// integration tests run, creating that database if it does not exist yet.
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');

const root = path.resolve(__dirname, '..');
const envTestPath = path.join(root, '.env.test');

if (!fs.existsSync(envTestPath)) {
  console.error('Missing .env.test — copy .env.test.example and adjust DATABASE_URL.');
  process.exit(1);
}

require('dotenv').config({ path: envTestPath, override: true, quiet: true });

if (!process.env.DATABASE_URL) {
  console.error('.env.test does not define DATABASE_URL.');
  process.exit(1);
}

console.log(`Preparing test database: ${process.env.DATABASE_URL.replace(/:[^:@/]*@/, ':****@')}`);

// Resolve the Prisma CLI entry point and run it with the current Node binary.
// Spawning `npx` directly is not portable: on Windows it is a .cmd file, which
// recent Node versions refuse to execute without a shell.
const prismaManifestPath = require.resolve('prisma/package.json');
const prismaCli = path.join(path.dirname(prismaManifestPath), require(prismaManifestPath).bin.prisma);

execFileSync(process.execPath, [prismaCli, 'migrate', 'deploy'], {
  cwd: root,
  stdio: 'inherit',
  env: process.env,
});
