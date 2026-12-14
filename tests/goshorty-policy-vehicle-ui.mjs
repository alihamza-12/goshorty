/* Optional mocked browser regression. Run from goshorty after installing Playwright
 * and the frontend's dependencies. Uses a temporary loopback Vite process only;
 * all HTTP API requests are intercepted and no existing database is contacted. */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { writeFile, unlink } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../cuvva-frontend');
const html = path.join(root, '.goshorty-vehicle-test.html');
const jsx = path.join(root, 'src/_goshorty_vehicle_test.jsx');
const port = 4199;
let server, browser;
try {
  await writeFile(html, '<div id="root"></div><script type="module" src="/src/_goshorty_vehicle_test.jsx"></script>');
  await writeFile(jsx, `import React from 'react';import {createRoot} from 'react-dom/client';import {BrowserRouter} from 'react-router-dom';import CreatePolicy from './components/super-admin/CreatePolicy';import './styles/index.css';
window.__posts=[];const api={get:async path=>path.includes('goshorty-users')?{data:{users:[{_id:'gs1',role:'Customer',fullName:'Go One',email:'one@example.test'},{_id:'gs2',role:'Customer',fullName:'Go Two',email:'two@example.test'},{_id:'gs3',role:'Customer',fullName:'Go Three',email:'three@example.test'}],total:3}}:{data:{customers:[{_id:'cu1',fullName:'Cuvva One',email:'cu@example.test'}]}},post:async(path,payload)=>{window.__posts.push({path,payload});return {data:{message:'Saved',policy:{_id:'mock-policy'}}}}};
createRoot(document.getElementById('root')).render(<BrowserRouter><CreatePolicy axiosInstance={api}/></BrowserRouter>);`);
  server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {cwd:root,stdio:['ignore','pipe','pipe']});
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Vite startup timed out')),20000);server.stdout.on('data',data=>{if(data.toString().includes('Local:')){clearTimeout(timer);resolve();}});server.once('exit',code=>reject(Error(`Vite exited (${code})`)));});
  browser = await chromium.launch({headless:true});
  for(const width of [1280,390,375,320]) {
    const page = await browser.newPage({viewport:{width,height:850}});
    const calls=[];
    const vehicle={_id:'veh1',registration:'TEST123',make:'Ford',model:'Focus',year:2020,fuelType:'PETROL',vehicleIdentificationNumber:'VIN123',updatedAt:new Date().toISOString()};
    await page.route('http://localhost:3000/api/**', async route=>{
      const req=route.request(), url=new URL(req.url()); calls.push([req.method(),url.pathname]);
      const headers={'Access-Control-Allow-Origin':`http://127.0.0.1:${port}`,'Access-Control-Allow-Credentials':'true','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Access-Control-Allow-Headers':'content-type','Content-Type':'application/json'};
      if(req.method()==='OPTIONS')return route.fulfill({status:204,headers,body:''});
      if(url.pathname==='/api/management/goshorty-users/gs3/vehicles') return route.fulfill({status:503,headers,body:JSON.stringify({message:'History temporarily unavailable.'})});
      let data;
      if(url.pathname==='/api/management/goshorty-users/gs1/vehicles')data={success:true,vehicles:[{...vehicle,lastUsedAt:'2030-01-01',policyCount:1}]};
      else if(url.pathname==='/api/management/goshorty-users/gs2/vehicles'||url.pathname==='/api/customers/cu1/vehicles')data={success:true,vehicles:[]};
      else if(url.pathname==='/api/vehicles/search')data={vehicles:[vehicle]};
      else if(url.pathname==='/api/vehicles/lookup/TEST123')data={vehicle};
      else return route.fulfill({status:404,headers,body:JSON.stringify({message:'Unexpected mocked path'})});
      return route.fulfill({status:200,headers,body:JSON.stringify(data)});
    });
    await page.goto(`http://127.0.0.1:${port}/.goshorty-vehicle-test.html`);
    const registration=page.getByRole('combobox').filter({hasNot:page.locator('option')});
    await registration.waitFor(); assert.equal(await registration.isDisabled(),true);
    await page.locator('#policy-project').selectOption('goshorty');
    await page.getByPlaceholder('Search customer by name or email').click();
    await page.getByRole('button',{name:'Go One (one@example.test)'}).click();
    await registration.waitFor({state:'visible'}); assert.equal(await registration.isEnabled(),true);
    await registration.click(); await page.getByText('Previous vehicles').waitFor();
    await page.getByRole('option',{name:/TEST123/}).click();
    await page.getByText('Make *',{exact:true}).waitFor();
    // A different GoShorty customer must not inherit the previous selected vehicle.
    await page.getByPlaceholder('Search customer by name or email').click();
    await page.getByRole('button',{name:'Go Two (two@example.test)'}).click();
    assert.equal(await registration.inputValue(),'');
    await page.getByRole('button',{name:'Create Policey',exact:true}).click();
    await page.getByText('Select a vehicle for this policy.').waitFor();
    await registration.fill('TEST123');
    await page.getByText('Found in database').waitFor();
    await page.getByRole('button',{name:'Search',exact:true}).click();
    await page.getByText('Make *',{exact:true}).waitFor();
    assert(calls.some(([,p])=>p==='/api/vehicles/lookup/TEST123'));
    // A history outage must not prevent the registration search itself.
    await page.getByPlaceholder('Search customer by name or email').click();
    await page.getByRole('button',{name:'Go Three (three@example.test)'}).click();
    await registration.click(); await page.getByText('History temporarily unavailable.').waitFor();
    assert.equal(await registration.isEnabled(),true);
    await registration.fill('TEST123'); await page.getByText('Found in database').waitFor();
    await page.locator('#policy-project').selectOption('cuvva');
    await page.getByPlaceholder('Search customer by name or email').click();
    await page.getByRole('button',{name:'Cuvva One (cu@example.test)'}).click();
    assert.equal(await registration.isEnabled(),true);
    await registration.click(); await page.getByText('No previous vehicles for this customer — type a registration.').waitFor();
    await registration.fill('TEST123'); await page.getByText('Found in database').waitFor();
    await page.getByRole('option',{name:/TEST123/}).click();
    assert(calls.some(([,p])=>p==='/api/management/goshorty-users/gs1/vehicles'));
    assert(calls.some(([,p])=>p==='/api/management/goshorty-users/gs2/vehicles'));
    assert(calls.some(([,p])=>p==='/api/customers/cu1/vehicles'));
    assert(!calls.some(([,p])=>p.startsWith('/api/customers/gs')));
    // Complete a GoShorty form and verify the chosen shared vehicle reaches
    // only the GoShorty policy API, with the right customer and vehicle IDs.
    await page.locator('#policy-project').selectOption('goshorty');
    await page.getByPlaceholder('Search customer by name or email').click();
    await page.getByRole('button',{name:'Go Two (two@example.test)'}).click();
    await registration.fill('TEST123'); await page.getByText('Found in database').waitFor();
    await page.getByRole('option',{name:/TEST123/}).click();
    await page.getByPlaceholder('0.00').first().fill('20');
    await page.getByPlaceholder('0000').fill('1234');
    await page.getByPlaceholder('DD/MM/YYYY').nth(0).fill('01012030');
    await page.getByPlaceholder('HH:MM').nth(0).fill('1000');
    await page.getByPlaceholder('DD/MM/YYYY').nth(1).fill('02012030');
    await page.getByPlaceholder('HH:MM').nth(1).fill('1100');
    await page.getByRole('button',{name:'Create Policey',exact:true}).click();
    await page.waitForFunction(()=>window.__posts.length===1);
    const post=await page.evaluate(()=>window.__posts[0]);
    assert.equal(post.path,'/api/goshorty-policies');
    assert.equal(post.payload.customerId,'gs2');assert.equal(post.payload.vehicleId,'veh1');
    await page.close();
  }
  console.log('PASS: GoShorty and Cuvva vehicle dropdown, history routing, shared DB search, and customer reset at desktop and 320–390px.');
} finally {
  if(browser) await browser.close();
  if(server) {server.kill('SIGTERM'); await new Promise(resolve=>server.once('exit',resolve));}
  await Promise.all([unlink(html).catch(()=>{}),unlink(jsx).catch(()=>{})]);
}
