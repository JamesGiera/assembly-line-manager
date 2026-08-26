import * as path from 'node:path';
import * as dotenv from 'dotenv';

// The integration tests must never touch the development database, so the
// test-only DATABASE_URL is loaded before Nest's ConfigModule sees the process
// environment (dotenv does not overwrite variables that are already set).
dotenv.config({ path: path.resolve(__dirname, '..', '.env.test'), override: true });

jest.setTimeout(30_000);
