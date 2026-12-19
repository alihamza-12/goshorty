// Synthetic data and mocked customer endpoints only; no live services.
import {chromium} from 'playwright';import {spawn} from 'node:child_process';import assert from 'node:assert/strict';
const port=19876,base=`http://127.0.0.1:${port}`;const server=spawn('node',['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p',String(port)],{env:{...process.env,NODE_ENV:'production',MONGODB_URI:''},stdio:['ignore','pipe','pipe']});let log='',browser;server.stdout.on('data',d=>log+=d);server.stderr.on('data',d=>log+=d);
try{
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error(log)),30000);server.stdout.on('data',d=>{if(String(d).includes('Ready')){clearTimeout(timer);resolve()}});server.on('exit',()=>reject(Error(log)))});
 browser=await chromium.launch({headless:true});
 const user={id:'111111111111111111111111',fullName:'Test Person'},day='2030-01-01T00:00:00Z',past='2029-12-31T00:00:00Z';
 const make=(id,start,end,date=day,status='Upcoming')=>({id,startDate:date,endDate:date,startTime:start,endTime:end,status,premiumAmount:19.6,quoteReference:'QUOTE-'+id,createdAt:date,vehicle:{registration:id,make:'Toyota',model:'Aygo',variant:'Sport'}});
 const policies=[make('EXP123','09:00','10:00',past,'Expired'),make('ACTLATE','09:00','10:30')];
 const context=await browser.newContext({viewport:{width:390,height:930},isMobile:true,hasTouch:true});
 await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
 const page=await context.newPage();
 await page.clock.install({time:new Date('2030-01-01T10:00:00Z')});
 await page.route('**/api/auth/session',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,user})}));
 await page.route('**/api/customer/home',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,user,policies,points:0,recentVehicles:[]})}));
 await page.route('**/api/customer/logos',r=>r.fulfill({status:200,body:'{\"success\":true,\"logos\":{}}'}));
 await page.route('**/api/customer/policies',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,policies})}));
 await page.goto(base+'/account');await page.clock.fastForward(1500);
 await page.getByText('Hello Test!').waitFor();
 // Documents opens Your policy details from the top with the Documents card in front.
 await page.getByRole('button',{name:'Documents',exact:true}).first().click();
 await page.getByRole('heading',{name:'Your policy details'}).waitFor();
 assert.equal(await page.locator('.ah-plate b').first().textContent(),'ACTLATE','shows the tapped policy');
 assert(await page.getByRole('heading',{name:'Supporting Material'}).isVisible());
 assert(await page.locator('.pd-docs-card.is-front h3').isVisible());
 await page.waitForTimeout(350);
 assert.equal(await page.locator('.pd-docs-card.is-front h3').textContent(),'Documents');
 assert.equal(await page.locator('.pd-info-card.is-back h3').textContent(),'Policy Details','second card peeks behind');
 assert(await page.getByText('Certificate of insurance').isVisible());
 assert(await page.getByText('01/01/2030 9:00 AM').first().isVisible(),'document rows use this policy start date');
 assert(await page.getByRole('button',{name:'Log Incident',exact:true}).isVisible());
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'no horizontal page overflow');
 await page.screenshot({path:'/home/user/.arena/test-tmp/policy-details-documents.png'});
 // Tapping the stack floats the Policy Details card to the front with dynamic values.
 await page.locator('.pd-docs-card.is-front h3').click();
 await page.locator('.pd-info-card.is-front').waitFor();
 await page.waitForTimeout(350);
 assert.equal(await page.locator('.pd-info-card.is-front h3').textContent(),'Policy Details');
 assert(await page.getByText('Insurer').isVisible());
 assert(await page.locator('.pd-info-card.is-front dd').first().isVisible());
 const values=await page.locator('.pd-info-card.is-front dd').allTextContents();
 assert.deepEqual(values,['KGM','QUOTE-ACTLATE','Test Person','None'],'policy details come from the tapped policy');
 assert.equal(await page.locator('.pd-docs-card.is-back h3').textContent(),'Documents');
 await page.evaluate(()=>{const el=document.querySelector('.pd-supporting');window.scrollTo(0,Math.max(0,el.getBoundingClientRect().top+scrollY-345))});
 await page.waitForTimeout(250);
 await page.screenshot({path:'/home/user/.arena/test-tmp/policy-details-info.png'});
 // Log Incident opens the existing incident form with this policy already assigned.
 await page.getByRole('button',{name:'Log Incident',exact:true}).click();
 await page.getByRole('heading',{name:'Log an incident'}).waitFor();
 assert(await page.getByRole('button',{name:'Remove Policy'}).isVisible(),'policy pre-assigned to the incident');
 assert.equal(await page.locator('.ah-plate b').first().textContent(),'ACTLATE');
 // Back returns to the policy details screen.
 await page.getByRole('button',{name:'Back'}).click();
 await page.getByRole('heading',{name:'Your policy details'}).waitFor();
 await page.getByRole('button',{name:'Back'}).click();
 await page.getByText('Hello Test!').waitFor();
 // View Policy Information opens the same screen scrolled to the second part.
 await page.getByRole('button',{name:'View Policy Information',exact:true}).first().click();
 await page.getByRole('heading',{name:'Your policy details'}).waitFor();
 await page.waitForTimeout(450);
 const supY=(await page.getByRole('heading',{name:'Supporting Material'}).boundingBox()).y;
 assert(supY>200&&supY<460,`second part scrolled into view (Supporting Material y=${Math.round(supY)})`);
 assert.equal(await page.locator('.pd-docs-card.is-front h3').textContent(),'Documents');
 await page.screenshot({path:'/home/user/.arena/test-tmp/policy-details-secondpart.png'});
 // Policies page buttons open the same screen and return to Policies.
 await page.getByRole('button',{name:'Back'}).click();
 await page.getByRole('button',{name:'Policies',exact:true}).click();
 await page.getByRole('heading',{name:'Policies'}).waitFor();
 await page.getByRole('button',{name:'Documents',exact:true}).first().click();
 await page.getByRole('heading',{name:'Your policy details'}).waitFor();
 await page.getByRole('button',{name:'Back'}).click();
 await page.getByRole('heading',{name:'Policies'}).waitFor();
 console.log('PASS documents opens from top, view policy information opens the second part, floating card swap with dynamic policy values, log incident pre-assigns the tapped policy, back destinations');
}finally{if(browser)await browser.close();server.kill('SIGTERM')}
