import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const pkg = require.resolve('wrangler/package.json');
const cli = join(dirname(pkg), require(pkg).bin.wrangler);
const template = readFileSync('wrangler.toml', 'utf8');
const field = /^database_id\s*=\s*"([^"]+)"/m;
const configured = template.match(field)?.[1];
if (!configured) throw new Error('wrangler.toml 缺少 database_id');

// Workers Builds supplies the ID at deploy time. Keep existing local installs usable.
const placeholder = '00000000-0000-0000-0000-000000000000';
const localFile = '.d1-database-id';
const id = (process.env.D1_DATABASE_ID ??
  (configured === placeholder && existsSync(localFile) ? readFileSync(localFile, 'utf8') : configured)
).trim();
if (id === placeholder || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) {
  console.error('请在 Workers 构建变量中设置有效的 D1_DATABASE_ID，或使用 npm run deploy:all 首次部署。');
  process.exit(1);
}

// Keep the config beside the template: assets, entry point and migrations are relative to it.
const config = `.wrangler-d1-${randomUUID()}.toml`;
writeFileSync(config, template.replace(field, `database_id = "${id}"`), { flag: 'wx', mode: 0o600 });
try {
  const result = spawnSync(process.execPath, [cli, ...process.argv.slice(2), '--config', config], {
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  unlinkSync(config);
}
