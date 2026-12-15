// Headless, loopback-only browser test. All API responses are fabricated.
import {chromium} from 'playwright';import {spawn} from 'node:child_process';import assert from 'node:assert/strict';
const port=19817;const child=spawn('node',['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p',String(port)],{cwd:process.cwd(),env:{...process.env,NODE_ENV:'production'},stdio:['ignore','pipe','pipe']});let output='';child.stdout.on('data',x=>output+=x);child.stderr.on('data',x=>output+=x);
const waitReady=()=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Next startup timeout: '+output)),30000);const check=(b)=>{if(String(b).includes('Ready')){clearTimeout(timer);resolve()}};child.stdout.on('data',check);child.stderr.on('data',check);child.on('exit',c=>{clearTimeout(timer);reject(Error('Next exited '+c+' '+output))})});
let browser;
try{await waitReady();browser=await chromium.launch({headless:true});
for(const width of [320,390]){
 const page=await browser.newPage({viewport:{width,height:844},timezoneId:'Asia/Karachi'});await page.route('**/api/customer/logos',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,logos:{}})}));await page.clock.install({time:new Date('2030-01-01T10:00:50Z')});
 const policy={id:'abc',startDate:'2030-01-01T00:00:00.000Z',endDate:'2030-01-01T00:00:00.000Z',startTime:'10:00',endTime:'10:01',status:'Upcoming',premiumAmount:19.8,quoteReference:'13174-54023-12345',createdAt:'2029-12-01T00:00:00Z',vehicle:{registration:'TEST123',make:'Toyota',model:'Aygo',variant:'Sport'}};
 await page.route('**/api/customer/home',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,user:{fullName:'Alex Example'},points:200,policies:[policy]})}));
 await page.route('**/api/customer/policies',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,policies:[policy]})}));
 await page.goto(`http://127.0.0.1:${port}/account`);await page.getByText('Hello Alex!').waitFor();await page.getByText('200 points').waitFor();await page.getByText('Active',{exact:true}).waitFor();assert(await page.getByText('Policy ends in').isVisible());assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.screenshot({path:`/home/user/.arena/account-active-${width}.png`,fullPage:true});
 await page.getByRole('button',{name:/Log Incident/}).click();assert(await page.getByRole('link',{name:'Contact Emergency'}).getAttribute('href')==='tel:999');await page.getByRole('dialog',{name:'Do you need help?'}).getByRole('button',{name:'Log Incident',exact:true}).click();await page.getByText('Log an incident',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Select a policy'}).click();await page.getByText('Select a policy',{exact:true}).first().waitFor();await page.getByRole('button',{name:'Select policy TEST123'}).click();await page.getByRole('button',{name:'Select & Assign'}).click();assert(await page.getByRole('button',{name:'Remove Policy'}).isVisible());
 await page.locator('#incident-date').click();await page.getByRole('dialog',{name:'Select date'}).waitFor();await page.getByRole('button',{name:'Next month'}).click();await page.getByRole('button',{name:'15',exact:true}).click();await page.getByRole('button',{name:'OK',exact:true}).click();assert((await page.locator('#incident-date').innerText()).includes('15/02/2030'));
 await page.getByRole('button',{name:'Back'}).click();await page.clock.fastForward(80000);await page.getByText('Most recent quote').waitFor();assert.equal(await page.getByText('200 points').count(),0);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'expired layout must not overflow');assert(await page.getByText('13174-54023-12345').isVisible());await page.screenshot({path:`/home/user/.arena/account-expired-${width}.png`,fullPage:true});
 console.log(`PASS: ${width}px active, incident selection/calendar, UK expiry to recent policy, no horizontal overflow`);await page.close();
}
const login=await browser.newPage({viewport:{width:390,height:844}});await login.route('**/api/customer/logos',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,logos:{}})}));
await login.route('**/api/auth/login',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true})}));
await login.route('**/api/customer/home',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,user:{fullName:'Alex Example'},points:null,policies:[]})}));
await login.goto(`http://127.0.0.1:${port}/sign-in`);
await login.getByPlaceholder('Enter your email address').fill('alex@example.test');await login.getByPlaceholder('Enter your password').fill('temporary-test-password');await login.getByRole('button',{name:'Sign In',exact:true}).click();
await login.waitForURL('**/account');await login.getByText('Hello Alex!').waitFor();assert.equal(await login.getByText('points',{exact:false}).count(),0);assert.equal(await login.getByText('Most recent quote').count(),0);
console.log('PASS: successful sign-in routes to account; unavailable points and quotes are not fabricated');await login.close();
}finally{if(browser)await browser.close();child.kill('SIGTERM')}
