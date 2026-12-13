import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
function value(name) {
  const index = args.indexOf(name);
  return index === -1 ? null : args[index + 1];
}
const stagingDir = value('--staging-dir');
const gcsUri = value('--gcs-uri');
if (!stagingDir || !gcsUri || !args.includes('--confirm-upload')) {
  console.error('Usage: node scripts/upload-scheduled-drafts.mjs --staging-dir DIR --gcs-uri gs://BUCKET [--confirm-upload]');
  process.exit(2);
}
if (!fs.existsSync(path.join(stagingDir, '_schedule.json'))) throw new Error('_schedule.json がありません。先に予定表を作成してください');
const result = spawnSync('gcloud', ['storage', 'cp', '--recursive', stagingDir, gcsUri], { stdio: 'inherit' });
if (result.error) throw result.error;
process.exit(result.status ?? 1);
