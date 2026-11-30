import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage();page.on('pageerror',e=>console.error(e));
 await page.goto('http://127.0.0.1:4173/tests/age-of-unification-s58-fixture.html');
 const result=await page.evaluate(async()=>{const m=await import('/tests/age-of-unification-s58-settlement.browser.mjs');return m.run();});
 console.log('S58 browser settlement',JSON.stringify(result));
}finally{await browser.close();}
