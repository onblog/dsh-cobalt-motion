// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Martin

/**
 * Pre-publish consistency check: manifest, locale, detail, icon, screenshots,
 * bundle registration and source hygiene. Node built-ins only, so it runs in
 * CI and before npm publish without installing anything.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const problems = [];
const fail = (message) => problems.push(message);
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const exists = (file) => fs.existsSync(path.join(root, file));
const size = (file) => fs.statSync(path.join(root, file)).size;

const manifest = JSON.parse(read('package.json'));

const requiredFiles = [
  'LICENSE',
  'README.md',
  'README.zh-CN.md',
  'CHANGELOG.md',
  'SECURITY.md',
  'AGENTS.md',
  '.npmrc',
  '.gitignore',
  '.editorconfig',
  '.gitattributes',
  'cordis.patch.yml',
  'icon.svg',
  'detail/DETAIL.md',
  'detail/DETAIL.zh.md',
  'screenshots.json',
];
for (const file of requiredFiles) if (!exists(file)) fail(`missing ${file}`);

if (manifest.license !== 'AGPL-3.0-only') fail('license must be AGPL-3.0-only');
if (manifest.private === true) fail('package must be publishable (remove private)');
if (!/^dsh-[a-z0-9-]+$/.test(manifest.name)) fail('package name must be a lowercase dsh-* slug');
if (!manifest.description) fail('package description is required');
if (!/^\d+\.\d+\.\d+$/.test(manifest.version)) fail('a semantic version is required');
if (!manifest.author?.name || !manifest.author?.email) fail('author name and email are required');
if (!manifest.author.url) fail('author url is required');
if (!manifest.repository?.url?.includes(`github.com/onblog/${manifest.name}`)) {
  fail(`repository.url must point at github.com/onblog/${manifest.name}`);
}
if (!manifest.bugs?.url?.startsWith('https://github.com/onblog/')) fail('bugs.url must point at the GitHub repository');

for (const [subpath, target] of Object.entries(manifest.exports ?? {})) {
  if (target.includes('*')) continue;
  if (!exists(target.replace(/^\.\//, ''))) fail(`exports["${subpath}"] points at missing ${target}`);
}

if (manifest.dsh?.manifestVersion !== 1) fail('dsh.manifestVersion must be 1');
if (!manifest.dsh?.displayName) fail('dsh.displayName is required');
if (!manifest.dsh?.description) fail('dsh.description is required');
if (manifest.dsh?.bundle?.patch !== './cordis.patch.yml') fail('dsh.bundle.patch must be ./cordis.patch.yml');
if (manifest.dsh?.client?.platform !== 'web') fail('dsh.client.platform must be web');
if (manifest.dsh?.client?.immediately !== true) fail('dsh.client.immediately must be true');
if (!manifest.dsh?.client?.inject?.includes('@deepseek-ai/dsh-client-ui-conversation')) {
  fail('dsh.client.inject must include @deepseek-ai/dsh-client-ui-conversation');
}
if (!manifest.engines?.dsh) fail('engines.dsh is required');
if (manifest.dsh?.engines?.dsh !== manifest.engines?.dsh) fail('dsh.engines.dsh must equal engines.dsh');
if (String(manifest.engines?.dsh).startsWith('workspace:')) fail('engines.dsh must not use workspace:');
if (!manifest.engines?.node) fail('engines.node is required');

for (const platform of ['darwin', 'linux', 'win32']) {
  if (!manifest.dsh?.bundle?.platforms?.includes(platform)) fail(`dsh.bundle.platforms must include ${platform}`);
}
for (const script of ['preinstall', 'install', 'postinstall']) {
  if (manifest.scripts?.[script]) fail(`install-time script "${script}" is not allowed`);
}
if (manifest.scripts?.prepublishOnly !== 'npm run check') fail('prepublishOnly must run "npm run check"');
if (manifest.publishConfig?.registry !== 'https://registry.npmjs.org/') fail('publishConfig.registry must be the public npm registry');
if (manifest.publishConfig?.access !== 'public') fail('publishConfig.access must be public');
if (manifest.dependencies && Object.keys(manifest.dependencies).length > 0) fail('this plugin must not add runtime dependencies');

const requiredPacked = [
  'index.js',
  'client.js',
  'cordis.patch.yml',
  'icon.svg',
  'locale',
  'detail',
  'docs',
  'screenshots.json',
  'README.md',
  'README.zh-CN.md',
  'CHANGELOG.md',
  'LICENSE',
];
for (const entry of requiredPacked) {
  if (!manifest.files?.includes(entry)) fail(`files[] must include ${entry}`);
}

const patch = read('cordis.patch.yml');
if (!patch.includes(`name: ${manifest.name}`)) fail(`cordis.patch.yml must reference the package name ${manifest.name}`);
if (!patch.includes('id: dsh-cobalt-motion')) fail('cordis.patch.yml must insert the dsh-cobalt-motion row');

const client = read('client.js');
const registration = /id:\s*'([^']+)'/.exec(client)?.[1];
if (registration !== manifest.name) fail(`client module id must equal the package name: expected ${manifest.name}, found ${registration}`);
if (!client.includes("ctx.slots.inject('shell.overlay'")) fail('client must register the page Frame slot');
if (!client.includes("ctx.slots.inject('conversation.composer.dock'")) fail('client must register the session effects slot');
if (!client.includes('prefers-reduced-motion: reduce')) fail('client must respect prefers-reduced-motion');

for (const file of ['index.js', 'client.js', 'test/completion.test.mjs', 'scripts/verify.mjs']) {
  const source = read(file);
  if (!source.startsWith('// SPDX-License-Identifier: AGPL-3.0-only\n// Copyright (C) 2026 Martin')) {
    fail(`${file} must start with the AGPL-3.0-only SPDX header`);
  }
  if (/[\u3400-\u9fff]/.test(source)) fail(`${file} contains CJK text; code and comments should be English-only`);
  if (/\/Users\/|\/home\/[A-Za-z0-9._-]+\//.test(source)) fail(`${file} contains a private filesystem path`);
}

for (const [language, detail] of [['en', 'detail/DETAIL.md'], ['zh', 'detail/DETAIL.zh.md']]) {
  const file = `locale/${language}.json`;
  if (!exists(file)) {
    fail(`missing ${file}`);
    continue;
  }
  const locale = JSON.parse(read(file));
  if (!locale.meta?.title || !locale.meta?.description) fail(`${file} needs meta.title and meta.description`);
  if (locale.meta?.detail !== detail) fail(`${file} meta.detail must be ${detail}`);
  if (!exists(detail)) fail(`${file} points at a missing detail document`);
}
for (const detail of ['detail/DETAIL.md', 'detail/DETAIL.zh.md']) {
  if (exists(detail) && size(detail) > 1024 * 1024) fail(`${detail} exceeds the 1 MiB detail limit`);
}

const icon = read('icon.svg');
if (!icon.startsWith('<svg') || !icon.includes('viewBox')) fail('icon.svg is not a valid SVG');
if (size('icon.svg') > 256 * 1024) fail('icon.svg exceeds the 256 KiB icon limit');

const screenshots = JSON.parse(read('screenshots.json'));
if (!Array.isArray(screenshots) || screenshots.length === 0) fail('screenshots.json must list at least one image');
for (const image of screenshots ?? []) {
  if (!exists(image)) {
    fail(`screenshot does not exist: ${image}`);
  } else if (size(image) > 200 * 1024) {
    fail(`${image} exceeds the 200 KiB page-image budget`);
  }
}

if (exists('package-lock.json')) {
  const lock = read('package-lock.json');
  if (/registry\.npmmirror\.com|registry\.taobao\.org|mirrors\.cloud\.tencent\.com/.test(lock)) {
    fail('package-lock.json contains a non-official npm registry');
  }
}

if (problems.length) {
  console.error(`verify failed (${problems.length}):`);
  for (const problem of problems) console.error(` - ${problem}`);
  process.exitCode = 1;
} else {
  console.log(`verify ok: ${manifest.name}@${manifest.version}`);
}
