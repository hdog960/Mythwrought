import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
try{const page=await browser.newPage();await page.goto('http://127.0.0.1:4173/tests/age-of-unification-s58-fixture.html');const result=await page.evaluate(async()=>{const m=await import('/tests/age-of-unification-s59-coupled.browser.mjs');return m.run();});console.log('S59 coupled browser',JSON.stringify(result));}finally{await browser.close();}
