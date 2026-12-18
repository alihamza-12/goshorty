// Next's instant-navigation validator needs the normal browser cache. Do not use
// Playwright route interception here: it disables the cache and masks insights.
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const port=19832,base=`http://127.0.0.1:${port}`;
// Explicit blanks override any .env.local values: this test must not touch live services.
const env={...process.env,NODE_ENV:'development',MONGODB_URI:'',GOSHORTY_AUTH_SECRET:'',REGCHECK_USERNAME:'',REGCHECK_USERNAMES:'',VEHICLE_REGISTRY_OWNER_ID:'',NEXT_TELEMETRY_DISABLED:'1'};
const server=spawn('node',['node_modules/next/dist/bin/next','dev','--hostname','127.0.0.1','--port',String(port)],{env,stdio:['ignore','pipe','pipe']});
let output='',browser;server.stdout.on('data',d=>output+=d);server.stderr.on('data',d=>output+=d);
try{
 await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error(output)),30000);server.stdout.on('data',d=>{if(String(d).includes('Ready')){clearTimeout(t);resolve()}});server.on('exit',()=>reject(Error(output)))});
 browser=await chromium.launch({headless:true});
 for(const path of ['/','/sign-in','/quote','/account']){
  const page=await browser.newPage(),errors=[];
  page.on('console',message=>{if(message.type()==='error'&&message.text().includes('dropped from rendering'))errors.push(message.text())});
  page.on('pageerror',error=>{if(error.message.includes('dropped from rendering'))errors.push(error.message)});
  await page.goto(base+path,{waitUntil:'load'});
  await page.locator('.startup-gate .splash').waitFor();
  await page.waitForTimeout(3000);
  const buttons=await page.locator('nextjs-portal').locator('button').allTextContents();
  assert.deepEqual(errors,[],`Instant navigation dropped a segment on ${path}`);
  assert(!buttons.some(text=>/\d+ Insight/.test(text)),`Next devtools reports an insight on ${path}: ${buttons}`);
  await page.close();
 }
 console.log('PASS Next.js dev instant-navigation validation, direct loads and startup');
}finally{if(browser)await browser.close();server.kill('SIGTERM')}
