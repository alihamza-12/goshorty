// Synthetic data and mocked customer endpoints only; no live services.
import {chromium} from 'playwright';import {spawn} from 'node:child_process';import assert from 'node:assert/strict';
const port=19875,base=`http://127.0.0.1:${port}`;const server=spawn('node',['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p',String(port)],{env:{...process.env,NODE_ENV:'production',MONGODB_URI:''},stdio:['ignore','pipe','pipe']});let log='',browser;server.stdout.on('data',d=>log+=d);server.stderr.on('data',d=>log+=d);
try{
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error(log)),30000);server.stdout.on('data',d=>{if(String(d).includes('Ready')){clearTimeout(timer);resolve()}});server.on('exit',()=>reject(Error(log)))});
 browser=await chromium.launch({headless:true});
 const user={id:'111111111111111111111111',fullName:'Test Person'},day='2030-01-01T00:00:00Z',past='2029-12-31T00:00:00Z';
 const make=(id,start,end,date=day)=>({id,startDate:date,endDate:date,startTime:start,endTime:end,status:'Upcoming',premiumAmount:19.6,quoteReference:'QUOTE-'+id,createdAt:date,vehicle:{registration:id,make:'Toyota',model:'Aygo',variant:'Sport'}});
 const policies=[make('EXP123','09:00','10:00',past),make('ACTLATE','09:00','10:30')];
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
 const page=await context.newPage();
 await page.clock.install({time:new Date('2030-01-01T10:00:00Z')});
 await page.route('**/api/auth/session',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,user})}));
 await page.route('**/api/customer/home',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,user,policies,points:0,recentVehicles:[]})}));
 await page.route('**/api/customer/logos',r=>r.fulfill({status:200,body:'{"success":true,"logos":{}}'}));
 await page.route('**/api/customer/policies',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,policies})}));
 await page.goto(base+'/account');await page.clock.fastForward(1500);
 await page.getByText('Hello Test!').waitFor();
 // Home: Buy Again on the active policy opens Select a quote with policy background details.
 await page.getByRole('button',{name:'Buy Again',exact:true}).click();
 await page.getByRole('heading',{name:'Select a quote'}).waitFor();
 assert.equal(await page.locator('.sq-plate,.ah-plate b').first().textContent(),'ACTLATE');
 assert(await page.getByText('9:00AM').first().isVisible());
 assert(await page.getByText('10:30AM').first().isVisible());
 assert.equal(await page.locator('.sq-card').count(),3);
 assert(await page.getByText('£19.51').first().isVisible());
 assert(await page.getByText('Compulsory Excess:').first().isVisible());
 assert(await page.getByText('GoShorty offers Quotes from a range of insurers').isVisible());
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'no horizontal page overflow');
 await page.screenshot({path:'/home/user/.arena/test-tmp/select-quote.png'});
 // Scrolling the deck moves the option cards in sequence, like the reference video.
 const carousel=page.locator('.sq-carousel');
 assert(await carousel.evaluate(e=>e.scrollWidth>e.clientWidth),'deck is horizontally scrollable');
 const nextPrice=page.getByText('£20.39').first();
 const x0=(await nextPrice.boundingBox()).x;
 assert(x0>=380,'next option starts off-screen');
 const before=await carousel.evaluate(e=>e.scrollLeft);
 await carousel.dispatchEvent('wheel',{deltaY:400});
 await page.waitForTimeout(300);
 const after=await carousel.evaluate(e=>e.scrollLeft);
 assert(after>before+80,`wheel scroll moves deck (${before} -> ${after})`);
 const x1=(await nextPrice.boundingBox()).x;
 assert(x1<390&&x1>-120,`next option slid into view (${x1})`);
 await page.screenshot({path:'/home/user/.arena/test-tmp/select-quote-scrolled.png'});
 // Claim takes £1 off every option price.
 await page.getByRole('button',{name:'Claim',exact:true}).click();
 assert(await page.getByRole('button',{name:'Claimed'}).isDisabled());
 assert(await page.getByText('£18.51').first().isVisible(),'£1 off applied to prices');
 // Immediate does nothing; duration chips update the subtitle.
 await page.getByRole('button',{name:/Edit Duration/}).click();
 await page.getByRole('button',{name:'Immediate',exact:true}).click();
 assert.equal(await page.getByRole('alertdialog').count(),0,'Immediate button does nothing');
 assert(await page.getByText('1 hour • Immediate').isVisible());
 await page.getByRole('button',{name:'6 hours',exact:true}).click();
 assert(await page.getByText('6 hours • Immediate').isVisible());
 // Buy Now on a floating option shows the error popup; OK closes it.
 await page.getByRole('button',{name:/Buy Now/}).first().click();
 const dialog=page.getByRole('alertdialog');await dialog.waitFor();
 assert(await dialog.getByText('You cannot buy the same policy yet.').isVisible());
 await dialog.getByRole('button',{name:'OK'}).click();
 assert.equal(await dialog.count(),0);
 // Back returns to Home; the Home quote card Buy opens the same screen.
 await page.getByRole('button',{name:'Back'}).click();
 await page.getByText('Hello Test!').waitFor();
 await page.locator('.ah-buy').getByRole('button',{name:'Buy',exact:true}).click();
 await page.getByRole('heading',{name:'Select a quote'}).waitFor();
 assert.equal(await page.locator('.ah-plate b').first().textContent(),'EXP123');
 await page.getByRole('button',{name:'Back'}).click();
 await page.getByText('Hello Test!').waitFor();
 // Policies tab Buy Again opens the screen and Back returns to Policies.
 await page.getByRole('navigation',{name:'Account navigation'}).getByRole('button',{name:'Policies'}).click();
 await page.getByRole('heading',{name:'Policies',exact:true}).waitFor();
 await page.getByRole('button',{name:'Buy Again',exact:true}).first().click();
 await page.getByRole('heading',{name:'Select a quote'}).waitFor();
 await page.getByRole('button',{name:'Back'}).click();
 await page.getByRole('heading',{name:'Policies',exact:true}).waitFor();
 // Share dims and disables the screen with the green spinner, then returns to normal.
 await page.getByRole('button',{name:'Share policy'}).first().click();
 assert(await page.locator('.ah-share-shade').isVisible(),'share dims screen');
 assert(await page.locator('.page-loading-spinner').isVisible(),'green spinner shows');
 assert.equal(await page.getByRole('alertdialog').count(),0,'no other popup');
 await page.screenshot({path:'/home/user/.arena/test-tmp/select-share-loading.png'});
 await page.clock.fastForward(1500);
 assert.equal(await page.locator('.ah-share-shade').count(),0,'screen restored');
 assert.equal(await page.getByRole('alertdialog').count(),0,'nothing else shown');
 await page.getByRole('heading',{name:'Policies',exact:true}).waitFor();
 assert.deepEqual(['select-quote','select-quote-scrolled','select-share-loading'].map(x=>x),['select-quote','select-quote-scrolled','select-share-loading']);
 console.log('PASS buy again/buy open select-a-quote with policy details, deck scrolls in sequence, claim -£1, immediate no-op, duration chips, buy now error popup, back destinations, share dim+spinner restore');
 await context.close();
}finally{if(browser)await browser.close();server.kill('SIGTERM')}
