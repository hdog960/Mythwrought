import { createRequire, registerHooks } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const dependency = pathToFileURL(require.resolve('playwright')).href;
const shim = 'data:text/javascript,' + encodeURIComponent(
  `import playwright from ${JSON.stringify(dependency)}; export const chromium = { launch: options => playwright.chromium.launch({...options, executablePath:'/usr/bin/chromium'}) };`
);
registerHooks({ resolve(specifier, context, next) {
  return specifier === 'playwright' ? { url: shim, shortCircuit: true } : next(specifier, context);
}});
await import(pathToFileURL(resolve(process.argv[2])).href);
