// Loopback-only UI test. All lookups, logo API and CDN images are intercepted.
import {chromium} from 'playwright';import {spawn} from 'node:child_process';import assert from 'node:assert/strict';
const port=19822,env={...process.env,NODE_ENV:'production'};delete env.MONGODB_URI;
const server=spawn('node',['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p',String(port)],{env,stdio:['ignore','pipe','pipe']});let output='',browser;server.stdout.on('data',d=>output+=d);server.stderr.on('data',d=>output+=d);
try{
 await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error(output)),30000);server.stdout.on('data',d=>{if(String(d).includes('Ready')){clearTimeout(t);resolve()}});server.on('exit',()=>reject(Error(output)))});
 browser=await chromium.launch({headless:true});
 for(const reduced of [false,true]){
  const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:reduced?'reduce':'no-preference'});
  await p.route('**/api/auth/session',async r=>{await new Promise(done=>setTimeout(done,3500));await r.fulfill({status:401,body:'{}'})});
  await p.goto(`http://127.0.0.1:${port}/`);await p.locator('.startup-gate .splash').waitFor();assert.equal(await p.locator('.startup-spinner').count(),0);assert.equal(await p.locator('.loading-overlay:visible').count(),0);
  const animation=await p.locator('.startup-gate .splash-wordmark').evaluate(e=>getComputedStyle(e).animationName);assert.equal(animation,reduced?'none':'wordmark-out');
  const line=await p.locator('.startup-gate .splash-lines').evaluate(e=>getComputedStyle(e).display);assert.equal(line==='none',reduced);
  await p.locator('.startup-gate').waitFor({state:'detached'});await p.locator('.loading-overlay:visible').waitFor();assert.equal(await p.locator('.startup-spinner').count(),0);
  await p.getByRole('link',{name:'Already have an account? Sign in'}).waitFor();await p.close();
 }
 const p=await browser.newPage({viewport:{width:390,height:844}});await p.route('**/api/auth/session',r=>r.fulfill({status:401,body:'{}'}));
 const vehicles={TEST001:{registration:'TEST001',make:'Vauxhall',model:'Corsa',year:2017,fuelType:'PETROL'},TEST002:{registration:'TEST002',make:'BMW',model:'Example',year:2020,fuelType:'PETROL'},TEST003:{registration:'TEST003',make:'UNLISTED MAKE',model:'Example',year:2020,fuelType:'PETROL'},TEST004:{registration:'TEST004',make:'Ford',model:'Example',year:2020,fuelType:'PETROL'}};
 await p.route('**/api/vehicle-lookup',async r=>{const data=JSON.parse(r.request().postData());const plate=(data.registration||'').replace(/\s/g,'');await r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,vehicle:vehicles[plate]})})});
 await p.route('**/api/vehicle-logo',async r=>{const {registration}=JSON.parse(r.request().postData());if(registration==='TEST001')await new Promise(done=>setTimeout(done,1600));const logo=registration==='TEST002'?'https://cdn.goshorty.co.uk/Strata/Manufacturer_logos/bmw.png':registration==='TEST001'?'https://cdn.goshorty.co.uk/Strata/Manufacturer_logos/vauxhall.png':registration==='TEST004'?'https://cdn.goshorty.co.uk/Strata/Manufacturer_logos/ford.png':null;try{await r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,logo})})}catch{}});
 await p.route('https://cdn.goshorty.co.uk/**',r=>r.request().url().includes('ford.png')?r.fulfill({status:200,contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64')}):r.abort());
 await p.goto(`http://127.0.0.1:${port}/`);await p.getByLabel('Vehicle registration').fill('TEST001');await p.getByRole('button',{name:'Continue with registration'}).click();await p.getByRole('heading',{name:'Vauxhall Corsa'}).waitFor();
 assert.equal(await p.locator('.q-plate .q-uk svg').count(),1);assert.equal(await p.locator('.q-plate .q-uk small').textContent(),'UK');assert.match(await p.locator('.q-mark img').getAttribute('src'),/\/manufacturer-logos\/vauxhall-logo\.png$/);assert.equal(await p.locator('.q-logo-word').textContent(),'VAUXHALL');
 async function change(reg){await p.getByRole('button',{name:'Change Vehicle'}).click();await p.locator('.q-change').getByLabel('Vehicle registration').fill(reg);await p.locator('.q-change').getByRole('button',{name:'Find vehicle'}).click()}
 await change('TEST002');await p.getByRole('heading',{name:'BMW Example'}).waitFor();await p.waitForTimeout(1900);assert.match(await p.locator('.q-vehicle .q-mark img').getAttribute('src'),/manufacturer-logos\/bmw/i);assert.equal(await p.locator('.q-vehicle .q-logo-word').count(),0);
 await change('TEST004');await p.getByRole('heading',{name:'Ford Example'}).waitFor();await p.waitForFunction(()=>document.querySelector('.q-vehicle .q-mark img')?.getAttribute('src')?.includes('/Strata/Manufacturer_logos/ford.png'));
 await p.getByRole('button',{name:'Change Vehicle'}).click();assert(await p.locator('.q-recent-item img[alt="Vauxhall logo"]').isVisible());await p.locator('.q-change').getByLabel('Vehicle registration').fill('TEST003');await p.locator('.q-change').getByRole('button',{name:'Find vehicle'}).click();await p.getByRole('heading',{name:'UNLISTED MAKE Example'}).waitFor();assert.equal(await p.locator('.q-vehicle .q-mark').textContent(),'UNLISTED MAKE');assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 console.log('PASS original startup without extra spinner, slow request, reduced motion, SVG flag, local/failed remote logos, unknown make and vehicle switching');await p.close();
}finally{if(browser)await browser.close();server.kill('SIGTERM')}
