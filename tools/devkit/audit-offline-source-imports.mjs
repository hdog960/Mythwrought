import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { posix, resolve } from 'node:path';

const [foundry, ...extra] = process.argv.slice(2);
if (!foundry || extra.length) throw Error('Pass the local Foundry checkout with its dependencies installed.');
const typescript = createRequire(resolve(foundry, 'package.json'))('typescript');
const root = new URL('../../', import.meta.url);
const { assets } = JSON.parse(await readFile(new URL('nonblock-stage-assets.json', root), 'utf8'));
const paths = new Set(Object.keys(assets));
const modules = [...paths].filter(path => path.endsWith('.mjs'));
const missing = [], computed = [];
let relativeImports = 0;

for (const path of modules) {
  const source = await readFile(new URL(path, root), 'utf8');
  const script = typescript.createSourceFile(path, source, typescript.ScriptTarget.Latest, true, typescript.ScriptKind.JS);
  function scan(node) {
    let specifier;
    if (typescript.isImportDeclaration(node) || typescript.isExportDeclaration(node)) specifier = node.moduleSpecifier;
    if (typescript.isCallExpression(node) && node.expression.kind === typescript.SyntaxKind.ImportKeyword) {
      specifier = node.arguments[0];
      if (!specifier || !typescript.isStringLiteralLike(specifier)) {
        computed.push({ path, line: script.getLineAndCharacterOfPosition(node.getStart(script)).line + 1 });
      }
    }
    if (specifier && typescript.isStringLiteralLike(specifier) && specifier.text.startsWith('.')) {
      const target = './' + posix.join(posix.dirname(path), specifier.text);
      relativeImports++;
      if (!paths.has(target)) {
        missing.push({ path, target, line: script.getLineAndCharacterOfPosition(specifier.getStart(script)).line + 1 });
      }
    }
    typescript.forEachChild(node, scan);
  }
  scan(script);
}

console.log(JSON.stringify({ parser: typescript.version, modules: modules.length, relativeImports, missing, computed }, null, 2));
if (missing.length) process.exitCode = 1;
