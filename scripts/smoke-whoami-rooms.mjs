/**
 * Wrapper: runs the TypeScript smoke against the real Who Am I room module.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const runner = path.join(root, 'scripts/smoke-whoami-rooms.mts');
const tsxCmd = path.join(root, 'backend/node_modules/.bin/tsx.cmd');
const tsxBin = path.join(root, 'backend/node_modules/.bin/tsx');

function run(cmd, args, opts = {}) {
  return spawnSync(cmd, args, { encoding: 'utf8', cwd: root, ...opts });
}

let r = run(process.platform === 'win32' ? tsxCmd : tsxBin, [runner]);
if (r.error || r.status === null) {
  r = run('npx', ['tsx', runner], { cwd: path.join(root, 'backend'), shell: true });
}

process.stdout.write(r.stdout || '');
process.stderr.write(r.stderr || '');
if (r.status !== 0) process.exit(r.status || 1);
