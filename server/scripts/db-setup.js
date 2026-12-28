import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { createClient } from '@libsql/client';

const url = process.env.DATABASE_URL || 'file:./dev.db';
const db = createClient({ url });
await db.executeMultiple(await readFile(new URL('../prisma/migrations/0001_init/migration.sql', import.meta.url), 'utf8'));
db.close();
console.log(`Database ready: ${url}`);
