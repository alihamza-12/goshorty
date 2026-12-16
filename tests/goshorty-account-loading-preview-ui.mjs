// Synthetic account data and loopback only.
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const port=19853,base=`http://127.0.0.1:${port}`;
const server=spawn('node',['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p',String(port)],{env:{...process.env,NODE_ENV:'production',MONGODB_URI:''},stdio:['ignore','pipe','pipe']});
let log='',browser;server.stdout.on('data',d=>log+=d);server.stderr.on('data',d=>log+=d);
try{
 await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error(log)),30000);server.stdout.on('data',d=>{if(String(d).includes('Ready')){clearTimeout(t);resolve()}});server.on('exit',()=>reject(Error(log)))});
 browser=await chromium.launch({headless:true});
 for(const width of [320,425,1280]){
  const c=await browser.newContext({viewport:{width,height:700}});await c.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());const page=await c.newPage();await page.clock.install({time:new Date('2030-01-01T10:00:00Z')});
  const user={id:'111111111111111111111111',fullName:'Test Person'};const policy={id:'ACT123',startDate:'2030-01-01T00:00:00.000Z',endDate:'2030-01-01T00:00:00.000Z',startTime:'09:00',endTime:'10:30',status:'Active',premiumAmount:19,quoteReference:'QUOTE-TEST',createdAt:'2030-01-01T00:00:00.000Z',vehicle:{registration:'ACT123',make:'Example',model:'Car'}};
  let release;const wait=new Promise(r=>release=r);await page.route('**/api/auth/session',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,user})}));await page.route('**/api/customer/home',async r=>{await wait;await r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,user,points:10,policies:[policy],recentVehicles:[]})})});await page.route('**/api/customer/logos',r=>r.fulfill({status:200,body:'{"success":true,"logos":{}}'}));
  await page.goto(base+'/account');await page.clock.fastForward(1500);await page.locator('.startup-gate').waitFor({state:'detached'});const shell=page.locator('.ah-loading-content');await shell.waitFor();assert(await shell.locator('.ah-quote-form').isVisible());assert(await shell.locator('.ah-group-banner').isVisible());assert(await shell.locator('.ah-points').isVisible());assert(!/200|100/.test(await shell.locator('.ah-points').innerText()));assert(await shell.locator('.ah-nav').isVisible());assert(await shell.locator('input').isDisabled());assert.equal(await shell.evaluate(e=>getComputedStyle(e).opacity),'0.5');assert.equal(await page.locator('.ah-loading-art').evaluate(e=>getComputedStyle(e).opacity),'0.5');assert.equal(await page.locator('.page-loading-spinner').evaluate(e=>getComputedStyle(e).opacity),'1');assert.equal(await page.getByText('Test Person').count(),0);assert.equal(await page.getByText('ACT123').count(),0);assert.equal(await page.getByLabel('Loyalty points').count(),0);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  if(width===425)await page.screenshot({path:'/home/user/.arena/test-tmp/account-dim-loading.png'});
  release();await page.getByText('Hello Test!').waitFor();assert.equal(await page.locator('.ah-loading-content').count(),0);assert.equal(await page.locator('.page-loading-spinner:visible').count(),0);assert.equal(await page.getByRole('heading',{name:'Need a new quote?'}).count(),0,'actual active policy keeps quote search hidden');assert.equal(await page.getByRole('button',{name:'Complete Account'}).count(),0);assert(await page.getByText('ACT123').first().isVisible());await c.close();
 }
 console.log('PASS dimmed static account preview and bright spinner, inert controls, no private data, correct loaded active-policy UI at 320/425/1280px');
}finally{if(browser)await browser.close();server.kill('SIGTERM')}
