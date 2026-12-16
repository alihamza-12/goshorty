// Simulate late JavaScript hydration; all network responses are local or intercepted.
import {chromium} from 'playwright';import {spawn} from 'node:child_process';import assert from 'node:assert/strict';
const port=19836,base=`http://127.0.0.1:${port}`,env={...process.env,NODE_ENV:'production',MONGODB_URI:'',REGCHECK_USERNAME:'',REGCHECK_USERNAMES:'',VEHICLE_REGISTRY_OWNER_ID:''};
const server=spawn('node',['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p',String(port)],{env,stdio:['ignore','pipe','pipe']});let output='',browser;server.stdout.on('data',d=>output+=d);server.stderr.on('data',d=>output+=d);
try{
 await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error(output)),30000);server.stdout.on('data',d=>{if(String(d).includes('Ready')){clearTimeout(t);resolve()}});server.on('exit',()=>reject(Error(output)))});
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:390,height:844}});let lastChunk=0,chunkCount=0;
 await page.route('**/_next/static/chunks/**/*.js',async route=>{chunkCount++;await new Promise(done=>setTimeout(done,2400));lastChunk=Date.now();await route.continue()});
 await page.route('**/api/auth/session',async route=>{await new Promise(done=>setTimeout(done,2200));await route.fulfill({status:401,body:'{}'})});
 await page.goto(base+'/',{waitUntil:'domcontentloaded'});const fallback=page.locator('.startup-fallback');await fallback.waitFor({state:'visible',timeout:3500});assert.equal(await fallback.locator('.loading-shimmer').count(),0);assert(await fallback.locator('.loading-overlay-spinner').isVisible());assert.equal(await fallback.locator('svg').count(),0);await page.locator('.startup-gate').waitFor({state:'detached',timeout:10000});
 assert(chunkCount>0);assert(Date.now()-lastChunk<1400,'startup should not restart its full animation timer after late hydration');
 const overlay=page.locator('.loading-overlay:visible');await overlay.waitFor();assert.equal(await overlay.locator('.loading-shimmer').count(),0);assert.equal(await overlay.locator('svg').count(),0);assert.equal(await overlay.evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0.38)');
 await page.getByRole('link',{name:'Already have an account? Sign in'}).waitFor();assert.equal(await page.locator('.loading-shimmer').count(),0);
 console.log('PASS delayed hydration, CSS-only spinner fallback, smooth startup and real UI after response');
}finally{if(browser)await browser.close();server.kill('SIGTERM')}
