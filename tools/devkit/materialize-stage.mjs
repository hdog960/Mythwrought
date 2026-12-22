import { execFile } from 'node:child_process';
import { constants } from 'node:fs';
import { createHash } from 'node:crypto';
import { chmod, copyFile, lstat, link, mkdir, mkdtemp, readFile, rename, rm, unlink, writeFile } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { promisify } from 'node:util';
import { auditCatalogRelease } from './catalog-handoff.mjs';

const [arg, ...options] = process.argv.slice(2);
const priorArg = options.find(option => /^--reuse=.+$/.test(option));
const sourceArg = options.find(option => /^--source-ref=[a-f0-9]{40}$/.test(option));
const catalogBaseArg = options.find(option => /^--catalog-base=[a-f0-9]{40}$/.test(option));
if (!arg || catalogBaseArg&&!sourceArg || options.length !== Number(Boolean(priorArg)) + Number(Boolean(sourceArg)) + Number(Boolean(catalogBaseArg)))
  throw Error('Pass STAGE_DIRECTORY, optionally --reuse=IMMUTABLE_STAGE_DIRECTORY and --source-ref=EXACT_COMMIT_SHA [--catalog-base=EXACT_PRIOR_COMMIT]');
const stage = resolve(arg);
const prior = priorArg && resolve(priorArg.slice('--reuse='.length));
const sourceCommit = sourceArg?.slice('--source-ref='.length);
const git = promisify(execFile);
if (sourceCommit) {
  const {stdout} = await git('git', ['cat-file', '-t', sourceCommit]);
  if (stdout.trim() !== 'commit') throw Error('Stage source must be an exact local commit');
}
// Real catalog-pack preflight: exact append-only source and every Git asset are verified before making a directory.
const catalogHandoff=catalogBaseArg ? auditCatalogRelease({base:catalogBaseArg.slice('--catalog-base='.length),commit:sourceCommit}) : null;
async function readProduct(relative) {
  if (sourceCommit) {
    const {stdout} = await git('git', ['cat-file', 'blob', sourceCommit + ':' + relative],
      {encoding:'buffer', maxBuffer:Infinity});
    return stdout;
  }
  return readFile(relative);
}
const manifestName = 'nonblock-stage-assets.json';
const manifest = await readProduct(manifestName);
const { version, assets } = JSON.parse(manifest);
const inventory = Object.entries(assets);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
if (!/^\d{8}-v\d+$/.test(version) || !inventory.length || !Object.hasOwn(assets, './') || inventory.some(([path, sha]) =>
  !/^\.\/[\w./-]*$/.test(path) || path.includes('..') || path !== './' && path.endsWith('/') || !/^[a-f0-9]{64}$/.test(sha)))
  throw Error('Invalid generated stage manifest');
if (Object.hasOwn(assets, './index.html') && assets['./index.html'] !== assets['./'])
  throw Error('Stage shell entries disagree');
const entries = inventory.filter(([path]) => path !== './index.html');
const previousAssets = prior ? JSON.parse(await readFile(resolve(prior, manifestName))).assets : {};
if (await lstat(stage).then(() => true, error => { if (error.code !== 'ENOENT') throw error; return false; }))
  throw Error('The stage directory already exists');

const copy = (source, target) => copyFile(source, target, constants.COPYFILE_FICLONE | constants.COPYFILE_EXCL);
async function reuseAsset(source, target, sha) {
  const stat = await lstat(source).catch(error => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (!stat?.isFile()) return null;
  let shared = false;
  // Writable legacy stages may share inodes with their source checkout.
  if ((stat.mode & 0o222) === 0) {
    try {
      await link(source, target);
      shared = true;
    } catch (error) {
      if (!['EXDEV', 'EPERM', 'ENOTSUP', 'EMLINK'].includes(error.code)) throw error;
    }
  }
  if (!shared) await copy(source, target);
  const bytes = await readFile(target);
  if (digest(bytes) === sha) return { bytes, shared };
  await unlink(target);
  return null;
}

const temporary = await mkdtemp(resolve(dirname(stage), '.' + basename(stage) + '-'));
let linked = 0, copied = 0, assetBytes = 0;
let recoverySha256, recoveryModuleSha256;
try {
  for (let first = 0; first < entries.length; first += 32) {
    const batch = await Promise.allSettled(entries.slice(first, first + 32).map(async ([path, sha]) => {
      const relative = path === './' ? 'index.html' : path;
      const target = resolve(temporary, relative);
      const reusable = prior && previousAssets[path] === sha;
      await mkdir(dirname(target), { recursive: true });
      const reused = reusable ? await reuseAsset(resolve(prior, relative), target, sha) : null;
      let bytes = reused?.bytes;
      if (!reused) {
        if (sourceCommit) {
          bytes = catalogHandoff ? await readFile(relative) : await readProduct(relative);
          await writeFile(target, bytes, {flag:'wx', mode:0o444});
        } else {
          await copy(resolve(relative), target);
          bytes = await readFile(target);
        }
        if (digest(bytes) !== sha) throw Error('Stage asset bytes differ from the manifest: ' + path);
      }
      assetBytes += bytes.byteLength;
      if (reused?.shared) linked++;
      else {
        await chmod(target, 0o444);
        copied++;
      }
    }));
    const failed = batch.find(result => result.status === 'rejected');
    if (failed) throw failed.reason;
  }
  // The worker's network recovery page is served outside the offline cache.
  if (Object.hasOwn(assets, './sw-m5.js')) {
    const worker = await readFile(resolve(temporary, 'sw-m5.js'), 'utf8');
    if (worker.includes("new URL('recover.html',root)")) {
      const release = /^const ASSET_RELEASE='([^']+)';$/m.exec(worker)?.[1];
      const cached = Object.hasOwn(assets, './recover.html');
      const target = resolve(temporary, 'recover.html');
      const recovery = await (cached ? readFile(target) : readProduct('recover.html'));
      const html = recovery.toString();
      if (!release || !html.includes('data-mw-release="' + release + '"'))
        throw Error('Stage recovery document does not match the verified worker release');
      if (!html.includes('src="./recover.mjs"')) throw Error('Stage recovery document does not reference its recovery module');
      const moduleTarget = resolve(temporary, 'recover.mjs');
      const moduleCached = Object.hasOwn(assets, './recover.mjs');
      const module = await (moduleCached ? readFile(moduleTarget) : readProduct('recover.mjs'));
      if (!module.length) throw Error('Stage recovery module is empty');
      if (!cached) await writeFile(target, recovery, { flag: 'wx', mode: 0o444 });
      if (!moduleCached) await writeFile(moduleTarget, module, { flag: 'wx', mode: 0o444 });
      recoverySha256 = digest(recovery);
      recoveryModuleSha256 = digest(module);
    }
  }
  await writeFile(resolve(temporary, manifestName), manifest, { flag: 'wx', mode: 0o444 });
  await rename(temporary, stage);
} catch (error) {
  await rm(temporary, { recursive: true, force: true });
  throw error;
}
console.log(JSON.stringify({ version, assets: inventory.length, files: entries.length, assetBytes, linked, copied,
  sourceCommit, manifestSha256: digest(manifest), recoverySha256, recoveryModuleSha256,
  ...(catalogHandoff&&{catalogHandoff}) }));
