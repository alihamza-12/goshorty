// Isolated, synthetic guest quote. No vehicle provider or customer data.
import {chromium} from 'playwright';import {spawn} from 'node:child_process';import assert from 'node:assert/strict';
const port=19825,base=`http://127.0.0.1:${port}`,env={...process.env,NODE_ENV:'production'};delete env.MONGODB_URI;
const server=spawn('node',['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p',String(port)],{env,stdio:['ignore','pipe','pipe']});let output='',browser;server.stdout.on('data',d=>output+=d);server.stderr.on('data',d=>output+=d);
try{
 await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error(output)),30000);server.stdout.on('data',d=>{if(String(d).includes('Ready')){clearTimeout(t);resolve()}});server.on('exit',()=>reject(Error(output)))});
 browser=await chromium.launch({headless:true});
 for(const c of [{country:'UK',kind:'unusual'},{country:'UK',kind:'blank'},{country:'NI',kind:'text'},{country:'EU/EEA',kind:'text'}]){
  const context=await browser.newContext({viewport:{width:390,height:844}});await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());const page=await context.newPage();
  await page.route('**/api/customer/quote-profile',r=>r.fulfill({status:401,body:'{}'}));await page.route('**/api/vehicle-logo',r=>r.fulfill({status:200,contentType:'application/json',body:'{"success":true,"logo":null}'}));
  const draft={vehicle:{registration:'TEST123',make:'BMW',model:'Example',year:2020,fuelType:'PETROL'},vehicleAnswers:{value:'£1,001 to £2,000',reason:'Test Drive',usage:'Social domestic pleasure (SDP)',owner:'Proposer/Policyholder',motorhome:'No'},driver:{title:'Mr',first:'Test',last:'Person',dob:'01/01/1990',postcode:'AA1 1AA',address1:'1 Example Road',town:'London',addressConfirmed:true,country:c.country,held:'Over 1 year',licence:'',occupation:'Not employed',otherOccupation:'',issueCountry:c.country==='EU/EEA'?'France':'',ukParts:['','','']}};
  await page.addInitScript(d=>sessionStorage.setItem('goshorty-quote-draft-v1',JSON.stringify(d)),draft);
  await page.goto(base+'/quote');await page.getByRole('heading',{name:'Get your quote'}).waitFor();await page.locator('.q-bottom button').click();await page.getByRole('button',{name:'Enter details manually'}).click();
  const button=page.locator('.q-bottom button');if(c.country==='UK')assert(await button.isDisabled());else assert(await button.isEnabled());
  if(c.country==='UK'&&c.kind==='blank'){await page.getByLabel('Licence number part 1').fill('ABCDE');await page.getByLabel('Licence number part 2').fill('000130');await page.getByLabel('Licence number part 3').fill('4MH9E')}
  if(c.kind==='unusual'){await page.getByLabel('Licence number part 1').fill('TESTA');await page.getByLabel('Licence number part 2').fill('000130');await page.getByLabel('Licence number part 3').fill('4MH9E');assert(await button.isEnabled());assert.equal(await page.getByText(/Check your licence number/).count(),0);await page.getByLabel('Licence number part 3').fill('4MH9E-EXTRA');assert.equal(await page.getByLabel('Licence number part 3').inputValue(),'4MH9E-EXTRA');assert(await button.isDisabled());await page.getByLabel('Licence number part 3').fill('4MH9E');}
  if(c.kind==='text'){await page.getByPlaceholder('Enter your licence number').fill('ab-123 long test');assert.equal(await page.getByPlaceholder('Enter your licence number').inputValue(),'AB-123 LONG TEST')}
  assert(await button.isEnabled());assert.equal(await page.getByText(/valid licence number|Check your licence number|Enter the 8 digits/).count(),0);
  await page.getByPlaceholder('DD/MM/YYYY').fill('');assert(await button.isDisabled());await page.getByPlaceholder('DD/MM/YYYY').fill('01011990');assert(await button.isEnabled());await button.click();await page.getByRole('heading',{name:'Cover details'}).waitFor();
  await context.close();
 }
 console.log('PASS UK length-only validation, NI and EU inputs; other driver fields still required');
}finally{if(browser)await browser.close();server.kill('SIGTERM')}
