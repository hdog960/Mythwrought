import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {accessSync,constants,readFileSync,realpathSync,statSync} from 'node:fs';
import {createRequire} from 'node:module';

const digest=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
const launcher=new URL('../../tests/civ-ordinary-theater-admission-browser.mjs',import.meta.url);
export function installedBrowserDependency({requireFromLauncher,env=process.env}={}){
 assert.equal(typeof requireFromLauncher,'function','Supply exact installed runner resolver');
 const module=realpathSync(requireFromLauncher.resolve('playwright'));
 const packageFile=realpathSync(requireFromLauncher.resolve('playwright/package.json'));
 const {chromium}=requireFromLauncher('playwright');
 assert.equal(typeof chromium?.launchPersistentContext,'function','Playwright Chromium is unavailable');
 const executablePath=realpathSync(env.CHROMIUM_EXECUTABLE_PATH||chromium.executablePath());
 assert(statSync(executablePath).isFile(),'Chromium must resolve to a real executable file');
 accessSync(executablePath,constants.X_OK);
 return {chromium,executablePath,identity:{version:JSON.parse(readFileSync(packageFile)).version,
  moduleSha256:digest(module),packageSha256:digest(packageFile),executableSha256:digest(executablePath)}};
}

export function ordinaryTheaterBrowserDependency({requireFromLauncher=createRequire(launcher),env=process.env}={}){return installedBrowserDependency({requireFromLauncher,env});}
