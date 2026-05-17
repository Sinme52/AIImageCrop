import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const target = join(root, 'public', 'bg-removal');
const packageJson = JSON.parse(
  await import('node:fs/promises').then((fs) =>
    fs.readFile(join(root, 'node_modules', '@imgly', 'background-removal', 'package.json'), 'utf8')
  )
);
const version = packageJson.version;
const sourceUrl = `https://staticimgly.com/@imgly/background-removal-data/${version}/package.tgz`;
const archive = join(tmpdir(), `background-removal-data-${version}.tgz`);
const extractDir = join(tmpdir(), `background-removal-data-${version}`);
const marker = join(target, '.asset-version');

if (
  existsSync(marker) &&
  readFileSync(marker, 'utf8').trim() === version &&
  existsSync(join(target, 'resources.json'))
) {
  console.log(`Background-removal assets ${version} already exist in ${target}`);
  process.exit(0);
}

console.log(`Downloading local AI assets: ${sourceUrl}`);

const response = await fetch(sourceUrl);

if (!response.ok) {
  throw new Error(`Failed to download background-removal assets: ${response.status} ${response.statusText}`);
}

writeFileSync(archive, Buffer.from(await response.arrayBuffer()));
rmSync(extractDir, { recursive: true, force: true });
mkdirSync(extractDir, { recursive: true });
execFileSync('tar', ['-xzf', archive, '-C', extractDir], { stdio: 'inherit' });

const source = join(extractDir, 'package', 'dist');
mkdirSync(target, { recursive: true });
rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });

for (const file of readdirSync(source)) {
  copyFileSync(join(source, file), join(target, file));
}

writeFileSync(marker, `${version}\n`);
console.log(`Copied background-removal assets ${version} to ${target}`);
