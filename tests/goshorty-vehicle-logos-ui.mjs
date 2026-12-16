// Fake policy data and intercepted provider/CDN. Never calls a live vehicle service.
import {chromium} from 'playwright';import {spawn} from 'node:child_process';import assert from 'node:assert/strict';
const port=19819,server=spawn('node',['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p',String(port)],{cwd:process.cwd(),env:{...process.env,NODE_ENV:'production'},stdio:['ignore','pipe','pipe']});let output='';server.stdout.on('data',x=>output+=x);server.stderr.on('data',x=>output+=x);let browser;
try{
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error(output)),30000);server.stdout.on('data',x=>{if(String(x).includes('Ready')){clearTimeout(timer);resolve()}});server.on('exit',()=>reject(Error(output)))});
 browser=await chromium.launch({headless:true});
 for(const width of [320,390]){
  const page=await browser.newPage({viewport:{width,height:844}});const base={startDate:'2029-12-31T00:00:00Z',endDate:'2030-01-03T00:00:00Z',startTime:'00:00',endTime:'23:59',status:'Upcoming',premiumAmount:10,quoteReference:'Q123',createdAt:'2029-12-01T00:00:00Z'};
  const policies=[{...base,id:'one',vehicle:{registration:'TEST001',make:'BMW',model:'Example',variant:''}},{...base,id:'two',vehicle:{registration:'TEST002',make:'Vauxhall',model:'Example',variant:''}},{...base,id:'three',vehicle:{registration:'TEST003',make:'UNKNOWN MAKE',model:'Example',variant:''}}];
  await page.clock.install({time:new Date('2030-01-01T12:00:00Z')});
  await page.route('**/api/customer/policies',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,policies})}));
  await page.route('**/api/customer/home',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,user:{id:'111111111111111111111111',fullName:'Alex Example'},points:123,policies})}));
  await page.route('**/api/customer/logos',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,logos:{one:'https://cdn.goshorty.co.uk/Strata/Manufacturer_logos/bmw.png',two:'https://cdn.goshorty.co.uk/Strata/Manufacturer_logos/vauxhall.png'}})}));
  await page.route('https://cdn.goshorty.co.uk/**',r=>r.request().url().includes('/bmw.png')?r.fulfill({status:200,contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64')}):r.abort());
  await page.goto(`http://127.0.0.1:${port}/account`);await page.getByText('Hello Alex!').waitFor();
  await page.waitForFunction(()=>{const a=document.querySelector('img[alt="BMW logo"]'), b=document.querySelector('img[alt="Vauxhall logo"]');return a?.getAttribute('src')?.includes('/Strata/Manufacturer_logos/bmw.png')&&b?.getAttribute('src')?.includes('/manufacturer-logos/vauxhall-logo.')&&a.naturalWidth>0&&b.naturalWidth>0});
  assert.equal(await page.getByText('UNKNOWN MAKE',{exact:true}).count(),1);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.getByRole('button',{name:/Log Incident/}).click();await page.getByRole('dialog',{name:'Do you need help?'}).getByRole('button',{name:'Log Incident',exact:true}).click();await page.getByRole('button',{name:'Select a policy'}).click();await page.getByRole('button',{name:'Select policy TEST002'}).click();await page.getByRole('button',{name:'Select & Assign'}).click();
  await page.waitForFunction(()=>{const i=document.querySelector('img[alt="Vauxhall logo"]');return i?.getAttribute('src')?.includes('/manufacturer-logos/vauxhall-logo.')&&i.naturalWidth>0});
  assert(await page.getByRole('button',{name:'Remove Policy'}).isVisible());console.log(`PASS ${width}px: multi-make cards, remote image and image failure fallback, unknown brand, incident assignment`);await page.close();
 }
}finally{if(browser)await browser.close();server.kill('SIGTERM')}
