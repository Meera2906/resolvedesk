// Runs the API tests against a throwaway database so dev data is never touched.
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';

const env = { ...process.env, DATABASE_URL: 'file:./test.db' };
const run = (args) => execFileSync(process.execPath, args, { stdio: 'inherit', env });
rmSync('test.db', { force: true });
try {
  run(['scripts/db-setup.js']);
  run(['--test', 'tests/tickets.test.js']);
} catch {
  process.exitCode = 1;
} finally {
  rmSync('test.db', { force: true });
}
