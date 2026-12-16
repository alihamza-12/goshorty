// Fabricated data and loopback only. Never contacts live APIs or customer DB.
import {chromium} from 'playwright';import {spawn} from 'node:child_process';import assert from 'node:assert/strict';
const port=19828,base=`http://127.0.0.1:${port}`,env={...process.env,NODE_ENV:'production'};delete env.MONGODB_URI;
const server=spawn('node',['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p',String(port)],{env,stdio:['ignore','pipe','pipe']});let output='',browser;server.stdout.on('data',d=>output+=d);server.stderr.on('data',d=>output+=d);
try{
 await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error(output)),30000);server.stdout.on('data',d=>{if(String(d).includes('Ready')){clearTimeout(t);resolve()}});server.on('exit',()=>reject(Error(output)))});
 browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:390,height:844}});await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());const p=await context.newPage();
 await p.route('**/api/auth/session',r=>r.fulfill({status:401,body:'{}'}));await p.route('**/api/customer/quote-profile',r=>r.fulfill({status:401,body:'{}'}));await p.route('**/api/vehicle-logo',r=>r.fulfill({status:200,body:'{"success":true,"logo":null}'}));
 async function settled(page=p){await page.waitForFunction(()=>[...document.querySelectorAll('.loading-overlay')].every(el=>getComputedStyle(el).display==='none'||getComputedStyle(el).visibility==='hidden'))}
 async function startup(){await p.locator('.startup-gate .splash').waitFor();assert.equal(await p.locator('.loading-overlay:visible').count(),0)}
 async function linkAndSpinner(link){const [overlay]=await Promise.all([p.locator('.loading-overlay:visible').first().waitFor().then(()=>true),link.click()]);assert(overlay);assert.equal(await p.locator('.startup-gate').count(),0);assert.equal(await p.locator('.loading-overlay:visible').count(),1)}
 await p.goto(base+'/');await startup();await p.getByRole('link',{name:'Already have an account? Sign in'}).waitFor();
 await linkAndSpinner(p.getByRole('link',{name:'Already have an account? Sign in'}));await p.waitForURL('**/sign-in');await p.getByRole('heading',{name:'Be on your way'}).waitFor();await settled();assert.equal(await p.locator('.loading-overlay:visible').count(),0);
 await p.reload();await startup();await p.getByRole('heading',{name:'Be on your way'}).waitFor();
 await linkAndSpinner(p.getByRole('link',{name:'Forgot your password?'}));await p.waitForURL('**/forgot-password');await p.getByRole('heading',{name:'Forgot your password?'}).waitFor();
 const waiting=p.locator('.loading-overlay:visible').first().waitFor();await p.goBack();await waiting;assert.equal(await p.locator('.startup-gate').count(),0);await p.getByRole('heading',{name:'Be on your way'}).waitFor();
 // A full document load directly at quote also plays startup; in-app back uses spinner.
 const draft={vehicle:{registration:'TEST123',make:'BMW',model:'Example',year:2020,fuelType:'PETROL'}};await p.evaluate(d=>sessionStorage.setItem('goshorty-quote-draft-v1',JSON.stringify(d)),draft);await p.goto(base+'/quote');await startup();await p.getByRole('heading',{name:'Get your quote'}).waitFor();
 const loading=p.locator('.loading-overlay:visible').first().waitFor();await p.getByRole('button',{name:'Go back'}).click();await loading;assert.equal(await p.locator('.startup-gate').count(),0);await p.getByRole('link',{name:'Already have an account? Sign in'}).waitFor();await settled();assert.equal(await p.locator('[inert]').count(),0);
 await context.close();
 // Signed-in startup restores session straight to account; simultaneous loaders remain one visible overlay.
 const s=await browser.newContext({viewport:{width:390,height:844}});await s.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());const page=await s.newPage();const user={id:'111111111111111111111111',fullName:'Test Person'};
 await page.route('**/api/auth/session',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,user})}));await page.route('**/api/customer/home',async r=>{await new Promise(done=>setTimeout(done,900));await r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,user,policies:[],points:null,recentVehicles:[]})})});await page.route('**/api/customer/logos',r=>r.fulfill({status:200,body:'{"success":true,"logos":{}}'}));
 await page.goto(base+'/');await page.locator('.startup-gate .splash').waitFor();await page.waitForURL('**/account');await page.locator('.loading-overlay:visible').first().waitFor();assert.equal(await page.locator('.loading-overlay:visible').count(),1);await page.getByText('Hello Test!').waitFor();await settled(page);assert.equal(await page.locator('[inert]').count(),0);
 await page.reload();await page.locator('.startup-gate .splash').waitFor();await page.getByText('Hello Test!').waitFor();assert.equal(page.url(),base+'/account');await s.close();
 console.log('PASS full refresh on root, sign-in, quote and account; spinner navigation, browser back, signed session and overlapping loads');
}finally{if(browser)await browser.close();server.kill('SIGTERM')}
